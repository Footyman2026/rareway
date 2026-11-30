// Answer normalisation and matching.
// The same rules are implemented in SQL (supabase/functions.sql → rw_normalise /
// rw_match_answer) so the server and the prototype agree. Shared test vectors in
// tests/vectors.json are run against both.

/** Lower-case, strip accents, & → and, drop apostrophes, punctuation → space,
 *  drop a leading article, then remove spaces. */
export function normalise(input) {
  if (input == null) return '';
  let s = String(input).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  s = s.replace(/&/g, ' and ');
  s = s.replace(/['’‘`]/g, '');
  s = s.replace(/([0-9])[.,]([0-9])/g, '$1d$2'); // keep decimals distinct: 3.1 ≠ 31
  s = s.replace(/[^a-z0-9]+/g, ' ').trim();
  s = s.replace(/^(the|a|an) (?=\S)/, '');
  return stem(s.replace(/ /g, ''));
}

/** Light plural folding so "lentils" = "lentil", "cookies" = "cookie", "glasses" = "glass".
 *  Applied identically to answers and input (and in SQL), so it only has to be consistent. */
export function stem(s) {
  if (s.length < 4 || /[0-9]$/.test(s)) return s;
  if (s.endsWith('ies') && s.length > 4) return s.slice(0, -3) + 'y';
  if (s.endsWith('ie')) return s.slice(0, -2) + 'y';
  if (/(ch|sh|x|z|ss)es$/.test(s)) return s.slice(0, -2);
  if (s.endsWith('s') && !/(ss|us|is)$/.test(s)) return s.slice(0, -1);
  return s;
}

/** Stable key for a canonical answer (used as the database id). */
export function answerKey(canonical) {
  return String(canonical).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/['’‘`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Plain Levenshtein distance (matches Postgres fuzzystrmatch.levenshtein). */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array(b.length + 1);
  let cur = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[b.length];
}

/** Typos allowed, by the shorter of the two compact strings. */
export function tolerance(len) {
  if (len <= 4) return 0;
  if (len <= 7) return 1;
  return 2;
}

function fuzzyAllowed(input, variant) {
  if (/[0-9]/.test(input) || /[0-9]/.test(variant)) return 0; // numbers must be exact
  if (input[0] !== variant[0]) return 0;                       // first letter must match
  return tolerance(Math.min(input.length, variant.length));
}

/** Build the normalised lookup for a question once. */
export function buildIndex(question) {
  const variants = [];
  for (const a of question.answers) {
    const key = a.key || answerKey(a.c);
    for (const v of [a.c, ...(a.al || [])]) {
      const n = normalise(v);
      if (n) variants.push({ key, canonical: a.c, n, w: a.w ?? 1 });
    }
  }
  const reject = new Set((question.reject || []).map(normalise));
  return { variants, reject };
}

/**
 * "Did you mean…?" — for abbreviations and near misses (e.g. "Jan" → January).
 * Offers at most three candidates, most popular first, so it never fishes out rare answers.
 * Never scores by itself: the player must confirm a suggestion.
 */
export function suggest(n, index) {
  if (n.length < 3) return [];
  const found = new Map();
  for (const v of index.variants) {
    let hit = v.n.startsWith(n) && v.n.length > n.length;
    if (!hit && n.length >= 5 && n[0] === v.n[0] && !/[0-9]/.test(n + v.n)) {
      const tol = tolerance(Math.min(n.length, v.n.length)) + 1;
      hit = Math.abs(n.length - v.n.length) <= tol && levenshtein(n, v.n) <= tol;
    }
    if (hit && (!found.has(v.key) || found.get(v.key).w < v.w)) found.set(v.key, { key: v.key, canonical: v.canonical, w: v.w });
  }
  return [...found.values()].sort((a, b) => b.w - a.w || a.canonical.localeCompare(b.canonical)).slice(0, 3).map(({ key, canonical }) => ({ key, canonical }));
}

/**
 * Match free text against a question's valid answers.
 * @returns {{status:'empty'}|{status:'incorrect'}|{status:'ambiguous', options:string[]}|
 *           {status:'suggest', options:{key,canonical}[]}|{status:'correct', key:string, canonical:string, distance:number}}
 */
export function matchAnswer(input, question, index = buildIndex(question)) {
  const n = normalise(input);
  if (!n) return { status: 'empty' };
  if (index.reject.has(n)) return { status: 'incorrect' };

  // 1. exact match on canonical or alias
  const exact = new Map();
  for (const v of index.variants) if (v.n === n) exact.set(v.key, v.canonical);
  if (exact.size === 1) {
    const [[key, canonical]] = exact;
    return { status: 'correct', key, canonical, distance: 0 };
  }
  if (exact.size > 1) return { status: 'ambiguous', options: [...exact.values()] };

  // 2. fuzzy match within tolerance; best distance per answer key
  const best = new Map();
  for (const v of index.variants) {
    const tol = fuzzyAllowed(n, v.n);
    if (!tol || Math.abs(n.length - v.n.length) > tol) continue;
    const d = levenshtein(n, v.n);
    if (d <= tol) {
      const cur = best.get(v.key);
      if (!cur || d < cur.d) best.set(v.key, { d, canonical: v.canonical });
    }
  }
  if (best.size === 0) {
    const sug = suggest(n, index);
    return sug.length ? { status: 'suggest', options: sug } : { status: 'incorrect' };
  }
  const sorted = [...best.entries()].sort((x, y) => x[1].d - y[1].d);
  if (sorted.length > 1 && sorted[1][1].d === sorted[0][1].d) {
    return { status: 'ambiguous', options: sorted.filter(e => e[1].d === sorted[0][1].d).map(e => e[1].canonical) };
  }
  const [key, { d, canonical }] = sorted[0];
  return { status: 'correct', key, canonical, distance: d };
}
