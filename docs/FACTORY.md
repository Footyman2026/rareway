# Rareway Question Factory

The Question Factory turns open datasets into broad, open-ended questions and stores them in Supabase for review. Every question needs at least **300** possible answers, and the selection aims for an **average of 2,500**. Difficulty comes from rarity within a huge list, not from a narrow list.

## Pipeline

```
download (bulk files, cached) → import → generate candidates → validate → select N → load.sql → Supabase (pending)
                                                                                        → review → live
```

| Step | Code | What it does |
|---|---|---|
| Sources | `factory/registry.json` | Every dataset with its licence, licence URL, commercial use, attribution and verification status. |
| Download | `factory/core.py: fetch` | Downloads bulk dump files once, then caches them. Records the URL, size, SHA-256 and download date. No record-by-record API paging; Data Commons is the one exception (see the source table). |
| Import and generate | `factory/sources/*.py` | Each source parses its own file format and fills curated question templates. |
| Answers | `core.build_answers` | Merges duplicates (same normalised name). Drops aliases that two answers both claim, or that are another answer's name. Keeps at most 6,000 answers and 1 alias per answer, to save storage. |
| Rarity | each source | A real prominence signal, log-compressed into `seed_weight`. The weight's first role is to rank answers; real play data replaces it over time (smoothing prior). |
| Validate | `factory/validate.py`, `tools/factory_validate.mjs` | Runs the checks below. The exclusive-minimum and band checks use **the game's own JS engine**. |
| Select | `validate.select` | Takes the biggest questions first, round-robin by category: about 200 by default. At most 6 per question structure ("family") and at most 30% from any one source. Stops when the 350 MB storage budget is reached. |
| Load | `factory/emit.py` → `load.sql` | Runs in one transaction with a storage guard. New questions are `pending` and inactive. Alias keys are computed by `rw_normalise()` on the server. |
| Publish | `supabase/factory.sql` | A question is played only if it is **approved** *and* its source has `commercial_ok`, `licence_verified` and `status = 'active'` (`rw_question_publishable`). |

## Sources

| id | Data used | Popularity signal | Licence (as recorded) | Default |
|---|---|---|---|---|
| wordnet | noun hierarchy (kinds of X, named instances of X) | sense-tagged corpus counts | WordNet licence (BSD-style) | active |
| geonames | cities15000 + countryInfo | population | CC BY 4.0 | active |
| naturalearth | ranges, deserts, seas, straits, peaks, rivers, lakes, countries | map scale rank | public domain | active |
| musicbrainz | artist JSON dump (core fields only) | number of relationships and links | CC0 (core data) | active |
| gbif | Backbone Taxonomy: animals | languages with a common name | CC BY 4.0 | active |
| col | Catalogue of Life ColDP: plants and fungi | languages with a common name | CC BY 4.0 | active |
| openfootball | football.json: clubs per league | seasons in the league | CC0 / public domain | active |
| openlibrary | reading-log, works and authors dumps | reading-log entries | CC0 | active |
| usda-fdc | SR Legacy foods and nutrients | records per food | public domain | active |
| datacommons | one batched API call per variable (no bulk dump exists) | value | mixed: each provider's own terms | **blocked** |
| kaggle | datasets listed in `factory/kaggle.json` (empty); licence read from Kaggle and checked against an allow-list | configured column | per dataset | **disabled** |

Licence notes:
- **Not yet verified:** every source starts with `licence_verified: false`. The `licence_checked` field records what I checked while building this; it is evidence for the reviewer, not a verification. Read each licence page, then run `python -m factory verify-licence <id> --by "Your Name"` and commit `factory/registry.json`. Alternatively, in Supabase, run `update data_sources set licence_verified = true where id = '<id>'`.
- **Non-commercial data is never imported:** the `commercial_ok` check fails, so such questions are never even loaded. This also excludes:
  - GBIF occurrence data (it includes CC BY-NC records);
  - MusicBrainz tags, ratings and annotations (these are CC BY-NC-SA).
- **Attribution:** CC BY sources (GeoNames, GBIF, Catalogue of Life) need a credit line on an About or credits page. The text is in `attribution`.

## Checks (every candidate)

| Check | Rule |
|---|---|
| licence | Source is commercial-use and active. Licence verification is enforced again at publish time. |
| answers | At least 300 answers (`--min-answers`). |
| not_repetitive | No "beginning with the letter …" or single-year variants. |
| popularity_spread | Coefficient of variation ≥ 0.30, so rarity means something. |
| content | No answer or alias on `factory/blocklist.txt`. |
| clean_answers | At most 5% of answers are mostly digits. |
| new_question | The text isn't already in the built-in bank. |
| exclusive_minimum | The JS engine designates the rarest answer, and exactly one answer can make the minimum on a par 3, 4 and 5. |
| bands | Eagle and birdie bands hold at most 6% of player responses, so birdies stay hard. |
| near_duplicate | Questions whose top-60 answers overlap by more than 60% are dropped, keeping the bigger one. |

Difficulty is estimated from the shape of the answer list (`validate.grade`) until real play data exists.

## Running it

**GitHub Actions** (recommended; the dumps total several GB):
1. Add the repository secret **SUPABASE_DB_URL**. In Supabase, go to Connect → Connection string → Session pooler, and fill in your database password.
2. Go to Actions → **Question Factory** → Run workflow, tick **setup_database**, and run it once. This creates the tables and loads the built-in bank.
3. Run it again with **load** ticked. Each source runs as its own job, then one job validates and selects about 200. The report appears on the run's summary page and is also attached as `factory-output`.
4. Review the questions in Supabase's SQL editor:
   ```sql
   select * from factory_review_queue;                    -- pending questions with their most popular and rarest answers
   select factory_review('gn-cities-gb', true, 'checked'); -- approve (false = reject)
   ```
5. A monthly scheduled run (on the 2nd) refreshes the candidates without loading them.

**On a PC** (Python 3.10+, Node 18+, psql):
```
python -m factory sources
python -m factory run --sources wordnet,naturalearth,openfootball --target 100
cd build/factory/out/load && psql "<connection string>" -f load.sql
```

## Adding a dataset

1. Add an entry to `factory/registry.json` with its licence, licence URL, `commercial_ok` and attribution.
2. Write `factory/sources/<name>.py` with a `run()` that returns `(fetched_files, [Question…])`:
   - use `fetch()` for bulk files;
   - use `build_answers()` for answers;
   - use `popularity_weight()` for each answer's popularity signal.
3. Register it in `RUNNERS` in `factory/__main__.py`.
4. Add a small fixture in `tests/factory_fixtures.py`, then run `python3 tests/sql_test.py`.

## Storage (Supabase free plan: 500 MB)

- **Guard:** `load.sql` estimates its own size (about 260 bytes per answer and 200 per alias) and refuses to load if the database would pass 80%.
- **Report:** `select rw_storage_report();` shows usage by table, and the load and setup jobs print it.
- **Estimate:** each answer with its alias takes about 0.7 KB, so 200 questions at 2,500 answers each comes to roughly 350 MB. That is why the default target is 200; the selection stops early if the budget runs out. More questions need Supabase Pro (8 GB).

## Tested here, and what wasn't

- **Tested:**
  - The whole pipeline, run on synthetic fixtures in each source's real file format (`tests/factory_fixtures.py`).
  - `load.sql` applied twice to Postgres 16 (it's idempotent).
  - The licence and review gates.
  - The storage report.
  - Python–JS normalisation parity.
- **Not tested:**
  - Downloading the real datasets: this workspace has no internet access, so the first real run is the GitHub Action.
  - The real file layouts, which may differ in detail from what the parsers expect. Each source fails on its own without stopping the others, and the report says which one failed.
  - The quality of the generated questions. Review them before approving.
