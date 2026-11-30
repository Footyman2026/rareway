"""GeoNames → city questions.

cities15000.zip lists every populated place over 15,000 people with its
population and alternate names; countryInfo.txt gives country names and
continents. Popularity = population (log-compressed): big, well-known cities
are what most players name first.
"""
from __future__ import annotations

import csv

from ..core import Question, build_answers, fetch, open_text, popularity_weight, slug

SID = 'geonames'
CITIES = 'https://download.geonames.org/export/dump/cities5000.zip'
COUNTRIES = 'https://download.geonames.org/export/dump/countryInfo.txt'

# Countries with enough well-known towns for an open question (≥ 40 answers needed).
CITY_COUNTRIES = ['GB', 'US', 'FR', 'DE', 'IT', 'ES', 'JP', 'IN', 'BR', 'CA', 'AU', 'MX', 'CN', 'NL', 'IE', 'PL', 'TR', 'NG']
CONTINENTS = {'AF': 'Africa', 'AS': 'Asia', 'EU': 'Europe', 'NA': 'North America', 'SA': 'South America', 'OC': 'Oceania'}


def _latin(name: str) -> bool:
    return all(ord(c) < 0x250 or c in '’‘' for c in name)


def run():
    fc, fco = fetch(CITIES), fetch(COUNTRIES)
    countries = {}
    with open_text(fco.path) as f:
        for line in f:
            if line.startswith('#') or not line.strip():
                continue
            c = line.rstrip('\n').split('\t')
            countries[c[0]] = {'name': c[4], 'continent': c[8]}
    cities = []
    with open_text(fc.path, 'cities5000.txt') as f:
        for c in csv.reader(f, delimiter='\t', quoting=csv.QUOTE_NONE):
            if c[7] not in ('PPLC', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPL', 'PPLG'):   # populated places, not sections of cities
                continue
            alts = [a for a in c[3].split(',') if a and _latin(a)][:12]
            cities.append({'id': c[0], 'name': c[1], 'ascii': c[2], 'alts': alts, 'cc': c[8],
                           'pop': int(c[14] or 0), 'capital': c[7] == 'PPLC'})

    def q(qid, text, rows, category='Geography', family=None):
        return Question(id=qid, text=text, category=category, source_id=SID, generator='geonames.cities',
                        family=family, answers=build_answers(rows))

    def row(c):
        aliases = [c['ascii']] + [a for a in c['alts'] if a != c['name']]
        return (c['name'], popularity_weight(c['pop'] / 1000), aliases, f'geonames:{c["id"]}')

    out = []
    # Broad: every town over 5,000 people in big countries (hundreds to thousands each)
    for cc in CITY_COUNTRIES:
        name = 'the United Kingdom' if cc == 'GB' else ('the ' if cc in ('US', 'NL') else '') + countries.get(cc, {}).get('name', cc)
        rows = [row(c) for c in cities if c['cc'] == cc]
        out.append(q(f'gn-towns-{cc.lower()}', f'Name a town or city in {name}', rows, family='geonames.towns-in-country'))
    for code, cont in CONTINENTS.items():
        rows = [row(c) for c in cities if countries.get(c['cc'], {}).get('continent') == code and c['pop'] >= 20_000]
        out.append(q(f'gn-towns-{code.lower()}', f'Name a town or city in {cont} with over 20,000 people', rows,
                     family='geonames.towns-in-continent'))
    out.append(q('gn-world-100k', 'Name a city anywhere in the world with over 100,000 people', [row(c) for c in cities if c['pop'] >= 100_000]))
    return [fc, fco], out
