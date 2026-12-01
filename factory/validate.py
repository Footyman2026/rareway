"""Automated checks, difficulty grading and balanced selection.

Every candidate gets a `checks` report. A candidate is publishable only if every
check passes; it is still stored as 'pending' until a person approves it in the
admin review queue (rw_admin_review).

Chainoodle (1 Dec 2026): wording must pass the accessibility rules (factory/accessibility.py —
readable in two seconds, no dates, thresholds, brackets or specialist terms). Factory questions
never enter Chainoodle on their own: an editor grades recall (questions.cr_status/cr_difficulty)
after checking the everyday answers are covered. See docs/CHAINOODLE_QUESTIONS.md."""
from __future__ import annotations

import json
import math
import re
import subprocess
from collections import Counter, defaultdict

from .core import FACTORY, ROOT, WORK, Question, normalise, source
from .accessibility import text_problems

# Broad questions only: every daily question needs hundreds of answers; the selection
# aims for an AVERAGE of 2,500 (set with --min-answers / --target-average).
MIN_ANSWERS = 300
TARGET_AVERAGE = 2500
MAX_PER_FAMILY = 6
MAX_SOURCE_SHARE = 0.3
REPETITIVE = re.compile(r'beginning with the letter|starting with the letter|\bin (19|20)\d\d\b(?!.*(to|–|-))', re.I)
BLOCKLIST = {normalise(w) for w in (FACTORY / 'blocklist.txt').read_text(encoding='utf-8').split('\n') if w.strip() and not w.startswith('#')}


def grade(q: Question) -> int:
    """Rareway's list-shape estimate (questions.difficulty). NOT used by Chainoodle, which grades
    by how easily players recall five answers (editorial, questions.cr_difficulty).
    Estimated difficulty from the shape of the answer list:
    lots of answers with a few very obvious ones → accessible; a short list or
    no obvious answers → hard. Labelled 'estimated' until real play data exists."""
    w = sorted((a.weight for a in q.answers), reverse=True)
    total = sum(w) or 1
    top10 = sum(w[:10]) / total          # how much of the play the obvious answers will take
    if top10 >= 0.15:
        return 1
    if top10 >= 0.08:
        return 2
    if top10 >= 0.04:
        return 3
    return 4


def check(q: Question, existing_texts: set[str]) -> dict:
    src = source(q.source_id)
    n = len(q.answers)
    weights = [a.weight for a in q.answers]
    mean = sum(weights) / n if n else 0
    cv = (math.sqrt(sum((x - mean) ** 2 for x in weights) / n) / mean) if n and mean else 0
    bad_words = [a.canonical for a in q.answers if normalise(a.canonical) in BLOCKLIST or any(normalise(x) in BLOCKLIST for x in a.aliases)]
    numeric = [a.canonical for a in q.answers if sum(ch.isdigit() for ch in a.canonical) > len(a.canonical) / 2]
    q.difficulty = q.difficulty or grade(q)
    c = {
        # Non-commercial or blocked sources never load. Unverified licences may load for review,
        # but rw_question_publishable() keeps them out of play until a person verifies the licence.
        'licence': {'ok': bool(src['commercial_ok']) and src['status'] == 'active',
                    'detail': f"{src['licence']} · commercial_ok={src['commercial_ok']} · verified={src['licence_verified']} · {src['status']}"},
        'answers': {'ok': n >= (q.min_answers or MIN_ANSWERS), 'detail': f'{n} answers (min {q.min_answers or MIN_ANSWERS})'},
        'not_repetitive': {'ok': not REPETITIVE.search(q.text), 'detail': 'no letter- or single-date variants'},
        'popularity_spread': {'ok': cv >= 0.3, 'detail': f'coefficient of variation {cv:.2f} (needs ≥ 0.30 for meaningful rarity)'},
        'content': {'ok': not bad_words, 'detail': f'blocked words: {bad_words[:5]}' if bad_words else 'clean'},
        'clean_answers': {'ok': len(numeric) <= n * 0.05, 'detail': f'{len(numeric)} mostly-numeric answers'},
        'new_question': {'ok': normalise(q.text) not in existing_texts, 'detail': 'not already in the bank'},
        'accessible_wording': {'ok': not text_problems(q.text), 'detail': '; '.join(text_problems(q.text)) or 'plain, short wording'},
    }
    return c


def engine_check(questions: list[Question]) -> dict:
    """Run the game's own JS engine: designate the rarest answer, band every answer,
    and confirm exactly one answer can make the minimum score on every par."""
    path = WORK / 'engine_input.json'
    path.write_text(json.dumps([{'id': q.id, 'answers': [{'key': None, 'c': a.canonical, 'w': a.weight} for a in q.answers]} for q in questions]))
    out = subprocess.run(['node', str(ROOT / 'tools' / 'factory_validate.mjs'), str(path)], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def jaccard(a: Question, b: Question, k: int = 60) -> float:
    sa = {normalise(x.canonical) for x in sorted(a.answers, key=lambda x: -x.weight)[:k]}
    sb = {normalise(x.canonical) for x in sorted(b.answers, key=lambda x: -x.weight)[:k]}
    return len(sa & sb) / max(1, len(sa | sb))


def existing_bank_texts() -> set[str]:
    out = subprocess.run(['node', '-e', "import('./data/questions.js').then(m=>console.log(JSON.stringify(m.QUESTIONS.map(q=>q.q))))"],
                         capture_output=True, text=True, check=True, cwd=ROOT)
    return {normalise(t) for t in json.loads(out.stdout)}


def validate_all(questions: list[Question]) -> list[Question]:
    existing = existing_bank_texts()
    eng = engine_check(questions)
    for q in questions:
        q.checks = check(q, existing)
        e = eng.get(q.id, {})
        q.checks['exclusive_minimum'] = {'ok': not e.get('problems'), 'detail': '; '.join(e.get('problems', [])) or f"rarest: {e.get('rarest')}"}
        # Revision 5: allocation is by answer count, so the check is that every band
        # (eagle 10 · birdie 30 · par 40 · bogey 15 · double 5) actually has answers.
        q.checks['bands'] = {'ok': bool((e.get('bands') or {}).get('all_bands')),
                             'detail': json.dumps({**e.get('bands', {}), 'best': e.get('best')})}
    # near-duplicates: same answers under different wording → keep the larger
    ok = [q for q in questions if all(c['ok'] for c in q.checks.values())]
    ok.sort(key=lambda q: -len(q.answers))
    for i, a in enumerate(ok):
        for b in ok[:i]:
            if b.checks.get('near_duplicate', {}).get('ok', True) and jaccard(a, b) > 0.6:
                a.checks['near_duplicate'] = {'ok': False, 'detail': f'overlaps {b.id}'}
                break
        else:
            a.checks['near_duplicate'] = {'ok': True, 'detail': 'distinct'}
    return questions


def passes(q: Question) -> bool:
    return all(c['ok'] for c in q.checks.values())


def select(questions: list[Question], target: int, budget_bytes: int | None = None, estimate=None) -> list[Question]:
    """Balanced pick of broad questions: round-robin across categories, biggest answer
    lists first, at most MAX_PER_FAMILY per structure and MAX_SOURCE_SHARE per source,
    stopping at `target` questions or when the storage budget is used up."""
    good = [q for q in questions if passes(q)]
    by_cat = defaultdict(list)
    for q in sorted(good, key=lambda q: -len(q.answers)):
        by_cat[q.category].append(q)
    fam, src, chosen, used = Counter(), Counter(), [], 0
    cap_src = max(1, int(target * MAX_SOURCE_SHARE))
    progress = True
    while len(chosen) < target and progress:
        progress = False
        for cat in sorted(by_cat, key=lambda c: sum(1 for x in chosen if x.category == c)):
            while by_cat[cat]:
                q = by_cat[cat].pop(0)
                size = estimate([q]) if estimate else 0
                if fam[q.family] >= MAX_PER_FAMILY or src[q.source_id] >= cap_src:
                    continue
                if budget_bytes is not None and used + size > budget_bytes:
                    continue
                chosen.append(q); fam[q.family] += 1; src[q.source_id] += 1; used += size; progress = True
                break
            if len(chosen) >= target:
                break
    return chosen
