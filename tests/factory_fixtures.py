"""Small synthetic files in each source's real format, for offline tests of the
Question Factory. They exercise the parsers, not the real data.

  python3 tests/factory_fixtures.py <cache_dir>
"""
import csv
import io
import json
import lzma
import sys
import tarfile
import zipfile
from pathlib import Path

N = 70   # answers per synthetic group (enough to pass the minimum-answer check)


def names(prefix, n=N):
    syll = ['ka', 'lo', 'mi', 'ra', 'ten', 'vo', 'su', 'pe', 'dar', 'nix', 'bel', 'cor']
    return [f'{prefix} ' + syll[i % 12].title() + syll[(i // 12) % 12] + syll[(i * 7) % 12] for i in range(n)]


def meta(path, url):
    path.with_suffix(path.suffix + '.meta.json').write_text(json.dumps({'url': url, 'fetched_at': '2026-11-30T00:00:00Z'}))


def tar_add(t, name, text):
    b = text.encode()
    ti = tarfile.TarInfo(name); ti.size = len(b); t.addfile(ti, io.BytesIO(b))


def wordnet(c):
    data, index, sense = [], [], []
    offs = {}
    roots = [('cheese', 'a solid food prepared from the pressed curd of milk'), ('tree', 'a tall perennial woody plant'),
             ('composer', 'someone who composes music as a profession')]
    nxt = 1000
    for lemma, gloss in roots:
        root = f'{nxt:08d}'; nxt += 1
        kids = []
        for i, nm in enumerate(names(lemma.title())):
            o = f'{nxt:08d}'; nxt += 1
            kids.append(o)
            word = nm.replace(' ', '_')
            data.append(f'{o} 05 n 02 {word} 0 {word.split("_")[1]} 0 001 @ {root} n 0000 | a kind of {lemma}')
            sense.append(f'{word.lower()}%1:13:00:: {o} 1 {i % 9 * (i % 4)}')
        rel = '~i' if lemma == 'composer' else '~'
        ptrs = ' '.join(f'{rel} {k} n 0000' for k in kids)
        data.append(f'{root} 05 n 01 {lemma} 0 {len(kids):03d} {ptrs} | {gloss}')
        index.append(f'{lemma} n 1 1 ~ 1 1 {root}')
    with tarfile.open(c / 'wn3.1.dict.tar.gz', 'w:gz') as t:
        tar_add(t, 'dict/data.noun', '  licence header\n' + '\n'.join(data) + '\n')
        tar_add(t, 'dict/index.noun', '  licence header\n' + '\n'.join(index) + '\n')
        tar_add(t, 'dict/index.sense', '\n'.join(sense) + '\n')
    meta(c / 'wn3.1.dict.tar.gz', 'wordnet')


def geonames(c):
    rows = []
    for i, nm in enumerate(names('Port', 90)):
        cc = 'GB' if i % 2 else 'FR'
        rows.append([str(5000 + i), nm, nm, f'{nm}ville,{nm}-sur-Mer', '0', '0', 'P', 'PPL', cc, '', '', '', '', '', str(60000 + i * i * 900), '', '', 'Europe/London', '2026-01-01'])
    buf = io.StringIO(); csv.writer(buf, delimiter='\t').writerows(rows)
    with zipfile.ZipFile(c / 'cities15000.zip', 'w') as z:
        z.writestr('cities15000.txt', buf.getvalue())
    (c / 'countryInfo.txt').write_text('# comment\nGB\tGBR\t826\tUK\tUnited Kingdom\tLondon\t1\t1\tEU\n' + 'FR\tFRA\t250\tFR\tFrance\tParis\t1\t1\tEU\n')
    meta(c / 'cities15000.zip', 'gn'); meta(c / 'countryInfo.txt', 'gn')


def naturalearth(c):
    def fc(props):
        return json.dumps({'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'properties': p, 'geometry': None} for p in props]})
    files = {
        'ne_10m_geography_regions_polys.geojson': [{'featurecla': 'Range/mtn', 'name': n, 'region': 'Asia', 'scalerank': i % 10} for i, n in enumerate(names('Mount'))],
        'ne_10m_geography_marine_polys.geojson': [{'featurecla': 'sea', 'name': n, 'scalerank': i % 8} for i, n in enumerate(names('Sea of'))],
        'ne_10m_geography_regions_elevation_points.geojson': [{'name': n, 'elevation': 5000 + i, 'scalerank': i % 9} for i, n in enumerate(names('Peak'))],
        'ne_10m_rivers_lake_centerlines.geojson': [{'name': n, 'scalerank': i % 10} for i, n in enumerate(names('Riv'))],
        'ne_10m_lakes.geojson': [{'name': n, 'scalerank': i % 10} for i, n in enumerate(names('Lago'))],
        'ne_10m_admin_0_countries.geojson': [{'NAME': n, 'SUBREGION': 'Western Asia', 'TYPE': 'Sovereign country', 'MIN_ZOOM': i % 6} for i, n in enumerate(names('Land'))],
    }
    for name, props in files.items():
        (c / name).write_text(fc(props)); meta(c / name, 'ne')


def musicbrainz(c):
    (c / 'musicbrainz-LATEST.txt').write_text('20261125-001001\n'); meta(c / 'musicbrainz-LATEST.txt', 'mb')
    lines = []
    for i, nm in enumerate(names('The', 120)):
        lines.append(json.dumps({'id': f'mb-{i}', 'name': nm, 'sort-name': nm, 'type': 'Group' if i % 3 else 'Person', 'country': 'GB',
                                 'life-span': {'begin': f'{1960 + (i % 5) * 10}-01-01'}, 'relations': [{}] * (4 + i % 30),
                                 'aliases': [{'name': nm + 's', 'locale': None}], 'tags': [{'name': 'ignored'}]}))
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode='w') as t:
        tar_add(t, 'mbdump/artist', '\n'.join(lines) + '\n')
    (c / 'musicbrainz-artist.tar.xz').write_bytes(lzma.compress(raw.getvalue())); meta(c / 'musicbrainz-artist.tar.xz', 'mb')


def taxonomy(c):
    def zipped(path, taxon_name, taxon_rows, vern_rows):
        with zipfile.ZipFile(path, 'w') as z:
            for nm, rows in ((taxon_name, taxon_rows), ('VernacularName.tsv', vern_rows)):
                buf = io.StringIO(); w = csv.writer(buf, delimiter='\t', quoting=csv.QUOTE_NONE, escapechar='\\'); w.writerows(rows)
                z.writestr(nm, buf.getvalue())
        meta(path, 'tax')
    t = [['taxonID', 'taxonomicStatus', 'taxonRank', 'canonicalName', 'scientificName', 'class', 'order', 'family', 'genus']]
    v = [['taxonID', 'vernacularName', 'language']]
    for i, nm in enumerate(names('Owl')):
        t.append([str(i), 'accepted', 'species', f'Strix sp{i}', f'Strix sp{i}', 'Aves', 'Strigiformes', 'Strigidae', 'Strix'])
        v += [[str(i), nm, 'en']] + [[str(i), nm, lang] for lang in ['de', 'fr', 'es', 'it', 'nl'][: i % 6]]
    zipped(c / 'gbif-backbone.zip', 'Taxon.tsv', t, v)
    t = [['col:ID', 'col:status', 'col:rank', 'col:scientificName', 'col:class', 'col:order', 'col:family', 'col:genus']]
    v = [['col:taxonID', 'col:name', 'col:language']]
    for i, nm in enumerate(names('Orchid')):
        t.append([f'c{i}', 'accepted', 'species', f'Orchis sp{i}', 'Liliopsida', 'Asparagales', 'Orchidaceae', 'Orchis'])
        v += [[f'c{i}', nm, 'eng']] + [[f'c{i}', nm, lang] for lang in ['deu', 'fra', 'spa'][: i % 4]]
    zipped(c / 'col-latest-coldp.zip', 'NameUsage.tsv', t, v)


def openfootball(c):
    with zipfile.ZipFile(c / 'openfootball-football.json.zip', 'w') as z:
        clubs = names('FC', 40)
        for y in range(2010, 2025):
            season = f'{y}-{str(y + 1)[2:]}'
            teams = clubs[(y - 2010):(y - 2010) + 20]
            z.writestr(f'football.json-master/{season}/en.1.json', json.dumps({'matches': [{'team1': teams[i], 'team2': teams[(i + 1) % 20]} for i in range(20)]}))
    meta(c / 'openfootball-football.json.zip', 'of')


def openlibrary(c):
    import gzip
    rl, works, authors = [], [], []
    for a in range(2):
        authors.append(f'/type/author\t/authors/OL{a}A\t1\t2026\t' + json.dumps({'name': f'Author Number{a}'}))
        for i, nm in enumerate(names(f'Tale{a}', 40)):
            k = f'/works/OL{a}{i}W'
            fmt = [{'author': {'key': f'/authors/OL{a}A'}}, {'author': f'/authors/OL{a}A'}, f'/authors/OL{a}A', {'key': f'/authors/OL{a}A'}][i % 4]
            works.append(f'/type/work\t{k}\t1\t2026\t' + json.dumps({'title': nm, 'authors': [fmt]}))
            rl += [f'{k}\t/books/x\tRead\t2026-01-01'] * (1 + i % 7)
        works.append('/type/work\t/works/BROKEN\t1\t2026\t{not json')
        rl.append('/works/BROKEN\t/books/x\tRead\t2026-01-01')
    for name, lines in (('ol-reading-log.txt.gz', rl), ('ol-works.txt.gz', works), ('ol-authors.txt.gz', authors)):
        with gzip.open(c / name, 'wt') as f:
            f.write('\n'.join(lines) + '\n')
        meta(c / name, 'ol')


def usda(c):
    foods = [['fdc_id', 'data_type', 'description', 'food_category_id', 'publication_date']]
    fn = [['id', 'fdc_id', 'nutrient_id', 'amount']]
    n = 0
    for i, nm in enumerate(names('Bean', 60)):
        for j in range(1 + i % 5):
            n += 1
            foods.append([str(n), 'sr_legacy_food', f'{nm}, raw, variant {j}', '1', '2019'])
            fn.append([str(n), str(n), '1003', str(20 + i % 15)])
    with zipfile.ZipFile(c / 'FoodData_Central_sr_legacy_food_csv_2018-04.zip', 'w') as z:
        for name, rows in (('food.csv', foods), ('food_nutrient.csv', fn), ('nutrient.csv', [['id', 'name', 'unit_name'], ['1003', 'Protein', 'G']])):
            buf = io.StringIO(); csv.writer(buf).writerows(rows); z.writestr(f'FoodData_Central_sr_legacy_food_csv_2018-04/{name}', buf.getvalue())
    meta(c / 'FoodData_Central_sr_legacy_food_csv_2018-04.zip', 'fdc')


if __name__ == '__main__':
    c = Path(sys.argv[1]); c.mkdir(parents=True, exist_ok=True)
    for f in (wordnet, geonames, naturalearth, musicbrainz, taxonomy, openfootball, openlibrary, usda):
        f(c)
    print('fixtures written to', c)
