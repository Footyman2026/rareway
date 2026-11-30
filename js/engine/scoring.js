// Rareway scoring engine — pure functions, no DOM, no storage.
// Mirrored server-side in supabase/functions.sql. Covered by tests/engine.test.mjs.
//
// One designated RAREST answer per question (chosen and frozen before the day
// opens) is the only answer that can make the minimum score:
//   par 3 → 1 (hole-in-one) · par 4 → 1 (hole-in-one) · par 5 → 2 (albatross).
// Every other accepted answer is scored by popularity:
//   eagle  (< eagle threshold)  par 4 → 2, par 5 → 3 (par 3 has no eagle: scores a birdie)
//   birdie (< birdie threshold) par − 1
//   par    (≤ par threshold)    par
//   bogey  (above)              par + 1
// No accepted answer before the clock runs out → double bogey (+2). Picked up → triple bogey (+3).
// Unrecognised answers are a free "practice swing": no penalty, keep trying.

export const TIERS = ['rarest', 'eagle', 'birdie', 'par', 'bogey'];

export const minStrokes = (par) => Math.max(1, par - 3);

/** Tier for an accepted answer. Only the designated answer can be 'rarest'. */
export function tierFor(share, isRarest, par, t) {
  if (isRarest) return 'rarest';
  if (!(share >= 0)) throw new Error('share must be a number ≥ 0');
  if (share < t.eagle) return par === 3 ? 'birdie' : 'eagle'; // a par 3 eagle would equal the exclusive hole-in-one
  if (share < t.birdie) return 'birdie';
  if (share <= t.par) return 'par';
  return 'bogey';
}

/** Strokes for a tier on a hole. Non-rarest answers can never reach the minimum. */
export function strokesForTier(par, tier) {
  const s = { rarest: minStrokes(par), eagle: par - 2, birdie: par - 1, par, bogey: par + 1 }[tier];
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
    attacksLeft: cfg.attacksPerRound, attacksUsed: 0, attacksImproved: 0,
    current: 0, finished: false, startedAt: Date.now(),
  };
}

const bestFrom = (o, tier) => ({ key: o.key, canonical: o.canonical, share: o.share, estimated: !!o.estimated, tier, rarest: tier === 'rarest' });

/**
 * Apply the result that ends the first phase of a hole.
 * outcome: {status:'correct', key, canonical, share, estimated, rarest} | {status:'timeout'} | {status:'skip'}
 * (Unrecognised answers never reach here: they are practice swings — see recordPractice.)
 */
export function applyInitial(round, holeIdx, outcome, cfg, meta = {}) {
  const hole = round.holes[holeIdx];
  if (hole.status !== 'pending') throw new Error('Hole already played');
  const rec = { type: 'initial', input: meta.input ?? '', ms: meta.ms ?? null, at: meta.at ?? Date.now() };

  if (outcome.status === 'correct') {
    const tier = tierFor(outcome.share, !!outcome.rarest, hole.par, cfg.thresholds);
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

export function canAttack(round, hole) {
  return round.attacksLeft > 0 && hole.best != null && (hole.status === 'answered' || hole.status === 'pending')
    && hole.strokes > minStrokes(hole.par);
}

/**
 * Attack the Pin with an ACCEPTED answer (unrecognised ones are practice swings).
 * Returns {result:'duplicate'} without consuming an attack if already played on this hole.
 * Otherwise consumes one attack: 'improved' (better score → replaces) or 'not-rarer' (+1).
 */
export function applyAttack(round, holeIdx, outcome, cfg, meta = {}) {
  const hole = round.holes[holeIdx];
  if (hole.status !== 'answered' || !canAttack(round, hole)) throw new Error('Attack not available on this hole');
  if (outcome.status !== 'correct') throw new Error('Only accepted answers can be played as an attack');
  if (hole.usedKeys.includes(outcome.key)) return { result: 'duplicate', hole };

  round.attacksLeft -= 1;
  round.attacksUsed += 1;
  const before = hole.strokes;
  const tier = tierFor(outcome.share, !!outcome.rarest, hole.par, cfg.thresholds);
  const rec = { type: 'attack', input: meta.input ?? '', ms: meta.ms ?? null, at: meta.at ?? Date.now(), strokesBefore: before,
    status: 'correct', key: outcome.key, canonical: outcome.canonical, share: outcome.share, tier, rarest: tier === 'rarest' };
  hole.usedKeys.push(outcome.key);
  let result;
  // "Rarer" = an answer whose score beats the answer currently held.
  if (strokesForTier(hole.par, tier) < strokesForTier(hole.par, hole.best.tier)) {
    hole.strokes = strokesForTier(hole.par, tier);
    hole.best = bestFrom(outcome, tier);
    round.attacksImproved += 1;
    result = 'improved';
  } else {
    hole.strokes += cfg.attackSameOrWorsePenalty;
    result = 'not-rarer';
  }
  rec.result = result;
  rec.strokesAfter = hole.strokes;
  hole.attempts.push(rec);
  return { result, hole, attempt: rec };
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
