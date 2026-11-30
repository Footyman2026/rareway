// Daily challenge selection: same nine questions for every player, rolling over
// at midnight UK time. Deterministic so the prototype needs no server; in
// production the schedule is written to `daily_challenges` by the admin panel /
// scheduler and this is only used to propose a default.

export function hash32(str) { // FNV-1a
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rngFor = (...parts) => mulberry32(hash32(parts.join('|')));

export function shuffled(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** YYYY-MM-DD in the given time zone. */
export function dateKey(d = new Date(), timeZone = 'Europe/London') {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

export function dayIndex(key, launch) {
  const [y, m, d] = key.split('-').map(Number);
  const [ly, lm, ld] = launch.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ly, lm - 1, ld)) / 86400000);
}

/** Seconds until the next midnight in the given time zone. */
export function secondsToRollover(now = new Date(), timeZone = 'Europe/London') {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(now).map(p => [p.type, p.value]));
  return 86400 - (Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second));
}

/**
 * Pick the day's questions. Each difficulty pool is shuffled once per "cycle"
 * and consumed in order, so no question repeats until its pool is exhausted.
 */
export function buildDailyCourse(questions, key, cfg) {
  const idx = dayIndex(key, cfg.launchDate);
  const active = questions.filter(q => q.active !== false);
  const need = {};
  for (const par of cfg.layout) { const d = cfg.difficultyForPar[par]; need[d] = (need[d] || 0) + 1; }

  const picked = {};
  for (const [diff, m] of Object.entries(need)) {
    const pool = active.filter(q => q.difficulty === Number(diff)).sort((a, b) => a.id.localeCompare(b.id));
    if (pool.length < m) throw new Error(`Not enough difficulty-${diff} questions (${pool.length}/${m})`);
    const perCycle = Math.floor(pool.length / m);
    const cycle = Math.floor(idx / perCycle);
    const slot = ((idx % perCycle) + perCycle) % perCycle;
    picked[diff] = shuffled(pool, rngFor('rareway-v1', diff, cycle)).slice(slot * m, slot * m + m);
  }

  // Avoid two questions from the same category back-to-back where possible.
  const holes = cfg.layout.map(par => ({ par, q: picked[cfg.difficultyForPar[par]].shift() }));
  for (let i = 1; i < holes.length; i++) {
    if (holes[i].q.category !== holes[i - 1].q.category) continue;
    for (let j = i + 1; j < holes.length; j++) {
      if (holes[j].par === holes[i].par && holes[j].q.category !== holes[i - 1].q.category) {
        [holes[i].q, holes[j].q] = [holes[j].q, holes[i].q];
        break;
      }
    }
  }
  return {
    date: key,
    number: idx + 1,
    courseId: 'coastal-open',
    holes: holes.map(h => ({ par: h.par, questionId: h.q.id })),
  };
}
