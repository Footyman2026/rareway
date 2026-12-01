// Rareway — game configuration.
// Everything that affects scoring lives here so it can be overridden from the
// admin panel (stored locally in the prototype, in `scoring_config` on the server).

export const DEFAULT_CONFIG = Object.freeze({
  version: 5,

  // Revision 5 — official scoring distribution. The minimum score on each hole
  // belongs to ONE exclusive best answer. Every other unique accepted answer is
  // ranked rarest → most common and allocated BY ANSWER COUNT (engine/scoring.js):
  //   eagle 10% · birdie 30% · par 40% · bogey 15% · double bogey 5%
  // (par 3: eagle merges into birdie → 40% birdie)
  bands: { eagle: 0.10, birdie: 0.30, par: 0.40, bogey: 0.15, double: 0.05 },

  // Exclusive best answer: only the `pool` most popular answers are eligible; within
  // them, ranked rarest first, the candidates sit between `lo` and `hi` of the way up.
  // Uncommon but recognisable — never the obscure tail of a big data list.
  bestAnswer: { lo: 0.05, hi: 0.15, pool: 150 },

  // Rarity ranking methodology:
  //   'blended'    curated familiarity estimates + real player submissions (smoothingPrior)
  //   'estimate'   curated familiarity estimates only
  //   'player-led' player submissions dominate once a few dozen rounds exist (prior capped at 20)
  rarityMethod: 'blended',

  // Animation length (seconds) for each outcome. The score is never shown before
  // the animation delivers it. Hole-in-one / albatross: 3–4 s.
  animation: { practice: 0.25, triple: 0.8, double: 1.0, bogey: 1.2, par: 1.5, birdie: 1.8, eagle: 2.2, hio: 3.5 },

  timeoutRel: 3,   // no accepted answer before the clock ran out → triple bogey
  skipRel: 3,      // picked up → triple bogey

  // Shot clock: seconds to answer each question (and the mulligan)
  shotClock: 20,

  // The mulligan (formerly Attack the Pin)
  attacksPerRound: 0,            // 1 Dec: mulligan switched off — score, then next hole (set 1 to bring it back)
  attackSameOrWorsePenalty: 1,   // accepted answer that isn't rarer (or a replay) → +1
  mulliganTimeoutPenalty: 1,     // mulligan clock runs out → +1 (unrecognised answers stay free practice swings)
  mulliganMinRel: 0,             // only on holes scored par or worse

  // Popularity smoothing: share = (K * seedShare + count) / (K + totalCount)
  // K = number of "virtual plays" the curated estimate is worth.
  smoothingPrior: 200,

  // Course: hole pars for the Daily Nine (five 4s, two 3s, two 5s = 36)
  layout: [4, 3, 5, 4, 4, 3, 4, 5, 4],

  // Question difficulty for each hole (1 accessible · 2 moderate · 3 difficult · 4 exceptional)
  // → two accessible, four moderate, two difficult and one exceptional per round.
  holeDifficulty: [2, 1, 3, 2, 2, 1, 3, 4, 2],

  launchDate: '2026-11-30', // Rareway #001 (admin-configurable)
  timeZone: 'Europe/London',

  handicap: { window: 20, best: 8, minRounds: 3 },
});

const LS_KEY = 'rareway:config';

export function loadConfig() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return structuredClone(DEFAULT_CONFIG);
    const saved = JSON.parse(raw);
    if ((saved.version || 1) < DEFAULT_CONFIG.version) return structuredClone(DEFAULT_CONFIG); // settings from an older scoring model
    return { ...structuredClone(DEFAULT_CONFIG), ...saved, bands: { ...DEFAULT_CONFIG.bands, ...(saved.bands || {}) },
      bestAnswer: { ...DEFAULT_CONFIG.bestAnswer, ...(saved.bestAnswer || {}) }, animation: { ...DEFAULT_CONFIG.animation, ...(saved.animation || {}) } };
  } catch {
    return structuredClone(DEFAULT_CONFIG);
  }
}

export function saveConfig(cfg) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(cfg)); } catch { /* storage unavailable */ }
}

export function resetConfig() {
  try { localStorage.removeItem(LS_KEY); } catch { /* ignore */ }
}

export { validateBands } from './scoring.js';

// Allocation presets for the admin panel (see docs/BALANCE.md for the simulation results).
export const BAND_PRESETS = {
  official: { label: 'Revision 5 official (default)', bands: { eagle: 0.10, birdie: 0.30, par: 0.40, bogey: 0.15, double: 0.05 } },
};
