// Rareway — game configuration.
// Everything that affects scoring lives here so it can be overridden from the
// admin panel (stored locally in the prototype, in `scoring_config` on the server).

export const DEFAULT_CONFIG = Object.freeze({
  version: 4,

  // The minimum score on each hole belongs to ONE designated rarest answer.
  // Every other accepted answer is ranked rarest → most common and banded by the
  // share of player responses it covers (see engine/scoring.js assignBands):
  //   eagle 0.5% · birdie 4.5% · par 25% · bogey 45% · double bogey = the rest
  bands: { eagle: 0.005, birdie: 0.045, par: 0.25, bogey: 0.45 },

  timeoutRel: 3,   // no accepted answer before the clock ran out → triple bogey
  skipRel: 3,      // picked up → triple bogey

  // Shot clock: seconds to answer each question (and the mulligan)
  shotClock: 20,

  // The mulligan (formerly Attack the Pin)
  attacksPerRound: 1,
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
    return { ...structuredClone(DEFAULT_CONFIG), ...saved, bands: { ...DEFAULT_CONFIG.bands, ...(saved.bands || {}) } };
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

// Band presets for the admin panel (see docs/BALANCE.md for the simulation results).
export const BAND_PRESETS = {
  brief: { label: 'Revision 4 brief (default)', bands: { eagle: 0.005, birdie: 0.045, par: 0.25, bogey: 0.45 } },
  tuned: { label: 'Simulation-tuned to the balancing targets', bands: { eagle: 0.005, birdie: 0.08, par: 0.45, bogey: 0.40 } },
};
