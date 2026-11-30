# Rareway — design notes, decisions and assumptions

## Revision 5 (30 Nov 2026) — final scoring system and reward balance

- **Allocation by answer count**, after the exclusive best answer is reserved: eagle 10 · birdie 30 · par 40 · bogey 15 · double 5. Par 3 merges eagle into birdie. Deterministic cumulative rounding: rank i of m belongs to the band containing (i + ½)/m. Ties in popularity are ordered by md5(question|answer) — never alphabetical. JS (`assignBands`) and SQL (`rw_rank_answers`) give identical results; tested.
- **Exclusive best answer is recognisable, not the most obscure**: chosen from the 150 most popular answers, 5%–15% of the way up that pool ranked rarest first (so big data lists never offer an obscure tail entry), rotated daily by md5(date|question|answer); an admin pin wins. Window `{0, 0}` restores the old rule.
- **Rarity methodology** is configurable: blended (default), estimates only, player-led. Estimated rarity is always labelled “estimated”.
- **Animations** have a configured length per outcome (practice 0.25 s → hole-in-one 3.5 s). The renderer measures each hole's sequence with a silent dry run and plays it at the pace that lands on time; measured in Chrome within ±0.15 s. Every outcome ends with its own animated typography; the score panel only appears after the animation.
- **Practice swing**: “Just a practice swing. Try again.”, 0.25 s swing, quiet swoosh with no impact, unlimited attempts, focus kept, logged for review.
- **Fairness**: everything is frozen into `daily_challenges.config` and `popularity_snapshots` when a day opens; config edits only affect days not yet opened (tested). Today's course (opened under Revision 4) keeps its scores.
- **Admin dashboard** (demo and live): five allocations with a live 1,001-answer preview, best-answer window, rarity method, timer, mulligan, animation lengths, per-question difficulty, per-question distribution preview (`rw_admin_preview`, writes nothing), analytics (`rw_admin_analytics`) with the 100-genuine-rounds gate.
- **Analytics** tracked: average/median, first-time players, result frequency, breaking par, −5, −10, hole-in-one/albatross rate, timeouts, unrecognised answers, completion, next-day and seven-day retention, satisfaction (optional 1–5 rating on the scorecard, `round_feedback`).
- **Career statistics** and new achievements (Under Par, Bounce Back, Birdie Run, Extraordinary). Handicaps, leaderboards and completed rounds are unchanged — scores are stored as strokes.
- Balance: see docs/BALANCE.md — the simulator misses the new targets with the current player model; no tuning until 100 genuine rounds exist.

## Revision 4 (30 Nov 2026) — harder questions, rank-based rarity, balance simulation

A first-time tester shot −11, so difficulty was rebuilt around question design and genuine answer rarity, not around rejecting valid answers.

### Questions
- **New recall questions:** 26 questions that need real knowledge (`data/questions_hard.js`). Examples:
  - a country whose capital begins with B;
  - actors in two or more Nolan films;
  - Champions League winners with two clubs;
  - elements known before 1800;
  - Mediterranean coastlines;
  - UK number-one acts of the 1980s;
  - Best Picture winners, F1 champions, Wimbledon champions;
  - Dutch and Flemish painters before 1700, Doctor Who actors, moons of Jupiter and Saturn.
  Time-sensitive lists are bounded by year in the question text.
- **Retired from daily play:**
  - Trivial sets: months with 31 days, Olympic ring colours, the zodiac, chess pieces, QWERTY, continents, oceans, Roman numerals.
  - The broad "name any …" lexicon questions. These are practice only.
  - All colour, fruit-and-veg and body-part questions.
- **Letter questions:** "beginning with the letter …" questions are accessible, and a round has at most one.
- **Four difficulty levels:** 1 accessible · 2 moderate · 3 difficult · 4 exceptional. `holeDifficulty` [2,1,3,2,2,1,3,4,2] gives two accessible (the par 3s), four moderate, two difficult and one exceptional (hole 8, a par 5).
- **Variety:** each question can carry a `family`, and a day uses at most one question per family. Within a day, categories are spread where the pool allows. The server mirrors both through `holes.difficulty` and `questions.family`.
- **Minimum list sizes:** accessible and moderate questions need 20+ answers; difficult and exceptional need 12+.
- **Answer lists:** written from knowledge with a named source. `lastVerified` stays empty until an admin checks each list.

### Scoring
- **Rank-based bands:** answers are ranked rarest → most common. The bands share out player responses: eagle 0.5%, birdie 4.5%, par 25%, bogey 45%, double bogey the rest. The rounding rules are in `docs/BALANCE.md`.
- **Exclusive minimum:** the designated rarest answer is still the only route to the minimum.
- **Frozen bands:** bands are frozen per day in `popularity_snapshots.band`.
- **Time-outs:** no accepted answer in time is a triple bogey (it was a double bogey).
- **Configuration:** everything is configurable in admin and `rw_admin_set_config`, with two presets.

### Mulligan
- **Availability:** one per round, and only on a hole scored par or worse (`mulliganMinRel`), so it rescues a bad hole rather than turning a birdie into an eagle.
- **Always used:** an accepted answer always uses the mulligan. Replaying the answer you hold now counts as "not rarer" (+1); it used to be free.
- **Out of time:** +1 (it used to be cancelled free). Closing and reopening the mulligan doesn't restart its clock, in the client or on the server.

### Simulation
`tools/simulate.mjs` (`npm run simulate`) runs the real engine over a modelled player population. The results, assumptions and preset comparison are in `docs/BALANCE.md`.

## Revision 3 (30 Nov 2026) — the exclusive rarest answer

| Requirement | Implementation |
|---|---|
| One designated maximum-rarity answer per question | Chosen and **frozen with the daily snapshot before the day opens**: an admin-pinned answer if valid, otherwise the least popular answer, ties broken by a hash of (date, question, answer). It **rotates daily** for unpinned questions, so revealing it at the end of a round doesn't give it away when the question comes round again. Server: `popularity_snapshots.is_rarest` with a unique index (at most one per question per day). Demo: `js/engine/rarest.js`. |
| Only that answer can make the minimum | Rarest → par 3: 1, par 4: 1, par 5: 2. Others by popularity: eagle (< 1%; par 4 → 2, par 5 → 3, **none on par 3**: it scores a birdie), birdie (< 5%), par (≤ 15%), bogey. No accepted answer before the clock runs out → double bogey; picked up → triple bogey. `strokesForTier` floors every non-rarest answer at minimum + 1. |
| Aliases score the same | Every spelling resolves to the answer's key; the designation is per key. Tested for every question. |
| Automated validation | `validateExclusive` (engine tests run it on all 209 questions × 4 dates × par 3/4/5), `npm run audit`, the admin panel banner, and server-side `rw_validate_challenge`, which runs before a day opens and refuses to open it if any hole has ≠ 1 rarest answer or another answer could reach the minimum. Tests prove it fails on a broken snapshot and that the database refuses two rarest answers. |
| Exceptional experience | Premium sequence (≈ 9–10 s): crowd hush, "perfect" strike with shimmering ring-out, rising flight whistle, reverse camera from the flag, slow motion, **gold tracer and halo (now exclusive to the rarest answer)**, brass fanfare, crowd roar, golden fireworks, confetti, golfer celebration, "THE RAREST ANSWER!" title card and badge, "The Rarest Answer" achievement, 🌟 in the share grid. |
| Never revealed before the round ends | Not in the hole reveal, not in the after-hole list, not readable from the database by players, and `rw_round_answers` refuses until the round is finished. The end-of-round explorer then marks it ★. |
| Unrecognised answers | "Just a practice swing. Try again." No penalty, clock keeps running, unlimited tries (rate-limited to stop scripted spraying). Applies to Attack the Pin too (the old +2 for a wrong attack is gone). Each practice swing is logged (`unrecognised_answers`) so admins can see which missing answers players expect; players can report one. Accepted reports are added from the next day, so a day's scoring never changes mid-competition. |
| 20-second shot clock | Default 20 s (admin-configurable), enforced in the browser and on the server. |

**Assumptions in this revision:** double bogey = clock ran out with no accepted answer; triple bogey = picked up; practice swings apply to Attack the Pin; rarest designation rotates daily unless pinned; eagles no longer get the gold tracer or title card.

**Balancing note:** with hundreds of answers per question, the rarest answer is effectively a needle in a haystack: most rounds won't find one. That's the intent ("genuinely exceptional"). Pin a *knowable* but obscure answer on questions where you want it to feel earned rather than lucky.

## Revision 2 (30 Nov 2026) — what changed

| Request | Implementation |
|---|---|
| Much more open-ended questions | 20 broad questions backed by hand-built lexicons (`data/lexicons.js`, ~3,900 answers, 8,600+ spellings): pantry, animals, jobs, sports, clothing, kitchen, body, fruit & veg, countries, cities, birds, colours, hobbies, transport, sea life, UK towns, garden shed, instruments, dog breeds, flowers. Each spawns *"…beginning with the letter X"* variants. Closed sets under 35 answers are parked (kept in the bank, not scheduled). **68 questions in daily rotation.** |
| 25-second countdown | Shot clock on every question and every Attack the Pin. Expiry: whatever is typed is played (a single "did you mean" match is accepted); nothing typed = picked up (+3); an empty attack is cancelled and the score kept. The clock survives reloads. Online it's enforced by the server (`rw_open_hole` releases the question and starts the clock; late submissions score as picked up, with 5 s network grace). The daily course no longer exposes question text in advance. |
| "Jan" should offer January | Prefixes (3+ letters) and near misses one typo beyond tolerance now return **"Did you mean …?"** with up to three of the *most popular* candidates (so prompts never fish out rare answers). Confirm → played; "No — play what I typed" → judged as typed. Plurals fold (lentil = lentils, cookie = cookies). Same rules in SQL, parity-tested on every spelling. |
| Club and quality sounds | Synthesised: driver PING–CRACK, wood hollow THWACK, iron TICK–THWACK, wedge CLIP, putter CLICK, cup RATTLE–CLUNK. Strike quality follows the result: perfect (albatross / hole-in-one, with shimmering ring-out), crisp (eagle), clean (birdie), standard (par), dull thud (bogey), off-centre clunk (double / wrong). Ball-flight whistle (rising on exceptional shots), crowd murmur that builds during the flight, roar / applause / groan, splash, sand, comic slide-whistle on a mishit. |
| Animation length and suspense | One **hero shot** per hole with the full broadcast treatment; the other strokes play as a quick tracer montage. Measured in Chrome (`tests` harness): hole-in-one 8.6–9.7 s · albatross 7.7–9.0 · eagle 5.4–6.3 · birdie 3.9–4.5 · par 3.2–4.0 · bogey 3.1–4.1 · double 3.6–3.9 · wrong answer 2.5–3.4 · pick-up 1.5. A full round with instant answers takes ~50 s of animation; with thinking time, 2.5–5 minutes. |
| Variations, physics, cinematics | Hole-in-one/albatross: roll-in, dunk off the flagstick, spin-back; reverse "green camera" cut and slow motion as the ball comes in, gold tracer and halo, confetti, title card. Eagle/birdie: stick, spin-back, release, or a holed long putt. Par: two-putt or up-and-down. Bogey: rough, bunker, three-putt. Double: water (splash + drop) or plugged bunker. Wrong answer: shank, topped dribble, skied pop-up or "more turf than ball". Drag-shaped flight (late apex, steep descent), bounces, roll-out, spin-back, brief hit-stop at impact. |
| Don't reveal rarity or score early | During the shot the panel shows only the answer as typed. Rarity, result and the scorecard update appear once the ball stops. |

**Recommendation from the new bank:** with very broad questions, rare answers are easy to find, so under-par scores will be common at the brief's thresholds (0.1% / 1% / 5% / 15%). Watch real data in the first weeks and consider tighter albatross/eagle bands (e.g. 0.02% / 0.3%) in the admin panel.

**Open lexicons are broad, not exhaustive.** A valid answer that isn't listed is marked wrong. The player can challenge it, and accepted answers are added (and that day's affected rounds re-scored at measured popularity). For truly unbounded questions, a server-side AI judge for unrecognised answers (cached into `answer_aliases`) is the natural Phase 2 addition.

**The brief said "avoid unnecessary timers"; the 25-second clock follows your later instruction.** It also closes the biggest exploit (looking answers up).


This document covers steps 1–3 of the brief: the scoring review, gameplay exploits and balancing, and the application architecture. It also lists every significant assumption and what has and hasn't been verified.

## 1. Scoring mechanic — review and refinements

| Rule in the brief | How it's implemented | Notes / refinement |
|---|---|---|
| Popularity bands | `share < 0.1%` albatross · `< 1%` eagle · `< 5%` birdie · `≤ 15%` par · `> 15%` bogey | Boundaries are explicit: exactly 0.1% is an eagle, exactly 15% is a par. All thresholds live in `scoring_config` / admin panel. |
| Incorrect +2, skip +3 | Same | Skipping always scores worse than guessing, so a player should always type *something*. That's intended (it keeps players engaged), but it means garbage guesses are rational on a hard hole. |
| Minimum one stroke; hole-in-one at one stroke | `strokes = max(1, par + result)` | **Balancing side effect:** on a par 3, an eagle and an albatross are both a hole-in-one (−2). The albatross reward is capped on par 3s. The rarer answer still wins tie-breaks through *combined popularity*. Left as specified. |
| Freeze popularity before the day opens | `rw_open_challenge` writes `popularity_snapshots` and freezes `scoring_config` into `daily_challenges.config` once, at first request after midnight UK time | Identical answers always score identically for everyone that day. Admin threshold changes only affect future days. |
| Curated weights, then smoothed history | `share = (K × seedShare + count) / (K + total)`, K = 200 virtual plays (configurable) | Labelled **estimated** while the curated estimate contributes more than 10% of the blend (fewer than ~1,800 answers to that question). The demo never shows an invented percentage. |
| Counts used for rarity | **First answers only.** Attack the Pin answers are not counted | Stops players "fishing" with attacks to distort tomorrow's rarity. |
| Normalise spelling, punctuation, aliases | `normalise()` / `rw_normalise()`: accents stripped, `&`→and, apostrophes dropped, punctuation removed, leading "the/a/an" ignored, decimals kept distinct (3.1 ≠ 31) | JS and SQL are tested for identical output on all 2,727 spellings in the bank. |
| Reasonable typos, no unrelated answers | Levenshtein ≤ 0 (≤4 letters), ≤ 1 (5–7), ≤ 2 (8+), **first letter must match, numbers must match exactly**. If two answers are equally close → "be more specific", no penalty. Per-question *reject lists* block known near-misses (e.g. "Austrailia") | Example: "Austria" vs "Australia" is never confused; "Henry VII" (not a Shakespeare play) is rejected rather than matched to Henry VI or VIII. |
| Attack the Pin — "rarer" | **Rarer = a strictly better golf result** than the answer currently held, not a lower raw percentage | Players see results, not hidden decimals; tiny differences between estimates shouldn't decide an attack. Same result tier counts as "equally rare" (+1). |
| Attack — original can't be reused | Duplicates are detected by **answer key**, so every spelling/alias of an answer already played on that hole is blocked. A duplicate does *not* consume an attack | |
| Attack — after a failed attack | Further attacks compare against the answer held; a later successful attack replaces the score **including earlier attack penalties** (literal reading of the brief) | ⚠ **Recommendation:** this makes chained attacks low-risk (fail, then land a rarer one and the penalty disappears). Consider keeping penalty strokes once incurred. It's a one-line change in `applyAttack` and `rw_attack`; I left the brief's rule in place. |
| Attack unavailable at minimum | `strokes ≤ max(1, par − 3)` | e.g. a par-3 hole-in-one or a par-5 albatross. |
| Challenges | Wrong answers can be challenged. If an admin accepts, the answer is added for future days **and every round that gave it that day is re-scored using its measured share among that day's first answers** | Prevents the "challenge an obscure valid answer and get a free albatross" exploit. |

## 2. Exploits and balancing issues

| Risk | Mitigation in this build | Further recommendation |
|---|---|---|
| **Looking answers up** (the biggest threat — no timer, per the brief) | Time-to-answer is recorded (never used as a tie-break). `rw_admin_suspicious` flags rounds with very fast median answers plus many eagles/albatrosses, or ≥ 8 holes under par | Optional timed "Tour" mode with its own leaderboard; rank registered players separately from guests |
| Probing the answer list | Online, answers never reach the browser; `rw_match` and answer tables are not readable by players (tested); submissions are rate-limited | The "be more specific" message names the matching candidates, a deliberate, tiny leak in exchange for fairness |
| Replaying the day | One official round per account per day; every decision is saved immediately, so reloading never undoes a score | Anonymous guest accounts can be recreated: turn on Supabase CAPTCHA for anonymous sign-ins and show registered-only leaderboards |
| Sharing answers with friends who play later | Share text and image are spoiler-free; answers appear only after a hole is finished | Option to hold reveals until the round ends |
| Coordinated answering to shift rarity | Today's snapshot is frozen, so it can't be affected; smoothing damps tomorrow's effect | Monitor sudden count spikes per answer |
| Handicap sandbagging | Best 8 of the last 20 rounds means deliberate bad rounds don't count unless *most* rounds are bad | Soft cap on handicap increases (e.g. +2 per 20 rounds); net prizes only after 20 rounds |
| Questions with no rarity spread | `tools/audit_questions.mjs` flags any question where every answer is a bogey. **10 such questions are parked as inactive** (e.g. tennis Grand Slams, Big Four firms) | Use real play data from `rw_admin_question_difficulty` to re-tier |
| Generic vs specific duplicates ("whale" then "blue whale") | Questions with overlapping generic and specific answers were avoided (e.g. no "ocean mammal" question); where groups exist they're aliased to one answer (e.g. Rockhopper penguin) | Keep this as an authoring rule |
| Answer sets that change over time | Time-sensitive questions carry explicit bounds ("up to 2025", "2025–26 season") | Re-verify `as_of` questions each season |
| Par 5 easier than par 4 | Curated-estimate analysis (ignores wrong answers): mean expected result par 3 +0.69, par 4 +0.31, par 5 +0.46. Par 5s also have more wrong answers in practice, so they shouldn't be automatically easier | Rebalance from real data once available |

## 3. Architecture

```
index.html ── js/app.js (router)
              ├── js/ui/        game screen, scorecard, home, practice, profile, settings, admin
              ├── js/game/      sessions (Local / Remote), profile + achievements, share, storage
              ├── js/course/    procedural hole geometry, 2.5D canvas renderer, synthesised audio
              ├── js/engine/    PURE logic: scoring, matching, daily selection, shot planner, handicap
              └── js/services/  LocalService (demo) | SupabaseService (production RPCs)
data/questions.js             curated bank (demo only; production loads it into Postgres via seed.sql)
supabase/schema.sql           tables, indexes, RLS
supabase/functions.sql        server-authoritative RPCs (rw_*)
tools/                        seed generator, question audit
tests/                        engine unit tests (node --test), SQL tests (psql), shared vectors
```

**Key decisions**

- **No build step, vanilla ES modules instead of Next.js/React/TypeScript.** This workspace can't install npm packages, and a zero-dependency static site deploys anywhere (Vercel, Netlify, GitHub Pages) and loads fast. The engine is pure and framework-free, so moving it into a Next.js/TypeScript app later means wrapping the UI, not rewriting the logic.
- **Canvas 2D perspective renderer instead of Three.js.** The brief allows a lighter 2.5D engine. It uses true perspective projection with near-plane clipping, a dynamic camera (fly-in, broadcast-style cut to the tee, three-quarter tracking on long shots, overhead summary), procedurally generated original links holes (fairway with mowing stripes, rough, dunes, gorse, bunkers, water, green, flag, sea) and a stylised golfer. There are no image assets, licences or protected course layouts.
- **The result is decided before the animation.** `planHole(par, strokes)` builds a shot sequence whose length always equals the score (tested for every par/score combination); the renderer only illustrates it. Skip, reduced-motion and instant modes play the same plan.
- **Server-authoritative scoring.** Online, the browser sends text and receives decisions. The JS engine and SQL functions implement the same rules and are cross-checked by replaying a server round through the JS engine.
- **Sound** is synthesised with WebAudio (swing, strike, landing, sand, splash, cup, crowd), so there are no audio files.

## 4. Assumptions

- Rareway #001 = 30 November 2026 (`launch_date`, configurable). Rollover at midnight UK time.
- Phase 1 has one course, *The Coastal Open* (original British links), with par sequence 4-3-5-4-4-3-4-5-4 (five 4s, two 3s, two 5s = 36). Hole layouts are generated per day.
- Difficulty maps to par: 1 → par 3, 2 → par 4, 3 → par 5.
- Handicap differential = gross − 36 until a per-day course rating exists. Provisional index = best 40% of rounds once 3 rounds are played.
- Share emoji: ⛳ hole-in-one, 💎 albatross, 🦅 eagle, 🟢 birdie, ⚪ par, 🟠 bogey, 🔴 double, ⚫ triple+.
- Practice Range gives 3 attacks, refilled when used up; nothing counts towards rankings.
- Popularity weights in the bank are **my curated estimates**, not measured data, and are labelled as such in the game.

## 5. Verification status

| Area | Status |
|---|---|
| Engine unit tests | 14 suites pass (`npm test`): thresholds and boundaries, every par × outcome, all Attack the Pin rules, duplicates, expiry, tie-breaks, shot plans = strokes, handicap, daily selection |
| SQL tests | 78 checks pass on PostgreSQL 16 with a Supabase shim (`npm run test:sql`): JS/SQL normalisation parity (2,727 aliases), match vectors, tiers, a full server round replayed through the JS engine with identical strokes, ownership, hole order, leaderboard ranks, dispute re-scoring, rate limiting, answer-table lockdown |
| Browser | Full scripted rounds in headless Chrome (desktop and mobile), practice, settings, reduced motion, reload-resume. No console errors |
| **Not verified** | A live Supabase project (PostgREST + anonymous auth + `SupabaseService`/`RemoteSession`). The SQL was tested on plain Postgres with a shim, not on Supabase itself. **Answer lists have not been checked against their named sources** (`lastVerified` is empty for every question). Sound was not listened to. |
