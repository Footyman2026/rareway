# Chainoodle — prototype build notes (1 Dec 2026)

> **Renamed 1 Dec 2026:** the working name changed from *Chain Reaction* to **Chainoodle**
> ("chainoodle." — *Think. Link. Repeat.*). The brand is configurable pending trademark and
> domain checks: see [BRAND.md](BRAND.md). Internal names (`cr_*` tables and RPCs,
> `chain:*` storage keys, the `/chain/` path) are unchanged so nothing in the database or
> players' saved games breaks. Gameplay, scoring, the 30-second timer and the question
> infrastructure are unchanged.

**30 seconds. 5 answers. 1 perfect chain.** Prototype for founder testing at
`https://chainoodle.com/` (add `?demo=1` for the offline demo; `#/test` plays the test round).
Rareway stays live at `https://chainoodle.com/rareway/`; old `footyman2026.github.io/rareway/`
links forward to the custom domain. The pre-transformation
code is preserved on branch **`rareway-legacy`**.

## What was reused (not rebuilt)
| Rareway piece | Used for |
|---|---|
| Question bank, Question Factory, licence registry, data sources | Chainoodle questions and the Data Sources page |
| `rw_match` / `js/engine/match.js` (aliases, accents, plurals, careful typo tolerance) | Answer validation, duplicate detection across spellings |
| `rw_rank_answers` / `assignBands` (count-based allocation, md5 tie-break, recognisable best answer) | Rarity tiers and the Mythical answer — the Revision 5 allocation is exactly the brief's 10/30/40/15/5 |
| Supabase project, anonymous guest auth, profiles, admin check, rate-limit table | Accounts, security, admin |

Golf UI, scoring, handicaps and terminology are not used in `/chain/`.

## Key decisions
- **Separate prototype, same repo and database.** `/chain/` is its own app; `supabase/chain.sql` adds `cr_*` tables and RPCs. No Rareway table is changed except an optional `questions.cr_excluded` flag.
- **Tiers** map one-to-one onto Rareway's bands: rarest→Mythical, eagle→Legendary, birdie→Epic, par→Rare, bogey→Uncommon, double→Common.
- **Scoring** = base × multiplier (link position), rounded half-up (`floor(x + 0.5)`), + 50 for five links. JS and SQL produce identical results (tested). Maximum per category is calculated from each question's actual tier counts.
- **Eligibility**: approved, licence-verified, **30+ accepted answers**. Rareway's shorter lists that were only retired from golf's broad-question test (European capitals, elements…) are eligible — five answers in 30 s suits them well. Questions pulled for quality (WordNet clothing/vehicles/furniture/devices) are not.
- **Daily mix**: 1 easy (difficulty 1), 3 moderate (2), 1 challenging (3–4); different categories and families; no repeat within 30 days; deterministic per date; admin can swap a question before a day opens.
- **Server clock**: the deadline is set by the server when the question is revealed; refreshing never restarts it; answers are accepted up to 1.5 s after the deadline (network grace); `cr_end_round` only closes a round if the server agrees time is up.
- **One scored attempt per player per day.** Friend-challenge links for an earlier day create an unranked "replay" so the head-to-head still works.
- **Mythical answers** stay secret until the day ends (revealed on the results screen from the next day). Practice reveals them immediately.
- **Friend challenges**: category battles → most wins → total points → draw; answers revealed only when both have finished; head-to-head record per pair.
- **Offline demo / practice** run the same rules on the public question bank with the device clock — clearly labelled DEMO, never ranked.
- **Sound** is generated in the browser (Web Audio): nothing to license.

## Assumptions
- "Easy / moderate / challenging" reuse the existing 1–4 difficulty grades.
- Guests are anonymous Supabase users; "account creation" is a display name (prompted after round 1). No email sign-up yet.
- Unrecognised answers are aggregated per question for review (`cr_admin_unrecognised`).
- An answer added to a question after its day was frozen scores as Uncommon that day.

## Testing
- `node --test tests/brand.test.mjs` — 5 brand tests (generated files match `brand.json`, metadata, no old name in public files, icon sizes, share text never contains answers).
- `node --test tests/chain.test.mjs` — 13 engine tests (brief example 473, 718/3,590 maxima, rounding, order, duplicates, timer expiry, fuzzy safety, comparison).
- `python3 tests/chain_sql_test.py` — 44 database tests (scheduling, frozen snapshots, server clock and grace, scoring parity with JS, duplicates, one attempt, results, leaderboard, friend challenges, admin, analytics, security).
- Playwright: full five-round games on a 390×844 phone and 1280-wide desktop (demo mode), practice, every page.

## Question difficulty rebalance (1 Dec 2026)
Early testers found the questions too hard. Chainoodle is now a casual game: difficulty comes from
recalling five answers, finding rare ones, ordering them and beating friends — not from specialist
wording. Details and figures: [CHAINOODLE_QUESTIONS.md](CHAINOODLE_QUESTIONS.md); every question's
decision: [chainoodle-question-audit.csv](chainoodle-question-audit.csv).

- **Rules** (`js/engine/accessibility.js`, mirrored in `factory/accessibility.py`): ≤ 9 words / 48
  characters; no numbers, dates, thresholds, brackets or specialist terms; ≥ 15 recognisable answers;
  ≥ 5 answers a casual player recalls in 30 s; ≥ 25 answers in all; one recognisable Mythical.
- **Grading by recall, not list size.** Answer weights are the estimated % of casual players naming
  each answer within 30 s; "core recall" decides Easy / Moderate / Challenging. Editorial estimates
  until real rounds exist — then recalibrate from accepted-answers-per-question in the analytics.
- **New bank:** 100 questions (`data/chainoodle/`), 13,000+ answers, 4,700+ coverage probes
  (`tests/chainoodle_probes.mjs`) through the real matcher; big existing lists reused for coverage.
- **Audit:** all 300 existing questions classified — 7 approved (plainer wording), 43 superseded by a
  new question, 250 quarantined. Nothing deleted; Rareway unchanged. Factory questions need an
  editorial recall grade before Chainoodle can use them (`questions.cr_status`, `cr_difficulty`).
- **Daily mix:** Easy, Easy, Moderate, Easy, Moderate; one day in five the last is Challenging.
  Same rule in the demo (`chain/js/services.js`) and on the server (`cr_schedule_day`).
- **Scoring unchanged** (tiers, points, multipliers, bonus), so one change can be measured at a time.
  The Mythical candidate pool is limited to recognisable answers (`cr_pool`), in line with Revision 5.
- **Test round:** `/chain/?demo=1#/test` — Name a fruit · an animal beginning with S · a board game ·
  a Disney film · a festival or celebration (3 Easy, 2 Moderate).
- **Database:** `supabase/chain.sql` (updated), then `chainoodle_bank_1.sql`, `chainoodle_bank_2.sql`,
  `chainoodle_audit.sql`. Regenerate with `node tools/chainoodle_sql.mjs`. New questions are stored
  inactive for Rareway (`chainoodle-only`).
- **Not done:** Challenging share is 9% (target 10%); weights are estimates; the live database was updated on 1 Dec 2026; Factory lists (e.g. "Name a famous writer") need
  familiarity weighting before they can join.

## Outstanding / not done yet
- **Live database**: applied 1 Dec 2026 12:40 via Actions → "Chainoodle database" (chain.sql, bank, audit). Re-run that workflow after regenerating the bank. `?demo=1` still forces the offline demo.
- **Name/trademark**: "Chainoodle" is the working brand. Trademark (UK IPO, EUIPO, USPTO), domain and social-handle checks are still to do; until then everything is driven from `chain/brand.json`.
- **Question coverage**: rebalanced 1 Dec 2026 (100 accessible questions across nine categories); more batches needed for a month of fresh days.
- **Email/social accounts**, push reminders and a domain are not set up (budget: £0 spent). The game now has a web manifest and icons, so it can be added to a home screen, but there is no offline service worker.
- Practice may occasionally use a question that also appears in a daily challenge (the browser can't see the server's schedule).
- Animation timings follow the brief's targets but haven't been measured on a low-end phone.
