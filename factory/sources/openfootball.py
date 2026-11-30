"""OpenFootball football.json → "Name a club that has played in …" questions.

The repository archive holds one JSON file per league per season with every
match. A club's popularity = how many seasons it has spent in that league in
the data (long-standing members are the clubs most people name first).
"""
from __future__ import annotations

import json
import re
import zipfile
from collections import defaultdict

from ..core import Question, build_answers, fetch, popularity_weight

SID = 'openfootball'
URL = 'https://github.com/openfootball/football.json/archive/refs/heads/master.zip'

LEAGUES = {
    'en.1': ('the Premier League', 'England'), 'en.2': ('the EFL Championship (English second tier)', 'England'),
    'es.1': ('La Liga', 'Spain'), 'de.1': ('the Bundesliga', 'Germany'), 'it.1': ('Serie A', 'Italy'),
    'fr.1': ('Ligue 1', 'France'), 'nl.1': ('the Eredivisie', 'Netherlands'), 'pt.1': ('the Primeira Liga', 'Portugal'),
    'sco.1': ('the Scottish Premiership', 'Scotland'),
}
SUFFIXES = r'\b(FC|AFC|CF|SC|SV|AC|SS|SSC|US|CD|UD|RC|SD|FK|BC|1\. FC|VfB|VfL|TSG|SpVgg)\b'


def _aliases(name):
    short = re.sub(SUFFIXES, '', name).replace('  ', ' ').strip(' .')
    out = {short} if short and short != name else set()
    out |= {name.replace('&', 'and'), name.replace(' and ', ' & ')}
    return [a for a in out if a != name]


def run():
    f = fetch(URL, name='openfootball-football.json.zip', max_age_days=14)
    seasons = defaultdict(lambda: defaultdict(set))           # league → club → {season}
    with zipfile.ZipFile(f.path) as z:
        for n in z.namelist():
            m = re.search(r'/(\d{4}-\d{2})/([a-z]+\.\d)\.json$', n)
            if not m or m.group(2) not in LEAGUES:
                continue
            data = json.loads(z.read(n))
            for match in data.get('matches', []) + [mm for r in data.get('rounds', []) for mm in r.get('matches', [])]:
                for side in ('team1', 'team2'):
                    t = match.get(side)
                    t = t.get('name') if isinstance(t, dict) else t
                    if t:
                        seasons[m.group(2)][t].add(m.group(1))
    out = []
    for code, (league, country) in LEAGUES.items():
        clubs = seasons.get(code, {})
        if not clubs:
            continue
        first = min(s for c in clubs.values() for s in c)
        last = max(s for c in clubs.values() for s in c)
        rows = [(club, popularity_weight(len(s) ** 2 * 10), _aliases(club), f'openfootball:{code}') for club, s in clubs.items()]
        out.append(Question(id=f'of-{code.replace(".", "-")}', category='Sport', source_id=SID,
                            text=f'Name a club that has played in {league} at any time from {first[:4]}–{first[-2:]} to {last[:4]}–{last[-2:]}',
                            generator='openfootball.clubs-in-league', family='openfootball.clubs-in-league', answers=build_answers(rows),
                            notes=f'{len(clubs)} clubs across seasons {first}…{last}'))
    return [f], out
