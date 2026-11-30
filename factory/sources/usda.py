"""USDA FoodData Central (SR Legacy) → nutrition questions.

Food descriptions look like "Cheese, parmesan, hard" or "Beef, ground, 80% lean
meat / 20% fat, raw". They are reduced to a plain name a player would type
("Parmesan cheese", "Beef") and grouped; a food qualifies if any of its records
meets the nutrient threshold. Popularity = how many records the food has in the
database (common foods are listed in many preparations and cuts).
"""
from __future__ import annotations

import csv
from collections import defaultdict

from ..core import Question, build_answers, fetch, open_text, popularity_weight

SID = 'usda-fdc'
URL = 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip'

# (nutrient name in nutrient.csv, unit, threshold per 100 g, question)
THRESHOLDS = [
    ('Protein', 'G', 25, 'Name a food with at least 25 g of protein per 100 g'),
    ('Fiber, total dietary', 'G', 10, 'Name a food with at least 10 g of fibre per 100 g'),
    ('Vitamin C, total ascorbic acid', 'MG', 50, 'Name a food with at least 50 mg of vitamin C per 100 g'),
    ('Iron, Fe', 'MG', 5, 'Name a food with at least 5 mg of iron per 100 g'),
    ('Calcium, Ca', 'MG', 300, 'Name a food with at least 300 mg of calcium per 100 g'),
    ('Potassium, K', 'MG', 1000, 'Name a food with at least 1,000 mg of potassium per 100 g'),
]
# Leading words that name a group, not a food: "Nuts, almonds" → "Almonds"; "Cheese, brie" → "Brie cheese"
GROUP_HEADS = {'nuts': '', 'seeds': '', 'spices': '', 'beverages': '', 'cereals': '', 'cereals ready-to-eat': '',
               'snacks': '', 'candies': '', 'cheese': ' cheese', 'fish': '', 'mollusks': '', 'crustaceans': '',
               'beans': ' beans', 'peppers': ' pepper', 'squash': ' squash', 'lettuce': ' lettuce', 'game meat': '',
               'babyfood': None, 'fast foods': None, 'restaurant': None, 'school lunch': None, 'formulated bar': None}
SKIP_WORDS = ('babyfood', 'infant formula', 'fast food', 'restaurant', 'usda commodity', 'school lunch', 'brand', 'kraft', 'kellogg')


def simple_name(desc: str) -> str | None:
    parts = [p.strip() for p in desc.split(',') if p.strip()]
    if not parts or any(w in desc.lower() for w in SKIP_WORDS):
        return None
    head = parts[0].lower()
    if head in GROUP_HEADS:
        suffix = GROUP_HEADS[head]
        if suffix is None or len(parts) < 2:
            return None
        name = parts[1].strip()
        return (name[0].upper() + name[1:] + suffix) if suffix else name[0].upper() + name[1:]
    return parts[0][0].upper() + parts[0][1:]


def run():
    f = fetch(URL)
    names, records = {}, defaultdict(int)
    with open_text(f.path, 'food.csv') as fh:
        for r in csv.DictReader(fh):
            n = simple_name(r['description'])
            if n and len(n) <= 40:
                names[r['fdc_id']] = n
                records[n] += 1
    nutrient_ids = {}
    with open_text(f.path, 'nutrient.csv') as fh:
        for r in csv.DictReader(fh):
            nutrient_ids[(r['name'], r['unit_name'].upper())] = r['id']
    want = {nutrient_ids[(n, u)]: i for i, (n, u, *_r) in enumerate(THRESHOLDS) if (n, u) in nutrient_ids}
    qualifies = defaultdict(set)
    with open_text(f.path, 'food_nutrient.csv') as fh:
        for r in csv.DictReader(fh):
            i = want.get(r['nutrient_id'])
            if i is not None and r['fdc_id'] in names:
                try:
                    if float(r['amount']) >= THRESHOLDS[i][2]:
                        qualifies[i].add(names[r['fdc_id']])
                except ValueError:
                    pass
    out = []
    for i, (_n, _u, _t, text) in enumerate(THRESHOLDS):
        rows = [(n, popularity_weight(records[n] ** 2), [], 'fdc-sr-legacy') for n in qualifies.get(i, ())]
        out.append(Question(id=f'fdc-{i}', text=text, category='Food & Drink', source_id=SID,
                            generator='usda.nutrient-threshold', family='usda.nutrient-threshold', answers=build_answers(rows, combine='sum'),
                            notes='Per 100 g of the food as listed in SR Legacy (raw or as prepared); any preparation that meets the threshold counts.'))
    return [f], out
