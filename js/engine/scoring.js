// Rareway scoring engine — pure functions, no DOM, no storage.
import { md5 } from './md5.js';
// Mirrored server-side in supabase/functions.sql. Covered by tests/engine.test.mjs.
//
// Revision 5 — final scoring system.
// One EXCLUSIVE BEST answer per question (chosen and frozen before the day opens —
// see engine/rarest.js) is the only answer that can make the minimum score:
//   par 3 → 1 (hole-in-one) · par 4 → 1 (hole-in-one) · par 5 → 2 (albatross).
//
// It is reserved first. Every other unique accepted answer is ranked rarest → most
// common and shared out BY ANSWER COUNT (aliases inherit their canonical answer and
// are never counted separately):
//   eagle   rarest 10%    par 4 → 2, par 5 → 3 (par 3: merged into birdie → 40% birdie)
//   birdie  next 30%      par − 1
//   par     next 40%      par
//   bogey   next 15%      par + 1
//   double  remaining 5%  par + 2
// Deterministic cumulative rounding: with m ranked answers, the answer at rank i
// (0 = rarest) belongs to the band whose cumulative edge contains (i + ½) / m.
// For 1,000 ranked answers that gives exactly 100 / 300 / 400 / 150 / 50.
// Ranking is by estimated popularity (familiarity data blended with real player
// submissions). Equal popularity is ordered by md5(question|answer) — stable and
// never alphabetical. No accepted answer before the clock runs out, or a skip →
// triple bogey (+3). Unrecognised answers are a free "practice swing".

export const TIERS = ['rarest', 'eagle', 'birdie', 'par', 'bogey', 'double'];
export const BANDS = ['eagle', 'birdie', 'par', 'bogey', 'double'];

export const minStrokes = (par) => Math.max(1, par - 3);

/** Answer keys ranked rarest → most common (popularity, then md5(qid|key)). */
export function rankRarest(keys, shares, qid = '') {
  const h = new Map(keys.map(k => [k, md5(`${qid}|${k}`)]));
  return [...keys].sort((a, b) => shares[a] - shares[b] || (h.get(a) < h.get(b) ? -1 : h.get(a) > h.get(b) ? 1 : 0));
}

/**
 * Band for every non-designated answer of a question, by answer count.
 * shares: {key: share} (ranking only); bands: {eagle, birdie, par, bogey[, double]} fractions.
 */
export function assignBands(keys, shares, designated, bands, qid = '') {
  const rest = rankRarest(keys.filter(k => k !== designated), shares, qid);
  const edges = []; let acc = 0;
  for (const b of ['eagle', 'birdie', 'par', 'bogey']) { acc += bands[b]; edges.push([b, acc]); }
  const out = {}, m = rest.length;
  rest.forEach((k, i) => {
    const mid = (i + 0.5) / m;
    out[k] = (edges.find(([, e]) => mid < e - 1e-12) || ['double'])[0];
  });
  if (designated != null) out[designated] = 'rarest';
  return out;
}

/** Answers per band for m ranked answers (preview helper). */
export function bandCounts(m, bands) {
  const fake = Array.from({ length: m }, (_, i) => `a${String(i).padStart(6, '0')}`);
  const shares = Object.fromEntries(fake.map((k, i) => [k, i]));
  const b = assignBands(fake, shares, null, bands);
  const out = { eagle: 0, birdie: 0, par: 0, bogey: 0, double: 0 };
  for (const k of fake) out[b[k]]++;
  return out;
}

export function validateBands(b) {
  const v = ['eagle', 'birdie', 'par', 'bogey'].map(k => b?.[k]);
  if (v.some(x => !(x >= 0))) return 'Every allocation must be zero or more';
  const sum = v.reduce((s, x) => s + x, 0);
  if (sum > 1 + 1e-9) return 'Eagle + birdie + par + bogey cannot exceed 100%';
  if (b.double != null && (!(b.double >= 0) || Math.abs(sum + b.double - 1) > 5e-4)) return 'The five allocations must add up to 100%';
  return null;
}

/** Tier for an accepted answer from its band. Only the designated answer can be 'rarest'. */
export function tierFor(band, isRarest, par) {
  if (isRarest || band === 'rarest') return 'rarest';
  if (!BANDS.includes(band)) throw new Error(`Unknown band ${band}`);
  if (band === 'eagle' && par === 3) return 'birdie'; // a par 3 eagle would equal the exclusive hole-in-one
  return band;
}

/** Strokes for a tier on a hole. Non-rarest answers can never reach the minimum. */
export function strokesForTier(par, tier) {
  const s = { rarest: minStrokes(par), eagle: par - 2, birdie: par - 1, par, bogey: par + 1, double: par + 2 }[tier];
  if (s == null) throw new Error(`Unknown tier ${tier}`);
  return tier === 'rarest' ? s : Math.max(minStrokes(par) + 1, s);
}

/** Display name for a hole score. Hole-in-one takes priority whatever the par. */
export function resultFor(par, strokes) {
  const rel = strokes - par;
  if (strokes === 1) return { code: 'hio', label: 'Hole-in-one', rel };
  const named = {
    '-3': ['albatross', 'Albatross'], '-2': ['eagle', 'Eagle'], '-1': ['birdie', 'Birdie'],
    '0': ['par', 'Par'], '1': ['bogey', 'Bogey'], '2': ['double', 'Double bogey'],
    '3': ['triple', 'Triple bogey'], '4': ['quad', 'Quadruple bogey'],
  }[String(rel)];
  if (named) return { code: named[0], label: named[1], rel };
  return { code: rel > 0 ? 'quad' : 'albatross', label: (rel > 0 ? '+' : '') + rel, rel };
}

export const RAREST_TITLE = 'The rarest answer!';

export function relLabel(rel) {
  if (rel === 0) return 'Level par';
  const n = Math.abs(rel);
  return `${n} ${rel < 0 ? 'under' : 'over'} par`;
}

export const fmtToPar = (rel) => (rel === 0 ? 'E' : rel > 0 ? `+${rel}` : `${rel}`);

/** Format a share for display. Never shows a precise figure the data can't support. */
export function fmtShare(share) {
  const p = share * 100;
  if (p < 0.1) return '<0.1%';
  if (p < 10) return `${p.toFixed(1)}%`;
  return `${Math.round(p)}%`;
}

// ───────────────────────────── Round state ─────────────────────────────

export function newRound({ date, number, courseId, holes, cfg, mode = 'daily' }) {
  return {
    v: 2, mode, date, number, courseId,
    holes: holes.map((h, i) => ({
      number: i + 1, par: h.par, questionId: h.questionId,
      status: 'pending',          // pending → answered → banked | done
      strokes: null, best: null, usedKeys: [], attempts: [], practice: 0,
    })),
    mulliganMinRel: cfg.mulliganMinRel ?? 0,
    attacksLeft: cfg.attacksPerRound, attacksUsed: 0, attacksImproved: 0,
    current: 0, finished: false, startedAt: Date.now(),
  };
}

const bestFrom = (o, tier) => ({ key: o.key, canonical: o.canonical, share: o.share, estimated: !!o.estimated, tier, rarest: tier === 'rarest' });
const tierOf = (o, par) => tierFor(o.band ?? (o.rarest ? 'rarest' : 'bogey'), !!o.rarest, par); // answers added after the freeze score a bogey

/**
 * Apply the result that ends the first phase of a hole.
 * outcome: {status:'correct', key, canonical, share, band, estimated, rarest} | {status:'timeout'} | {status:'skip'}
 * (Unrecognised answers never reach here: they are practice swings — see recordPractice.)
 */
export function applyInitial(round, holeIdx, outcome, cfg, meta = {}) {
  const hole = round.holes[holeIdx];
  if (hole.status !== 'pending') throw new Error('Hole already played');
  const rec = { type: 'initial', input: meta.input ?? '', ms: meta.ms ?? null, at: meta.at ?? Date.now() };

  if (outcome.status === 'correct') {
    const tier = tierOf(outcome, hole.par);
    hole.strokes = strokesForTier(hole.par, tier);
    hole.best = bestFrom(outcome, tier);
    hole.usedKeys.push(outcome.key);
    hole.status = canAttack(round, hole) ? 'answered' : 'banked';
    Object.assign(rec, { status: 'correct', key: outcome.key, canonical: outcome.canonical, share: outcome.share, tier, rarest: tier === 'rarest' });
  } else if (outcome.status === 'timeout') {
    hole.strokes = hole.par + cfg.timeoutRel;
    hole.status = 'done';
    rec.status = 'timeout';
  } else if (outcome.status === 'skip') {
    hole.strokes = hole.par + cfg.skipRel;
    hole.status = 'done';
    rec.status = 'skip';
  } else {
    throw new Error(`Unsupported outcome: ${outcome.status}`);
  }
  rec.strokesAfter = hole.strokes;
  hole.attempts.push(rec);
  return { hole, attempt: rec };
}

/** An unrecognised answer: counted for analytics only, no penalty. */
export function recordPractice(round, holeIdx) { round.holes[holeIdx].practice = (round.holes[holeIdx].practice || 0) + 1; }

/**
 * The mulligan: one per round, only after an accepted answer, and only on a hole
 * scored at par or worse (mulliganMinRel) — it rescues a bad hole, it can't turn
 * a birdie into an eagle.
 */
export function canAttack(round, hole) {
  return round.attacksLeft > 0 && hole.best != null && (hole.status === 'answered' || hole.status === 'pending')
    && hole.strokes > minStrokes(hole.par) && hole.strokes - hole.par >= (round.mulliganMinRel ?? 0);
}

/**
 * Take the mulligan with an ACCEPTED answer (unrecognised ones are practice swings).
 * Always consumes it: 'improved' (better score → replaces) or 'not-rarer' (+1).
 * Replaying the answer already played counts as not rarer.
 */
export function applyAttack(round, holeIdx, outcome, cfg, meta = {}) {
  const hole = round.holes[holeIdx];
  if (hole.status !== 'answered' || !canAttack(round, hole)) throw new Error('Attack not available on this hole');
  if (outcome.status !== 'correct') throw new Error('Only accepted answers can be played as an attack');
  const dup = hole.usedKeys.includes(outcome.key);
  round.attacksLeft -= 1;
  round.attacksUsed += 1;
  const before = hole.strokes;
  const tier = tierOf(outcome, hole.par);
  const rec = { type: 'attack', input: meta.input ?? '', ms: meta.ms ?? null, at: meta.at ?? Date.now(), strokesBefore: before,
    status: 'correct', key: outcome.key, canonical: outcome.canonical, share: outcome.share, tier, rarest: tier === 'rarest' };
  if (!dup) hole.usedKeys.push(outcome.key);
  let result;
  // "Rarer" = an answer whose score beats the answer currently held.
  if (!dup && strokesForTier(hole.par, tier) < strokesForTier(hole.par, hole.best.tier)) {
    hole.strokes = strokesForTier(hole.par, tier);
    hole.best = bestFrom(outcome, tier);
    round.attacksImproved += 1;
    result = 'improved';
  } else {
    hole.strokes += cfg.attackSameOrWorsePenalty;
    result = 'not-rarer';
  }
  if (dup) rec.duplicate = true;
  rec.result = result;
  rec.strokesAfter = hole.strokes;
  hole.attempts.push(rec);
  return { result, hole, attempt: rec };
}

/** The mulligan clock ran out with no accepted answer: mulligan used, +penalty. */
export function applyAttackTimeout(round, holeIdx, cfg, meta = {}) {
  const hole = round.holes[holeIdx];
  if (hole.status !== 'answered' || !canAttack(round, hole)) throw new Error('Attack not available on this hole');
  round.attacksLeft -= 1;
  round.attacksUsed += 1;
  const before = hole.strokes;
  hole.strokes += cfg.mulliganTimeoutPenalty ?? 1;
  const rec = { type: 'attack', input: '', ms: null, at: meta.at ?? Date.now(), status: 'timeout', result: 'timeout', strokesBefore: before, strokesAfter: hole.strokes };
  hole.attempts.push(rec);
  return { result: 'timeout', hole, attempt: rec };
}

export function bankHole(round, holeIdx) {
  const hole = round.holes[holeIdx];
  if (hole.status === 'answered') hole.status = 'banked';
  return hole;
}

export const holeComplete = (h) => h.status === 'banked' || h.status === 'done';

export function advance(round) {
  if (!holeComplete(round.holes[round.current])) throw new Error('Current hole not complete');
  if (round.current < round.holes.length - 1) round.current += 1;
  else { round.finished = true; round.finishedAt = Date.now(); round.attacksLeft = 0; } // unused attacks expire
  return round;
}

// ───────────────────────────── Summary ─────────────────────────────

export function summarise(round) {
  const holes = round.holes;
  const played = holes.filter(holeComplete);
  const strokes = played.reduce((s, h) => s + h.strokes, 0);
  const par = played.reduce((s, h) => s + h.par, 0);
  const coursePar = holes.reduce((s, h) => s + h.par, 0);
  const underPar = played.filter(h => h.strokes < h.par).length;
  const combinedPopularity = played.reduce((s, h) => s + (h.best && h.status === 'banked' ? h.best.share : 1), 0);
  const rarestFound = played.filter(h => h.best?.tier === 'rarest').map(h => ({ ...h.best, hole: h.number }));

  // Rarest answer played: an exclusive rarest answer first, otherwise the lowest popularity
  const rarest = played.filter(h => h.best).map(h => ({ ...h.best, hole: h.number }))
    .sort((a, b) => (a.tier === 'rarest' ? 0 : 1) - (b.tier === 'rarest' ? 0 : 1) || a.share - b.share)[0] || null;

  let bestHole = null;
  for (const h of played) {
    const rel = h.strokes - h.par;
    const share = h.best ? h.best.share : 1;
    if (!bestHole || rel < bestHole.rel || (rel === bestHole.rel && share < bestHole.share)) bestHole = { hole: h.number, rel, share, strokes: h.strokes, par: h.par, rarest: h.best?.tier === 'rarest' };
  }

  const counts = {};
  for (const h of played) { const c = resultFor(h.par, h.strokes).code; counts[c] = (counts[c] || 0) + 1; }

  return {
    strokes, par, coursePar, toPar: strokes - par, underPar, combinedPopularity, rarest, rarestFound, bestHole, counts,
    attacksUsed: round.attacksUsed, attacksImproved: round.attacksImproved,
    attackSuccessRate: round.attacksUsed ? round.attacksImproved / round.attacksUsed : null,
    estimated: played.some(h => h.best && h.best.estimated),
  };
}

/** Leaderboard ordering per the brief: strokes, then most holes under par, then lowest combined popularity. */
export function compareForLeaderboard(a, b) {
  if (a.strokes !== b.strokes) return a.strokes - b.strokes;
  if (a.underPar !== b.underPar) return b.underPar - a.underPar;
  if (Math.abs(a.combinedPopularity - b.combinedPopularity) > 1e-9) return a.combinedPopularity - b.combinedPopularity;
  return 0; // shared position
}
