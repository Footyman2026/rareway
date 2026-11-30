"""MusicBrainz JSON dump (core data only) → band and artist questions.

artist.tar.xz holds one JSON artist per line. Only CC0 core fields are read:
name, type, area, country, life-span, aliases and relationships. Tags, genres,
ratings and annotations (CC BY-NC-SA supplementary data) are ignored.
Popularity = number of external links and relationships (well-known artists
have many: Wikipedia, Discogs, official sites, members…).
"""
from __future__ import annotations

import json
import lzma
import tarfile

from ..core import Question, build_answers, fetch, popularity_weight

SID = 'musicbrainz'
BASE = 'https://data.metabrainz.org/pub/musicbrainz/data/json-dumps/'

COUNTRIES = {'GB': 'the United Kingdom', 'IE': 'Ireland', 'SE': 'Sweden', 'AU': 'Australia', 'CA': 'Canada',
             'DE': 'Germany', 'FR': 'France', 'JP': 'Japan', 'NO': 'Norway', 'NL': 'the Netherlands', 'IS': 'Iceland',
             'JM': 'Jamaica', 'NZ': 'New Zealand', 'BR': 'Brazil', 'KR': 'South Korea', 'IT': 'Italy'}
MIN_LINKS = 4          # keep artists with some footprint; MusicBrainz lists millions of tiny acts


def _latest():
    return fetch(BASE + 'LATEST', name='musicbrainz-LATEST.txt', max_age_days=7).path.read_text().strip()


def run():
    f = fetch(BASE + _latest() + '/artist.tar.xz', name='musicbrainz-artist.tar.xz')
    groups, solo, by_decade = {}, {}, {}
    with tarfile.open(f.path, 'r:xz') as t:
        for m in t:
            if not m.name.endswith('mbdump/artist'):
                continue
            for raw in t.extractfile(m):
                a = json.loads(raw)
                links = len(a.get('relations') or [])
                if links < MIN_LINKS or sum(ch.isalpha() for ch in a['name']) < 2:
                    continue
                cc = a.get('country') or ''
                row = (a['name'], popularity_weight(links ** 1.5),
                       [x['name'] for x in (a.get('aliases') or []) if x.get('locale') in (None, 'en') and x.get('name')][:6]
                       + ([a['sort-name']] if a.get('sort-name') and ',' not in a['sort-name'] else []),
                       f'mb:{a["id"]}')
                if a.get('type') == 'Group':
                    groups.setdefault(cc, []).append(row)
                    begin = ((a.get('life-span') or {}).get('begin') or '')[:4]
                    if begin.isdigit():
                        by_decade.setdefault(int(begin) // 10 * 10, []).append(row)
                elif a.get('type') == 'Person':
                    solo.setdefault(cc, []).append(row)
    out = []
    for cc, name in COUNTRIES.items():
        out.append(Question(id=f'mb-bands-{cc.lower()}', text=f'Name a band or musical group from {name}', category='Music',
                            source_id=SID, generator='musicbrainz.groups-by-country', family='musicbrainz.groups-by-country',
                            answers=build_answers(groups.get(cc, []))))
    for cc in ('GB', 'US', 'IE', 'AU', 'CA', 'SE', 'JM'):
        name = COUNTRIES.get(cc, 'the United States')
        out.append(Question(id=f'mb-solo-{cc.lower()}', text=f'Name a solo singer or musician from {name}', category='Music',
                            source_id=SID, generator='musicbrainz.solo-by-country', family='musicbrainz.solo-by-country',
                            answers=build_answers(solo.get(cc, []))))
    everyone_groups = [r for rows in groups.values() for r in rows]
    everyone_solo = [r for rows in solo.values() for r in rows]
    out.append(Question(id='mb-bands-any', text='Name a band or musical group (any country, any era)', category='Music', source_id=SID,
                        generator='musicbrainz.groups', family='musicbrainz.groups', answers=build_answers(everyone_groups)))
    out.append(Question(id='mb-solo-any', text='Name a solo singer or solo musician (any country, any era)', category='Music', source_id=SID,
                        generator='musicbrainz.solo', family='musicbrainz.solo', answers=build_answers(everyone_solo)))
    for dec in (1960, 1970, 1980, 1990, 2000):
        out.append(Question(id=f'mb-bands-formed-{dec}s', text=f'Name a band or musical group formed in the {dec}s', category='Music',
                            source_id=SID, generator='musicbrainz.groups-by-decade', family='musicbrainz.groups-by-decade',
                            answers=build_answers(by_decade.get(dec, []))))
    return [f], out
