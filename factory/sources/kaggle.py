"""Kaggle → questions from individually configured CSV datasets.

Each dataset is listed in factory/kaggle.json with the columns to use. Before
anything is downloaded, the dataset's licence is read from Kaggle and the import
is refused unless it is on ALLOWED. Needs KAGGLE_USERNAME and KAGGLE_KEY.

factory/kaggle.json example:
  [{"dataset": "owner/name", "file": "data.csv", "id": "kg-…", "question": "Name …",
    "category": "Film & TV", "answer": "title", "weight": "votes", "aliases": ["original_title"],
    "filter": {"column": "type", "equals": "Movie"}}]
"""
from __future__ import annotations

import base64
import csv
import json
import os
import urllib.request

from ..core import CACHE, FACTORY, USER_AGENT, Question, build_answers, fetch, open_text, popularity_weight

SID = 'kaggle'
API = 'https://www.kaggle.com/api/v1'
ALLOWED = {'cc0-1.0', 'cc0', 'cc-by-4.0', 'cc-by-sa-4.0', 'cc-by-3.0', 'cc-by-sa-3.0', 'odbl-1.0', 'odc-by-1.0', 'pddl', 'other (public domain)', 'public domain'}


def _auth():
    u, k = os.environ.get('KAGGLE_USERNAME'), os.environ.get('KAGGLE_KEY')
    if not (u and k):
        raise RuntimeError('KAGGLE_USERNAME / KAGGLE_KEY not set')
    return 'Basic ' + base64.b64encode(f'{u}:{k}'.encode()).decode()


def licence_of(dataset: str) -> str:
    req = urllib.request.Request(f'{API}/datasets/view/{dataset}', headers={'Authorization': _auth(), 'User-Agent': USER_AGENT})
    meta = json.loads(urllib.request.urlopen(req, timeout=60).read())
    lic = (meta.get('licenses') or [{}])[0]
    return (lic.get('name') or lic.get('nameNullable') or 'unknown').lower()


def run():
    cfg_path = FACTORY / 'kaggle.json'
    configs = json.loads(cfg_path.read_text()) if cfg_path.exists() else []
    files, out = [], []
    for c in configs:
        lic = licence_of(c['dataset'])
        if lic not in ALLOWED:
            print(f'  kaggle: {c["dataset"]} licence "{lic}" not allowed for commercial use — skipped')
            continue
        f = fetch(f'{API}/datasets/download/{c["dataset"]}', name=f'kaggle-{c["dataset"].replace("/", "__")}.zip',
                  headers={'Authorization': _auth()})
        files.append(f)
        rows = []
        with open_text(f.path, c['file']) as fh:
            for r in csv.DictReader(fh):
                flt = c.get('filter')
                if flt and r.get(flt['column']) != flt['equals']:
                    continue
                try:
                    w = float(r.get(c.get('weight') or '', '') or 1)
                except ValueError:
                    w = 1
                rows.append((r[c['answer']], popularity_weight(w), [r[a] for a in c.get('aliases', []) if r.get(a)], f'kaggle:{c["dataset"]}'))
        out.append(Question(id=c['id'], text=c['question'], category=c['category'], source_id=SID, generator='kaggle.csv',
                            family=f'kaggle.{c["id"]}', answers=build_answers(rows), notes=f'{c["dataset"]} · licence {lic}'))
    return files, out
