// Question bank helpers: a compact authoring format that expands into the
// structured records the engine and the database use.
//
// Answer string:  "Canonical=weight|alias|alias; Canonical2=weight; Canonical3"
//   weight = curated *estimate* of relative popularity (no unit). Omitted → tail weight.
// Options: { tail, reject:'a;b', pre:['vitamin'], suf:['penguin'], src, asOf }

import { answerKey, normalise } from './match.js';

export function parseAnswers(str, { tail = 0.5, pre = [], suf = [] } = {}) {
  const out = [];
  for (const raw of str.split(';')) {
    const part = raw.trim();
    if (!part) continue;
    const [head, ...aliases] = part.split('|').map(s => s.trim()).filter(Boolean);
    const m = head.match(/^(.*?)=([0-9.]+)$/);
    const c = (m ? m[1] : head).trim();
    const w = m ? Number(m[2]) : tail;
    const al = new Set(aliases);
    // Affix variants, e.g. "Emperor" ⇄ "Emperor penguin", "C" ⇄ "Vitamin C"
    for (const base of [c, ...aliases]) {
      for (const s of suf) {
        const re = new RegExp(`\\s+${s}$`, 'i');
        if (re.test(base)) al.add(base.replace(re, '')); else al.add(`${base} ${s}`);
      }
      for (const p of pre) {
        const re = new RegExp(`^${p}\\s+`, 'i');
        if (re.test(base)) al.add(base.replace(re, '')); else al.add(`${p} ${base}`);
      }
    }
    al.delete(c);
    out.push({ key: answerKey(c), c, w, al: [...al].filter(a => normalise(a) && normalise(a) !== normalise(c)) });
  }
  return out;
}

export function q(id, category, difficulty, text, answers, opts = {}) {
  return {
    id, category, difficulty, q: text,
    answers: parseAnswers(answers, opts),
    reject: opts.reject ? opts.reject.split(';').map(s => s.trim()).filter(Boolean) : [],
    source: opts.src || null,
    asOf: opts.asOf || null,
    lastVerified: opts.verified || null, // set by the admin once checked against the source
    popularity: 'estimated',             // curated estimate until real play data exists
    active: opts.active !== false,
    family: opts.family || null,         // question-structure family: at most one per daily round
  };
}

/** Estimated share of each answer from curated weights (0..1). */
export function seedShares(question) {
  const total = question.answers.reduce((s, a) => s + a.w, 0);
  return Object.fromEntries(question.answers.map(a => [a.key, a.w / total]));
}

/** Smoothed share: blend the curated estimate with observed counts. */
export function smoothedShare(seedShare, count, total, prior) {
  return (prior * seedShare + count) / (prior + total);
}
