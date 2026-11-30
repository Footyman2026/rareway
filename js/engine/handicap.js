// Rareway Handicap — a game-specific index, not an official golf handicap.
// Differential = gross strokes − course rating. Until the server publishes a
// per-day course rating (expected score from the frozen popularity snapshot),
// the rating is the course par (36).
//
// Handicap = mean of the best 8 differentials from the last 20 eligible rounds.
// Provisional (fewer than 20 rounds): mean of the best 40% (min 1) of the
// rounds played, shown once `minRounds` rounds exist.

export function differential(round) {
  const rating = round.courseRating ?? round.coursePar ?? 36;
  return round.strokes - rating;
}

export function computeHandicap(rounds, cfg) {
  const { window, best, minRounds } = cfg.handicap;
  const eligible = rounds.filter(r => r.official).sort((a, b) => a.date.localeCompare(b.date)).slice(-window);
  if (eligible.length < minRounds) return { index: null, provisional: true, rounds: eligible.length };
  const diffs = eligible.map(differential).sort((a, b) => a - b);
  const provisional = eligible.length < window;
  const take = provisional ? Math.max(1, Math.round(eligible.length * (best / window))) : best;
  const used = diffs.slice(0, take);
  const mean = used.reduce((s, d) => s + d, 0) / used.length;
  const index = Math.sign(mean) * Math.round(Math.abs(mean) * 10) / 10; // half away from zero, as Postgres round()
  return { index, provisional, rounds: eligible.length, used: take };
}

export const fmtHandicap = (i) => (i == null ? '—' : i > 0 ? `+${i.toFixed(1)}` : i.toFixed(1));

/** Net score = gross − handicap (rounded to nearest stroke). */
export const netScore = (gross, index) => (index == null ? null : Math.round(gross - index));
