# Rareway balance — revision 5 (30 Nov 2026)

Scoring is now the official Revision 5 distribution: the exclusive best answer is reserved first, and the
other unique accepted answers are allocated **by answer count**, rarest first: eagle 10% · birdie 30% ·
par 40% · bogey 15% · double bogey 5% (par 3: eagle merges into birdie). 1,001 answers → 1 / 100 / 300 /
400 / 150 / 50, verified by tests in JS and SQL.

Run it yourself: `node tools/simulate.mjs 20000 --sensitivity`.

## Result with the current player model (20,000 rounds)

| Measure | Simulated | Revision 5 target |
|---|---|---|
| Average score | +8.0 | even par to +3 |
| Median | +8 | — |
| Breaking par | 7.0% | 40–50% |
| −5 or better | 1.6% | — |
| −10 or better | 0.03% | extraordinary |
| Rounds with a birdie or better | 60.5% | regular birdies |
| Hole-in-one / albatross per hole | 0.8% | exceptional |

By player type: Novice +13.1, Casual +8.7, Regular +6.3, Strong +1.7, Expert −2.6.

## Why it misses — and why nothing was tuned yet

The answer allocation is generous (four answers in ten score birdie or better), but **players are not
answers**. Most people give the most common answers, and the most common 5% of answers (double bogey)
and the next 15% (bogey) carry most of the responses. The simulated players are also guesses that were
calibrated for the harder Revision 4 questions (time-outs alone cost 16% of holes).

| Player model variant | Average | Under par | −5 | −10 |
|---|---|---|---|---|
| Model as is | +8.0 | 6.8% | 1.5% | 0.03% |
| Time-outs halved | +6.3 | 9.4% | 2.1% | 0.07% |
| Players avoid the obvious answers | +5.7 | 15.4% | 5.0% | 0.54% |
| Both | +3.7 | 22.6% | 7.3% | 0.68% |
| Both, plus one more answer recalled | +1.8 | 34.0% | 12.8% | 1.6% |

Two conclusions:
1. The result depends far more on real player behaviour than on the allocation. Per the brief, collect at
   least **100 genuine rounds** (the admin dashboard counts them) before any major adjustment.
2. The targets pull against each other: in every variant where 40%+ of rounds finish under par, −10 or
   better stops being extraordinary (above 1%). Real data will show where the balance actually sits.

The rest of this file documents Revision 4 for reference.

# Revision 4 (superseded)

Run it yourself: `npm run simulate` (20,000 rounds, about 1 second). Add `--json` for raw output, or `--seed=N` for a different random draw.

## What the simulator does

`tools/simulate.mjs` plays complete Daily Nine rounds through the real code:
- the scoring engine;
- the question bank and the daily scheduler (120 different courses);
- the rarest-answer designation and the rarity bands.

Only the players are simulated.

| Player type | Share of players | Focus | Answers recalled | Belief noise σ | No answer in time (accessible / moderate / difficult / exceptional) | Takes the mulligan on a bogey or worse |
|---|---|---|---|---|---|---|
| Novice  | 25% | 1.35 | 1 | 1.0 | 6% / 15% / 35% / 60% | 50% |
| Casual  | 35% | 1.15 | 2 | 0.9 | 4% / 10% / 25% / 50% | 70% |
| Regular | 25% | 1.00 | 2 | 0.7 | 3% / 7% / 18% / 40% | 85% |
| Strong  | 12% | 0.85 | 3 | 0.6 | 2% / 5% / 12% / 30% | 95% |
| Expert  | 3%  | 0.70 | 4 | 0.5 | 1% / 3% / 8% / 20% | 100% |

How a simulated player answers:
- **Recall:** they think of a few answers, each drawn from the answer popularity distribution raised to the power *focus*. A focus above 1 means they stick to the obvious answers.
- **Choice:** they play the answer they *believe* is rarest. That belief is the answer's true popularity × log-normal noise.
- **Mulligan:** a fresh recall that excludes answers already played. The chance of finding no answer in time is 1.5× higher on the mulligan.

**These are assumptions, not measurements.** The biggest one is the no-answer rate, which drives most of the triple bogeys. Replace these figures with real numbers once players have taken part. The server already records what's needed: `submitted_answers` holds the time taken and timeouts, and the admin metrics break results down by question.

## Results (20,000 rounds, seed 1)

| Measure | Target | Brief distribution (default) | Simulation-tuned preset |
|---|---|---|---|
| Bands: eagle / birdie / par / bogey / double | — | 0.5 / 4.5 / 25 / 45 / 25% | 0.5 / 8 / 45 / 40 / 6.5% |
| Average round | +3 to +7 | **+8.9** ✗ | **+5.4** ✓ |
| Median round | — | +9 | +6 |
| Breaking par | 10–15% | **4.8%** ✗ | **11.9%** ✓ |
| −5 or better | 1–3% | **0.84%** ✗ (just under) | **2.35%** ✓ |
| −10 or better | < 0.1% | **0.035%** ✓ | **0.095%** ✓ (seed 2: 0.055%) |
| Rounds with a birdie or better | — | 48.5% | 64.1% |
| Rounds with an eagle | — | 4.8% | 4.6% |
| Rounds with a hole-in-one or albatross | — | 5.4% | 5.5% |
| Holes: HIO-or-albatross / eagle / birdie | — | 0.63 / 0.57 / 7.6% | 0.64 / 0.54 / 12.6% |
| Holes: par / bogey / double / triple+ | — | 30.4 / 28.0 / 16.5 / 16.3% | 46.3 / 19.6 / 4.7 / 15.6% |
| Mulligans taken per round | — | 0.97 | 0.85 |
| Mulligan success rate | — | 51% | 62% |
| Value of the mulligan (average with it vs without) | — | −0.25 strokes | −0.35 strokes |

Average score by player type:

| Type | Brief distribution | Tuned preset |
|---|---|---|
| Novice  | +13.9 (0% under par) | +10.1 (0%) |
| Casual  | +9.6 (0.3%) | +6.0 (3%) |
| Regular | +7.2 (1.7%) | +3.7 (11%) |
| Strong  | +2.8 (19%) | 0.0 (46%) |
| Expert  | −1.4 (64%; −10 or better 1.0%) | −3.2 (80%; −10 or better 2.4%) |

A new player scoring −11 now requires something extraordinary:
- **Brief distribution:** no simulated novice, casual or regular player broke −10 in 20,000 rounds.
- **Tuned preset:** the same is true; only strong and expert players reach −10, and rarely.

## Reading the results

- **Brief distribution:** with the 0.5 / 4.5 / 25 / 45 / 25% distribution from the brief, the model's rounds are harder than the targets. The average is about +9 and only about 5% of rounds break par. The most common quarter of answers costs a double bogey, and most players give common answers.
- **Simulation-tuned preset:** this preset hits all four targets. It keeps the eagle band at 0.5%, so eagles and holes-in-one are just as rare. It widens birdie and par and shrinks the double-bogey band to the most obvious 6.5% of answers.
- **Admin choice:** both are one click away in Admin → Scoring bands. The brief's distribution stays the default because the brief specified it. Switch to the tuned preset if the player model looks right to you, or once real players confirm it.
- **What the targets mostly depend on:** the time-out rate (the triple-bogey share). Real players who answer in time more often than modelled will score lower under either set of bands. Re-run the simulator with measured rates before changing the bands.

## Rounding rules (deterministic for any list size)

1. **Ranking:** answers other than the day's designated rarest are ranked rarest → most common by frozen popularity. Ties are broken by answer key.
2. **Bands:** each answer takes the band that contains the **midpoint** of its slice of cumulative popularity, measured among the remaining answers.
3. **Small lists:** bands can be empty. For example, a 13-answer list usually has no eagle.
4. **The exclusive minimum:** no band other than "rarest" can reach the minimum stroke count. On a par 3 the eagle band scores a birdie, because a par-3 eagle would equal the exclusive hole-in-one.
5. **Validation:**
   - JS: `validateExclusive`, run over every question for several dates in the tests and in the admin panel.
   - SQL: `rw_validate_challenge` raises if a day ever breaks this rule.
   - Database: the unique index `one_rarest_per_question` blocks a second rarest answer.
