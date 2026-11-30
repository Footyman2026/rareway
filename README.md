# Rareway — *The rarest answers go the furthest.*

A daily general-knowledge golf game. Nine open-ended questions ("Name something you'd find in a pantry"), nine holes, par 36, **20 seconds a shot**. Every question hides **one rarest answer**, the only way to make a hole-in-one (an albatross on a par 5). Every other accepted answer scores by how few players give it. Wrong guesses are free practice swings. Three times a round you can **Attack the Pin**: swap a good answer for a rarer one, and risk dropping shots.

This is the **Phase 1 playable build**: an animated 2.5D links course, the full scoring engine, answer validation, Attack the Pin, live and final scorecards, sharing, practice mode, local profile, handicap and achievements, plus a tested, server-authoritative Supabase backend ready to connect.

Design decisions, the exploit review and assumptions are in **[docs/DESIGN.md](docs/DESIGN.md)**.

## Run it locally

You need any static web server; ES modules don't load from `file://`.

```bash
cd rareway
python -m http.server 5173        # or: npx serve -l 5173 .
# open http://localhost:5173
```

Useful while testing:
- `http://localhost:5173/?date=2026-12-05#/play` plays any day's course (demo mode only).
- **Settings → Reset this device** clears saved rounds.
- **Admin** (footer link) edits thresholds and lists the question bank and challenges (demo mode: stored on this device).

## Tests

```bash
npm test                 # engine unit tests (Node 18+, no dependencies)
npm run audit            # question-bank audit: duplicates, alias clashes, rarity spread, balance
npm run test:sql         # SQL tests: needs psql + a local Postgres 15/16 with fuzzystrmatch & unaccent
```

## Deploy (static front-end)

**Vercel:** import the folder as a project, framework "Other", no build command, output directory `.`. **Netlify / GitHub Pages:** publish the folder as-is.

Out of the box it runs in **demo mode**: the question bank ships to the browser and rarity is labelled *estimated*. That's fine for testing, but **not** for a public competition.

## Go live with Supabase (server-authoritative scoring)

1. Create a Supabase project. In **Authentication → Providers**, enable **Anonymous sign-ins** (guests), and ideally CAPTCHA.
2. In the SQL editor, run in order:
   1. `supabase/schema.sql`
   2. `supabase/functions.sql`
   3. `supabase/seed.sql` (regenerate any time with `npm run seed` after editing `data/questions.js`)
3. Make yourself an admin: `update profiles set is_admin = true where id = '<your auth user id>';`
4. Put your project URL and anon key in `config.js`:
   ```js
   window.RAREWAY_CONFIG = { supabaseUrl: 'https://xxxx.supabase.co', supabaseAnonKey: 'eyJ…' };
   ```
   The browser then stops loading the answer bank entirely. Every answer is matched, scored and recorded by the `rw_*` functions.
5. Optional: pre-open each day's course at midnight UK time with `pg_cron`. Otherwise it opens and freezes on the first request of the day.
   ```sql
   select cron.schedule('rareway-open', '1 0 * * *', $$ select rw_open_challenge((now() at time zone 'Europe/London')::date) $$);
   ```
   Note: pg_cron runs in UTC, so in British Summer Time this runs at 01:01 UK time. The first-request fallback covers the gap.

⚠ The online path (`SupabaseService` + `RemoteSession`) has been tested at SQL level on PostgreSQL 16, but **not yet against a live Supabase project**. Do a full round on a staging project before launch.

## Running the game day to day (no code edits)

| Task | How |
|---|---|
| Schedule a day | Automatic: `rw_schedule_day(date)` picks questions by difficulty, avoids anything used in the last 30 days and avoids back-to-back categories. To hand-pick, insert into `daily_challenge_holes` before the day opens. |
| Add or edit questions | Open lexicons: `data/lexicons.js`. Other questions: `data/questions.js`. Then run `npm run audit` and `npm run seed`, and run `seed.sql` again (idempotent). |
| Thresholds, clock and attacks | `select rw_admin_set_config('{"t_eagle":0.008,"shot_clock_seconds":20}');` Applies from the next day that opens. |
| Pin a rarest answer | `select rw_admin_set_rarest('open-pantry', 'saffron');` (null = automatic). Applies to days not yet opened. |
| Missing answers players try | `select rw_admin_unrecognised(current_date - 7, current_date);` |
| Review reported answers | `select * from answer_disputes where status = 'open';` then `select rw_admin_resolve_dispute(<id>, true, 'Canonical Name', 'note');` Accepted answers are added from the next day. |
| Metrics | `rw_admin_metrics(from, to)`: daily players, completion, attack usage and success, returning players. `rw_admin_question_difficulty(from, to)` and `rw_admin_suspicious(date)` too. |

## What's in Phase 1 vs later

| Brief item | Status |
|---|---|
| Premium homepage, one animated nine-hole course, daily nine | ✅ |
| Rarity scoring, answer validation, Attack the Pin | ✅ client and server, tested |
| Live scorecard, end-of-round results, spoiler-free share (text, WhatsApp, PNG for Instagram) | ✅ |
| Replayable demo, responsive mobile layout, reduced motion, sound off, skip | ✅ |
| Open-ended questions | ✅ 20 broad lexicons (~3,900 answers) + letter variants: 68 in daily rotation. Lexicons are broad, not exhaustive; challenges add missing answers |
| 25-second shot clock, "Did you mean…?" | ✅ client and server |
| Cinematic animations and sound per club and result | ✅ timed to the agreed durations; see docs/DESIGN.md |
| Practice Range, How to play, Settings, Profile, Achievements | ✅ (profile and achievements stored locally in demo mode) |
| Server-side scoring, daily scheduling, global leaderboard, handicap, admin functions | ✅ in SQL. No online leaderboard page or online admin UI yet |
| User accounts / login page | ⏳ Guests via anonymous auth; upgrade-to-registered flow not built |
| Clubs, match play, weekly opens, cosmetics, subscriptions | ⏳ Tables exist, no gameplay yet (Phases 3–4) |

## Project layout

```
index.html, config.js, css/, assets/, manifest.webmanifest, sw.js   front-end shell (PWA)
js/engine/     pure game logic, shared rules with SQL
js/course/     hole generator, 2.5D renderer, synthesised audio
js/game/       sessions, profile/achievements, sharing, storage
js/ui/         screens
js/services/   demo (local) and Supabase services
data/          curated question bank
supabase/      schema, functions, generated seed
tools/         seed generator, bank audit
tests/         unit tests, SQL tests, shared vectors
docs/          design notes
```

## Balance (revision 4)

- `npm run simulate` runs 20,000 simulated rounds through the real engine and question bank.
- `docs/BALANCE.md` has the results, the player-model assumptions and the two band presets.
- Admin → Scoring bands sets the bands, the time-out penalty and the mulligan rules. Online, the same settings are in `rw_admin_set_config` (`b_eagle`, `b_birdie`, `b_par`, `b_bogey`, `timeout_rel`, `attack_same_penalty`, `mulligan_timeout_penalty`, `mulligan_min_rel`).
- Changes apply to days not yet opened.
