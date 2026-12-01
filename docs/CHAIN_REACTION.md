# Chain Reaction — prototype build notes (1 Dec 2026)

**30 seconds. 5 answers. 1 perfect chain.** Prototype for founder testing at
`https://footyman2026.github.io/rareway/chain/` (add `?demo=1` for the offline demo).
Rareway stays live at `/rareway/` until Chain Reaction is approved; the pre-transformation
code is preserved on branch **`rareway-legacy`**.

## What was reused (not rebuilt)
| Rareway piece | Used for |
|---|---|
| Question bank, Question Factory, licence registry, data sources | Chain Reaction questions and the Data Sources page |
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
- `node --test tests/chain.test.mjs` — 13 engine tests (brief example 473, 718/3,590 maxima, rounding, order, duplicates, timer expiry, fuzzy safety, comparison).
- `python3 tests/chain_sql_test.py` — 44 database tests (scheduling, frozen snapshots, server clock and grace, scoring parity with JS, duplicates, one attempt, results, leaderboard, friend challenges, admin, analytics, security).
- Playwright: full five-round games on a 390×844 phone and 1280-wide desktop (demo mode), practice, every page.

## Outstanding / not done yet
- **Live database**: `supabase/chain.sql` must be applied (awaiting approval). Until then the site falls back to the offline demo automatically.
- **Name/trademark**: "Chain Reaction" is provisional — it is also the name of a long-running TV word game show and several apps. Check before spending on branding.
- **Question coverage**: the pool is Nature/Geography-heavy; more checked everyday lists are needed (see the month-of-questions plan).
- **OG image** (`chain/og.png`) not yet designed — links show no preview image until it is.
- **Email/social accounts**, push reminders, a domain and a PWA install are not built (budget: £0 spent).
- Practice may occasionally use a question that also appears in a daily challenge (the browser can't see the server's schedule).
- Animation timings follow the brief's targets but haven't been measured on a low-end phone.
