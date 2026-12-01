// Authoring helpers for the Chainoodle question bank.
//
// cq(id, category, text, spec, opts)
//   spec: answers in up to three groups separated by "//":
//     group 1  weighted answers (give every common answer an explicit weight; default 3)
//     group 2  answers most players would recognise as right   (default weight 3)
//     group 3  valid but rarely thought of                     (default weight 0.5)
//   Each answer: "Canonical=weight|alias|alias", separated by ";".
//   Weights are the estimated % of casual players naming it in 30 s (see accessibility.js).
//
// derive(id, category, text, baseQuestion, { top, add, filter, recognisable })
//   Reuses a comprehensive existing list (e.g. Rareway's 377-animal list) for coverage, with
//   the top answers re-weighted onto the Chainoodle scale. Other base answers become
//   recognisable (3) if their old weight is at least `recognisable` × the base's top weight,
//   otherwise tail (0.5).
import { parseAnswers } from '../../js/engine/bank.js';
import { answerKey, normalise } from '../../js/engine/match.js';

const DEFAULTS = [3, 3, 0.5];

export function merge(lists) {
  let cur = lists.flat(), n;
  do { n = cur.length; cur = mergeOnce(cur); } while (cur.length < n);   // repeat until nothing more folds
  return cur;
}

function mergeOnce(list) {
  // One answer per thing: an answer whose name is another answer's name or alias ("Kitten"
  // when "Cat|Kitten" exists, "Aeroplane" when "Plane|Aeroplane" exists) is folded into it,
  // so it can't be counted twice. Aliases shared by two different things ("Pants") are left
  // for the bank test to flag.
  const out = [];
  const variants = (a) => new Set([a.c, ...a.al].map(normalise).filter(Boolean));
  for (const a of list) {
    const mine = variants(a), name = normalise(a.c);
    const hit = out.find(e => e.vs.has(name) || mine.has(normalise(e.c)));
    if (!hit) { out.push({ ...a, al: [...a.al], vs: mine }); continue; }
    if (a.w > hit.w) { hit.al.push(hit.c); hit.c = a.c; hit.key = a.key; hit.w = a.w; }
    for (const x of [a.c, ...a.al]) if (normalise(x) !== normalise(hit.c) && !hit.al.some(y => normalise(y) === normalise(x))) hit.al.push(x);
    for (const v of mine) hit.vs.add(v);
  }
  return out.map(({ vs, ...a }) => ({ ...a, al: a.al.filter(x => normalise(x) !== normalise(a.c)) }));
}

export function answersFrom(spec, opts = {}) {
  return merge(String(spec).split('//').map((g, i) => parseAnswers(g, { ...opts, tail: DEFAULTS[Math.min(i, 2)] })));
}

export function cq(id, category, text, spec, opts = {}) {
  return {
    id, category, q: text, answers: answersFrom(spec, opts),
    reject: opts.reject ? opts.reject.split(';').map(s => s.trim()).filter(Boolean) : [],
    source: opts.src || 'Chainoodle editorial list', asOf: null, lastVerified: null,
    popularity: 'estimated', active: true, family: opts.family || id, bank: 'chainoodle',
  };
}

export function derive(id, category, text, base, { top = '', add = '', filter = null, recognisable = 0.06, family, reject, src } = {}) {
  if (!base) throw new Error(`${id}: base question missing`);
  const max = Math.max(...base.answers.map(a => a.w));
  const reused = base.answers.filter(a => !filter || filter(a)).map(a => ({ ...a, al: [...a.al], w: a.w >= max * recognisable ? 3 : 0.5 }));
  const overrides = answersFrom(top);
  const byKey = new Map(reused.map(a => [normalise(a.c), a]));
  for (const o of overrides) {
    const hit = byKey.get(normalise(o.c)) || reused.find(a => a.al.some(x => normalise(x) === normalise(o.c)));
    if (hit) { hit.w = o.w; for (const x of o.al) if (!hit.al.includes(x)) hit.al.push(x); }
    else reused.push(o);
  }
  const q = cq(id, category, text, '', { family, reject, src: src || `Chainoodle list built on ${base.id}` });
  q.answers = merge([reused, answersFrom(add)]);
  q.derivedFrom = base.id;
  return q;
}

export const key = answerKey;
