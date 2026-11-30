-- Rareway — database schema (Supabase / PostgreSQL 15+)
-- Run order: schema.sql → functions.sql → seed.sql
-- All gameplay writes go through SECURITY DEFINER functions (functions.sql).
-- Clients never read answer tables directly: RLS is enabled with no public policies.

create extension if not exists fuzzystrmatch;
create extension if not exists unaccent;
create extension if not exists pgcrypto;

-- ───────────────────────── Configuration ─────────────────────────
create table if not exists scoring_config (
  id                        smallint primary key default 1 check (id = 1),
  t_albatross               numeric not null default 0.001,
  t_eagle                   numeric not null default 0.01,
  t_birdie                  numeric not null default 0.05,
  t_par                     numeric not null default 0.15,
  incorrect_rel             int not null default 2,
  skip_rel                  int not null default 3,
  attacks_per_round         int not null default 1,   -- the mulligan
  attack_same_penalty       int not null default 1,
  attack_incorrect_penalty  int not null default 2,
  smoothing_prior           int not null default 200,
  handicap_window           int not null default 20,
  handicap_best             int not null default 8,
  handicap_min_rounds       int not null default 3,
  submit_rate_per_minute    int not null default 30,
  shot_clock_seconds        int not null default 20,
  clock_grace_seconds       int not null default 5,     -- network allowance after the clock hits zero
  launch_date               date not null default '2026-11-30',
  updated_at                timestamptz not null default now(),
  updated_by                uuid,
  timeout_rel               int not null default 2,      -- no accepted answer before the clock ran out
  constraint thresholds_ordered check (0 < t_eagle and t_eagle < t_birdie and t_birdie < t_par and t_par < 1)
);
insert into scoring_config (id) values (1) on conflict do nothing;
-- upgrades from the first build
alter table scoring_config add column if not exists shot_clock_seconds int not null default 20;
alter table scoring_config add column if not exists clock_grace_seconds int not null default 5;
alter table scoring_config add column if not exists timeout_rel int not null default 2;
alter table scoring_config drop constraint if exists thresholds_ordered;
alter table scoring_config add constraint thresholds_ordered check (0 < t_eagle and t_eagle < t_birdie and t_birdie < t_par and t_par < 1);
update scoring_config set shot_clock_seconds = 20 where shot_clock_seconds = 25;
update scoring_config set attacks_per_round = 1 where attacks_per_round = 3;
-- Revision 4: rank-based rarity bands (fractions of player responses, rarest first;
-- double bogey = the rest), triple bogey on time-out, mulligan restrictions.
alter table scoring_config add column if not exists b_eagle  numeric not null default 0.005;
alter table scoring_config add column if not exists b_birdie numeric not null default 0.045;
alter table scoring_config add column if not exists b_par    numeric not null default 0.25;
alter table scoring_config add column if not exists b_bogey  numeric not null default 0.45;
alter table scoring_config add column if not exists mulligan_min_rel int not null default 0;          -- only on holes at par or worse
alter table scoring_config add column if not exists mulligan_timeout_penalty int not null default 1;
alter table scoring_config add column if not exists scoring_version int not null default 3;
alter table scoring_config drop constraint if exists bands_valid;
alter table scoring_config add constraint bands_valid check (b_eagle >= 0 and b_birdie >= 0 and b_par >= 0 and b_bogey >= 0 and b_eagle + b_birdie + b_par + b_bogey <= 1);
update scoring_config set timeout_rel = 3, skip_rel = 3, scoring_version = 4 where scoring_version < 4;
-- Revision 5: final scoring system. Allocation is by ANSWER COUNT (rarest first, after the
-- exclusive best answer is reserved): eagle 10 · birdie 30 · par 40 · bogey 15 · double 5.
-- Already-open challenges keep the config frozen in daily_challenges.config.
alter table scoring_config add column if not exists b_double numeric not null default 0.05;
alter table scoring_config add column if not exists best_lo numeric not null default 0.05;   -- exclusive best answer window
alter table scoring_config add column if not exists best_hi numeric not null default 0.15;   -- (fractions of the rarest-first ranking)
alter table scoring_config add column if not exists best_pool int not null default 150;    -- only the 150 most popular answers are eligible
alter table scoring_config add column if not exists rarity_method text not null default 'blended';
alter table scoring_config add column if not exists animation jsonb not null
  default '{"practice":0.25,"triple":0.8,"double":1.0,"bogey":1.2,"par":1.5,"birdie":1.8,"eagle":2.2,"hio":3.5}';
alter table scoring_config drop constraint if exists bands_valid;
update scoring_config set b_eagle = 0.10, b_birdie = 0.30, b_par = 0.40, b_bogey = 0.15, b_double = 0.05,
       best_lo = 0.05, best_hi = 0.15, scoring_version = 5 where scoring_version < 5;
alter table scoring_config alter column b_eagle set default 0.10;
alter table scoring_config alter column b_birdie set default 0.30;
alter table scoring_config alter column b_par set default 0.40;
alter table scoring_config alter column b_bogey set default 0.15;
alter table scoring_config alter column scoring_version set default 5;
alter table scoring_config add constraint bands_valid check (b_eagle >= 0 and b_birdie >= 0 and b_par >= 0 and b_bogey >= 0 and b_double >= 0
  and abs(b_eagle + b_birdie + b_par + b_bogey + b_double - 1) <= 0.0005);
alter table scoring_config drop constraint if exists best_window_valid;
alter table scoring_config add constraint best_window_valid check (best_lo >= 0 and best_hi >= best_lo and best_hi <= 1);
alter table scoring_config drop constraint if exists rarity_method_valid;
alter table scoring_config add constraint rarity_method_valid check (rarity_method in ('blended', 'estimate', 'player-led'));

-- ───────────────────────── Players ─────────────────────────
create table if not exists profiles (
  id               uuid primary key,                    -- = auth.users.id (guests via anonymous sign-in)
  display_name     text check (char_length(display_name) between 1 and 30),
  is_admin         boolean not null default false,
  is_guest         boolean not null default true,
  handicap_index   numeric(4,1),
  handicap_provisional boolean not null default true,
  attack_streak    int not null default 0,
  best_gross       int,
  created_at       timestamptz not null default now()
);

-- ───────────────────────── Question bank ─────────────────────────
create table if not exists questions (
  id             text primary key,
  text           text not null,
  category       text not null,
  difficulty     smallint not null check (difficulty between 1 and 4),   -- 1 accessible · 2 moderate · 3 difficult · 4 exceptional
  source         text,
  as_of          text,
  last_verified  date,
  active         boolean not null default true,
  inactive_reason text,
  rarest_key     text,                    -- admin-pinned rarest answer (null = automatic)
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table questions drop constraint if exists questions_difficulty_check;
alter table questions add constraint questions_difficulty_check check (difficulty between 1 and 4);
alter table questions add column if not exists family text;   -- question-structure family: at most one per day
create index if not exists questions_active_difficulty on questions (active, difficulty);

create table if not exists valid_answers (
  question_id  text not null references questions(id) on delete cascade,
  key          text not null,
  canonical    text not null,
  seed_weight  numeric not null check (seed_weight > 0),   -- curated estimate of relative popularity
  active       boolean not null default true,
  added_from_dispute bigint,
  primary key (question_id, key)
);

-- Every accepted spelling, including the canonical one, normalised by rw_normalise().
create table if not exists answer_aliases (
  question_id  text not null,
  answer_key   text not null,
  alias        text not null,
  alias_norm   text not null,
  primary key (question_id, alias_norm, answer_key),
  foreign key (question_id, answer_key) references valid_answers(question_id, key) on delete cascade
);
create index if not exists answer_aliases_lookup on answer_aliases (question_id, alias_norm);

-- Known wrong answers that must never be fuzzy-matched to a valid one (e.g. "Austrailia").
create table if not exists rejected_answers (
  question_id text not null references questions(id) on delete cascade,
  reject_norm text not null,
  primary key (question_id, reject_norm)
);

-- Running totals of first answers (attacks excluded) used to build future snapshots.
create table if not exists answer_counts (
  question_id text not null,
  answer_key  text not null,
  count       bigint not null default 0,
  primary key (question_id, answer_key),
  foreign key (question_id, answer_key) references valid_answers(question_id, key) on delete cascade
);

-- ───────────────────────── Courses and daily challenges ─────────────────────────
create table if not exists courses (
  id     text primary key,
  name   text not null,
  theme  text not null
);
create table if not exists holes (
  course_id   text not null references courses(id) on delete cascade,
  number      smallint not null check (number between 1 and 18),
  par         smallint not null check (par between 3 and 5),
  primary key (course_id, number)
);
alter table holes add column if not exists difficulty smallint not null default 2 check (difficulty between 1 and 4);

create table if not exists daily_challenges (
  id          bigserial primary key,
  play_date   date not null unique,
  number      int not null,
  course_id   text not null references courses(id),
  status      text not null default 'scheduled' check (status in ('scheduled', 'open', 'closed')),
  opened_at   timestamptz,
  config      jsonb,           -- scoring_config frozen when the challenge opens
  created_at  timestamptz not null default now()
);
create table if not exists daily_challenge_holes (
  challenge_id  bigint not null references daily_challenges(id) on delete cascade,
  hole_number   smallint not null,
  par           smallint not null,
  question_id   text not null references questions(id),
  primary key (challenge_id, hole_number)
);
create index if not exists dch_question on daily_challenge_holes (question_id);

-- Frozen popularity for each answer of each question on a given day.
create table if not exists popularity_snapshots (
  challenge_id  bigint not null references daily_challenges(id) on delete cascade,
  question_id   text not null,
  answer_key    text not null,
  share         numeric not null check (share >= 0 and share <= 1),
  is_estimated  boolean not null,
  sample_size   bigint not null default 0,
  is_rarest     boolean not null default false,   -- the ONE answer that can make the minimum score
  primary key (challenge_id, question_id, answer_key)
);
alter table questions add column if not exists rarest_key text;
alter table popularity_snapshots add column if not exists is_rarest boolean not null default false;
alter table popularity_snapshots add column if not exists rank_rare int;   -- 0 = rarest (Revision 5)
alter table popularity_snapshots add column if not exists band text check (band in ('rarest', 'eagle', 'birdie', 'par', 'bogey', 'double'));
create unique index if not exists one_rarest_per_question on popularity_snapshots (challenge_id, question_id) where is_rarest;

-- ───────────────────────── Rounds ─────────────────────────
create table if not exists rounds (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references profiles(id) on delete cascade,
  challenge_id        bigint not null references daily_challenges(id),
  official            boolean not null default true,
  current_hole        smallint not null default 1,
  attacks_left        smallint not null,
  attacks_used        smallint not null default 0,
  attacks_improved    smallint not null default 0,
  started_at          timestamptz not null default now(),
  finished_at         timestamptz,
  unique (user_id, challenge_id)                     -- one official attempt per day
);
create index if not exists rounds_challenge on rounds (challenge_id) where finished_at is not null;

create table if not exists round_holes (
  round_id     uuid not null references rounds(id) on delete cascade,
  hole_number  smallint not null,
  par          smallint not null,
  question_id  text not null,
  status       text not null default 'pending' check (status in ('pending', 'answered', 'banked', 'done')),
  strokes      smallint,
  best_key     text,
  best_share   numeric,
  best_estimated boolean,
  best_tier    text,
  opened_at    timestamptz,                 -- question released and shot clock started
  practice_swings int not null default 0,   -- unrecognised answers (no penalty)
  attack_opened_at timestamptz,             -- Attack the Pin clock
  primary key (round_id, hole_number)
);

create table if not exists submitted_answers (
  id            bigserial primary key,
  round_id      uuid not null references rounds(id) on delete cascade,
  hole_number   smallint not null,
  kind          text not null check (kind in ('initial', 'attack')),
  input         text not null,
  input_norm    text not null,
  status        text not null check (status in ('correct', 'incorrect', 'skip', 'timeout')),
  answer_key    text,
  share         numeric,
  tier          text,
  result        text,          -- attacks: improved | not-rarer | incorrect
  strokes_before smallint,
  strokes_after smallint not null,
  ms            int,           -- time to answer (anti-cheat signal only, never a tie-break)
  created_at    timestamptz not null default now()
);
alter table round_holes add column if not exists attack_opened_at timestamptz;
alter table round_holes add column if not exists practice_swings int not null default 0;
alter table submitted_answers drop constraint if exists submitted_answers_status_check;
alter table submitted_answers add constraint submitted_answers_status_check check (status in ('correct', 'incorrect', 'skip', 'timeout'));
create index if not exists submitted_round_hole on submitted_answers (round_id, hole_number);
create or replace view attack_attempts as select * from submitted_answers where kind = 'attack';

create table if not exists scorecards (
  round_id            uuid primary key references rounds(id) on delete cascade,
  user_id             uuid not null,
  challenge_id        bigint not null,
  play_date           date not null,
  gross               smallint not null,
  to_par              smallint not null,
  under_par           smallint not null,
  combined_popularity numeric not null,
  handicap_before     numeric(4,1),
  handicap_after      numeric(4,1),
  net                 smallint,
  rarest_key          text,
  rarest_share        numeric,
  created_at          timestamptz not null default now()
);
create index if not exists scorecards_daily on scorecards (challenge_id, gross, under_par desc, combined_popularity);
create index if not exists scorecards_user on scorecards (user_id, play_date);

create table if not exists handicap_history (
  user_id       uuid not null references profiles(id) on delete cascade,
  round_id      uuid not null references rounds(id) on delete cascade,
  play_date     date not null,
  differential  numeric(4,1) not null,
  index_after   numeric(4,1),
  provisional   boolean not null,
  primary key (user_id, round_id)
);

-- ───────────────────────── Social ─────────────────────────
create table if not exists clubs (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 2 and 40),
  owner_id     uuid not null references profiles(id),
  invite_code  text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_at   timestamptz not null default now()
);
create table if not exists club_memberships (
  club_id    uuid not null references clubs(id) on delete cascade,
  user_id    uuid not null references profiles(id) on delete cascade,
  role       text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at  timestamptz not null default now(),
  primary key (club_id, user_id)
);
create table if not exists tournaments (
  id         bigserial primary key,
  name       text not null,
  kind       text not null check (kind in ('weekly_open', 'club', 'match_play')),
  club_id    uuid references clubs(id) on delete cascade,
  starts_on  date not null,
  ends_on    date not null,
  format     text not null default 'gross' check (format in ('gross', 'net')),
  winner_id  uuid references profiles(id),
  check (ends_on >= starts_on)
);
create table if not exists matches (
  id             bigserial primary key,
  challenger_id  uuid not null references profiles(id),
  opponent_id    uuid references profiles(id),
  challenge_id   bigint not null references daily_challenges(id),
  created_at     timestamptz not null default now()
);

-- ───────────────────────── Progression ─────────────────────────
create table if not exists achievements (
  id           text primary key,
  name         text not null,
  description  text not null
);
create table if not exists player_achievements (
  user_id         uuid not null references profiles(id) on delete cascade,
  achievement_id  text not null references achievements(id),
  round_id        uuid references rounds(id) on delete set null,
  unlocked_at     timestamptz not null default now(),
  primary key (user_id, achievement_id)
);
create table if not exists cosmetic_items (
  id        text primary key,
  kind      text not null check (kind in ('bag', 'club', 'clothing', 'ball', 'trail', 'flag', 'course_theme', 'celebration')),
  name      text not null,
  premium   boolean not null default false              -- cosmetic only: never affects scoring
);
create table if not exists cosmetic_inventory (
  user_id      uuid not null references profiles(id) on delete cascade,
  item_id      text not null references cosmetic_items(id),
  equipped     boolean not null default false,
  acquired_at  timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- ───────────────────────── Disputes and abuse controls ─────────────────────────
create table if not exists answer_disputes (
  id            bigserial primary key,
  round_id      uuid not null references rounds(id) on delete cascade,
  hole_number   smallint not null,
  question_id   text not null references questions(id),
  user_id       uuid not null references profiles(id),
  input         text not null,
  input_norm    text not null,
  note          text,
  status        text not null default 'open' check (status in ('open', 'accepted', 'rejected')),
  reviewed_by   uuid,
  reviewed_at   timestamptz,
  resolution    text,
  created_at    timestamptz not null default now()
);
alter table answer_disputes drop constraint if exists answer_disputes_round_id_hole_number_key;
create unique index if not exists answer_disputes_unique on answer_disputes (round_id, hole_number, input_norm);

-- Unrecognised answers ("practice swings"), aggregated so admins can add missing answers.
create table if not exists unrecognised_answers (
  challenge_id  bigint not null references daily_challenges(id) on delete cascade,
  question_id   text not null,
  input_norm    text not null,
  sample        text not null,
  count         int not null default 1,
  primary key (challenge_id, question_id, input_norm)
);
alter table unrecognised_answers enable row level security;

-- Revision 5: one optional satisfaction rating (1–5) per finished round.
create table if not exists round_feedback (
  round_id    uuid primary key references rounds(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 500),
  created_at  timestamptz not null default now()
);
alter table round_feedback enable row level security;
create table if not exists rate_limits (
  user_id       uuid not null,
  window_start  timestamptz not null,
  count         int not null default 0,
  primary key (user_id, window_start)
);

-- ───────────────────────── Row level security ─────────────────────────
-- Everything is locked down; reads that players need come from RPCs or the
-- leaderboard views below.
alter table scoring_config        enable row level security;
alter table profiles              enable row level security;
alter table questions             enable row level security;
alter table valid_answers         enable row level security;
alter table answer_aliases        enable row level security;
alter table rejected_answers      enable row level security;
alter table answer_counts         enable row level security;
alter table courses               enable row level security;
alter table holes                 enable row level security;
alter table daily_challenges      enable row level security;
alter table daily_challenge_holes enable row level security;
alter table popularity_snapshots  enable row level security;
alter table rounds                enable row level security;
alter table round_holes           enable row level security;
alter table submitted_answers     enable row level security;
alter table scorecards            enable row level security;
alter table handicap_history      enable row level security;
alter table clubs                 enable row level security;
alter table club_memberships      enable row level security;
alter table tournaments           enable row level security;
alter table matches               enable row level security;
alter table achievements          enable row level security;
alter table player_achievements   enable row level security;
alter table cosmetic_items        enable row level security;
alter table cosmetic_inventory    enable row level security;
alter table answer_disputes       enable row level security;
alter table rate_limits           enable row level security;

drop policy if exists own_profile on profiles;
create policy own_profile on profiles for select using (id = auth.uid());
drop policy if exists read_achievements on achievements;
create policy read_achievements on achievements for select using (true);
drop policy if exists own_achievements on player_achievements;
create policy own_achievements on player_achievements for select using (user_id = auth.uid());
drop policy if exists read_cosmetics on cosmetic_items;
create policy read_cosmetics on cosmetic_items for select using (true);
drop policy if exists own_inventory on cosmetic_inventory;
create policy own_inventory on cosmetic_inventory for select using (user_id = auth.uid());
drop policy if exists own_handicap on handicap_history;
create policy own_handicap on handicap_history for select using (user_id = auth.uid());

revoke all on all tables in schema public from anon, authenticated;
grant select on achievements, cosmetic_items to anon, authenticated;
grant select on profiles, player_achievements, cosmetic_inventory, handicap_history to authenticated;
