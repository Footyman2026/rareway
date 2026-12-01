"""Chainoodle accessibility rules for Question Factory candidates.

Mirrors js/engine/accessibility.js (the browser, tests and audit use that copy). A factory
question may only reach Chainoodle if its wording passes these rules AND an editor has graded
how easy it is to recall five answers in 30 seconds (questions.cr_status / cr_difficulty).
Dataset weights (Wikipedia prominence, GBIF records, population) measure fame, not recall, so
the factory never sets a Chainoodle difficulty itself."""
from __future__ import annotations

import re

MAX_WORDS = 9
MAX_CHARS = 48

PROBLEMS = [
    (re.compile(r'\d'), 'contains a number or date'),
    (re.compile(r'[()\[\]]'), 'has a bracketed qualifier'),
    (re.compile(r'\b(before|after|since|until|between|up to|over|under|more than|fewer than|less than|at least|at most|including|excluding|except|not the)\b', re.I),
     'has a date limit, threshold or exception'),
    (re.compile(r'\b(species|genus|genera|taxon|phylum|dynasty|incarnation|sovereign|member state|member country|UN member|founding|discovered|population|'
                r'recurring|official|named|classic line-up|line-up|era|century|decade|metropolitan|administrative|province|territor(y|ies)|monarch|symbol|unit of|alphabet)\b', re.I),
     'uses specialist or technical framing'),
    (re.compile(r'\b(and|or)\b.*\b(and|or)\b', re.I), 'has more than one condition'),
]


def text_problems(text: str) -> list[str]:
    t = (text or '').strip()
    out = []
    words = len(t.split())
    if words > MAX_WORDS:
        out.append(f'too long ({words} words; max {MAX_WORDS})')
    if len(t) > MAX_CHARS:
        out.append(f'too long ({len(t)} characters; max {MAX_CHARS})')
    for rx, why in PROBLEMS:
        if rx.search(t):
            out.append(why)
    return out
