"""GBIF Backbone Taxonomy and Catalogue of Life → "Name a species of …" questions.

Both are Darwin-Core-style checklists with a Taxon table and English vernacular
names. Answers are the English common names of accepted species below a
curated group; the scientific name is accepted as an alias. Popularity = how
many languages give the species a common name (familiar animals and plants
have names in dozens of languages).

GBIF supplies the animal questions and COL the plant and fungus questions, so
the two sources never produce the same question.
"""
from __future__ import annotations

import csv
import io
import sys
import zipfile
from collections import defaultdict

from ..core import Question, build_answers, fetch, popularity_weight, slug

csv.field_size_limit(sys.maxsize)

# (scientific group name, rank, question text, category)
GBIF_GROUPS = [
    ('Aves', 'class', 'Name a species of bird (common name)', 'Nature'),
    ('Mammalia', 'class', 'Name a species of mammal (common name)', 'Nature'),
    ('Actinopterygii', 'class', 'Name a species of fish (common name)', 'Nature'),
    ('Insecta', 'class', 'Name a species of insect (common name)', 'Nature'),
    ('Reptilia|Squamata|Testudines|Crocodylia', 'class', 'Name a species of reptile (common name)', 'Nature'),
    ('Amphibia', 'class', 'Name a species of amphibian (common name)', 'Nature'),
    ('Carcharhiniformes|Lamniformes|Orectolobiformes|Squaliformes|Hexanchiformes|Heterodontiformes|Squatiniformes|Pristiophoriformes',
     'order', 'Name a species of shark (common name)', 'Nature'),
    ('Strigiformes', 'order', 'Name a species of owl (common name)', 'Nature'),
    ('Accipitriformes|Falconiformes', 'order', 'Name a species of hawk, eagle, falcon or other bird of prey (common name)', 'Nature'),
    ('Chiroptera', 'order', 'Name a species of bat (common name)', 'Nature'),
    ('Cetacea', 'order', 'Name a species of whale, dolphin or porpoise (common name)', 'Nature'),
    ('Anura', 'order', 'Name a species of frog or toad (common name)', 'Nature'),
    ('Testudines', 'order', 'Name a species of turtle or tortoise (common name)', 'Nature'),
    ('Felidae', 'family', 'Name a species of wild cat (common name)', 'Nature'),
    ('Canidae', 'family', 'Name a wild species of the dog family (common name)', 'Nature'),
    ('Psittaciformes', 'order', 'Name a species of parrot (common name)', 'Nature'),
    ('Primates', 'order', 'Name a species of monkey, ape or other primate (common name)', 'Nature'),
    ('Lepidoptera', 'order', 'Name a species of butterfly or moth (common name)', 'Nature'),
    ('Salmonidae', 'family', 'Name a species of salmon, trout or char (common name)', 'Nature'),
    ('Anatidae', 'family', 'Name a species of duck, goose or swan (common name)', 'Nature'),
]
COL_GROUPS = [
    ('Magnoliopsida|Liliopsida', 'class', 'Name a flowering plant (common name)', 'Nature'),
    ('Asteraceae', 'family', 'Name a plant in the daisy family (common name)', 'Nature'),
    ('Fabaceae', 'family', 'Name a plant in the pea or bean family (common name)', 'Nature'),
    ('Agaricomycetes', 'class', 'Name a mushroom, toadstool or bracket fungus (common name)', 'Nature'),
    ('Orchidaceae', 'family', 'Name a species of orchid (common name)', 'Nature'),
    ('Cactaceae', 'family', 'Name a species of cactus (common name)', 'Nature'),
    ('Rosaceae', 'family', 'Name a plant in the rose family (common name)', 'Nature'),
    ('Quercus', 'genus', 'Name a species of oak (common name)', 'Nature'),
    ('Pinaceae', 'family', 'Name a conifer in the pine family (common name)', 'Nature'),
    ('Lamiaceae', 'family', 'Name a plant in the mint family (common name)', 'Nature'),
    ('Poaceae', 'family', 'Name a species of grass (common name)', 'Nature'),
    ('Agaricales|Boletales|Russulales|Cantharellales', 'order', 'Name a species of mushroom or toadstool (common name)', 'Nature'),
]
RANK_COLS = {'order': ('order', 'col:order'), 'family': ('family', 'col:family'), 'genus': ('genus', 'col:genus')}


def _reader(z, name):
    member = next(n for n in z.namelist() if n.lower().endswith(name.lower()))
    return csv.DictReader(io.TextIOWrapper(z.open(member), encoding='utf-8', errors='replace'), delimiter='\t', quoting=csv.QUOTE_NONE)


def _collect(z, groups, taxon_file, vern_file, f):
    """f: field names → (id, accepted?, rank, scientific name, ancestors(row) → set of names)."""
    wanted = {name: i for i, (names, *_rest) in enumerate(groups) for name in names.split('|')}
    member_of = {}
    for r in _reader(z, taxon_file):
        if not f['accepted'](r) or f['rank'](r) != 'species':
            continue
        hit = next((wanted[a] for a in f['ancestors'](r) if a in wanted), None)
        if hit is not None:
            member_of[f['id'](r)] = (hit, f['name'](r))
    names = defaultdict(lambda: {'en': [], 'langs': set()})
    for r in _reader(z, vern_file):
        tid = f['vid'](r)
        if tid in member_of:
            lang = (f['lang'](r) or '').lower()[:2]
            names[tid]['langs'].add(lang)
            if lang == 'en' and f['vname'](r):
                names[tid]['en'].append(f['vname'](r).strip())
    rows = defaultdict(list)
    for tid, (g, sci) in member_of.items():
        n = names.get(tid)
        if not n or not n['en']:
            continue
        en = sorted(set(n['en']), key=lambda s: (n['en'].count(s) * -1, len(s)))
        rows[g].append((en[0], popularity_weight(len(n['langs']) ** 2), en[1:] + [sci], f'taxon:{tid}'))
    return rows


def _questions(sid, groups, rows, prefix):
    return [Question(id=f'{prefix}-{slug(names.split("|")[0])}', text=text, category=cat, source_id=sid,
                     generator=f'{sid}.species-in-group', family=f'{sid}.species-in-group.{slug(names.split("|")[0])}',
                     answers=build_answers(rows.get(i, [])))
            for i, (names, rank, text, cat) in enumerate(groups)]


def run_gbif():
    f = fetch('https://hosted-datasets.gbif.org/datasets/backbone/current/backbone.zip', name='gbif-backbone.zip', max_age_days=90)
    z = zipfile.ZipFile(f.path)
    fields = {
        'id': lambda r: r['taxonID'], 'accepted': lambda r: r.get('taxonomicStatus') == 'accepted',
        'rank': lambda r: (r.get('taxonRank') or '').lower(), 'name': lambda r: r.get('canonicalName') or r.get('scientificName'),
        'ancestors': lambda r: {r.get('order'), r.get('family'), r.get('genus'), r.get('class')},
        'vid': lambda r: r['taxonID'], 'lang': lambda r: r.get('language'), 'vname': lambda r: r.get('vernacularName'),
    }
    rows = _collect(z, GBIF_GROUPS, 'Taxon.tsv', 'VernacularName.tsv', fields)
    return [f], _questions('gbif', GBIF_GROUPS, rows, 'gbif')


def run_col():
    f = fetch('https://download.checklistbank.org/col/latest_coldp.zip', name='col-latest-coldp.zip', max_age_days=90)
    z = zipfile.ZipFile(f.path)
    # ColDP: NameUsage.tsv carries classification columns; VernacularName.tsv links by col:taxonID.
    taxon_file = next((n for n in ('NameUsage.tsv', 'Taxon.tsv') if any(x.endswith(n) for x in z.namelist())), 'NameUsage.tsv')
    g = lambda r, *ks: next((r[k] for k in ks if r.get(k)), None)
    fields = {
        'id': lambda r: g(r, 'col:ID', 'col:taxonID'), 'accepted': lambda r: (g(r, 'col:status') or '') in ('accepted', 'provisionally accepted'),
        'rank': lambda r: (g(r, 'col:rank') or '').lower(),
        'name': lambda r: g(r, 'col:scientificName'),
        'ancestors': lambda r: {g(r, 'col:order'), g(r, 'col:family'), g(r, 'col:genus'), g(r, 'col:class')},
        'vid': lambda r: g(r, 'col:taxonID'), 'lang': lambda r: g(r, 'col:language'), 'vname': lambda r: g(r, 'col:name'),
    }
    rows = _collect(z, COL_GROUPS, taxon_file, 'VernacularName.tsv', fields)
    return [f], _questions('col', COL_GROUPS, rows, 'col')
