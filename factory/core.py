"""Rareway Question Factory — shared building blocks.

Pipeline:  download (bulk, cached)  →  import (entities.jsonl)  →  generate
(candidate questions)  →  validate  →  select (balanced N)  →  SQL for Supabase.

Standard library only, so it runs on a bare GitHub Actions runner or any PC
with Python 3.10+.
"""
from __future__ import annotations

import gzip
import hashlib
import io
import json
import math
import os
import re
import shutil
import time
import unicodedata
import urllib.request
import zipfile
from dataclasses import dataclass, field, asdict
from pathlib import Path
from typing import Iterable, Iterator

ROOT = Path(__file__).resolve().parent.parent
FACTORY = ROOT / 'factory'
WORK = Path(os.environ.get('RAREWAY_WORK', ROOT / 'build' / 'factory'))
CACHE = Path(os.environ.get('RAREWAY_CACHE', WORK / 'cache'))
USER_AGENT = 'RarewayQuestionFactory/1.0 (+https://github.com/Footyman2026/rareway)'

# ───────────────────────── Sources and licences ─────────────────────────

def load_registry() -> dict:
    return json.loads((FACTORY / 'registry.json').read_text(encoding='utf-8'))


def source(sid: str) -> dict:
    for s in load_registry()['sources']:
        if s['id'] == sid:
            return s
    raise KeyError(sid)


def production_ok(src: dict) -> bool:
    """Only commercially usable, verified, active sources reach the live game."""
    return bool(src.get('commercial_ok')) and bool(src.get('licence_verified')) and src.get('status') == 'active'


# ───────────────────────── Downloads (bulk, cached) ─────────────────────────

@dataclass
class Fetched:
    url: str
    path: Path
    bytes: int
    sha256: str
    fetched_at: str


def fetch(url: str, name: str | None = None, max_age_days: float = 30, headers: dict | None = None) -> Fetched:
    """Download once into the cache; reuse it until it is older than max_age_days.
    Bulk files only: importers never page through APIs record by record."""
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / (name or url.rstrip('/').split('/')[-1].split('?')[0])
    meta = path.with_suffix(path.suffix + '.meta.json')
    fresh = path.exists() and meta.exists() and (time.time() - path.stat().st_mtime) < max_age_days * 86400
    if not fresh:
        if os.environ.get('RAREWAY_OFFLINE'):
            raise RuntimeError(f'offline and not cached: {url}')
        req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT, **(headers or {})})
        tmp = path.with_suffix(path.suffix + '.part')
        with urllib.request.urlopen(req, timeout=120) as r, open(tmp, 'wb') as f:
            shutil.copyfileobj(r, f, 1 << 20)
        tmp.replace(path)
        meta.write_text(json.dumps({'url': url, 'fetched_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}))
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    m = json.loads(meta.read_text()) if meta.exists() else {'fetched_at': None}
    return Fetched(url, path, path.stat().st_size, h.hexdigest(), m.get('fetched_at'))


def open_text(path: Path, member: str | None = None) -> io.TextIOBase:
    """Open a plain, .gz or a member of a .zip file as UTF-8 text."""
    p = str(path)
    if p.endswith('.zip'):
        z = zipfile.ZipFile(path)
        name = member or z.namelist()[0]
        if name not in z.namelist():
            name = next((n for n in z.namelist() if n.rsplit('/', 1)[-1] == member), None) \
                or next(n for n in z.namelist() if n.endswith(member))
        return io.TextIOWrapper(z.open(name), encoding='utf-8', errors='replace', newline='')
    if p.endswith('.gz'):
        return io.TextIOWrapper(gzip.open(path), encoding='utf-8', errors='replace', newline='')
    return open(path, encoding='utf-8', errors='replace', newline='')


# ───────────────────────── Text normalisation ─────────────────────────
# Mirrors js/engine/match.js normalise(); used here only to de-duplicate.
# The database recomputes alias keys with rw_normalise(), so it stays authoritative.

def _stem(s: str) -> str:
    if len(s) < 4 or s[-1:].isdigit():
        return s
    if s.endswith('ies') and len(s) > 4:
        return s[:-3] + 'y'
    if s.endswith('ie'):
        return s[:-2] + 'y'
    if re.search(r'(ch|sh|x|z|ss)es$', s):
        return s[:-2]
    if s.endswith('s') and not re.search(r'(ss|us|is)$', s):
        return s[:-1]
    return s


def normalise(text: str) -> str:
    if text is None:
        return ''
    s = unicodedata.normalize('NFD', str(text))
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    s = s.replace('&', ' and ')
    s = re.sub(r"['’‘`]", '', s)
    s = re.sub(r'([0-9])[.,]([0-9])', r'\1d\2', s)
    s = re.sub(r'[^a-z0-9]+', ' ', s).strip()
    s = re.sub(r'^(the|a|an) (?=\S)', '', s)
    return _stem(s.replace(' ', ''))


def answer_key(canonical: str) -> str:
    s = unicodedata.normalize('NFD', canonical)
    s = ''.join(c for c in s if not unicodedata.combining(c)).lower()
    s = re.sub(r"['’‘`]", '', s)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def tidy(name: str) -> str:
    """Display form of a name from a dataset: collapse spaces, underscores → spaces."""
    return re.sub(r'\s+', ' ', name.replace('_', ' ')).strip()


# ───────────────────────── Questions ─────────────────────────

@dataclass
class Answer:
    canonical: str
    weight: float                      # relative popularity estimate (> 0)
    aliases: list[str] = field(default_factory=list)
    ref: str | None = None             # id in the source dataset


@dataclass
class Question:
    id: str
    text: str
    category: str
    source_id: str
    generator: str                     # template id; also the structure family
    answers: list[Answer]
    family: str | None = None
    difficulty: int | None = None      # set by validate.grade()
    reject: list[str] = field(default_factory=list)
    notes: str = ''
    checks: dict = field(default_factory=dict)
    min_answers: int | None = None     # per-question override of validate.MIN_ANSWERS (focused context lists)

    def to_json(self) -> dict:
        d = asdict(self)
        d['family'] = self.family or self.generator
        return d

    @staticmethod
    def from_json(d: dict) -> 'Question':
        d = dict(d)
        d['answers'] = [Answer(**a) for a in d['answers']]
        return Question(**d)


def popularity_weight(signal: float, floor: float = 0.05) -> float:
    """Turn a raw prominence signal (population, tag count, seasons played…) into a
    curated popularity weight. Log-compressed: the most prominent answers are given
    far more often, but not millions of times more."""
    return round(max(floor, math.log10(1 + max(0.0, signal))) ** 2 + floor, 4)


def build_answers(rows: Iterable[tuple[str, float, Iterable[str], str | None]], max_answers: int = 6000,
                  max_aliases: int = 3, combine: str = 'max') -> list[Answer]:
    """De-duplicate answers and aliases. rows: (canonical, weight, aliases, ref).
    - Same normalised canonical → merged, aliases united. Weights: 'max' (default) so that
      many small places or artists sharing a name (Springfield, John Taylor) don't outrank a
      famous one; 'sum' where records are parts of one thing (USDA preparations of one food).
    - An alias that is some other answer's canonical is dropped.
    - An alias claimed by two answers is kept by neither (no ambiguity in play).
    Keeps the max_answers most popular answers."""
    merged: dict[str, Answer] = {}
    for canonical, weight, aliases, ref in rows:
        c = tidy(canonical)
        n = normalise(c)
        if not n or len(c) > 80:
            continue
        if n in merged:
            a = merged[n]
            a.weight = a.weight + weight if combine == 'sum' else max(a.weight, weight)
            a.aliases.extend(tidy(x) for x in aliases)
        else:
            merged[n] = Answer(c, float(weight), [tidy(x) for x in aliases], ref)
    answers = sorted(merged.values(), key=lambda a: (-a.weight, a.canonical))[:max_answers]
    canon = {normalise(a.canonical) for a in answers}
    owners: dict[str, set[str]] = {}
    for a in answers:
        for al in a.aliases:
            n = normalise(al)
            if n and n not in canon:
                owners.setdefault(n, set()).add(normalise(a.canonical))
    for a in answers:
        seen, keep = {normalise(a.canonical)}, []
        for al in a.aliases:
            n = normalise(al)
            if n and n not in seen and n not in canon and len(owners.get(n, ())) == 1 and len(al) <= 80:
                seen.add(n)
                keep.append(al)
        a.aliases = keep[:max_aliases]
    return answers


def slug(text: str) -> str:
    return answer_key(text)[:60]


# ───────────────────────── JSONL helpers ─────────────────────────

def write_jsonl(path: Path, rows: Iterable[dict]) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    n = 0
    with open(path, 'w', encoding='utf-8') as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + '\n')
            n += 1
    return n


def read_jsonl(path: Path) -> Iterator[dict]:
    with open(path, encoding='utf-8') as f:
        for line in f:
            if line.strip():
                yield json.loads(line)
