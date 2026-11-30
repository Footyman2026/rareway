"""Natural Earth → physical geography questions.

GeoJSON files with named features. Popularity = map prominence: Natural Earth's
scalerank / min_zoom say at which map scale a feature is first drawn, so the
features cartographers show first are the ones people know best.
"""
from __future__ import annotations

import json

from ..core import Question, build_answers, fetch, popularity_weight, slug

SID = 'naturalearth'
BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
FILES = {
    'countries': 'ne_10m_admin_0_countries.geojson',
    'regions': 'ne_10m_geography_regions_polys.geojson',
    'marine': 'ne_10m_geography_marine_polys.geojson',
    'peaks': 'ne_10m_geography_regions_elevation_points.geojson',
    'rivers': 'ne_10m_rivers_lake_centerlines.geojson',
    'lakes': 'ne_10m_lakes.geojson',
}


def _features(f):
    return [x['properties'] for x in json.loads(f.path.read_text(encoding='utf-8'))['features']]


def _prop(p, *names):
    for n in names:
        for k in (n, n.upper(), n.lower()):
            if p.get(k) not in (None, ''):
                return p[k]
    return None


def _prominence(p):
    rank = _prop(p, 'scalerank', 'min_zoom', 'labelrank')
    try:
        return 10 ** max(0.0, 6 - float(rank) / 2)                # rank 0 → 1e6, rank 10 → 10
    except (TypeError, ValueError):
        return 10


def run():
    fetched = {k: fetch(BASE + v) for k, v in FILES.items()}
    out = []

    def add(qid, text, feats, family, extra_alias=lambda p: [], min_answers=1):
        rows = []
        for p in feats:
            name = _prop(p, 'name_en', 'name')
            if not name:
                continue
            aliases = [a for a in {_prop(p, 'name'), _prop(p, 'name_alt'), *extra_alias(p)} if a and a != name]
            rows.append((name, popularity_weight(_prominence(p)), aliases, f'ne:{_prop(p, "ne_id") or slug(name)}'))
        if len(rows) >= min_answers:
            out.append(Question(id=qid, text=text, category='Geography', source_id=SID, generator=family,
                                family=family, answers=build_answers(rows)))

    regions = _features(fetched['regions'])
    by_class = lambda cls: [p for p in regions if str(_prop(p, 'featurecla') or '').lower() in cls]
    add('ne-mountain-ranges', 'Name a mountain range', by_class({'range/mtn'}), 'naturalearth.ranges')
    add('ne-deserts', 'Name a desert', by_class({'desert'}), 'naturalearth.deserts')
    add('ne-peninsulas', 'Name a peninsula', by_class({'peninsula'}), 'naturalearth.peninsulas')
    add('ne-plateaus-plains', 'Name a named plain, plateau or basin', by_class({'plain', 'plateau', 'basin', 'lowland'}), 'naturalearth.plains')
    for cont in ('Europe', 'Asia', 'Africa', 'North America', 'South America'):
        add(f'ne-ranges-{slug(cont)}', f'Name a mountain range in {cont}',
            [p for p in by_class({'range/mtn'}) if (_prop(p, 'region') or '') == cont], 'naturalearth.ranges-in-continent')

    marine = _features(fetched['marine'])
    m = lambda cls: [p for p in marine if str(_prop(p, 'featurecla') or '').lower() in cls]
    add('ne-seas', 'Name a sea (not an ocean)', m({'sea'}), 'naturalearth.seas')
    add('ne-straits', 'Name a strait or channel', m({'strait', 'channel'}), 'naturalearth.straits')
    add('ne-bays-gulfs', 'Name a named bay or gulf', m({'bay', 'gulf'}), 'naturalearth.bays')

    peaks = _features(fetched['peaks'])
    add('ne-peaks-5000', 'Name a mountain over 5,000 metres high',
        [p for p in peaks if (_prop(p, 'elevation') or 0) >= 5000], 'naturalearth.peaks')
    add('ne-rivers', 'Name a major river (any continent)', _features(fetched['rivers']), 'naturalearth.rivers',
        extra_alias=lambda p: [f'River {_prop(p, "name")}', f'{_prop(p, "name")} River'])
    add('ne-lakes', 'Name a large lake (any continent)', _features(fetched['lakes']), 'naturalearth.lakes',
        extra_alias=lambda p: [f'Lake {_prop(p, "name")}'])

    countries = _features(fetched['countries'])
    for sub in sorted({_prop(p, 'subregion') for p in countries if _prop(p, 'subregion')}):
        feats = [p for p in countries if _prop(p, 'subregion') == sub and _prop(p, 'type') in ('Sovereign country', 'Country', 'Sovereignty')]
        add(f'ne-countries-{slug(sub)}', f'Name a country in {sub} (UN geoscheme)', feats, 'naturalearth.countries-in-subregion',
            extra_alias=lambda p: [_prop(p, 'name_long'), _prop(p, 'formal_en'), _prop(p, 'admin')])
    return list(fetched.values()), out
