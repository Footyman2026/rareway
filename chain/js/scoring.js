// Chain Reaction scoring — pure functions shared by the browser (practice/demo) and
// mirrored exactly by the server (supabase/chain.sql), which is authoritative for the daily game.
//
// Rarity: one exclusive MYTHICAL answer per question is reserved first; every other
// unique accepted answer is ranked rarest → most common and allocated BY ANSWER COUNT
// (deterministic cumulative rounding, md5 tie-break — reused from Rareway's engine):
//   legendary rarest 10% · epic next 30% · rare next 40% · uncommon next 15% · common last 5%
// Points: base rarity points × chain multiplier (by link position), rounded half-up,
// plus a completion bonus for five links. No negative scoring.
import { assignBands } from '../../js/engine/scoring.js';

export const TIERS = ['mythical', 'legendary', 'epic', 'rare', 'uncommon', 'common'];
// Rareway's band names → Chain Reaction tiers (same allocation)
export const BAND_TO_TIER = { rarest: 'mythical', eagle: 'legendary', birdie: 'epic', par: 'rare', bogey: 'uncommon', double: 'common' };

export const DEFAULT_CHAIN = Object.freeze({
  version: 1,
  rounds: 5,
  roundSeconds: 30,
  maxAnswers: 5,
  allocation: { legendary: 0.10, epic: 0.30, rare: 0.40, uncommon: 0.15, common: 0.05 },
  points: { mythical: 100, legendary: 85, epic: 65, rare: 45, uncommon: 25, common: 10 },
  multipliers: [1, 1.25, 1.5, 1.75, 2],
  completionBonus: 50,
  // Mythical = Rareway's exclusive best answer: recognisable but uncommon (see js/engine/rarest.js)
  mythical: { lo: 0.05, hi: 0.15, pool: 150 },
  // Feedback animation lengths (ms) — never block input
  animation: { noLink: 200, common: 250, uncommon: 250, rare: 300, epic: 350, legendary: 500, mythical: 800, chain: 1300, transition: 250 },
});

/** Rareway-style band fractions from a chain allocation. */
export const bandsFor = (alloc) => ({ eagle: alloc.legendary, birdie: alloc.epic, par: alloc.rare, bogey: alloc.uncommon, double: alloc.common });

/** Tier for every answer key of a question (mythical = designated). */
export function assignTiers(keys, shares, mythicalKey, alloc, qid = '') {
  const bands = assignBands(keys, shares, mythicalKey, bandsFor(alloc), qid);
  return Object.fromEntries(Object.entries(bands).map(([k, b]) => [k, BAND_TO_TIER[b]]));
}

/** Half-up rounding of a non-negative value (consistent with the server's floor(x + 0.5)). */
export const roundHalfUp = (x) => Math.floor(x + 0.5 + 1e-9);

/** Points for an accepted answer at chain position `linkNo` (1-based). */
export function linkPoints(tier, linkNo, cfg = DEFAULT_CHAIN) {
  const base = cfg.points[tier];
  const mult = cfg.multipliers[linkNo - 1];
  if (base == null || mult == null) throw new Error(`Bad link: ${tier} #${linkNo}`);
  return { base, multiplier: mult, points: roundHalfUp(base * mult) };
}

/** Score of a round from its accepted tiers in submission order. */
export function roundScore(tiers, cfg = DEFAULT_CHAIN) {
  const links = tiers.slice(0, cfg.maxAnswers).map((t, i) => ({ tier: t, ...linkPoints(t, i + 1, cfg) }));
  const complete = links.length === cfg.maxAnswers;
  const bonus = complete ? cfg.completionBonus : 0;
  return { links, subtotal: links.reduce((s, l) => s + l.points, 0), bonus, total: links.reduce((s, l) => s + l.points, 0) + bonus, complete };
}

/**
 * Highest achievable score for one question given how many answers each tier holds:
 * the best `maxAnswers` bases, smallest at ×1.00 and largest at ×2.00.
 */
export function maxRoundScore(tierCounts, cfg = DEFAULT_CHAIN) {
  const bases = [];
  for (const t of TIERS) for (let i = 0; i < (tierCounts[t] || 0) && bases.length < cfg.maxAnswers; i++) bases.push(cfg.points[t]);
  bases.sort((a, b) => a - b);
  const pts = bases.reduce((s, b, i) => s + roundHalfUp(b * cfg.multipliers[i]), 0);
  return pts + (bases.length === cfg.maxAnswers ? cfg.completionBonus : 0);
}

/** Answers per tier for a list of m non-mythical answers (admin preview). */
export function tierCountsFor(m, alloc) {
  const keys = Array.from({ length: m }, (_, i) => `a${String(i).padStart(6, '0')}`);
  const shares = Object.fromEntries(keys.map((k, i) => [k, i]));
  const t = assignTiers(keys, shares, null, alloc);
  const out = { mythical: 1, legendary: 0, epic: 0, rare: 0, uncommon: 0, common: 0 };
  for (const k of keys) out[t[k]]++;
  return out;
}

/**
 * Friend comparison: each category is a battle (higher score wins it); most categories
 * wins the match; equal → total points; still equal → draw.
 */
export function compareChallenge(a, b) {
  let aw = 0, bw = 0;
  const categories = a.map((s, i) => {
    const w = s > b[i] ? 'a' : s < b[i] ? 'b' : 'tie';
    if (w === 'a') aw++; if (w === 'b') bw++;
    return w;
  });
  const at = a.reduce((s, x) => s + x, 0), bt = b.reduce((s, x) => s + x, 0);
  const winner = aw !== bw ? (aw > bw ? 'a' : 'b') : at !== bt ? (at > bt ? 'a' : 'b') : 'draw';
  return { categories, wins: { a: aw, b: bw }, totals: { a: at, b: bt }, winner, decidedBy: aw !== bw ? 'categories' : at !== bt ? 'points' : 'draw' };
}

export function validateChainConfig(c) {
  const a = c.allocation;
  const sum = ['legendary', 'epic', 'rare', 'uncommon', 'common'].reduce((s, k) => s + (a[k] ?? -1), 0);
  if (Object.values(a).some(x => !(x >= 0))) return 'Allocations must be zero or more';
  if (Math.abs(sum - 1) > 5e-4) return 'Allocations must add up to 100%';
  if (c.multipliers.length !== c.maxAnswers) return 'One multiplier per answer slot';
  if (c.multipliers.some((m, i) => i && m < c.multipliers[i - 1])) return 'Multipliers cannot go down along the chain';
  if (Object.values(c.points).some(p => !(p >= 0))) return 'Points cannot be negative';
  if (!(c.roundSeconds >= 5 && c.roundSeconds <= 120)) return 'Round length must be 5–120 seconds';
  return null;
}
