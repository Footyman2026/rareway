"""Open Library dumps → "Name a book by …" questions.

Three passes over the monthly dumps (streamed, never loaded whole):
1. reading-log: how many readers logged each work → popularity, and which
   authors are widely read;
2. works: titles and authors of the logged works;
3. authors: names of the chosen authors.
Titles are cleaned (subtitles become aliases) and de-duplicated, because Open
Library often has several work records for one book.
"""
from __future__ import annotations

import json
import re
from collections import Counter, defaultdict

from ..core import Question, build_answers, fetch, open_text, popularity_weight, slug

SID = 'openlibrary'
BASE = 'https://openlibrary.org/data/'
JUNK_TITLES = {'novels', 'works', 'poems', 'short stories', 'stories', 'plays', 'collected works', 'complete works', 'selected works',
               'psychology', 'organic chemistry', 'biology', 'chemistry', 'physics', 'mathematics', 'history', 'economics',
               'untitled', 'unknown', 'book', 'books', 'novel', 'poetry', 'essays', 'letters', 'writings', 'selections', 'anthology'}
JUNK_WORDS = re.compile(r'\b(collection|box set|boxed set|books? set|omnibus|volume|vol\.|tome|band|livre|series|trilogy set|\d+[- ]in[- ]1)\b', re.I)
JUNK_AUTHORS = {'various', 'anonymous', 'unknown', 'anon', 'collectif', 'various authors', 'not available (na)'}


def _good_title(t: str) -> bool:
    t = t.strip()
    return (3 <= len(t) <= 70 and t.lower() not in JUNK_TITLES and not JUNK_WORDS.search(t)
            and sum(c.isascii() for c in t) / len(t) > 0.85)

AUTHORS_WANTED = 40       # most-read authors with enough works for an open question
MIN_WORKS = 25


def _author_key(a):
    """Open Library writes a work's author several ways:
    {"author": {"key": "/authors/OL1A"}}, {"author": "/authors/OL1A"}, {"key": "/authors/OL1A"} or "/authors/OL1A"."""
    if isinstance(a, str):
        return a if a.startswith('/authors/') else None
    if isinstance(a, dict):
        inner = a.get('author', a)
        if isinstance(inner, str):
            return inner if inner.startswith('/authors/') else None
        if isinstance(inner, dict):
            k = inner.get('key')
            return k if isinstance(k, str) else None
    return None


def run():
    rl = fetch(BASE + 'ol_dump_reading-log_latest.txt.gz', name='ol-reading-log.txt.gz')
    works_f = fetch(BASE + 'ol_dump_works_latest.txt.gz', name='ol-works.txt.gz')
    authors_f = fetch(BASE + 'ol_dump_authors_latest.txt.gz', name='ol-authors.txt.gz')

    logs = Counter()
    with open_text(rl.path) as f:                             # work_key \t edition_key \t shelf \t date
        for line in f:
            k = line.split('\t', 1)[0]
            if k.startswith('/works/'):
                logs[k] += 1

    work_info, author_logs = {}, Counter()
    with open_text(works_f.path) as f:                         # type \t key \t revision \t modified \t json
        for line in f:
            parts = line.rstrip('\n').split('\t')
            if len(parts) < 5 or parts[1] not in logs:
                continue
            try:
                w = json.loads(parts[4])
            except ValueError:
                continue
            authors = [_author_key(a) for a in (w.get('authors') or [])]
            authors = [a for a in authors if a]
            if not authors or not w.get('title'):
                continue
            if not isinstance(w.get('title'), str):
                continue
            work_info[parts[1]] = (w['title'], w.get('subtitle') if isinstance(w.get('subtitle'), str) else None, authors[0])
            author_logs[authors[0]] += logs[parts[1]]

    per_author = defaultdict(list)
    for key, (title, subtitle, author) in work_info.items():
        per_author[author].append((title, subtitle, logs[key], key))
    top_authors = [a for a, _ in author_logs.most_common(6000)]
    chosen = [a for a, _ in author_logs.most_common(400) if len({t.lower() for t, *_ in per_author[a]}) >= MIN_WORKS][:AUTHORS_WANTED]

    names = {}
    with open_text(authors_f.path) as f:
        wanted = set(chosen) | set(top_authors)
        for line in f:
            parts = line.rstrip('\n').split('\t')
            if len(parts) >= 5 and parts[1] in wanted:
                try:
                    names[parts[1]] = json.loads(parts[4]).get('name')
                except ValueError:
                    pass

    out = []
    for a in chosen:
        if not names.get(a):
            continue
        rows = []
        for title, subtitle, n, key in per_author[a]:
            if not _good_title(title):
                continue
            clean = re.sub(r'\s*[\(\[].*?[\)\]]\s*', ' ', title).strip()
            aliases = [f'{clean}: {subtitle}'] if subtitle else []
            if ':' in clean:
                head = clean.split(':')[0].strip()
                aliases.append(clean)
                clean = head
            rows.append((clean, popularity_weight(n * 5), aliases, f'ol:{key}'))
        out.append(Question(id=f'ol-books-{slug(names[a])}', text=f'Name a book by {names[a]}', category='Literature', source_id=SID,
                            generator='openlibrary.books-by-author', family='openlibrary.books-by-author',
                            answers=build_answers(rows), notes=f'Open Library author {a}'))
    # Broad: any widely read book, and any widely read author
    rows = []
    for key, (title, subtitle, author) in work_info.items():
        if logs[key] >= 20 and _good_title(title):
            clean = re.sub(r'\s*[\(\[].*?[\)\]]\s*', ' ', title).split(':')[0].strip()
            rows.append((clean, popularity_weight(logs[key] * 5), [], f'ol:{key}'))
    out.append(Question(id='ol-any-book', text='Name a book (any genre, any era)', category='Literature', source_id=SID,
                        generator='openlibrary.books', family='openlibrary.books', answers=build_answers(rows)))
    rows = [(names[a], popularity_weight(author_logs[a]), [], f'ol:{a}') for a in top_authors
            if names.get(a) and names[a].strip().lower() not in JUNK_AUTHORS and _good_title(names[a])]
    out.append(Question(id='ol-any-author', text='Name an author of books (any genre, any era)', category='Literature', source_id=SID,
                        generator='openlibrary.authors', family='openlibrary.authors', answers=build_answers(rows)))
    return [rl, works_f, authors_f], out
