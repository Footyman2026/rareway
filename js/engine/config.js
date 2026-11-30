// Rareway — game configuration.
// Everything that affects scoring lives here so it can be overridden from the
// admin panel (stored locally in the prototype, in `scoring_config` on the server).

export const DEFAULT_CONFIG = Object.freeze({
  version: 2,

  // The minimum score on each hole belongs to ONE designated rarest answer.
  // Every other accepted answer is banded by popularity (fraction of answers):
  //   share <  eagle   → Eagle  (par 4/5; on a par 3 it scores a birdie)
  //   share <  birdie  → Birdie
  //   share <= par     → Par
  //   share >  par     → Bogey
  thresholds: { eagle: 0.01, birdie: 0.05, par: 0.15 },

  timeoutRel: 2,   // no accepted answer before the clock ran out → double bogey
  skipRel: 3,      // picked up → triple bogey

  // Shot clock: seconds to answer each question (and each Attack the Pin)
  shotClock: 20,

  // Attack the Pin
  attacksPerRound: 3,
  attackSameOrWorsePenalty: 1,   // unrecognised attack answers are free practice swings

  // Popularity smoothing: share = (K * seedShare + count) / (K + totalCount)
  // K = number of "virtual plays" the curated estimate is worth.
  smoothingPrior: 200,

  // Course: hole pars for the Daily Nine (five 4s, two 3s, two 5s = 36)
  layout: [4, 3, 5, 4, 4, 3, 4, 5, 4],

  // Question difficulty by par
  difficultyForPar: { 3: 1, 4: 2, 5: 3 },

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
    if ((saved.version || 1) < 2) return structuredClone(DEFAULT_CONFIG); // settings from the old scoring model
    const { albatross, ...t } = saved.thresholds || {};
    return { ...structuredClone(DEFAULT_CONFIG), ...saved, version: DEFAULT_CONFIG.version, shotClock: DEFAULT_CONFIG.shotClock, thresholds: { ...DEFAULT_CONFIG.thresholds, ...t } };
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

export function validateThresholds(t) {
  const ok = t.eagle > 0 && t.eagle < t.birdie && t.birdie < t.par && t.par < 1;
  return ok ? null : 'Thresholds must increase: 0 < eagle < birdie < par < 1';
}
