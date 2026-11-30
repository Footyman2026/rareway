// Player history, personal bests, handicap and achievements (local in Phase 1;
// mirrored by the handicap_history / player_achievements tables online).

import { store } from './store.js';
import { computeHandicap } from '../engine/handicap.js';
import { summarise, resultFor } from '../engine/scoring.js';

export const ACHIEVEMENTS = [
  { id: 'the-rarest', name: 'The Exclusive Answer', desc: 'Find the one exclusive best answer on a hole — a hole-in-one or albatross', test: c => c.round.holes.some(h => h.best?.tier === 'rarest') },
  { id: 'first-birdie', name: 'First Birdie', desc: 'Score a birdie', test: c => c.codes.has('birdie') },
  { id: 'first-eagle', name: 'First Eagle', desc: 'Score an eagle', test: c => c.codes.has('eagle') },
  { id: 'first-hio', name: 'First Hole-in-One', desc: 'Hole out in one stroke', test: c => c.codes.has('hio') },
  { id: 'first-albatross', name: 'First Albatross', desc: 'Three under par on a hole', test: c => c.codes.has('albatross') },
  { id: 'under-par', name: 'Under Par', desc: 'Finish a Daily Nine under par', test: c => c.official && c.s.toPar < 0 },
  { id: 'bounce-back', name: 'Bounce Back', desc: 'Birdie or better straight after a bogey or worse', test: c => c.round.holes.some((h, i) => i > 0 && h.strokes < h.par && c.round.holes[i - 1].strokes > c.round.holes[i - 1].par) },
  { id: 'birdie-trio', name: 'Birdie Run', desc: 'Three or more holes under par in one round', test: c => c.round.holes.filter(h => h.strokes < h.par).length >= 3 },
  { id: 'ten-under', name: 'Extraordinary', desc: 'Finish a Daily Nine at −10 or better', test: c => c.official && c.s.toPar <= -10 },
  { id: 'break-36', name: 'Breaking 36', desc: 'Finish a Daily Nine under 36 strokes', test: c => c.official && c.s.strokes < 36 },
  { id: 'break-30', name: 'Breaking 30', desc: 'Finish under 30 strokes', test: c => c.official && c.s.strokes < 30 },
  { id: 'break-25', name: 'Breaking 25', desc: 'Finish under 25 strokes', test: c => c.official && c.s.strokes < 25 },
  { id: 'bogey-free', name: 'Bogey-Free Round', desc: 'No hole over par', test: c => c.official && c.round.holes.every(h => h.strokes <= h.par) },
  { id: 'attack-streak', name: 'Mulligan Master', desc: 'Three successful mulligans in a row', test: c => c.profile.attackStreak >= 3 },
  { id: 'scratch', name: 'Scratch Handicap', desc: 'Reach a full (non-provisional) handicap of 0.0 or better', test: c => c.hcp.index != null && !c.hcp.provisional && c.hcp.index <= 0 },
  { id: 'top-1', name: 'Top 1% Finish', desc: 'Finish in the top 1% of the daily field', online: true, test: () => false },
  { id: 'club-champion', name: 'Club Champion', desc: 'Win a Private Clubhouse championship', online: true, test: () => false },
  { id: 'weekly-open', name: 'Weekly Open Winner', desc: 'Win the Weekly Open', online: true, test: () => false },
];

/** Career statistics from the round history: how often each result happened. */
export function careerStats(history) {
  const holes = history.flatMap(r => r.holes || []);
  const out = { holes: holes.length, hio: 0, albatross: 0, eagle: 0, birdie: 0, par: 0, bogey: 0, double: 0, triple: 0, exclusive: 0, underParRounds: history.filter(r => r.toPar < 0).length };
  for (const h of holes) {
    const code = resultFor(h.par, h.strokes).code;
    if (h.rarest) out.exclusive++;
    out[['triple', 'quad'].includes(code) ? 'triple' : code]++;
  }
  out.bestToPar = history.length ? Math.min(...history.map(r => r.toPar)) : null;
  return out;
}

export const profile = {
  history() { return store.get('rareway:history', []); },
  data() { return store.get('rareway:profile', { achievements: {}, attackStreak: 0, bestStrokes: null }); },
  handicap(cfg) { return computeHandicap(profile.history(), cfg); },

  /** Record a finished official round once. Returns what changed. */
  recordRound(round, cfg) {
    const s = summarise(round);
    const history = profile.history();
    const p = profile.data();
    const before = computeHandicap(history, cfg);
    const bestBefore = p.bestStrokes;
    const already = history.find(r => r.date === round.date);
    if (!already) {
      history.push({
        date: round.date, number: round.number, official: round.mode === 'daily', strokes: s.strokes, coursePar: s.coursePar,
        toPar: s.toPar, underPar: s.underPar, combinedPopularity: s.combinedPopularity,
        attacksUsed: s.attacksUsed, attacksImproved: s.attacksImproved, rarest: s.rarest ? { canonical: s.rarest.canonical, share: s.rarest.share } : null,
        holes: round.holes.map(h => ({ par: h.par, strokes: h.strokes, rarest: h.best?.tier === 'rarest', practice: h.practice || 0,
          timeout: h.attempts[0]?.status === 'timeout', skip: h.attempts[0]?.status === 'skip' })),
      });
      store.set('rareway:history', history);
      for (const h of round.holes) for (const a of h.attempts) if (a.type === 'attack') p.attackStreak = a.result === 'improved' ? p.attackStreak + 1 : 0;
      if (p.bestStrokes == null || s.strokes < p.bestStrokes) p.bestStrokes = s.strokes;
    }
    const after = computeHandicap(history, cfg);
    const codes = new Set(round.holes.map(h => resultFor(h.par, h.strokes).code));
    const ctx = { s, round, codes, official: round.mode === 'daily', profile: p, hcp: after };
    const unlocked = [];
    for (const a of ACHIEVEMENTS) if (!p.achievements[a.id] && a.test(ctx)) { p.achievements[a.id] = round.date; unlocked.push(a); }
    store.set('rareway:profile', p);
    return { summary: s, before, after, bestBefore, isNewBest: !already && (bestBefore == null || s.strokes < bestBefore), unlocked };
  },
};
