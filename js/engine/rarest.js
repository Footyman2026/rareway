// The exclusive best answer: exactly one per question per day, chosen before the
// day opens and frozen with the popularity snapshot (mirrored by rw_rank_answers).
//   1. An admin-pinned answer (editorial choice), if it is still accepted.
//   2. Otherwise a RECOGNISABLE uncommon answer — not simply the most obscure one.
//      Only the `pool` most popular answers are eligible (default 150: big data
//      lists have long, unfamiliar tails). Within that pool, ranked rarest → most
//      common, the candidates sit between `lo` and `hi` of the way up (default
//      5%–15%): uncommon, but something a player could realistically think of. One candidate is
//      picked by md5(date|question|answer), so it rotates when a question comes
//      round again and yesterday's reveal doesn't give tomorrow's answer away.
//   {lo: 0, hi: 0, pool: 0} reproduces the old "least popular answer" rule.
import { md5 } from './md5.js';
import { tierFor, strokesForTier, minStrokes, assignBands, rankRarest } from './scoring.js';

export const DEFAULT_BEST = Object.freeze({ lo: 0.05, hi: 0.15, pool: 150 });

/** Rank window [first, last] (0 = rarest of all n answers) of best-answer candidates. */
export function bestWindow(n, best = DEFAULT_BEST) {
  const p = Math.min(n, best.pool > 0 ? best.pool : n), off = n - p;
  const first = Math.min(p - 1, Math.floor(best.lo * p + 1e-9));
  const last = Math.min(p - 1, Math.max(first, Math.ceil(best.hi * p - 1e-9) - 1));
  return [off + first, off + last];
}

export function designateRarest(question, shares, dateKey, pinned = null, best = DEFAULT_BEST) {
  const keys = question.answers.map(a => a.key);
  if (pinned && keys.includes(pinned)) return pinned;
  const ranked = rankRarest(keys, shares, question.id);
  const [first, last] = bestWindow(ranked.length, best);
  let pick = null, ph = null;
  for (let i = first; i <= last; i++) {
    const h = md5(`${dateKey}|${question.id}|${ranked[i]}`);
    if (ph == null || h < ph) { pick = ranked[i]; ph = h; }
  }
  return pick;
}

/**
 * Validation: on every par, exactly one distinct canonical answer (the designated
 * one) can make the minimum score. Returns a list of problems (empty = valid).
 */
export function validateExclusive(question, shares, designated, bands) {
  const problems = [];
  if (!question.answers.some(a => a.key === designated)) problems.push(`${question.id}: designated answer "${designated}" is not an accepted answer`);
  if (new Set(question.answers.map(a => a.key)).size !== question.answers.length) problems.push(`${question.id}: duplicate canonical answers`);
  const band = assignBands(question.answers.map(a => a.key), shares, designated, bands, question.id);
  for (const par of [3, 4, 5]) {
    const atMin = question.answers.filter(a => strokesForTier(par, tierFor(band[a.key], a.key === designated, par)) === minStrokes(par));
    if (atMin.length !== 1 || atMin[0].key !== designated) problems.push(`${question.id}: par ${par} has ${atMin.length} answers at the minimum score (${atMin.map(a => a.key).join(', ')})`);
  }
  return problems;
}
