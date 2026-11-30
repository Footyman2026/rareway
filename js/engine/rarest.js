// The exclusive rarest answer: exactly one per question per day.
// Chosen before the day opens and frozen with the popularity snapshot.
//   1. An admin-pinned answer, if it is still valid.
//   2. Otherwise the least popular answer; ties are broken by a hash of
//      (date, question, answer) so it rotates when a question comes round again
//      and yesterday's reveal doesn't give tomorrow's answer away.
import { hash32 } from './daily.js';
import { tierFor, strokesForTier, minStrokes, assignBands } from './scoring.js';

export function designateRarest(question, shares, dateKey, pinned = null) {
  const keys = question.answers.map(a => a.key);
  if (pinned && keys.includes(pinned)) return pinned;
  const min = Math.min(...keys.map(k => shares[k]));
  const tied = keys.filter(k => shares[k] <= min + 1e-12);
  return tied.reduce((best, k) => (hash32(`${dateKey}|${question.id}|${k}`) < hash32(`${dateKey}|${question.id}|${best}`) ? k : best), tied[0]);
}

/**
 * Validation: on every par, exactly one distinct answer (the designated one) can
 * make the minimum score. Returns a list of problems (empty = valid).
 */
export function validateExclusive(question, shares, designated, bands) {
  const problems = [];
  if (!question.answers.some(a => a.key === designated)) problems.push(`${question.id}: designated answer "${designated}" is not an accepted answer`);
  const band = assignBands(question.answers.map(a => a.key), shares, designated, bands);
  for (const par of [3, 4, 5]) {
    const atMin = question.answers.filter(a => strokesForTier(par, tierFor(band[a.key], a.key === designated, par)) === minStrokes(par));
    if (atMin.length !== 1 || atMin[0].key !== designated) problems.push(`${question.id}: par ${par} has ${atMin.length} answers at the minimum score (${atMin.map(a => a.key).join(', ')})`);
  }
  return problems;
}
