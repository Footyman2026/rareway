"""WordNet 3.1 → "Name a kind of …" and "Name a famous …" questions.

Answers are every hyponym (or named instance) below a curated root synset, with
all synonyms as aliases. Popularity comes from WordNet's sense-tagged corpus
counts (index.sense), which measure how often each word sense actually occurs
in text — a genuine frequency signal, not a guess.
"""
from __future__ import annotations

import tarfile
from collections import defaultdict

from ..core import CACHE, Question, build_answers, fetch, popularity_weight, slug, tidy

SID = 'wordnet'
URL = 'https://wordnetcode.princeton.edu/wn3.1.dict.tar.gz'

# (lemma, sense, gloss must contain, relation, question text, category)
#   relation: 'hypo' = kinds of X (transitive), 'inst' = named instances of X (and of its kinds)
ROOTS = [
    ('animal', 1, 'organism', 'hypo', 'Name a kind of animal (any level: “mammal”, “beagle”, “barn owl” all count)', 'Nature'),
    ('plant', 2, 'organism', 'hypo', 'Name a kind of plant', 'Nature'),
    ('dish', 2, 'food', 'hypo', 'Name a dish or prepared food', 'Food & Drink'),
    ('food', 2, 'solid', 'hypo', 'Name a food (any kind)', 'Food & Drink'),
    ('device', 1, 'instrumentality', 'hypo', 'Name a device, machine or gadget', 'Technology'),
    ('container', 1, 'contain', 'hypo', 'Name a kind of container', 'General Culture'),
    ('worker', 1, 'person', 'hypo', 'Name a job, trade or occupation', 'General Culture'),
    ('writer', 1, 'writ', 'inst', 'Name a famous writer', 'Literature'),
    ('city', 1, 'urban', 'inst', 'Name a city (named in WordNet)', 'Geography'),
    ('cheese', 1, 'milk', 'hypo', 'Name a type of cheese', 'Food & Drink'),
    ('bread', 1, 'flour', 'hypo', 'Name a type of bread', 'Food & Drink'),
    ('sauce', 1, 'liquid', 'hypo', 'Name a sauce', 'Food & Drink'),
    ('herb', 2, 'aromatic', 'hypo', 'Name a culinary herb', 'Food & Drink'),
    ('mixed_drink', 1, 'drink', 'hypo', 'Name a cocktail or mixed drink', 'Food & Drink'),
    ('dessert', 1, 'sweet', 'hypo', 'Name a dessert', 'Food & Drink'),
    ('wine', 1, 'grape', 'hypo', 'Name a type or style of wine', 'Food & Drink'),
    ('tree', 1, 'woody', 'hypo', 'Name a kind of tree', 'Nature'),
    ('snake', 1, 'reptile', 'hypo', 'Name a kind of snake', 'Nature'),
    ('bird_of_prey', 1, 'bird', 'hypo', 'Name a bird of prey', 'Nature'),
    ('mushroom', 3, 'fungus', 'hypo', 'Name a kind of mushroom or toadstool', 'Nature'),
    ('shark', 1, 'fish', 'hypo', 'Name a kind of shark', 'Nature'),
    ('mineral', 1, 'solid', 'hypo', 'Name a mineral', 'Science'),
    ('gem', 2, 'stone', 'hypo', 'Name a gemstone', 'Science'),
    ('alloy', 1, 'metal', 'hypo', 'Name a metal alloy', 'Science'),
    ('constellation', 1, 'star', 'inst', 'Name a constellation', 'Science'),
    ('disease', 1, 'impairment', 'hypo', 'Name a disease or medical condition', 'Science'),
    ('musical_instrument', 1, 'sound', 'hypo', 'Name a musical instrument (any culture or era)', 'Music'),
    ('composer', 1, 'music', 'inst', 'Name a classical or film composer', 'Music'),
    ('dance', 2, 'danc', 'hypo', 'Name a dance or dance style', 'Music'),
    ('painter', 1, 'paint', 'inst', 'Name a famous painter', 'Art'),
    ('sculptor', 1, 'sculpt', 'inst', 'Name a famous sculptor', 'Art'),
    ('poet', 1, 'poem', 'inst', 'Name a famous poet', 'Literature'),
    ('dramatist', 1, 'play', 'inst', 'Name a playwright', 'Literature'),
    ('novelist', 1, 'novel', 'inst', 'Name a novelist', 'Literature'),
    ('philosopher', 1, 'philosoph', 'inst', 'Name a philosopher', 'History'),
    ('explorer', 1, 'explor', 'inst', 'Name a famous explorer', 'History'),
    ('inventor', 1, 'invent', 'inst', 'Name a famous inventor', 'History'),
    ('general', 1, 'officer', 'inst', 'Name a famous general or military commander', 'History'),
    ('river', 1, 'stream', 'inst', 'Name a river anywhere in the world', 'Geography'),
    ('island', 1, 'land', 'inst', 'Name an island', 'Geography'),
    ('mountain', 1, 'land', 'inst', 'Name a named mountain or peak', 'Geography'),
    ('lake', 1, 'water', 'inst', 'Name a lake', 'Geography'),
    ('board_game', 1, 'board', 'hypo', 'Name a board game', 'General Culture'),
    ('card_game', 1, 'card', 'hypo', 'Name a card game', 'General Culture'),
    ('hat', 1, 'head', 'hypo', 'Name a type of hat or headwear', 'General Culture'),
    ('fabric', 1, 'cloth', 'hypo', 'Name a fabric or textile', 'General Culture'),
    ('knot', 1, 'tie', 'hypo', 'Name a kind of knot', 'General Culture'),
    ('boat', 1, 'vessel', 'hypo', 'Name a type of boat or ship', 'Technology'),
    ('aircraft', 1, 'fly', 'hypo', 'Name a type of aircraft', 'Technology'),
    ('hand_tool', 1, 'hand', 'hypo', 'Name a hand tool', 'Technology'),
    ('ball_game', 1, 'ball', 'hypo', 'Name a ball game or sport played with a ball', 'Sport'),
    # Context lists (Ethan, 30 Nov): "a device you'd find in…" reads better than one huge
    # "device, machine or gadget" list whose top answers were anode and bullet.
    ('home_appliance', 1, 'home', 'hypo', 'Name a household appliance', 'Technology'),
    ('kitchen_utensil', 1, 'food', 'hypo', 'Name something you would find in a kitchen drawer or cupboard (a kitchen utensil)', 'Food & Drink'),
    ('vehicle', 1, 'transport', 'hypo', 'Name a vehicle (anything that carries people or goods)', 'Technology'),
    ('garment', 1, 'cloth', 'hypo', 'Name an item of clothing', 'General Culture'),
    ('furniture', 1, 'room', 'hypo', 'Name a piece of furniture', 'General Culture'),
    ('toy', 1, 'play', 'hypo', 'Name a toy', 'General Culture'),
    ('medical_instrument', 1, 'medic', 'hypo', 'Name something a doctor or nurse would use (a medical instrument)', 'Science'),
]

# Focused context lists may run with 100+ answers instead of 300 (agreed with Ethan, 30 Nov).
CONTEXT = {'home_appliance', 'kitchen_utensil', 'vehicle', 'garment', 'furniture', 'toy', 'medical_instrument', 'hand_tool'}


def _parse(dict_dir):
    """Read data.noun, index.noun and index.sense from the tarball (no extraction)."""
    path = fetch(URL)
    syn, index, counts = {}, {}, defaultdict(int)
    with tarfile.open(path.path) as t:
        member = lambda name: next(m for m in t.getmembers() if m.name.endswith('/' + name))
        for raw in t.extractfile(member('data.noun')):
            line = raw.decode('utf-8', 'replace')
            if line.startswith('  '):
                continue
            head, _, gloss = line.partition(' | ')
            f = head.split()
            off, wcnt = f[0], int(f[3], 16)
            words = [f[4 + 2 * i] for i in range(wcnt)]
            p = 4 + 2 * wcnt
            pcnt = int(f[p])
            ptrs = [(f[p + 1 + 4 * i], f[p + 2 + 4 * i], f[p + 3 + 4 * i]) for i in range(pcnt)]
            syn[off] = {'words': words, 'gloss': gloss.strip(),
                        'hypo': [o for s, o, pos in ptrs if s == '~' and pos == 'n'],
                        'inst': [o for s, o, pos in ptrs if s == '~i' and pos == 'n']}
        for raw in t.extractfile(member('index.noun')):
            line = raw.decode('utf-8', 'replace')
            if line.startswith('  '):
                continue
            f = line.split()
            lemma, ncount, pcnt = f[0], int(f[2]), int(f[3])
            index[lemma] = f[6 + pcnt:6 + pcnt + ncount]
        for raw in t.extractfile(member('index.sense')):
            f = raw.decode('utf-8', 'replace').split()
            if '%1:' in f[0]:                                 # nouns
                counts[(f[0].split('%')[0], f[1])] += int(f[3])
    return path, syn, index, counts


def run():
    path, syn, index, counts = _parse(CACHE)
    questions = []
    for lemma, sense, expect, rel, text, category in ROOTS:
        offs = index.get(lemma)
        if not offs or len(offs) < sense:
            print(f'  wordnet: {lemma}#{sense} not found — skipped')
            continue
        root = offs[sense - 1]
        if expect not in syn[root]['gloss'].lower():
            print(f'  wordnet: {lemma}#{sense} gloss "{syn[root]["gloss"][:60]}" lacks "{expect}" — skipped')
            continue
        # walk the hyponym tree; for 'inst' collect named instances of the root and of every kind below it
        seen, stack, members = {root}, [root], []
        while stack:
            o = stack.pop()
            for h in syn[o]['hypo']:
                if h not in seen:
                    seen.add(h); stack.append(h)
                    if rel == 'hypo':
                        members.append(h)
            if rel == 'inst':
                members.extend(i for i in syn[o]['inst'] if i not in seen)
                seen.update(syn[o]['inst'])
        rows = []
        for o in members:
            raw = syn[o]['words']
            per = {tidy(w.split('(')[0]): counts.get((w.split('(')[0].lower(), o), 0) for w in raw}
            # canonical = the name people actually use most (corpus count); ties → for people/places
            # the fuller name ("William Shakespeare", not "Bard of Avon"), otherwise WordNet's order
            order = {w: i for i, w in enumerate(per)}
            words = sorted(per, key=lambda w: (-per[w], -(len(w.split()) if rel == 'inst' and len(w.split()) <= 3 else 0), order[w]))
            if rel == 'inst' and per[words[0]] == 0:
                full = [w for w in per if 2 <= len(w.split()) <= 3 and not w.lower().startswith(('capital of', 'bard of'))]
                if full:
                    words.remove(full[0]); words.insert(0, full[0])
            freq = sum(per.values())
            rows.append((words[0], popularity_weight(freq * 20 + 1), words[1:], f'wn31:{o}'))
        answers = build_answers(rows)
        questions.append(Question(id=f'wn-{slug(lemma)}', text=text, category=category, source_id=SID,
                                  generator=f'wordnet.{rel}', family=f'wordnet.{slug(lemma)}', answers=answers,
                                  notes=f'WordNet 3.1 {rel} of {lemma}#{sense}: {syn[root]["gloss"][:120]}',
                                  min_answers=100 if lemma in CONTEXT else None))
    return [path], questions
