"""Rareway Question Factory command line.

  python -m factory sources                      list sources, licences and status
  python -m factory run [--sources a,b] [--target 200] [--min-answers 300] [--budget-mb 350] [--out DIR]
                                                 download → import → generate → validate → select → load files
  python -m factory import --sources a,b [--out DIR]
                                                 download, import and generate only: OUT/candidates/<source>.jsonl
  python -m factory build [--target 500] [--out DIR]
                                                 validate + select + load files from OUT/candidates/*.jsonl
                                                 (import and build are split so each source can run as its own CI job)
  python -m factory verify-licence <id> --by "Name" [--notes "..."]
                                                 record that a person has read the source's licence
  python -m factory report [--out DIR]           re-print the last run's report

Production rule: only questions from sources with commercial_ok AND licence_verified
AND status 'active' pass the licence check; everything is loaded as 'pending' and
goes live only when approved in the admin review queue.
"""
from __future__ import annotations

import argparse
import importlib
import json
import sys
import time
import traceback
from collections import Counter
from pathlib import Path

from . import emit
from .core import FACTORY, WORK, Question, load_registry, read_jsonl, write_jsonl
from .validate import passes, select, validate_all

RUNNERS = {
    'wordnet': ('wordnet', 'run'), 'geonames': ('geonames', 'run'), 'naturalearth': ('naturalearth', 'run'),
    'musicbrainz': ('musicbrainz', 'run'), 'gbif': ('taxonomy', 'run_gbif'), 'col': ('taxonomy', 'run_col'),
    'openfootball': ('openfootball', 'run'), 'openlibrary': ('openlibrary', 'run'), 'usda-fdc': ('usda', 'run'),
    'datacommons': ('datacommons', 'run'), 'kaggle': ('kaggle', 'run'),
}


def cmd_sources(_):
    print(f'{"id":13} {"status":9} {"commercial":10} {"verified":8} licence')
    for s in load_registry()['sources']:
        print(f'{s["id"]:13} {s["status"]:9} {str(s["commercial_ok"]):10} {str(s["licence_verified"]):8} {s["licence"]}')


def cmd_verify(a):
    path = FACTORY / 'registry.json'
    reg = json.loads(path.read_text(encoding='utf-8'))
    s = next(x for x in reg['sources'] if x['id'] == a.id)
    s['licence_verified'] = True
    s['licence_verified_by'] = a.by
    s['licence_verified_on'] = time.strftime('%Y-%m-%d')
    if a.notes:
        s['licence_checked'] = (s.get('licence_checked') or '') + f' | {a.by}: {a.notes}'
    path.write_text(json.dumps(reg, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'{a.id}: licence marked verified by {a.by}. Commit factory/registry.json.')


def cmd_import(a):
    out = Path(a.out or WORK / 'out')
    cands, log = import_sources(a)
    for sid in {q.source_id for q in cands} | {l['source'] for l in log}:
        write_jsonl(out / 'candidates' / f'{sid}.jsonl', (q.to_json() for q in cands if q.source_id == sid))
    logs = out / 'candidates' / 'import_log'
    logs.mkdir(parents=True, exist_ok=True)
    for l in log:
        (logs / f'{l["source"]}.json').write_text(json.dumps(l, indent=2))
    return 0 if all(l['ok'] for l in log) else 1


def cmd_build(a):
    out = Path(a.out or WORK / 'out')
    cands = [Question.from_json(d) for f in sorted((out / 'candidates').glob('*.jsonl')) for d in read_jsonl(f)]
    log = [json.loads(f.read_text()) for f in sorted((out / 'candidates' / 'import_log').glob('*.json'))]
    apply_limits(a)
    return finish(cands, log, out, a.target, a.budget_mb)


def cmd_run(a):
    out = Path(a.out or WORK / 'out')
    apply_limits(a)
    cands, log = import_sources(a)
    return finish(cands, log, out, a.target, a.budget_mb)


def apply_limits(a):
    from . import validate
    if getattr(a, 'min_answers', None):
        validate.MIN_ANSWERS = a.min_answers


def import_sources(a):
    reg = {s['id']: s for s in load_registry()['sources']}
    wanted = a.sources.split(',') if a.sources else [k for k, s in reg.items() if s['status'] == 'active']
    candidates, log = [], []
    for sid in wanted:
        if reg[sid]['status'] != 'active' and not a.include_blocked:
            print(f'· {sid}: status {reg[sid]["status"]} — skipped (use --include-blocked to test it)')
            continue
        mod, fn = RUNNERS[sid]
        t0 = time.time()
        print(f'· {sid}: importing…', flush=True)
        try:
            files, qs = getattr(importlib.import_module(f'.sources.{mod}', __package__), fn)()
        except Exception as e:                                   # one broken source must not stop the others
            traceback.print_exc()
            log.append({'source': sid, 'ok': False, 'error': str(e)})
            continue
        candidates += qs
        log.append({'source': sid, 'ok': True, 'questions': len(qs), 'seconds': round(time.time() - t0),
                    'files': [{'url': f.url, 'bytes': f.bytes, 'sha256': f.sha256, 'fetched_at': f.fetched_at} for f in files]})
        print(f'  {len(qs)} candidate questions in {time.time() - t0:.0f}s')
    return candidates, log


def finish(candidates, log, out, target, a_budget_mb=None):
    if not candidates:
        print('No candidates.'); return 1
    validate_all(candidates)
    budget = int(a_budget_mb * 1048576) if a_budget_mb else None
    chosen = select(candidates, target, budget, emit.estimate_bytes)
    out.mkdir(parents=True, exist_ok=True)
    write_jsonl(out / 'candidates.jsonl', (q.to_json() for q in candidates))
    stats = emit.write(chosen, out / 'load', run_note=f'factory run {time.strftime("%Y-%m-%d")}', log=log,
                       generated=Counter(q.source_id for q in candidates))
    report = render_report(candidates, chosen, log, stats, target)
    (out / 'report.md').write_text(report, encoding='utf-8')
    (out / 'import_log.json').write_text(json.dumps(log, indent=2))
    print(report)
    return 0 if chosen else 1


def render_report(cands: list[Question], chosen: list[Question], log, stats, target) -> str:
    fails = Counter(k for q in cands for k, c in q.checks.items() if not c['ok'])
    lines = [f'# Question Factory run — {time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime())}', '',
             f'Candidates: **{len(cands)}** · passed every check: **{sum(passes(q) for q in cands)}** · selected: **{len(chosen)}** of {target}',
             f'Answers: {stats["answers"]:,} · aliases: {stats["aliases"]:,} · estimated storage {stats["estimated_bytes"] / 1048576:.1f} MB',
             f'Average answers per selected question: **{(sum(len(q.answers) for q in chosen) / max(1, len(chosen))):,.0f}** (target 2,500)', '',
             '## Sources', '| Source | Result | Questions | Files |', '|---|---|---|---|']
    for l in log:
        lines.append(f'| {l["source"]} | {"ok" if l["ok"] else "FAILED: " + l["error"][:80]} | {l.get("questions", "")} | '
                     + ', '.join(f'{f["url"].split("/")[-1]} ({f["bytes"] / 1048576:.0f} MB)' for f in l.get('files', [])) + ' |')
    lines += ['', '## Checks failed (count of candidates)', *(f'- {k}: {v}' for k, v in fails.most_common()), '',
              '## Selected by category', *(f'- {k}: {v}' for k, v in Counter(q.category for q in chosen).most_common()), '',
              '## Selected by difficulty (estimated)', *(f'- {k}: {v}' for k, v in sorted(Counter(q.difficulty for q in chosen).items())), '',
              '## Selected questions', '| id | question | category | diff. | answers | source |', '|---|---|---|---|---|---|']
    lines += [f'| {q.id} | {q.text} | {q.category} | {q.difficulty} | {len(q.answers)} | {q.source_id} |' for q in chosen]
    return '\n'.join(lines) + '\n'


def main(argv=None):
    p = argparse.ArgumentParser(prog='python -m factory')
    sub = p.add_subparsers(dest='cmd', required=True)
    sub.add_parser('sources').set_defaults(fn=cmd_sources)
    r = sub.add_parser('run'); r.set_defaults(fn=cmd_run)
    r.add_argument('--sources'); r.add_argument('--target', type=int, default=200); r.add_argument('--out')
    r.add_argument('--min-answers', type=int); r.add_argument('--budget-mb', type=float, default=350)
    r.add_argument('--include-blocked', action='store_true')
    i = sub.add_parser('import'); i.set_defaults(fn=cmd_import)
    i.add_argument('--sources'); i.add_argument('--out'); i.add_argument('--include-blocked', action='store_true')
    b = sub.add_parser('build'); b.set_defaults(fn=cmd_build)
    b.add_argument('--target', type=int, default=200); b.add_argument('--out')
    b.add_argument('--min-answers', type=int); b.add_argument('--budget-mb', type=float, default=350)
    v = sub.add_parser('verify-licence'); v.set_defaults(fn=cmd_verify)
    v.add_argument('id'); v.add_argument('--by', required=True); v.add_argument('--notes')
    a = p.parse_args(argv)
    return a.fn(a) or 0


if __name__ == '__main__':
    sys.exit(main())
