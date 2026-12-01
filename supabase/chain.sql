-- ═══════════════════════════════════════════════════════════════════════════
-- CHAINOODLE (formerly Chain Reaction) — server-authoritative game logic (1 Dec 2026)
-- Reuses Rareway's question bank, answer matching (rw_match), rarity ranking
-- (rw_rank_answers), profiles, anonymous auth and admin checks. Rareway tables are
-- untouched. Run after schema.sql, functions.sql and factory.sql.
-- The browser never receives answer lists, rarity tiers or the mythical answer
-- before it is played; every score is decided here.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists cr_config (
  id          int primary key default 1 check (id = 1),
  config      jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid
);
insert into cr_config (id, config) values (1, '{
  "version": 1, "rounds": 5, "roundSeconds": 30, "maxAnswers": 5,
  "allocation": {"legendary": 0.10, "epic": 0.30, "rare": 0.40, "uncommon": 0.15, "common": 0.05},
  "points": {"mythical": 100, "legendary": 85, "epic": 65, "rare": 45, "uncommon": 25, "common": 10},
  "multipliers": [1, 1.25, 1.5, 1.75, 2], "completionBonus": 50,
  "mythical": {"lo": 0.05, "hi": 0.15, "pool": 150},
  "rarityMethod": "blended", "smoothingPrior": 200,
  "minAnswers": 25, "difficultyMix": [1, 1, 2, 1, 2], "challengeEvery": 5, "repeatDays": 30,
  "graceMs": 1500, "ratePerMinute": 120,
  "animation": {"noLink": 200, "common": 250, "uncommon": 250, "rare": 300, "epic": 350, "legendary": 500, "mythical": 800, "chain": 1300, "transition": 250},
  "sound": {"defaultVolume": 0.7}
}') on conflict (id) do nothing;
-- 1 Dec 2026 question rebalance: three Easy + two Moderate, one Challenging day in five (re-runs keep any admin edits otherwise).
update cr_config set config = config || '{"minAnswers": 25, "difficultyMix": [1, 1, 2, 1, 2], "challengeEvery": 5}'::jsonb
 where id = 1 and not (config ? 'challengeEvery');

create table if not exists cr_challenges (
  id          bigserial primary key,
  play_date   date not null unique,
  status      text not null default 'scheduled' check (status in ('scheduled', 'open')),
  config      jsonb,                         -- frozen copy of cr_config.config when the day opens
  opened_at   timestamptz,
  created_at  timestamptz not null default now()
);
create table if not exists cr_challenge_questions (
  challenge_id bigint not null references cr_challenges(id) on delete cascade,
  position     int not null check (position between 1 and 9),
  question_id  text not null references questions(id),
  max_score    int,                           -- achievable maximum, set when the day opens
  primary key (challenge_id, position)
);
create table if not exists cr_snapshots (     -- frozen rarity per answer (never sent to browsers)
  challenge_id bigint not null references cr_challenges(id) on delete cascade,
  question_id  text not null,
  answer_key   text not null,
  tier         text not null check (tier in ('mythical', 'legendary', 'epic', 'rare', 'uncommon', 'common')),
  share        numeric not null,
  is_estimated boolean not null,
  primary key (challenge_id, question_id, answer_key)
);
create table if not exists cr_sessions (
  id           uuid primary key default gen_random_uuid(),
  challenge_id bigint not null references cr_challenges(id) on delete cascade,
  user_id      uuid not null references profiles(id) on delete cascade,
  kind         text not null check (kind in ('official', 'replay')),
  via_code     text,
  created_at   timestamptz not null default now(),
  finished_at  timestamptz,
  total        int not null default 0,
  unique (challenge_id, user_id)              -- one scored attempt per player per day
);
create table if not exists cr_session_rounds (
  session_id   uuid not null references cr_sessions(id) on delete cascade,
  position     int not null,
  started_at   timestamptz not null default now(),
  deadline     timestamptz not null,          -- server-authoritative; a refresh never restarts it
  closed_at    timestamptz,
  answers      int not null default 0,
  score        int not null default 0,
  bonus        int not null default 0,
  unrecognised int not null default 0,
  duplicates   int not null default 0,
  primary key (session_id, position)
);
create table if not exists cr_links (
  session_id   uuid not null references cr_sessions(id) on delete cascade,
  position     int not null,
  link_no      int not null check (link_no between 1 and 9),
  answer_key   text not null,
  canonical    text not null,
  input        text not null,
  tier         text not null,
  base         int not null,
  multiplier   numeric not null,
  points       int not null,
  created_at   timestamptz not null default now(),
  primary key (session_id, position, link_no),
  unique (session_id, position, answer_key)   -- the same canonical answer can't link twice
);
create table if not exists cr_unrecognised (  -- for review in the Question Factory
  question_id  text not null,
  input_norm   text not null,
  example      text not null,
  count        int not null default 1,
  last_seen    timestamptz not null default now(),
  primary key (question_id, input_norm)
);
create table if not exists cr_friend_challenges (
  code         text primary key,
  session_id   uuid not null unique references cr_sessions(id) on delete cascade,
  created_by   uuid not null references profiles(id) on delete cascade,
  created_at   timestamptz not null default now()
);
create table if not exists cr_challenge_accepts (
  code         text not null references cr_friend_challenges(code) on delete cascade,
  user_id      uuid not null references profiles(id) on delete cascade,
  session_id   uuid references cr_sessions(id) on delete set null,
  created_at   timestamptz not null default now(),
  primary key (code, user_id)
);
create table if not exists cr_events (
  id           bigserial primary key,
  user_id      uuid,
  kind         text not null check (kind in ('share_copy', 'share_x', 'share_whatsapp', 'share_image', 'share_native', 'challenge_opened')),
  play_date    date,
  created_at   timestamptz not null default now()
);
create table if not exists cr_feedback (
  session_id   uuid primary key references cr_sessions(id) on delete cascade,
  rating       smallint not null check (rating between 1 and 5),
  created_at   timestamptz not null default now()
);
alter table questions add column if not exists cr_excluded boolean not null default false;   -- admin opt-out for Chainoodle
-- Chainoodle's own approval (accessibility audit, 1 Dec 2026). Rareway's columns are untouched.
alter table questions add column if not exists cr_status text check (cr_status in ('approved', 'superseded', 'quarantined'));
alter table questions add column if not exists cr_difficulty smallint check (cr_difficulty between 1 and 3);   -- recall-based: 1 Easy, 2 Moderate, 3 Challenging
alter table questions add column if not exists cr_text text;        -- plainer Chainoodle wording, if different from text
alter table questions add column if not exists cr_reason text;      -- why it was approved, superseded or quarantined
alter table questions add column if not exists cr_pool int;         -- Mythical candidates: this many most-recognisable answers

alter table cr_config enable row level security;
alter table cr_challenges enable row level security;
alter table cr_challenge_questions enable row level security;
alter table cr_snapshots enable row level security;
alter table cr_sessions enable row level security;
alter table cr_session_rounds enable row level security;
alter table cr_links enable row level security;
alter table cr_unrecognised enable row level security;
alter table cr_friend_challenges enable row level security;
alter table cr_challenge_accepts enable row level security;
alter table cr_events enable row level security;
alter table cr_feedback enable row level security;
create index if not exists cr_sessions_user on cr_sessions (user_id);
create index if not exists cr_sessions_board on cr_sessions (challenge_id, kind, total desc) where finished_at is not null;

-- ───────────────────────── Helpers ─────────────────────────
create or replace function cr_tier(p_band text) returns text language sql immutable as $$
  select case p_band when 'rarest' then 'mythical' when 'eagle' then 'legendary' when 'birdie' then 'epic'
                     when 'par' then 'rare' when 'bogey' then 'uncommon' else 'common' end $$;

-- Rareway ranking parameters from a Chain Reaction config (same allocation, renamed tiers).
create or replace function cr_rank_config(c jsonb) returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'b_eagle', c->'allocation'->'legendary', 'b_birdie', c->'allocation'->'epic', 'b_par', c->'allocation'->'rare',
    'b_bogey', c->'allocation'->'uncommon', 'b_double', c->'allocation'->'common',
    'best_lo', c->'mythical'->'lo', 'best_hi', c->'mythical'->'hi', 'best_pool', c->'mythical'->'pool',
    'rarity_method', c->'rarityMethod', 'smoothing_prior', c->'smoothingPrior') $$;

-- Achievable maximum for one question: best five bases, smallest ×1.00 … largest ×2.00, plus bonus.
create or replace function cr_max_score(p_counts jsonb, c jsonb) returns int language plpgsql immutable as $$
declare bases int[] := '{}'; t text; n int; i int; total int := 0; mx int := (c->>'maxAnswers')::int;
begin
  foreach t in array array['mythical', 'legendary', 'epic', 'rare', 'uncommon', 'common'] loop
    n := coalesce((p_counts->>t)::int, 0);
    for i in 1..n loop exit when coalesce(array_length(bases, 1), 0) >= mx; bases := bases || (c->'points'->>t)::int; end loop;
  end loop;
  select array_agg(b order by b) into bases from unnest(bases) b;
  for i in 1..coalesce(array_length(bases, 1), 0) loop
    total := total + floor(bases[i] * (c->'multipliers'->>(i - 1))::numeric + 0.5)::int;
  end loop;
  if coalesce(array_length(bases, 1), 0) = mx then total := total + (c->>'completionBonus')::int; end if;
  return total;
end $$;

-- Questions Chain Reaction may schedule: approved, licence-verified, enough answers. Includes
-- Rareway's narrower questions that were only retired from golf's broad-question test.
create or replace function cr_question_eligible(p_id text, p_min int) returns boolean
language sql stable security definer set search_path = public as $$
  select q.cr_status = 'approved' and q.cr_difficulty between 1 and 3 and not q.cr_excluded
     and (q.source_id is null or exists (select 1 from data_sources s where s.id = q.source_id and s.commercial_ok and s.licence_verified and s.status = 'active'))
     and (select count(*) from valid_answers v where v.question_id = q.id and v.active) >= p_min
    from questions q where q.id = p_id $$;

create or replace function cr_rate_limit(p_user uuid, p_limit int) returns void
language plpgsql security definer set search_path = public as $$
declare w timestamptz := date_trunc('minute', now()); c int;
begin
  insert into rate_limits (user_id, window_start, count) values (p_user, w, 1)
    on conflict (user_id, window_start) do update set count = rate_limits.count + 1 returning count into c;
  if c > p_limit then raise exception 'Too many attempts — please slow down' using errcode = '54000'; end if;
end $$;

-- ───────────────────────── Scheduling and freezing ─────────────────────────
-- Round order from config difficultyMix (Easy, Easy, Moderate, Easy, Moderate); one day in
-- challengeEvery the last question is Challenging. Different categories where possible, never two
-- from one family, nothing repeated within repeatDays. Uses the recall-based cr_difficulty.
-- Deterministic per date.
create or replace function cr_schedule_day(p_date date) returns bigint
language plpgsql security definer set search_path = public as $$
declare cid bigint; c jsonb; pos int; want int; pick text; pass int; mix jsonb; rep int; mn int;
begin
  select id into cid from cr_challenges where play_date = p_date;
  if cid is not null then return cid; end if;
  select config into c from cr_config where id = 1;
  mix := c->'difficultyMix'; rep := (c->>'repeatDays')::int; mn := (c->>'minAnswers')::int;
  if coalesce((c->>'challengeEvery')::int, 0) > 0
     and (p_date - date '2026-12-01') % (c->>'challengeEvery')::int = (c->>'challengeEvery')::int - 1 then
    mix := jsonb_set(mix, array[(jsonb_array_length(mix) - 1)::text], '3');
  end if;
  insert into cr_challenges (play_date) values (p_date) on conflict (play_date) do nothing returning id into cid;
  if cid is null then select id into cid from cr_challenges where play_date = p_date; return cid; end if;
  drop table if exists cr_pool;
  create temp table cr_pool on commit drop as
    select q.id, q.cr_difficulty as difficulty, q.category, coalesce(q.family, q.id) as family from questions q where cr_question_eligible(q.id, mn);
  for pos in 1..jsonb_array_length(mix) loop
    want := (mix->>(pos - 1))::int; pick := null; pass := 0;
    while pick is null and pass < 4 loop
      select p.id into pick from cr_pool p
       where (case when pass >= 3 then true else p.difficulty = want end)
         and not exists (select 1 from cr_challenge_questions x where x.challenge_id = cid and x.question_id = p.id)
         and (pass >= 2 or not exists (select 1 from cr_challenge_questions x join cr_challenges d on d.id = x.challenge_id
                                        where x.question_id = p.id and d.play_date between p_date - rep and p_date + rep and d.id <> cid))
         and (pass >= 1 or not exists (select 1 from cr_challenge_questions x join cr_pool y on y.id = x.question_id
                                        where x.challenge_id = cid and (y.category = p.category or y.family = p.family)))
         and not exists (select 1 from cr_challenge_questions x join cr_pool y on y.id = x.question_id
                          where x.challenge_id = cid and y.family = p.family)
       order by md5(p_date::text || ':' || pos || ':' || p.id) limit 1;
      pass := pass + 1;
    end loop;
    if pick is null then raise exception 'Not enough eligible questions to schedule %', p_date; end if;
    insert into cr_challenge_questions (challenge_id, position, question_id) values (cid, pos, pick);
  end loop;
  return cid;
end $$;

-- Freezes config and rarity. Idempotent: once open, never changes.
create or replace function cr_open_challenge(p_date date) returns bigint
language plpgsql security definer set search_path = public as $$
declare cid bigint; st text; c jsonb; rc jsonb; h record; counts jsonb; bad int;
begin
  cid := cr_schedule_day(p_date);
  select status into st from cr_challenges where id = cid for update;
  if st = 'open' then return cid; end if;
  select config into c from cr_config where id = 1;
  rc := cr_rank_config(c);
  for h in select x.position, x.question_id, q.cr_pool from cr_challenge_questions x join questions q on q.id = x.question_id where x.challenge_id = cid loop
    insert into cr_snapshots (challenge_id, question_id, answer_key, tier, share, is_estimated)
    select cid, h.question_id, r.answer_key, cr_tier(r.band), r.share, r.is_estimated
      from rw_rank_answers(h.question_id, case when h.cr_pool is not null then rc || jsonb_build_object('best_pool', h.cr_pool) else rc end, p_date) r
    on conflict do nothing;
    select jsonb_object_agg(tier, n) into counts from (select tier, count(*) n from cr_snapshots
      where challenge_id = cid and question_id = h.question_id group by tier) t;
    update cr_challenge_questions set max_score = cr_max_score(counts, c) where challenge_id = cid and position = h.position;
  end loop;
  select count(*) into bad from (select question_id from cr_snapshots where challenge_id = cid group by question_id
    having count(*) filter (where tier = 'mythical') <> 1) x;
  if bad > 0 then raise exception 'Validation failed: % question(s) without exactly one mythical answer', bad; end if;
  update cr_challenges set status = 'open', opened_at = now(), config = c where id = cid;
  return cid;
end $$;

-- ───────────────────────── Player state ─────────────────────────
create or replace function cr_owned_session(p_session uuid) returns cr_sessions
language plpgsql security definer set search_path = public as $$
declare s cr_sessions;
begin
  select * into s from cr_sessions where id = p_session;
  if s.id is null or s.user_id <> rw_require_user() then raise exception 'Not your game' using errcode = '42501'; end if;
  return s;
end $$;

create or replace function cr_finish_if_done(p_session uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n int; c jsonb;
begin
  select d.config into c from cr_sessions s join cr_challenges d on d.id = s.challenge_id where s.id = p_session;
  select count(*) into n from cr_session_rounds where session_id = p_session and closed_at is not null;
  if n >= (c->>'rounds')::int then
    update cr_sessions set finished_at = coalesce(finished_at, now()),
      total = (select coalesce(sum(score + bonus), 0) from cr_session_rounds where session_id = p_session) where id = p_session;
  end if;
end $$;

-- Close any round whose time is up (server clock), so a refresh can never extend it.
create or replace function cr_close_expired(p_session uuid) returns void
language plpgsql security definer set search_path = public as $$
declare g interval;
begin
  select ((d.config->>'graceMs')::int || ' milliseconds')::interval into g
    from cr_sessions s join cr_challenges d on d.id = s.challenge_id where s.id = p_session;
  update cr_session_rounds set closed_at = deadline where session_id = p_session and closed_at is null and now() > deadline + g;
  perform cr_finish_if_done(p_session);
end $$;

create or replace function cr_state(p_session uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s cr_sessions; d cr_challenges; r jsonb;
begin
  s := cr_owned_session(p_session);
  perform cr_close_expired(p_session);
  select * into s from cr_sessions where id = p_session;
  select * into d from cr_challenges where id = s.challenge_id;
  select jsonb_build_object(
    'session', s.id, 'date', d.play_date, 'number', (select count(*) from cr_challenges x where x.play_date <= d.play_date and x.status = 'open'),
    'kind', s.kind, 'finished', s.finished_at is not null, 'total', s.total, 'serverNow', now(),
    'config', jsonb_build_object('rounds', d.config->'rounds', 'roundSeconds', d.config->'roundSeconds', 'maxAnswers', d.config->'maxAnswers',
                                 'points', d.config->'points', 'multipliers', d.config->'multipliers', 'completionBonus', d.config->'completionBonus',
                                 'animation', d.config->'animation'),
    'maxTotal', (select sum(max_score) from cr_challenge_questions where challenge_id = d.id),
    'rounds', (select jsonb_agg(jsonb_build_object(
        'position', q.position, 'category', qq.category, 'difficulty', coalesce(qq.cr_difficulty, qq.difficulty), 'max', q.max_score,
        'status', case when r.session_id is null then 'pending' when r.closed_at is not null then 'closed' else 'live' end,
        'question', case when r.session_id is not null then coalesce(qq.cr_text, qq.text) end,
        'deadline', r.deadline, 'answers', coalesce(r.answers, 0), 'score', coalesce(r.score, 0), 'bonus', coalesce(r.bonus, 0),
        'links', coalesce((select jsonb_agg(jsonb_build_object('linkNo', l.link_no, 'canonical', l.canonical, 'tier', l.tier, 'base', l.base,
                                                               'multiplier', l.multiplier, 'points', l.points) order by l.link_no)
                             from cr_links l where l.session_id = s.id and l.position = q.position), '[]'::jsonb))
        order by q.position)
      from cr_challenge_questions q join questions qq on qq.id = q.question_id
      left join cr_session_rounds r on r.session_id = s.id and r.position = q.position
     where q.challenge_id = d.id)) into r;
  return r;
end $$;

-- Today's challenge, publicly: number, categories and difficulty only (no questions until played).
create or replace function cr_get_daily(p_date date default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d date := coalesce(p_date, rw_today()); cid bigint; uid uuid := rw_require_user(); sid uuid;
begin
  if d > rw_today() then raise exception 'That challenge has not opened yet' using errcode = '22023'; end if;
  cid := cr_open_challenge(d);
  select id into sid from cr_sessions where challenge_id = cid and user_id = uid;
  return jsonb_build_object('date', d, 'today', rw_today(),
    'number', (select count(*) from cr_challenges x where x.play_date <= d and x.status = 'open'),
    'categories', (select jsonb_agg(jsonb_build_object('position', q.position, 'category', qq.category, 'difficulty', coalesce(qq.cr_difficulty, qq.difficulty)) order by q.position)
                     from cr_challenge_questions q join questions qq on qq.id = q.question_id where q.challenge_id = cid),
    'maxTotal', (select sum(max_score) from cr_challenge_questions where challenge_id = cid),
    'state', case when sid is not null then cr_state(sid) end);
end $$;

-- Start (or resume) the player's one attempt for a day. A friend-challenge code links the attempt.
create or replace function cr_start(p_date date default null, p_code text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d date := coalesce(p_date, rw_today()); uid uuid := rw_require_user(); cid bigint; sid uuid; fc cr_friend_challenges;
begin
  if p_code is not null then
    select * into fc from cr_friend_challenges where code = upper(p_code);
    if fc.code is null then raise exception 'Challenge not found' using errcode = '22023'; end if;
    select play_date into d from cr_challenges c join cr_sessions s on s.challenge_id = c.id where s.id = fc.session_id;
  end if;
  if d > rw_today() then raise exception 'That challenge has not opened yet' using errcode = '22023'; end if;
  cid := cr_open_challenge(d);
  select id into sid from cr_sessions where challenge_id = cid and user_id = uid;
  if sid is null then
    insert into cr_sessions (challenge_id, user_id, kind, via_code)
    values (cid, uid, case when d = rw_today() then 'official' else 'replay' end, fc.code)
    on conflict (challenge_id, user_id) do nothing returning id into sid;
    if sid is null then select id into sid from cr_sessions where challenge_id = cid and user_id = uid; end if;
  end if;
  if fc.code is not null and fc.created_by <> uid then
    insert into cr_challenge_accepts (code, user_id, session_id) values (fc.code, uid, sid)
      on conflict (code, user_id) do update set session_id = excluded.session_id;
  end if;
  return cr_state(sid);
end $$;

-- Reveal the next question and start its clock (server time). Calling again resumes, never restarts.
create or replace function cr_begin_round(p_session uuid, p_position int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s cr_sessions; c jsonb; nxt int;
begin
  s := cr_owned_session(p_session);
  perform cr_close_expired(p_session);
  select d.config into c from cr_challenges d where d.id = s.challenge_id;
  if exists (select 1 from cr_session_rounds where session_id = p_session and position = p_position) then return cr_state(p_session); end if;
  select min(q.position) into nxt from cr_challenge_questions q
   where q.challenge_id = s.challenge_id
     and not exists (select 1 from cr_session_rounds r where r.session_id = p_session and r.position = q.position);
  if nxt is null or p_position <> nxt then raise exception 'Rounds are played in order' using errcode = '22023'; end if;
  if exists (select 1 from cr_session_rounds where session_id = p_session and closed_at is null) then
    raise exception 'Finish the current round first' using errcode = '22023';
  end if;
  insert into cr_session_rounds (session_id, position, deadline)
  values (p_session, p_position, now() + ((c->>'roundSeconds')::int || ' seconds')::interval);
  return cr_state(p_session);
end $$;

-- Submit one answer. Unrecognised and duplicate answers cost nothing and keep the clock running.
create or replace function cr_submit(p_session uuid, p_position int, p_input text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s cr_sessions; c jsonb; r cr_session_rounds; qid text; m jsonb; k text; t text; n int; mult numeric; base int; pts int;
        nrm text; mx int; g interval;
begin
  s := cr_owned_session(p_session);
  select d.config into c from cr_challenges d where d.id = s.challenge_id;
  perform cr_rate_limit(s.user_id, (c->>'ratePerMinute')::int);
  select * into r from cr_session_rounds where session_id = p_session and position = p_position for update;
  if r.session_id is null then raise exception 'Round not started' using errcode = '22023'; end if;
  mx := (c->>'maxAnswers')::int; g := ((c->>'graceMs')::int || ' milliseconds')::interval;
  if r.closed_at is not null then return jsonb_build_object('status', 'closed'); end if;
  if now() > r.deadline + g then
    update cr_session_rounds set closed_at = deadline where session_id = p_session and position = p_position;
    perform cr_finish_if_done(p_session);
    return jsonb_build_object('status', 'time-up', 'total', (select total from cr_sessions where id = p_session));
  end if;
  select question_id into qid from cr_challenge_questions where challenge_id = s.challenge_id and position = p_position;
  m := rw_match(qid, left(coalesce(p_input, ''), 100));
  if m->>'status' = 'ambiguous' then return jsonb_build_object('status', 'ambiguous', 'options', m->'options'); end if;
  if m->>'status' <> 'correct' then
    nrm := rw_normalise(p_input);
    if nrm <> '' then
      update cr_session_rounds set unrecognised = unrecognised + 1 where session_id = p_session and position = p_position;
      insert into cr_unrecognised (question_id, input_norm, example) values (qid, nrm, left(p_input, 100))
        on conflict (question_id, input_norm) do update set count = cr_unrecognised.count + 1, last_seen = now();
    end if;
    return jsonb_build_object('status', 'no-link');
  end if;
  k := m->>'key';
  if exists (select 1 from cr_links where session_id = p_session and position = p_position and answer_key = k) then
    update cr_session_rounds set duplicates = duplicates + 1 where session_id = p_session and position = p_position;
    return jsonb_build_object('status', 'duplicate', 'canonical', m->>'canonical');
  end if;
  select tier into t from cr_snapshots where challenge_id = s.challenge_id and question_id = qid and answer_key = k;
  t := coalesce(t, 'uncommon');   -- an answer added after the day was frozen
  n := r.answers + 1;
  mult := (c->'multipliers'->>(n - 1))::numeric; base := (c->'points'->>t)::int;
  pts := floor(base * mult + 0.5)::int;
  insert into cr_links (session_id, position, link_no, answer_key, canonical, input, tier, base, multiplier, points)
  values (p_session, p_position, n, k, m->>'canonical', left(p_input, 100), t, base, mult, pts);
  update cr_session_rounds set answers = n, score = score + pts,
         bonus = case when n = mx then (c->>'completionBonus')::int else 0 end,
         closed_at = case when n = mx then now() else null end
   where session_id = p_session and position = p_position returning * into r;
  perform cr_finish_if_done(p_session);
  return jsonb_build_object('status', 'linked',
    'link', jsonb_build_object('linkNo', n, 'canonical', m->>'canonical', 'tier', t, 'base', base, 'multiplier', mult, 'points', pts),
    'round', jsonb_build_object('answers', r.answers, 'score', r.score, 'bonus', r.bonus, 'closed', r.closed_at is not null),
    'total', (select total from cr_sessions where id = p_session),
    'runningTotal', (select coalesce(sum(score + bonus), 0) from cr_session_rounds where session_id = p_session));
end $$;

-- The clock has run out (client side): the server closes the round only if its own clock agrees.
create or replace function cr_end_round(p_session uuid, p_position int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s cr_sessions;
begin
  s := cr_owned_session(p_session);
  update cr_session_rounds set closed_at = least(now(), deadline)
   where session_id = p_session and position = p_position and closed_at is null and now() >= deadline - interval '750 milliseconds';
  perform cr_finish_if_done(p_session);
  return cr_state(p_session);
end $$;

-- ───────────────────────── Results ─────────────────────────
create or replace function cr_results(p_session uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s cr_sessions; d cr_challenges; st jsonb; ended boolean;
begin
  s := cr_owned_session(p_session);
  st := cr_state(p_session);
  select * into s from cr_sessions where id = p_session;
  if s.finished_at is null then raise exception 'Finish the game to see your results' using errcode = '22023'; end if;
  select * into d from cr_challenges where id = s.challenge_id;
  ended := d.play_date < rw_today();
  return st || jsonb_build_object(
    'answersAccepted', (select count(*) from cr_links where session_id = s.id),
    'answersMax', (d.config->>'rounds')::int * (d.config->>'maxAnswers')::int,
    'chainsCompleted', (select count(*) from cr_session_rounds where session_id = s.id and answers = (d.config->>'maxAnswers')::int),
    'mythicals', (select count(*) from cr_links where session_id = s.id and tier = 'mythical'),
    'bestRound', (select jsonb_build_object('position', position, 'score', score + bonus) from cr_session_rounds where session_id = s.id order by score + bonus desc, position limit 1),
    'personalBest', (select max(x.total) from cr_sessions x where x.user_id = s.user_id and x.kind = 'official' and x.finished_at is not null and x.id <> s.id),
    'position', case when s.kind = 'official' then 1 + (select count(*) from cr_sessions x where x.challenge_id = s.challenge_id and x.kind = 'official' and x.finished_at is not null and x.total > s.total) end,
    'players', (select count(*) from cr_sessions x where x.challenge_id = s.challenge_id and x.kind = 'official' and x.finished_at is not null),
    'mythicalAnswers', case when ended then (select jsonb_agg(jsonb_build_object('position', q.position, 'canonical', v.canonical) order by q.position)
                                               from cr_challenge_questions q join cr_snapshots p on p.challenge_id = d.id and p.question_id = q.question_id and p.tier = 'mythical'
                                               join valid_answers v on v.question_id = q.question_id and v.key = p.answer_key where q.challenge_id = d.id) end,
    'mythicalRevealedAfter', d.play_date + 1,
    'code', (select code from cr_friend_challenges where session_id = s.id));
end $$;

create or replace function cr_leaderboard(p_date date default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d date := coalesce(p_date, rw_today()); cid bigint; uid uuid := rw_require_user();
begin
  select id into cid from cr_challenges where play_date = d;
  if cid is null then return jsonb_build_object('date', d, 'players', 0, 'top', '[]'::jsonb); end if;
  return (with ranked as (
      select s.user_id, s.total, rank() over (order by s.total desc) rk,
             (select count(*) from cr_session_rounds r where r.session_id = s.id and r.answers = 5) chains,
             (select count(*) from cr_links l where l.session_id = s.id and l.tier = 'mythical') myth
        from cr_sessions s where s.challenge_id = cid and s.kind = 'official' and s.finished_at is not null)
    select jsonb_build_object('date', d, 'players', (select count(*) from ranked),
      'top', coalesce((select jsonb_agg(jsonb_build_object('rank', rk, 'name', coalesce(p.display_name, 'Player ' || upper(left(p.id::text, 4))),
                                  'total', total, 'chains', chains, 'mythicals', myth, 'you', r.user_id = uid) order by rk, total desc)
                from (select * from ranked order by rk limit 50) r join profiles p on p.id = r.user_id), '[]'::jsonb),
      'me', (select jsonb_build_object('rank', rk, 'total', total) from ranked where user_id = uid)));
end $$;

create or replace function cr_set_name(p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := rw_require_user(); n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if char_length(n) not between 1 and 20 or n !~ '^[[:alnum:] ._''-]+$' then
    raise exception 'Names are 1–20 letters, numbers, spaces, dots, dashes or apostrophes' using errcode = '22023';
  end if;
  update profiles set display_name = n, is_guest = false where id = uid;
  return jsonb_build_object('name', n);
end $$;

create or replace function cr_rate(p_session uuid, p_rating int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s cr_sessions;
begin
  s := cr_owned_session(p_session);
  insert into cr_feedback (session_id, rating) values (p_session, p_rating)
    on conflict (session_id) do update set rating = excluded.rating, created_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function cr_log_event(p_kind text, p_date date default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  insert into cr_events (user_id, kind, play_date) values (rw_require_user(), p_kind, p_date);
  return jsonb_build_object('ok', true);
end $$;

-- ───────────────────────── Friend challenges ─────────────────────────
create or replace function cr_create_challenge(p_session uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s cr_sessions; c text; i int := 0;
begin
  s := cr_owned_session(p_session);
  select code into c from cr_friend_challenges where session_id = p_session;
  while c is null and i < 8 loop
    c := upper(substr(translate(md5(random()::text || clock_timestamp()::text || p_session::text), '01', ''), 1, 7));
    begin
      insert into cr_friend_challenges (code, session_id, created_by) values (c, p_session, s.user_id);
    exception when unique_violation then c := null; end;
    i := i + 1;
  end loop;
  return jsonb_build_object('code', c);
end $$;

-- Public facts about a challenge — never answers or round scores.
create or replace function cr_challenge(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := rw_require_user(); fc cr_friend_challenges; cs cr_sessions; d date; mine cr_sessions;
begin
  select * into fc from cr_friend_challenges where code = upper(p_code);
  if fc.code is null then raise exception 'Challenge not found' using errcode = '22023'; end if;
  select * into cs from cr_sessions where id = fc.session_id;
  select play_date into d from cr_challenges where id = cs.challenge_id;
  select * into mine from cr_sessions where challenge_id = cs.challenge_id and user_id = uid;
  insert into cr_events (user_id, kind, play_date) values (uid, 'challenge_opened', d);
  return jsonb_build_object('code', fc.code, 'date', d, 'today', rw_today(),
    'number', (select count(*) from cr_challenges x where x.play_date <= d and x.status = 'open'),
    'creator', (select coalesce(display_name, 'Player ' || upper(left(id::text, 4))) from profiles where id = fc.created_by),
    'creatorFinished', cs.finished_at is not null, 'isCreator', fc.created_by = uid,
    'mySession', mine.id, 'myFinished', mine.finished_at is not null,
    'opponents', case when fc.created_by = uid then (select coalesce(jsonb_agg(jsonb_build_object('userId', a.user_id,
                      'name', coalesce(p.display_name, 'Player ' || upper(left(p.id::text, 4))), 'finished', x.finished_at is not null) order by a.created_at), '[]'::jsonb)
                      from cr_challenge_accepts a join profiles p on p.id = a.user_id left join cr_sessions x on x.id = a.session_id where a.code = fc.code) end);
end $$;

-- Head-to-head comparison, only once both players have finished.
create or replace function cr_compare(p_code text, p_opponent uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := rw_require_user(); fc cr_friend_challenges; me uuid; them uuid; sa cr_sessions; sb cr_sessions; cid bigint;
        a int[]; b int[]; aw int := 0; bw int := 0; i int; at int; bt int; w text; rec jsonb;
begin
  select * into fc from cr_friend_challenges where code = upper(p_code);
  if fc.code is null then raise exception 'Challenge not found' using errcode = '22023'; end if;
  select challenge_id into cid from cr_sessions where id = fc.session_id;
  if fc.created_by = uid then
    them := coalesce(p_opponent, (select user_id from cr_challenge_accepts where code = fc.code order by created_at limit 1));
  else them := fc.created_by; end if;
  me := uid;
  select * into sa from cr_sessions where challenge_id = cid and user_id = me;
  select * into sb from cr_sessions where challenge_id = cid and user_id = them;
  if sa.finished_at is null or sb.finished_at is null then
    raise exception 'Answers are revealed once both players have finished' using errcode = '22023';
  end if;
  select array_agg(coalesce(r.score + r.bonus, 0) order by q.position) into a from cr_challenge_questions q
    left join cr_session_rounds r on r.session_id = sa.id and r.position = q.position where q.challenge_id = cid;
  select array_agg(coalesce(r.score + r.bonus, 0) order by q.position) into b from cr_challenge_questions q
    left join cr_session_rounds r on r.session_id = sb.id and r.position = q.position where q.challenge_id = cid;
  for i in 1..array_length(a, 1) loop if a[i] > b[i] then aw := aw + 1; elsif b[i] > a[i] then bw := bw + 1; end if; end loop;
  at := sa.total; bt := sb.total;
  w := case when aw <> bw then case when aw > bw then 'you' else 'them' end when at <> bt then case when at > bt then 'you' else 'them' end else 'draw' end;
  -- head-to-head across every finished challenge between these two players
  with m as (
    select f.code, (select s1.id from cr_sessions s1 where s1.challenge_id = s0.challenge_id and s1.user_id = me and s1.finished_at is not null) x,
                   (select s2.id from cr_sessions s2 where s2.challenge_id = s0.challenge_id and s2.user_id = them and s2.finished_at is not null) y
      from cr_friend_challenges f join cr_sessions s0 on s0.id = f.session_id
     where (f.created_by = me and exists (select 1 from cr_challenge_accepts c where c.code = f.code and c.user_id = them))
        or (f.created_by = them and exists (select 1 from cr_challenge_accepts c where c.code = f.code and c.user_id = me))),
  res as (select m.code, cr_match_winner(m.x, m.y) r from m where m.x is not null and m.y is not null)
  select jsonb_build_object('played', count(*), 'won', count(*) filter (where r = 'a'), 'lost', count(*) filter (where r = 'b'), 'drawn', count(*) filter (where r = 'draw'))
    into rec from res;
  return jsonb_build_object('code', fc.code, 'winner', w,
    'decidedBy', case when aw <> bw then 'categories' when at <> bt then 'points' else 'draw' end,
    'wins', jsonb_build_object('you', aw, 'them', bw), 'totals', jsonb_build_object('you', at, 'them', bt),
    'you', cr_side(sa.id, me), 'them', cr_side(sb.id, them), 'headToHead', rec);
end $$;

create or replace function cr_match_winner(p_a uuid, p_b uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare aw int := 0; bw int := 0; at int; bt int; r record;
begin
  for r in select coalesce(x.score + x.bonus, 0) sa, coalesce(y.score + y.bonus, 0) sb
             from cr_challenge_questions q join cr_sessions s on s.id = p_a and q.challenge_id = s.challenge_id
             left join cr_session_rounds x on x.session_id = p_a and x.position = q.position
             left join cr_session_rounds y on y.session_id = p_b and y.position = q.position loop
    if r.sa > r.sb then aw := aw + 1; elsif r.sb > r.sa then bw := bw + 1; end if;
  end loop;
  select total into at from cr_sessions where id = p_a; select total into bt from cr_sessions where id = p_b;
  return case when aw <> bw then case when aw > bw then 'a' else 'b' end when at <> bt then case when at > bt then 'a' else 'b' end else 'draw' end;
end $$;

create or replace function cr_side(p_session uuid, p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', (select coalesce(display_name, 'Player ' || upper(left(id::text, 4))) from profiles where id = p_user),
    'total', (select total from cr_sessions where id = p_session),
    'rounds', (select jsonb_agg(jsonb_build_object('position', q.position, 'question', coalesce(qq.cr_text, qq.text), 'score', coalesce(r.score + r.bonus, 0),
                 'complete', coalesce(r.answers, 0) = 5,
                 'links', coalesce((select jsonb_agg(jsonb_build_object('canonical', l.canonical, 'tier', l.tier, 'points', l.points) order by l.link_no)
                                      from cr_links l where l.session_id = p_session and l.position = q.position), '[]'::jsonb)) order by q.position)
               from cr_sessions s join cr_challenge_questions q on q.challenge_id = s.challenge_id join questions qq on qq.id = q.question_id
               left join cr_session_rounds r on r.session_id = s.id and r.position = q.position where s.id = p_session)) $$;

-- ───────────────────────── Administration ─────────────────────────
create or replace function cr_admin_get_config() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin perform rw_require_admin(); return (select config from cr_config where id = 1); end $$;

-- Replaces the config for days not yet opened (open days keep their frozen copy).
create or replace function cr_admin_set_config(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c jsonb; s numeric;
begin
  perform rw_require_admin();
  select config || p into c from cr_config where id = 1;
  s := (c->'allocation'->>'legendary')::numeric + (c->'allocation'->>'epic')::numeric + (c->'allocation'->>'rare')::numeric
     + (c->'allocation'->>'uncommon')::numeric + (c->'allocation'->>'common')::numeric;
  if abs(s - 1) > 0.0005 then raise exception 'Allocations must add up to 100%%' using errcode = '22023'; end if;
  if jsonb_array_length(c->'multipliers') <> (c->>'maxAnswers')::int then raise exception 'One multiplier per answer slot' using errcode = '22023'; end if;
  if (c->>'roundSeconds')::int not between 5 and 120 then raise exception 'Round length must be 5–120 seconds' using errcode = '22023'; end if;
  update cr_config set config = c, updated_at = now(), updated_by = auth.uid() where id = 1;
  return c;
end $$;

create or replace function cr_admin_preview(p_question text, p_draft jsonb default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; counts jsonb;
begin
  perform rw_require_admin();
  select config || coalesce(p_draft, '{}'::jsonb) into c from cr_config where id = 1;
  return (with r as (select x.*, cr_tier(x.band) tier, v.canonical from rw_rank_answers(p_question, cr_rank_config(c) || coalesce((select jsonb_build_object('best_pool', cr_pool) from questions where id = p_question and cr_pool is not null), '{}'::jsonb), rw_today() + 1) x
                      join valid_answers v on v.question_id = p_question and v.key = x.answer_key)
    select jsonb_build_object('question', (select jsonb_build_object('id', id, 'text', coalesce(cr_text, text), 'category', category, 'difficulty', coalesce(cr_difficulty, difficulty), 'status', cr_status, 'reason', cr_reason) from questions where id = p_question),
      'eligible', cr_question_eligible(p_question, (c->>'minAnswers')::int),
      'answers', (select count(*) from r),
      'counts', (select jsonb_object_agg(tier, n) from (select tier, count(*) n from r group by tier) t),
      'mythical', (select canonical from r where tier = 'mythical'),
      'max', cr_max_score((select jsonb_object_agg(tier, n) from (select tier, count(*) n from r group by tier) t), c),
      'examples', (select jsonb_object_agg(tier, ex) from (select tier, jsonb_agg(canonical order by share desc) ex from
                    (select tier, canonical, share, row_number() over (partition by tier order by share desc) rn from r) e where rn <= 5 group by tier) f)));
end $$;

-- Preview (and create, unopened) the schedule for a day; swap a question before it opens.
create or replace function cr_admin_schedule(p_date date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cid bigint;
begin
  perform rw_require_admin();
  cid := cr_schedule_day(p_date);
  return (select jsonb_build_object('date', p_date, 'status', d.status, 'questions', (select jsonb_agg(jsonb_build_object(
            'position', q.position, 'id', q.question_id, 'text', coalesce(qq.cr_text, qq.text), 'category', qq.category, 'difficulty', coalesce(qq.cr_difficulty, qq.difficulty), 'max', q.max_score) order by q.position)
            from cr_challenge_questions q join questions qq on qq.id = q.question_id where q.challenge_id = d.id))
          from cr_challenges d where d.id = cid);
end $$;

create or replace function cr_admin_set_question(p_date date, p_position int, p_question text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cid bigint; st text;
begin
  perform rw_require_admin();
  cid := cr_schedule_day(p_date);
  select status into st from cr_challenges where id = cid;
  if st = 'open' then raise exception 'That day is already open — its questions are frozen' using errcode = '22023'; end if;
  update cr_challenge_questions set question_id = p_question where challenge_id = cid and position = p_position;
  return cr_admin_schedule(p_date);
end $$;

create or replace function cr_admin_unrecognised(p_limit int default 100) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return coalesce((select jsonb_agg(x) from (select u.question_id, coalesce(q.cr_text, q.text) as text, u.example, u.count, u.last_seen from cr_unrecognised u
            join questions q on q.id = u.question_id order by u.count desc, u.last_seen desc limit p_limit) x), '[]'::jsonb);
end $$;

create or replace function cr_admin_analytics(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return (with s as (select x.*, d.play_date from cr_sessions x join cr_challenges d on d.id = x.challenge_id where d.play_date between p_from and p_to),
    fin as (select * from s where finished_at is not null),
    r as (select rr.* from cr_session_rounds rr join fin on fin.id = rr.session_id where rr.closed_at is not null),
    l as (select ll.* from cr_links ll join fin on fin.id = ll.session_id),
    firsts as (select distinct on (user_id) * from cr_sessions order by user_id, created_at),
    days as (select user_id, play_date from s group by 1, 2)
  select jsonb_build_object('from', p_from, 'to', p_to,
    'games', (select count(*) from fin), 'playersPerDay', (select coalesce(jsonb_agg(jsonb_build_object('date', play_date, 'players', n) order by play_date), '[]') from (select play_date, count(distinct user_id) n from s group by 1) x),
    'dailyActiveAvg', (select round(avg(n), 1) from (select count(distinct user_id) n from s group by play_date) x),
    'monthlyActive', (select count(distinct user_id) from s where play_date > p_to - 30),
    'firstTimeCompletionPct', (select round(100.0 * count(*) filter (where f.finished_at is not null) / nullif(count(*), 0), 1) from firsts f join s on s.id = f.id),
    'avgAnswersPerCategory', (select round(avg(answers), 2) from r),
    'fullChainPct', (select round(100.0 * count(*) filter (where answers = 5) / nullif(count(*), 0), 1) from r),
    'tierFrequency', (select jsonb_object_agg(tier, n) from (select tier, count(*) n from l group by tier) x),
    'avgRoundScore', (select round(avg(score + bonus), 1) from r),
    'avgDailyScore', (select round(avg(total), 1) from fin),
    'unrecognisedPct', (select round(100.0 * sum(unrecognised) / nullif(sum(unrecognised) + sum(answers) + sum(duplicates), 0), 1) from r),
    'duplicatePct', (select round(100.0 * sum(duplicates) / nullif(sum(unrecognised) + sum(answers) + sum(duplicates), 0), 1) from r),
    'timerExpiryPct', (select round(100.0 * count(*) filter (where answers < 5) / nullif(count(*), 0), 1) from r),
    'challengesCreated', (select count(*) from cr_friend_challenges f join s on s.id = f.session_id),
    'challengesAccepted', (select count(*) from cr_challenge_accepts a join s on s.id = a.session_id),
    'shares', (select count(*) from cr_events e where e.kind like 'share_%' and e.play_date between p_from and p_to),
    'sharePct', (select round(100.0 * (select count(distinct (user_id, play_date)) from cr_events e where e.kind like 'share_%' and e.play_date between p_from and p_to) / nullif((select count(*) from fin), 0), 1)),
    'nextDayReturnPct', (select round(100.0 * count(*) filter (where exists (select 1 from days d2 where d2.user_id = d1.user_id and d2.play_date = d1.play_date + 1))
                                       / nullif(count(*) filter (where d1.play_date < least(p_to, rw_today())), 0), 1) from days d1),
    'sevenDayRetentionPct', (select round(100.0 * count(*) filter (where exists (select 1 from days d2 where d2.user_id = f.user_id and d2.play_date between f.d + 1 and f.d + 7))
                                       / nullif(count(*) filter (where f.d + 7 <= rw_today()), 0), 1) from (select user_id, min(play_date) d from days group by 1) f),
    'satisfaction', (select jsonb_build_object('ratings', count(*), 'average', round(avg(rating), 2)) from cr_feedback fb join s on s.id = fb.session_id)));
end $$;

-- ───────────────────────── Grants ─────────────────────────
revoke execute on all functions in schema public from public, anon;
revoke execute on function cr_tier(text), cr_rank_config(jsonb), cr_max_score(jsonb, jsonb), cr_question_eligible(text, int), cr_rate_limit(uuid, int),
  cr_schedule_day(date), cr_open_challenge(date), cr_owned_session(uuid), cr_finish_if_done(uuid), cr_close_expired(uuid),
  cr_match_winner(uuid, uuid), cr_side(uuid, uuid) from authenticated;
grant execute on function cr_get_daily(date), cr_start(date, text), cr_state(uuid), cr_begin_round(uuid, int), cr_submit(uuid, int, text),
  cr_end_round(uuid, int), cr_results(uuid), cr_leaderboard(date), cr_set_name(text), cr_rate(uuid, int), cr_log_event(text, date),
  cr_create_challenge(uuid), cr_challenge(text), cr_compare(text, uuid),
  cr_admin_get_config(), cr_admin_set_config(jsonb), cr_admin_preview(text, jsonb), cr_admin_schedule(date), cr_admin_set_question(date, int, text),
  cr_admin_unrecognised(int), cr_admin_analytics(date, date)
to authenticated;
