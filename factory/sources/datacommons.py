"""Google Data Commons → country statistics questions.

Data Commons has no bulk download, so this makes ONE batched API call per
statistical variable (all countries at once) and caches the answer for 30 days.
The source is 'blocked' in registry.json until the licence of each variable's
original provider has been checked; until then its questions never reach the
live game. Needs DATACOMMONS_API_KEY.
"""
from __future__ import annotations

import json
import os
import time
import urllib.request

from ..core import CACHE, USER_AGENT, Question, build_answers, popularity_weight

SID = 'datacommons'
API = 'https://api.datacommons.org/v2/observation'
# (variable, threshold, question, original provider to check)
STATS = [
    ('Count_Person', 50_000_000, 'Name a country with a population of over 50 million', 'World Bank / UN'),
]


def _observe(var):
    path = CACHE / f'datacommons-{var}.json'
    if path.exists() and time.time() - path.stat().st_mtime < 30 * 86400:
        return json.loads(path.read_text())
    key = os.environ.get('DATACOMMONS_API_KEY')
    if not key:
        raise RuntimeError('DATACOMMONS_API_KEY not set')
    body = json.dumps({'date': 'LATEST', 'variable': {'dcids': [var]}, 'entity': {'expression': 'Earth<-containedInPlace+{typeOf:Country}'},
                       'select': ['date', 'entity', 'variable', 'value']}).encode()
    req = urllib.request.Request(f'{API}?key={key}', data=body, headers={'Content-Type': 'application/json', 'User-Agent': USER_AGENT})
    data = json.loads(urllib.request.urlopen(req, timeout=120).read())
    CACHE.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data))
    return data


def run():
    out = []
    for var, threshold, text, provider in STATS:
        if not text:
            continue
        data = _observe(var)
        rows = []
        for ent, obs in data.get('byVariable', {}).get(var, {}).get('byEntity', {}).items():
            facets = obs.get('orderedFacets') or []
            if facets and facets[0]['observations']:
                v = facets[0]['observations'][0]['value']
                name = obs.get('name') or ent.replace('country/', '')
                if v >= threshold:
                    rows.append((name, popularity_weight(v / 1e5), [], ent))
        out.append(Question(id=f'dc-{var.lower()}', text=text, category='Geography', source_id=SID, generator='datacommons.threshold',
                            family='datacommons.threshold', answers=build_answers(rows), notes=f'Original provider to verify: {provider}'))
    return [], out
