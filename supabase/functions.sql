-- Rareway — server-authoritative game logic (Supabase RPCs).
-- Mirrors js/engine/*.js. Shared test vectors: tests/vectors.json (tests/sql_test.py).
-- All functions are SECURITY DEFINER with a fixed search_path; clients call them
-- through PostgREST: POST /rest/v1/rpc/<name>.

-- ───────────────────────── Text matching ─────────────────────────
-- Light plural folding, identical to stem() in js/engine/match.js.
create or replace function rw_stem(s text) returns text
language plpgsql immutable as $$
begin
  if length(s) < 4 or s ~ '[0-9]$' then return s; end if;
  if s like '%ies' and length(s) > 4 then return left(s, -3) || 'y'; end if;
  if s like '%ie' then return left(s, -2) || 'y'; end if;
  if s ~ '(ch|sh|x|z|ss)es$' then return left(s, -2); end if;
  if s like '%s' and s !~ '(ss|us|is)$' then return left(s, -1); end if;
  return s;
end $$;

create or replace function rw_normalise(p text) returns text
language plpgsql stable set search_path = public, extensions as $$
declare s text;
begin
  s := lower(unaccent(coalesce(p, '')));
  s := replace(s, '&', ' and ');
  s := regexp_replace(s, '[''’‘`]', '', 'g');
  s := regexp_replace(s, '([0-9])[.,]([0-9])', '\1d\2', 'g');   -- 3.1 ≠ 31
  s := regexp_replace(s, '[^a-z0-9]+', ' ', 'g');
  s := btrim(s);
  s := regexp_replace(s, '^(the|a|an) (?=\S)', '');
  return rw_stem(replace(s, ' ', ''));
end $$;

create or replace function rw_tolerance(n int) returns int
language sql immutable as $$ select case when n <= 4 then 0 when n <= 7 then 1 else 2 end $$;

-- {status: empty|incorrect|ambiguous|correct, key, canonical, distance, options}
create or replace function rw_match(p_question text, p_input text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  n text := rw_normalise(p_input);
  k int; best record; opts jsonb; v_key text; v_canonical text; v_d int;
begin
  if n = '' then return jsonb_build_object('status', 'empty'); end if;
  if exists (select 1 from rejected_answers where question_id = p_question and reject_norm = n) then
    return jsonb_build_object('status', 'incorrect');
  end if;

  select count(distinct a.answer_key) into k
    from answer_aliases a join valid_answers v on v.question_id = a.question_id and v.key = a.answer_key and v.active
   where a.question_id = p_question and a.alias_norm = n;
  if k = 1 then
    select a.answer_key as key, v.canonical into best
      from answer_aliases a join valid_answers v on v.question_id = a.question_id and v.key = a.answer_key and v.active
     where a.question_id = p_question and a.alias_norm = n limit 1;
    return jsonb_build_object('status', 'correct', 'key', best.key, 'canonical', best.canonical, 'distance', 0);
  elsif k > 1 then
    select jsonb_agg(distinct v.canonical) into opts
      from answer_aliases a join valid_answers v on v.question_id = a.question_id and v.key = a.answer_key and v.active
     where a.question_id = p_question and a.alias_norm = n;
    return jsonb_build_object('status', 'ambiguous', 'options', opts);
  end if;

  -- Fuzzy: same first letter, no digits, within tolerance of the shorter string
  with f as (
    select a.answer_key as key, v.canonical, min(levenshtein(n, a.alias_norm)) as d
      from answer_aliases a join valid_answers v on v.question_id = a.question_id and v.key = a.answer_key and v.active
     where a.question_id = p_question
       and n !~ '[0-9]' and a.alias_norm !~ '[0-9]'
       and left(n, 1) = left(a.alias_norm, 1)
       and rw_tolerance(least(length(n), length(a.alias_norm))) > 0
       and abs(length(n) - length(a.alias_norm)) <= rw_tolerance(least(length(n), length(a.alias_norm)))
       and levenshtein(n, a.alias_norm) <= rw_tolerance(least(length(n), length(a.alias_norm)))
     group by a.answer_key, v.canonical),
  b as (select * from f where d = (select min(d) from f))
  select (select count(*) from b), (select jsonb_agg(canonical order by canonical) from b),
         (select key from b order by key limit 1), (select canonical from b order by key limit 1), (select min(d) from b)
    into k, opts, v_key, v_canonical, v_d;
  if k = 0 then
    -- "Did you mean…?" for abbreviations and near misses; up to 3, most popular first; never scores by itself
    if length(n) >= 3 then
      select jsonb_agg(jsonb_build_object('key', key, 'canonical', canonical) order by w desc, canonical) into opts from (
        select a.answer_key as key, v.canonical, max(v.seed_weight) as w
          from answer_aliases a join valid_answers v on v.question_id = a.question_id and v.key = a.answer_key and v.active
         where a.question_id = p_question
           and ((a.alias_norm like n || '%' and length(a.alias_norm) > length(n))
             or (length(n) >= 5 and left(n, 1) = left(a.alias_norm, 1) and n !~ '[0-9]' and a.alias_norm !~ '[0-9]'
                 and abs(length(n) - length(a.alias_norm)) <= rw_tolerance(least(length(n), length(a.alias_norm))) + 1
                 and levenshtein(n, a.alias_norm) <= rw_tolerance(least(length(n), length(a.alias_norm))) + 1))
         group by a.answer_key, v.canonical order by w desc, canonical limit 3) x;
      if opts is not null then return jsonb_build_object('status', 'suggest', 'options', opts); end if;
    end if;
    return jsonb_build_object('status', 'incorrect');
  end if;
  if k > 1 then return jsonb_build_object('status', 'ambiguous', 'options', opts); end if;
  return jsonb_build_object('status', 'correct', 'key', v_key, 'canonical', v_canonical, 'distance', v_d);
end $$;

-- ───────────────────────── Scoring primitives ─────────────────────────
drop function if exists rw_tier(numeric, jsonb);
drop function if exists rw_tier_rel(text);
drop function if exists rw_tier_rank(text);
drop function if exists rw_tier(numeric, boolean, int, jsonb);
-- Tier for an accepted answer from its frozen band. Only the designated answer is 'rarest'.
-- A par 3 has no eagle (it would equal the exclusive hole-in-one): it scores a birdie.
-- An answer added after the day was frozen has no band: it scores a bogey.
create or replace function rw_tier(p_band text, p_rarest boolean, p_par int) returns text
language sql immutable as $$
  select case
    when p_rarest or p_band = 'rarest' then 'rarest'
    when p_band is null then 'bogey'
    when p_band = 'eagle' and p_par = 3 then 'birdie'
    else p_band end $$;

-- Strokes for a tier. Rarest: par 3/4 → 1, par 5 → 2. Nothing else can reach that minimum.
create or replace function rw_tier_strokes(p_par int, p_tier text) returns int
language sql immutable as $$
  select case p_tier
    when 'rarest' then greatest(1, p_par - 3)
    else greatest(greatest(1, p_par - 3) + 1,
                  case p_tier when 'eagle' then p_par - 2 when 'birdie' then p_par - 1 when 'par' then p_par
                              when 'bogey' then p_par + 1 else p_par + 2 end) end $$;

create or replace function rw_min_strokes(par int) returns int
language sql immutable as $$ select greatest(1, par - 3) $$;

create or replace function rw_today() returns date
language sql stable as $$ select (now() at time zone 'Europe/London')::date $$;

-- ───────────────────────── Access helpers ─────────────────────────
create or replace function rw_require_user() returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in' using errcode = '28000'; end if;
  insert into profiles (id) values (uid) on conflict do nothing;
  return uid;
end $$;

create or replace function rw_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
      or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' $$;

create or replace function rw_require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin if not rw_is_admin() then raise exception 'Admin only' using errcode = '42501'; end if; end $$;

create or replace function rw_rate_limit(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare w timestamptz := date_trunc('minute', now()); c int; lim int;
begin
  select submit_rate_per_minute into lim from scoring_config where id = 1;
  insert into rate_limits (user_id, window_start, count) values (p_user, w, 1)
    on conflict (user_id, window_start) do update set count = rate_limits.count + 1
    returning count into c;
  if c > lim then raise exception 'Too many attempts — please slow down' using errcode = '54000'; end if;
end $$;

-- ───────────────────────── Scheduling and freezing ─────────────────────────
-- Picks the day's questions by each hole's difficulty (two accessible, four moderate,
-- two difficult, one exceptional), one question per structure family per day,
-- avoiding anything used in the last 30 days. Deterministic per date.
create or replace function rw_schedule_day(p_date date, p_course text default 'coastal-open') returns bigint
language plpgsql security definer set search_path = public as $$
declare cid bigint; h record; qid text; prev_cat text; launch date;
begin
  select id into cid from daily_challenges where play_date = p_date;
  if cid is not null then return cid; end if;
  select launch_date into launch from scoring_config where id = 1;
  insert into daily_challenges (play_date, number, course_id) values (p_date, (p_date - launch) + 1, p_course) returning id into cid;
  for h in select number, par, difficulty from holes where course_id = p_course order by number loop
    select q.id, q.category into qid, prev_cat from questions q
     where q.active and q.difficulty = h.difficulty and rw_question_publishable(q.id)
       and not exists (select 1 from daily_challenge_holes x join questions y on y.id = x.question_id
                        where x.challenge_id = cid and (x.question_id = q.id or y.family = q.family))
       and not exists (select 1 from daily_challenge_holes x join daily_challenges d on d.id = x.challenge_id
                        where x.question_id = q.id and d.play_date between p_date - 30 and p_date)
     order by (q.category = prev_cat), md5(q.id || p_date::text)
     limit 1;
    if qid is null then  -- pool exhausted: fall back to least recently used
      select q.id, q.category into qid, prev_cat from questions q
       where q.active and q.difficulty = h.difficulty and rw_question_publishable(q.id)
         and not exists (select 1 from daily_challenge_holes x where x.challenge_id = cid and x.question_id = q.id)
       order by (select max(d.play_date) from daily_challenge_holes x join daily_challenges d on d.id = x.challenge_id where x.question_id = q.id) nulls first, md5(q.id || p_date::text)
       limit 1;
    end if;
    insert into daily_challenge_holes (challenge_id, hole_number, par, question_id) values (cid, h.number, h.par, qid);
  end loop;
  return cid;
end $$;

-- Revision 5 ranking for one question under a scoring config (frozen at open, or a
-- preview). Mirrors js/engine/scoring.js assignBands + js/engine/rarest.js exactly:
--  • popularity: curated familiarity estimate blended with real first-answer counts
--    (rarity_method: blended = smoothing_prior virtual plays; estimate = curated only;
--    player-led = prior capped at 20)
--  • rank rarest → most common; equal popularity ordered by md5(question|answer)
--  • exclusive best answer: admin pin, else the candidate inside the window
--    [floor(best_lo·n), ceil(best_hi·n) − 1] with the lowest md5(date|question|answer)
--  • the other answers allocated BY COUNT: rank i of m → band containing (i + ½)/m
create or replace function rw_rank_answers(p_question text, c jsonb, p_date date)
returns table (answer_key text, share numeric, is_estimated boolean, sample_size bigint, rank_rare int, is_rarest boolean, band text)
language plpgsql stable security definer set search_path = public as $$
declare
  meth text := coalesce(c->>'rarity_method', 'blended');
  k numeric := case coalesce(c->>'rarity_method', 'blended')
                 when 'estimate' then 1e15
                 when 'player-led' then least(coalesce((c->>'smoothing_prior')::numeric, 200), 20)
                 else coalesce((c->>'smoothing_prior')::numeric, 200) end;
  lo numeric := coalesce((c->>'best_lo')::numeric, 0.05);
  hi numeric := coalesce((c->>'best_hi')::numeric, 0.15);
  pool int := coalesce((c->>'best_pool')::int, 150);
  e1 numeric := coalesce((c->>'b_eagle')::numeric, 0.10);
  e2 numeric := e1 + coalesce((c->>'b_birdie')::numeric, 0.30);
  e3 numeric := e2 + coalesce((c->>'b_par')::numeric, 0.40);
  e4 numeric := e3 + coalesce((c->>'b_bogey')::numeric, 0.15);
  pin text;
begin
  select q.rarest_key into pin from questions q where q.id = p_question;
  return query
  with base as (
    select v.key,
           (k * v.seed_weight / sum(v.seed_weight) over () + coalesce(ac.count, 0)) / (k + sum(coalesce(ac.count, 0)) over ()) as sh,
           -- labelled "estimated" while the curated estimate contributes more than 10%
           k / nullif(k + sum(coalesce(ac.count, 0)) over (), 0) > 0.1 as est,
           sum(coalesce(ac.count, 0)) over () as ss
      from valid_answers v
      left join answer_counts ac on ac.question_id = v.question_id and ac.answer_key = v.key
     where v.question_id = p_question and v.active),
  ranked as (
    select b.*, (row_number() over (order by b.sh, md5(p_question || '|' || b.key) collate "C") - 1)::int as r,
           count(*) over () as n
      from base b),
  -- best-answer pool: the `pool` most popular answers (p of them), window lo..hi within it
  sz as (select max(n) as n, case when pool > 0 then least(max(n), pool) else max(n) end as p from ranked),
  win as (
    select (n - p + least(p - 1, floor(lo * p)))::int as w1,
           (n - p + least(p - 1, greatest(floor(lo * p), ceil(hi * p) - 1)))::int as w2
      from sz),
  des as (
    select coalesce(
      (select x.key from ranked x where x.key = pin),
      (select x.key from ranked x, win w where x.r between w.w1 and w.w2
        order by md5(p_date::text || '|' || p_question || '|' || x.key) collate "C" limit 1)) as key),
  rest as (
    select x.key, (row_number() over (order by x.r) - 1) as i, count(*) over () as m
      from ranked x where x.key is distinct from (select key from des))
  select x.key, x.sh, x.est, x.ss::bigint, x.r, x.key = d.key,
         case when x.key = d.key then 'rarest' else
           case when (t.i + 0.5) / t.m < e1 then 'eagle'
                when (t.i + 0.5) / t.m < e2 then 'birdie'
                when (t.i + 0.5) / t.m < e3 then 'par'
                when (t.i + 0.5) / t.m < e4 then 'bogey'
                else 'double' end end
    from ranked x cross join des d left join rest t on t.key = x.key;
end $$;

-- Freezes scoring config and answer popularity. Idempotent: once open, never changes.
create or replace function rw_open_challenge(p_date date) returns bigint
language plpgsql security definer set search_path = public as $$
declare cid bigint; st text; c jsonb; h record;
begin
  cid := rw_schedule_day(p_date);
  select status into st from daily_challenges where id = cid for update;
  if st <> 'scheduled' then return cid; end if;
  select to_jsonb(s) - 'updated_at' - 'updated_by' into c from scoring_config s where id = 1;
  for h in select distinct question_id from daily_challenge_holes where challenge_id = cid loop
    insert into popularity_snapshots (challenge_id, question_id, answer_key, share, is_estimated, sample_size, rank_rare, is_rarest, band)
    select cid, h.question_id, r.answer_key, r.share, r.is_estimated, r.sample_size, r.rank_rare, r.is_rarest, r.band
      from rw_rank_answers(h.question_id, c, p_date) r;
  end loop;
  perform rw_validate_challenge(cid);
  update daily_challenges set status = 'open', opened_at = now(), config = c where id = cid;
  return cid;
end $$;

-- Automated validation: every hole has exactly one designated answer, and no other
-- distinct answer can reach the hole's minimum stroke count. Raises if broken.
create or replace function rw_validate_challenge(p_cid bigint) returns void
language plpgsql security definer set search_path = public as $$
declare bad text; c jsonb;
begin
  select coalesce(config, (select to_jsonb(s) from scoring_config s where id = 1)) into c from daily_challenges where id = p_cid;
  select string_agg(x.question_id || ' (' || x.n || ' designated)', ', ') into bad from (
    select h.question_id, count(*) filter (where p.is_rarest) as n
      from daily_challenge_holes h left join popularity_snapshots p on p.challenge_id = h.challenge_id and p.question_id = h.question_id
     where h.challenge_id = p_cid group by h.question_id) x where x.n <> 1;
  if bad is not null then raise exception 'Rarest-answer validation failed: %', bad; end if;
  select string_agg(distinct h.question_id, ', ') into bad
    from daily_challenge_holes h join popularity_snapshots p on p.challenge_id = h.challenge_id and p.question_id = h.question_id
   where h.challenge_id = p_cid and not p.is_rarest
     and rw_tier_strokes(h.par, rw_tier(p.band, false, h.par)) <= greatest(1, h.par - 3);
  if bad is not null then raise exception 'Rarest-answer validation failed: another answer can reach the minimum on %', bad; end if;
end $$;

-- Public course for a day: questions only, never answers. Future days are refused.
create or replace function rw_get_daily(p_date date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare cid bigint; r jsonb;
begin
  if p_date > rw_today() then raise exception 'That course has not opened yet' using errcode = '22023'; end if;
  cid := rw_open_challenge(p_date);
  select jsonb_build_object(
    'date', d.play_date, 'number', d.number, 'courseId', d.course_id, 'courseName', c.name,
    'holes', (select jsonb_agg(jsonb_build_object('par', x.par) order by x.hole_number) from daily_challenge_holes x where x.challenge_id = cid),
    -- Question text is NOT included: each one is released by rw_open_hole, which starts its shot clock.
    'questions', (select jsonb_agg(jsonb_build_object('category', q.category, 'difficulty', q.difficulty) order by x.hole_number)
                    from daily_challenge_holes x join questions q on q.id = x.question_id where x.challenge_id = cid),
    -- Public, non-secret parts of the frozen config (allocations, clock, animation lengths).
    'config', jsonb_build_object('bands', jsonb_build_object('eagle', d.config->'b_eagle', 'birdie', d.config->'b_birdie', 'par', d.config->'b_par', 'bogey', d.config->'b_bogey', 'double', d.config->'b_double'),
                                 'shotClock', d.config->'shot_clock_seconds', 'animation', d.config->'animation', 'scoringVersion', d.config->'scoring_version'))
    into r
    from daily_challenges d join courses c on c.id = d.course_id where d.id = cid;
  return r;
end $$;

-- ───────────────────────── Round state (engine-shaped JSON) ─────────────────────────
create or replace function rw_reveal(p_challenge bigint, p_question text) returns jsonb
language sql stable security definer set search_path = public as $$
  with s as (
    select p.answer_key as key, v.canonical, p.share, p.is_estimated
      from popularity_snapshots p join valid_answers v on v.question_id = p.question_id and v.key = p.answer_key
     where p.challenge_id = p_challenge and p.question_id = p_question and not p.is_rarest)   -- never revealed mid-round
  select jsonb_build_object(
    'total', (select count(*) from s),
    'estimated', coalesce((select bool_or(is_estimated) from s), true),
    'top', (select jsonb_agg(jsonb_build_object('key', key, 'canonical', canonical, 'share', share) order by share desc, key) from (select * from s order by share desc, key limit 5) t),
    'source', (select source from questions where id = p_question)) $$;

create or replace function rw_round_json(p_round uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r record; d record; c jsonb; holes jsonb;
begin
  select * into r from rounds where id = p_round;
  select * into d from daily_challenges where id = r.challenge_id;
  c := d.config;
  select jsonb_agg(jsonb_build_object(
      'number', h.hole_number, 'par', h.par, 'status', h.status, 'strokes', h.strokes,
      'questionId', case when h.opened_at is not null then h.question_id end,
      'question', case when h.opened_at is not null then (select jsonb_build_object('id', q.id, 'text', q.text, 'category', q.category, 'difficulty', q.difficulty) from questions q where q.id = h.question_id) end,
      'openedAt', (extract(epoch from h.opened_at) * 1000)::bigint,
      'best', case when h.best_key is null then null else jsonb_build_object(
          'key', h.best_key, 'canonical', (select canonical from valid_answers where question_id = h.question_id and key = h.best_key),
          'share', h.best_share, 'estimated', h.best_estimated, 'tier', h.best_tier, 'rarest', h.best_tier = 'rarest') end,
      'practice', h.practice_swings,
      'attempts', coalesce((select jsonb_agg(jsonb_build_object(
          'type', s.kind, 'input', s.input, 'status', s.status, 'key', s.answer_key,
          'canonical', (select canonical from valid_answers where question_id = h.question_id and key = s.answer_key),
          'share', s.share, 'tier', s.tier, 'rarest', s.tier = 'rarest', 'result', s.result, 'strokesBefore', s.strokes_before, 'strokesAfter', s.strokes_after, 'ms', s.ms) order by s.id)
        from submitted_answers s where s.round_id = r.id and s.hole_number = h.hole_number), '[]'::jsonb),
      'can_attack', (h.status = 'answered' and r.attacks_left > 0 and h.strokes > rw_min_strokes(h.par) and r.finished_at is null
                     and h.strokes - h.par >= coalesce((select (dc.config->>'mulligan_min_rel')::int from daily_challenges dc where dc.id = r.challenge_id), 0)),
      'reveal', case when h.status in ('banked', 'done') then rw_reveal(r.challenge_id, h.question_id) end
    ) order by h.hole_number) into holes
    from round_holes h where h.round_id = r.id;
  return jsonb_build_object(
    'v', 2, 'id', r.id, 'mode', 'daily', 'date', d.play_date, 'number', d.number, 'courseId', d.course_id,
    'holes', holes, 'attacksLeft', r.attacks_left, 'attacksUsed', r.attacks_used, 'attacksImproved', r.attacks_improved,
    'current', r.current_hole - 1, 'finished', r.finished_at is not null,
    'scorecard', (select to_jsonb(s) from scorecards s where s.round_id = r.id));
end $$;

create or replace function rw_start_round(p_date date) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := rw_require_user(); cid bigint; rid uuid; c jsonb;
begin
  if p_date not between rw_today() - 1 and rw_today() then raise exception 'Only today''s course can be played for the leaderboard' using errcode = '22023'; end if;
  cid := rw_open_challenge(p_date);
  select id into rid from rounds where user_id = uid and challenge_id = cid;
  if rid is null then
    select config into c from daily_challenges where id = cid;
    insert into rounds (user_id, challenge_id, attacks_left) values (uid, cid, (c->>'attacks_per_round')::int) returning id into rid;
    insert into round_holes (round_id, hole_number, par, question_id, opened_at)
      select rid, hole_number, par, question_id, null from daily_challenge_holes where challenge_id = cid;
  end if;
  return rw_round_json(rid);
end $$;

-- Locks the caller's round and current hole for an update.
drop function if exists rw_lock(uuid, int);
create or replace function rw_lock(p_round uuid, p_hole int, p_count boolean default false, out r rounds, out h round_holes, out c jsonb)
language plpgsql security definer set search_path = public as $$
declare uid uuid := rw_require_user();
begin
  select * into r from rounds where id = p_round for update;
  if not found or r.user_id <> uid then raise exception 'Round not found' using errcode = '42501'; end if;
  if r.finished_at is not null then raise exception 'Round already finished' using errcode = '22023'; end if;
  if p_hole <> r.current_hole then raise exception 'Not the current hole' using errcode = '22023'; end if;
  select * into h from round_holes where round_id = p_round and hole_number = p_hole for update;
  select config into c from daily_challenges where id = r.challenge_id;
  if p_count then perform rw_rate_limit(uid); end if;   -- only answer submissions count towards the limit
end $$;

-- ───────────────────────── Shot clock ─────────────────────────
drop function if exists rw_submit_answer(uuid, int, text, int);
drop function if exists rw_attack(uuid, int, text, int);

-- Releases the current question and starts its clock (idempotent: reloading never resets it).
create or replace function rw_open_hole(p_round_id uuid, p_hole int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare L record; t timestamptz;
begin
  select * into L from rw_lock(p_round_id, p_hole);
  update round_holes set opened_at = coalesce(opened_at, now()) where round_id = p_round_id and hole_number = p_hole returning opened_at into t;
  return jsonb_build_object('openedAt', (extract(epoch from t) * 1000)::bigint, 'seconds', (L.c->>'shot_clock_seconds')::int,
    'question', (select jsonb_build_object('id', q.id, 'text', q.text, 'category', q.category, 'difficulty', q.difficulty) from questions q where q.id = (L.h).question_id));
end $$;

create or replace function rw_begin_attack(p_round_id uuid, p_hole int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare L record; t timestamptz := now();
begin
  select * into L from rw_lock(p_round_id, p_hole);
  if (L.h).status <> 'answered' or (L.r).attacks_left <= 0 then raise exception 'The mulligan is not available on this hole' using errcode = '22023'; end if;
  -- Re-opening the mulligan on the same hole does not restart its clock.
  t := coalesce((L.h).attack_opened_at, t);
  update round_holes set attack_opened_at = t where round_id = p_round_id and hole_number = p_hole;
  return jsonb_build_object('openedAt', (extract(epoch from t) * 1000)::bigint, 'seconds', (L.c->>'shot_clock_seconds')::int);
end $$;

-- Applies the clock and the "Did you mean…?" rules to a raw match.
--   p_final    = the clock ran out: a single suggestion is accepted, otherwise it's wrong
--   p_declined = the player said "No — play what I typed": suggestions don't apply
create or replace function rw_resolve(p_question text, p_input text, p_final boolean, p_declined boolean) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare m jsonb := rw_match(p_question, left(coalesce(p_input, ''), 80));
begin
  if m->>'status' in ('suggest', 'ambiguous') and (p_final or p_declined) then
    if not p_declined and m->>'status' = 'suggest' and jsonb_array_length(m->'options') = 1 and length(btrim(p_input)) >= 3 then
      return rw_match(p_question, m->'options'->0->>'canonical');
    end if;
    return jsonb_build_object('status', 'incorrect');
  end if;
  return m;
end $$;

-- ───────────────────────── Gameplay RPCs ─────────────────────────
create or replace function rw_submit_answer(p_round_id uuid, p_hole int, p_input text, p_ms int default null, p_final boolean default false, p_declined boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare L record; m jsonb; v_share numeric; v_est boolean; v_rarest boolean; v_band text; v_tier text; v_strokes int; v_status text; v_can boolean; v_late boolean;
begin
  select * into L from rw_lock(p_round_id, p_hole, true);
  if (L.h).status <> 'pending' then raise exception 'Hole already played' using errcode = '22023'; end if;
  if (L.h).opened_at is null then raise exception 'Open the hole first' using errcode = '22023'; end if;
  v_late := now() > (L.h).opened_at + make_interval(secs => (L.c->>'shot_clock_seconds')::int + (L.c->>'clock_grace_seconds')::int);
  if v_late or (p_final and btrim(coalesce(p_input, '')) = '') then   -- out of time with no accepted answer
    return rw_timeout_hole(p_round_id, p_hole);
  end if;
  m := rw_resolve((L.h).question_id, p_input, p_final and not p_declined, p_declined);
  if m->>'status' in ('empty', 'ambiguous', 'suggest') then return jsonb_build_object('kind', m->>'status', 'options', m->'options'); end if;

  if m->>'status' = 'incorrect' then
    if p_final and not p_declined then return rw_timeout_hole(p_round_id, p_hole); end if;
    -- "Just a practice swing. Try again." — no penalty; logged so admins can add missing answers
    update round_holes set practice_swings = practice_swings + 1 where round_id = p_round_id and hole_number = p_hole;
    insert into unrecognised_answers (challenge_id, question_id, input_norm, sample) values ((L.r).challenge_id, (L.h).question_id, rw_normalise(p_input), left(p_input, 80))
      on conflict (challenge_id, question_id, input_norm) do update set count = unrecognised_answers.count + 1;
    return jsonb_build_object('kind', 'practice');
  end if;

  select share, is_estimated, is_rarest, band into v_share, v_est, v_rarest, v_band from popularity_snapshots
   where challenge_id = (L.r).challenge_id and question_id = (L.h).question_id and answer_key = m->>'key';
  if v_share is null then v_share := 0; v_est := false; v_rarest := false; end if;   -- answer added after the freeze → bogey
  v_tier := rw_tier(v_band, v_rarest, (L.h).par);
  v_strokes := rw_tier_strokes((L.h).par, v_tier);
  v_can := (L.r).attacks_left > 0 and v_strokes > rw_min_strokes((L.h).par)
           and v_strokes - (L.h).par >= coalesce((L.c->>'mulligan_min_rel')::int, 0);
  v_status := case when v_can then 'answered' else 'banked' end;
  update round_holes set status = v_status, strokes = v_strokes, best_key = m->>'key', best_share = v_share,
         best_estimated = v_est, best_tier = v_tier
   where round_id = p_round_id and hole_number = p_hole;
  insert into submitted_answers (round_id, hole_number, kind, input, input_norm, status, answer_key, share, tier, strokes_after, ms)
    values (p_round_id, p_hole, 'initial', p_input, rw_normalise(p_input), 'correct', m->>'key', v_share, v_tier, v_strokes, p_ms);
  if (L.r).official then
    insert into answer_counts (question_id, answer_key, count) values ((L.h).question_id, m->>'key', 1)
      on conflict (question_id, answer_key) do update set count = answer_counts.count + 1;
  end if;
  return jsonb_build_object('kind', 'scored', 'attempt', (rw_round_json(p_round_id)->'holes'->(p_hole - 1)->'attempts'->-1), 'round', rw_round_json(p_round_id));
end $$;

-- Clock ran out with no accepted answer → triple bogey.
create or replace function rw_timeout_hole(p_round_id uuid, p_hole int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare L record; v_strokes int;
begin
  select * into L from rw_lock(p_round_id, p_hole);
  if (L.h).status <> 'pending' then raise exception 'Hole already played' using errcode = '22023'; end if;
  v_strokes := (L.h).par + coalesce((L.c->>'timeout_rel')::int, 3);
  update round_holes set status = 'done', strokes = v_strokes where round_id = p_round_id and hole_number = p_hole;
  insert into submitted_answers (round_id, hole_number, kind, input, input_norm, status, strokes_after)
    values (p_round_id, p_hole, 'initial', '', '', 'timeout', v_strokes);
  return jsonb_build_object('kind', 'scored', 'attempt', (rw_round_json(p_round_id)->'holes'->(p_hole - 1)->'attempts'->-1), 'round', rw_round_json(p_round_id));
end $$;

-- Picked up → triple bogey.
create or replace function rw_skip_hole(p_round_id uuid, p_hole int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare L record; v_strokes int;
begin
  select * into L from rw_lock(p_round_id, p_hole);
  if (L.h).status <> 'pending' then raise exception 'Hole already played' using errcode = '22023'; end if;
  v_strokes := (L.h).par + (L.c->>'skip_rel')::int;
  update round_holes set status = 'done', strokes = v_strokes where round_id = p_round_id and hole_number = p_hole;
  insert into submitted_answers (round_id, hole_number, kind, input, input_norm, status, strokes_after)
    values (p_round_id, p_hole, 'initial', '', '', 'skip', v_strokes);
  return jsonb_build_object('kind', 'scored', 'attempt', (rw_round_json(p_round_id)->'holes'->(p_hole - 1)->'attempts'->-1), 'round', rw_round_json(p_round_id));
end $$;

-- The mulligan (one per round, holes at par or worse). Always used once an accepted
-- answer is played: rarer → replaces the score; same, more common or a repeat → +1;
-- clock runs out → +1. Unrecognised answers are free practice swings.
create or replace function rw_attack(p_round_id uuid, p_hole int, p_input text, p_ms int default null, p_final boolean default false, p_declined boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare L record; m jsonb; v_share numeric; v_est boolean; v_rarest boolean; v_band text; v_tier text; v_before int; v_after int; v_res text; v_dup boolean;
begin
  select * into L from rw_lock(p_round_id, p_hole, true);
  if (L.h).status <> 'answered' or (L.r).attacks_left <= 0 or (L.h).strokes <= rw_min_strokes((L.h).par)
     or (L.h).strokes - (L.h).par < coalesce((L.c->>'mulligan_min_rel')::int, 0) then
    raise exception 'The mulligan is not available on this hole' using errcode = '22023';
  end if;
  if (L.h).attack_opened_at is null then raise exception 'Open the mulligan first' using errcode = '22023'; end if;
  v_before := (L.h).strokes;
  if now() > (L.h).attack_opened_at + make_interval(secs => (L.c->>'shot_clock_seconds')::int + (L.c->>'clock_grace_seconds')::int)
     or (p_final and btrim(coalesce(p_input, '')) = '') then
    m := jsonb_build_object('status', 'timeout');
  else
    m := rw_resolve((L.h).question_id, p_input, p_final and not p_declined, p_declined);
    if m->>'status' in ('empty', 'ambiguous', 'suggest') then return jsonb_build_object('kind', m->>'status', 'options', m->'options'); end if;
    if m->>'status' = 'incorrect' then
      if p_final and not p_declined then
        m := jsonb_build_object('status', 'timeout');
      else   -- practice swing: free while the clock runs
        insert into unrecognised_answers (challenge_id, question_id, input_norm, sample) values ((L.r).challenge_id, (L.h).question_id, rw_normalise(p_input), left(p_input, 80))
          on conflict (challenge_id, question_id, input_norm) do update set count = unrecognised_answers.count + 1;
        return jsonb_build_object('kind', 'practice');
      end if;
    end if;
  end if;

  update rounds set attacks_left = attacks_left - 1, attacks_used = attacks_used + 1 where id = p_round_id;
  if m->>'status' = 'timeout' then
    v_after := v_before + coalesce((L.c->>'mulligan_timeout_penalty')::int, 1); v_res := 'timeout';
    update round_holes set strokes = v_after, attack_opened_at = null where round_id = p_round_id and hole_number = p_hole;
    insert into submitted_answers (round_id, hole_number, kind, input, input_norm, status, result, strokes_before, strokes_after, ms)
      values (p_round_id, p_hole, 'attack', '', '', 'timeout', v_res, v_before, v_after, p_ms);
    return jsonb_build_object('kind', 'scored', 'result', v_res, 'attempt', (rw_round_json(p_round_id)->'holes'->(p_hole - 1)->'attempts'->-1), 'round', rw_round_json(p_round_id));
  end if;

  v_dup := exists (select 1 from submitted_answers where round_id = p_round_id and hole_number = p_hole and answer_key = m->>'key');
  select share, is_estimated, is_rarest, band into v_share, v_est, v_rarest, v_band from popularity_snapshots
   where challenge_id = (L.r).challenge_id and question_id = (L.h).question_id and answer_key = m->>'key';
  if v_share is null then v_share := 0; v_est := false; v_rarest := false; end if;
  v_tier := rw_tier(v_band, v_rarest, (L.h).par);
  -- "Rarer" = a different answer whose score beats the answer currently held
  if not v_dup and rw_tier_strokes((L.h).par, v_tier) < rw_tier_strokes((L.h).par, (L.h).best_tier) then
    v_after := rw_tier_strokes((L.h).par, v_tier); v_res := 'improved';
    update round_holes set strokes = v_after, best_key = m->>'key', best_share = v_share, best_estimated = v_est, best_tier = v_tier
     where round_id = p_round_id and hole_number = p_hole;
    update rounds set attacks_improved = attacks_improved + 1 where id = p_round_id;
  else
    v_after := v_before + (L.c->>'attack_same_penalty')::int; v_res := 'not-rarer';
    update round_holes set strokes = v_after where round_id = p_round_id and hole_number = p_hole;
  end if;
  insert into submitted_answers (round_id, hole_number, kind, input, input_norm, status, answer_key, share, tier, result, strokes_before, strokes_after, ms)
    values (p_round_id, p_hole, 'attack', p_input, rw_normalise(p_input), 'correct', m->>'key', v_share, v_tier, v_res, v_before, v_after, p_ms);
  update round_holes set attack_opened_at = null where round_id = p_round_id and hole_number = p_hole;
  return jsonb_build_object('kind', 'scored', 'result', v_res, 'attempt', (rw_round_json(p_round_id)->'holes'->(p_hole - 1)->'attempts'->-1), 'round', rw_round_json(p_round_id));
end $$;

create or replace function rw_bank_hole(p_round_id uuid, p_hole int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare L record;
begin
  select * into L from rw_lock(p_round_id, p_hole);
  update round_holes set status = 'banked' where round_id = p_round_id and hole_number = p_hole and status = 'answered';
  return jsonb_build_object('round', rw_round_json(p_round_id));
end $$;

-- Moves to the next hole, or finishes the round after hole 9.
create or replace function rw_next_hole(p_round_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare L record; last int;
begin
  select current_hole into last from rounds where id = p_round_id;
  select * into L from rw_lock(p_round_id, last);
  if (L.h).status not in ('banked', 'done') then raise exception 'Finish the current hole first' using errcode = '22023'; end if;
  select max(hole_number) into last from round_holes where round_id = p_round_id;
  if (L.r).current_hole < last then
    update rounds set current_hole = current_hole + 1 where id = p_round_id;
  else
    perform rw_finish_round(p_round_id);
  end if;
  return jsonb_build_object('round', rw_round_json(p_round_id));
end $$;

create or replace function rw_finish_round(p_round_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r rounds; d daily_challenges; c jsonb; gross int; cpar int; under int; pop numeric; rk text; rs numeric;
        hb numeric; ha numeric; n int; take int; prov boolean; streak int; a record;
begin
  select * into r from rounds where id = p_round_id for update;
  if r.finished_at is not null then return; end if;
  select * into d from daily_challenges where id = r.challenge_id;
  c := d.config;
  update rounds set finished_at = now(), attacks_left = 0 where id = p_round_id;   -- unused attacks expire
  select sum(strokes), sum(par), count(*) filter (where strokes < par),
         sum(case when status = 'banked' then best_share else 1 end)
    into gross, cpar, under, pop from round_holes where round_id = p_round_id;
  select best_key, best_share into rk, rs from round_holes where round_id = p_round_id and best_key is not null order by (best_tier = 'rarest') desc, best_share, hole_number limit 1;
  select handicap_index into hb from profiles where id = r.user_id;

  insert into scorecards (round_id, user_id, challenge_id, play_date, gross, to_par, under_par, combined_popularity, handicap_before, net, rarest_key, rarest_share)
    values (p_round_id, r.user_id, r.challenge_id, d.play_date, gross, gross - cpar, under, pop, hb, case when hb is null then null else round(gross - hb) end, rk, rs);

  -- Handicap: best 8 of last 20 differentials (provisional below 20, needs min rounds)
  with last20 as (
    select (s.gross - 36)::numeric as diff from scorecards s join rounds rr on rr.id = s.round_id
     where s.user_id = r.user_id and rr.official order by s.play_date desc limit (c->>'handicap_window')::int)
  select count(*) into n from last20;
  prov := n < (c->>'handicap_window')::int;
  take := case when prov then greatest(1, round(n * (c->>'handicap_best')::numeric / (c->>'handicap_window')::numeric)) else (c->>'handicap_best')::int end;
  if n >= (c->>'handicap_min_rounds')::int then
    select round(avg(diff), 1) into ha from (
      select diff from (
        select (s.gross - 36)::numeric as diff from scorecards s join rounds rr on rr.id = s.round_id
         where s.user_id = r.user_id and rr.official order by s.play_date desc limit (c->>'handicap_window')::int) w
      order by diff limit take) b;
  end if;
  update scorecards set handicap_after = ha where round_id = p_round_id;
  update profiles set handicap_index = ha, handicap_provisional = prov, best_gross = least(coalesce(best_gross, gross), gross) where id = r.user_id;
  insert into handicap_history (user_id, round_id, play_date, differential, index_after, provisional)
    values (r.user_id, p_round_id, d.play_date, gross - 36, ha, prov) on conflict do nothing;

  -- Attack streak across rounds
  select attack_streak into streak from profiles where id = r.user_id;
  for a in select result from submitted_answers where round_id = p_round_id and kind = 'attack' order by id loop
    streak := case when a.result = 'improved' then streak + 1 else 0 end;
  end loop;
  update profiles set attack_streak = streak where id = r.user_id;

  -- Achievements (same rules as js/game/profile.js)
  insert into player_achievements (user_id, achievement_id, round_id)
  select r.user_id, x.id, p_round_id from (values
    ('the-rarest',     exists (select 1 from round_holes where round_id = p_round_id and best_tier = 'rarest')),
    ('first-birdie',   exists (select 1 from round_holes where round_id = p_round_id and strokes = par - 1 and strokes > 1)),
    ('first-eagle',    exists (select 1 from round_holes where round_id = p_round_id and strokes = par - 2 and strokes > 1)),
    ('first-hio',      exists (select 1 from round_holes where round_id = p_round_id and strokes = 1)),
    ('first-albatross',exists (select 1 from round_holes where round_id = p_round_id and strokes = par - 3 and strokes > 1)),
    ('break-36',       r.official and gross < 36),
    ('break-30',       r.official and gross < 30),
    ('break-25',       r.official and gross < 25),
    ('bogey-free',     r.official and not exists (select 1 from round_holes where round_id = p_round_id and strokes > par)),
    ('attack-streak',  streak >= 3),
    ('scratch',        ha is not null and not prov and ha <= 0)
  ) as x(id, ok) where x.ok and exists (select 1 from achievements where id = x.id)
  on conflict do nothing;
end $$;

-- ───────────────────────── Leaderboards ─────────────────────────
-- Tie-breaks: strokes, then most holes under par, then lowest combined popularity; else shared.
create or replace function rw_leaderboard(p_date date, p_club uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); out jsonb;
begin
  if p_club is not null and not exists (select 1 from club_memberships where club_id = p_club and user_id = uid) then
    raise exception 'Not a member of this club' using errcode = '42501';
  end if;
  with lb as (
    select s.user_id, coalesce(p.display_name, 'Guest') as name, s.gross, s.net, s.to_par, s.under_par, s.combined_popularity,
           rank() over (order by s.gross, s.under_par desc, s.combined_popularity) as pos
      from scorecards s join rounds r on r.id = s.round_id join profiles p on p.id = s.user_id
     where s.play_date = p_date and r.official
       and (p_club is null or s.user_id in (select user_id from club_memberships where club_id = p_club))),
  t as (select count(*)::int as n from lb)
  select jsonb_build_object(
    'date', p_date, 'total', (select n from t),
    'me', (select jsonb_build_object('rank', pos, 'percentile', ceil(100.0 * pos / (select n from t))) from lb where user_id = uid),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', pos, 'name', name, 'gross', gross, 'net', net, 'toPar', to_par, 'underPar', under_par) order by pos, name)
                        from (select * from lb order by pos, name limit 100) x), '[]'::jsonb))
    into out;
  return out;
end $$;

-- Every accepted answer for each hole of a FINISHED round, with frozen popularity.
-- Refused while the round is in progress so the lists can't be used mid-game.
create or replace function rw_round_answers(p_round_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r rounds;
begin
  select * into r from rounds where id = p_round_id;
  if not found or r.user_id <> auth.uid() then raise exception 'Round not found' using errcode = '42501'; end if;
  if r.finished_at is null then raise exception 'Finish your round to see all the answers' using errcode = '22023'; end if;
  return jsonb_build_object('holes', (
    select jsonb_agg(jsonb_build_object('hole', h.hole_number, 'question', q.text, 'answers', (
      select coalesce(jsonb_agg(jsonb_build_object('key', p.answer_key, 'canonical', v.canonical, 'share', p.share, 'estimated', p.is_estimated, 'rarest', p.is_rarest, 'band', p.band) order by p.share desc, v.canonical), '[]'::jsonb)
        from popularity_snapshots p join valid_answers v on v.question_id = p.question_id and v.key = p.answer_key
       where p.challenge_id = r.challenge_id and p.question_id = h.question_id)) order by h.hole_number)
      from round_holes h join questions q on q.id = h.question_id where h.round_id = r.id));
end $$;

-- ───────────────────────── Disputes ─────────────────────────
create or replace function rw_dispute_answer(p_round_id uuid, p_hole int, p_input text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := rw_require_user(); q text;
begin
  select h.question_id into q from round_holes h join rounds r on r.id = h.round_id
   where h.round_id = p_round_id and h.hole_number = p_hole and r.user_id = uid and h.opened_at is not null;
  if q is null then raise exception 'Round not found' using errcode = '42501'; end if;
  if btrim(coalesce(p_input, '')) = '' then raise exception 'Nothing to report' using errcode = '22023'; end if;
  insert into answer_disputes (round_id, hole_number, question_id, user_id, input, input_norm, note)
    values (p_round_id, p_hole, q, uid, left(p_input, 80), rw_normalise(p_input), left(p_note, 500))
    on conflict (round_id, hole_number, input_norm) do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- Admin: accept adds the answer for future days and re-scores every round that
-- gave the same (normalised) first answer to that question on that day, using
-- its measured share among that day's first answers (never a free albatross).
-- Accepting a reported answer adds it (with its spelling) for days that open from now on.
-- Today's frozen snapshot is never changed, so scoring stays identical for every player.
create or replace function rw_admin_resolve_dispute(p_dispute bigint, p_accept boolean, p_canonical text default null, p_resolution text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare dsp answer_disputes; k text;
begin
  perform rw_require_admin();
  select * into dsp from answer_disputes where id = p_dispute for update;
  if dsp.status <> 'open' then raise exception 'Already resolved'; end if;
  update answer_disputes set status = case when p_accept then 'accepted' else 'rejected' end, reviewed_by = auth.uid(), reviewed_at = now(), resolution = p_resolution where id = p_dispute;
  if not p_accept then return jsonb_build_object('ok', true); end if;
  k := btrim(regexp_replace(lower(unaccent(coalesce(p_canonical, dsp.input))), '[^a-z0-9]+', '-', 'g'), '-');
  insert into valid_answers (question_id, key, canonical, seed_weight, added_from_dispute)
    values (dsp.question_id, k, coalesce(p_canonical, dsp.input), 0.3, dsp.id) on conflict do nothing;
  insert into answer_aliases (question_id, answer_key, alias, alias_norm)
    values (dsp.question_id, k, coalesce(p_canonical, dsp.input), rw_normalise(coalesce(p_canonical, dsp.input))),
           (dsp.question_id, k, dsp.input, dsp.input_norm) on conflict do nothing;
  return jsonb_build_object('ok', true, 'answer_key', k, 'applies_from', rw_today() + 1);
end $$;

-- ───────────────────────── Admin ─────────────────────────
create or replace function rw_admin_set_config(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform rw_require_admin();
  update scoring_config set
    b_eagle = coalesce((p->>'b_eagle')::numeric, b_eagle), b_birdie = coalesce((p->>'b_birdie')::numeric, b_birdie),
    b_par = coalesce((p->>'b_par')::numeric, b_par), b_bogey = coalesce((p->>'b_bogey')::numeric, b_bogey),
    b_double = coalesce((p->>'b_double')::numeric, b_double),
    best_lo = coalesce((p->>'best_lo')::numeric, best_lo), best_hi = coalesce((p->>'best_hi')::numeric, best_hi),
    best_pool = coalesce((p->>'best_pool')::int, best_pool),
    rarity_method = coalesce(p->>'rarity_method', rarity_method),
    animation = coalesce(animation || (p->'animation'), animation),
    timeout_rel = coalesce((p->>'timeout_rel')::int, timeout_rel),
    skip_rel = coalesce((p->>'timeout_rel')::int, skip_rel),
    attack_same_penalty = coalesce((p->>'attack_same_penalty')::int, attack_same_penalty),
    mulligan_timeout_penalty = coalesce((p->>'mulligan_timeout_penalty')::int, mulligan_timeout_penalty),
    mulligan_min_rel = coalesce((p->>'mulligan_min_rel')::int, mulligan_min_rel),
    attacks_per_round = coalesce((p->>'attacks_per_round')::int, attacks_per_round),
    shot_clock_seconds = coalesce((p->>'shot_clock_seconds')::int, shot_clock_seconds),
    smoothing_prior = coalesce((p->>'smoothing_prior')::int, smoothing_prior),
    updated_at = now(), updated_by = auth.uid()
  where id = 1;
  return (select to_jsonb(s) from scoring_config s where id = 1);   -- applies to challenges opened from now on
end $$;

create or replace function rw_admin_get_config() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return (select to_jsonb(s) from scoring_config s where id = 1);
end $$;

-- Is the signed-in player an admin? (drives the admin page; every admin RPC re-checks)
create or replace function rw_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', auth.uid(), 'isAdmin', rw_is_admin()) $$;

-- Preview a question's scoring distribution before publication, under the current
-- config or a draft (p_config overrides). Never writes anything.
create or replace function rw_admin_preview(p_question text, p_config jsonb default null, p_date date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; d date := coalesce(p_date, rw_today() + 1);
begin
  perform rw_require_admin();
  select (to_jsonb(s) - 'updated_at' - 'updated_by') || coalesce(p_config, '{}'::jsonb) into c from scoring_config s where id = 1;
  return (with r as (select x.*, v.canonical from rw_rank_answers(p_question, c, d) x join valid_answers v on v.question_id = p_question and v.key = x.answer_key)
    select jsonb_build_object(
      'question', (select jsonb_build_object('id', q.id, 'text', q.text, 'category', q.category, 'difficulty', q.difficulty, 'review', q.review_status, 'pinned', q.rarest_key) from questions q where q.id = p_question),
      'date', d, 'answers', (select count(*) from r),
      'counts', (select jsonb_object_agg(band, n) from (select band, count(*) n from r group by band) b),
      'best', (select jsonb_build_object('key', answer_key, 'canonical', canonical, 'share', share, 'rankFromRarest', round(rank_rare::numeric / greatest(1, (select count(*) from r)), 4)) from r where is_rarest),
      'perPar', (select jsonb_object_agg(par, t) from (select par, jsonb_object_agg(strokes, n) t from (
                   select p.par, rw_tier_strokes(p.par, rw_tier(r.band, r.is_rarest, p.par)) strokes, count(*) n
                     from r cross join (values (3), (4), (5)) p(par) group by 1, 2) y group by par) z),
      'atMinimum', (select jsonb_object_agg(par, n) from (select p.par, count(*) n from r cross join (values (3), (4), (5)) p(par)
                     where rw_tier_strokes(p.par, rw_tier(r.band, r.is_rarest, p.par)) = rw_min_strokes(p.par) group by p.par) m),
      'examples', (select jsonb_object_agg(band, ex) from (select band, jsonb_agg(canonical order by share desc) ex from (
                     select band, canonical, share, row_number() over (partition by band order by share desc) rn from r) e where rn <= 5 group by band) f),
      'estimated', (select bool_or(is_estimated) from r)));
end $$;

-- Question list for the admin dashboard (no answers).
create or replace function rw_admin_questions() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return coalesce((select jsonb_agg(x order by x.publishable desc, x.category, x.id) from (
    select q.id, q.text, q.category, q.difficulty, q.active, q.review_status, q.source_id, q.rarest_key as pinned,
           rw_question_publishable(q.id) as publishable,
           (select count(*) from valid_answers v where v.question_id = q.id and v.active) as answers
      from questions q) x), '[]'::jsonb);
end $$;

-- Change a question's difficulty (1 accessible · 2 moderate · 3 difficult · 4 exceptional). Future days only.
create or replace function rw_admin_set_difficulty(p_question text, p_difficulty int) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform rw_require_admin();
  update questions set difficulty = p_difficulty, updated_at = now() where id = p_question;
  if not found then raise exception 'Unknown question %', p_question; end if;
  return jsonb_build_object('question', p_question, 'difficulty', p_difficulty);
end $$;

-- Optional satisfaction rating at the end of a finished round.
create or replace function rw_rate_round(p_round_id uuid, p_rating int, p_comment text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := rw_require_user();
begin
  if not exists (select 1 from rounds where id = p_round_id and user_id = uid and finished_at is not null) then
    raise exception 'Only your own finished rounds can be rated' using errcode = '42501';
  end if;
  insert into round_feedback (round_id, user_id, rating, comment) values (p_round_id, uid, p_rating, nullif(left(p_comment, 500), ''))
    on conflict (round_id) do update set rating = excluded.rating, comment = excluded.comment, created_at = now();
  return jsonb_build_object('ok', true);
end $$;

-- Revision 5 analytics: everything the brief asks to track, over a date range.
-- Player counts and results come from real rounds only (never from estimates).
create or replace function rw_admin_analytics(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return (
  with sc as (
    select s.*, (select min(s2.play_date) from scorecards s2 where s2.user_id = s.user_id) as first_date
      from scorecards s where s.play_date between p_from and p_to),
  hr as (
    select h.*, case when h.strokes = 1 then 'hio' when h.best_tier = 'rarest' and h.par = 5 then 'albatross' else
             case h.strokes - h.par when -3 then 'albatross' when -2 then 'eagle' when -1 then 'birdie' when 0 then 'par'
                                    when 1 then 'bogey' when 2 then 'double' else 'triple+' end end as code,
           (select bool_or(sa.status = 'timeout') from submitted_answers sa where sa.round_id = h.round_id and sa.hole_number = h.hole_number and sa.kind = 'initial') as timed_out
      from round_holes h join rounds r on r.id = h.round_id join daily_challenges d on d.id = r.challenge_id
     where d.play_date between p_from and p_to and h.status in ('banked', 'done') and r.official),
  started as (
    select r.*, d.play_date from rounds r join daily_challenges d on d.id = r.challenge_id where d.play_date between p_from and p_to and r.official),
  players as (select distinct user_id, play_date from started)
  select jsonb_build_object(
    'from', p_from, 'to', p_to,
    'genuineRounds', (select count(*) from sc),
    'minimumRoundsBeforeMajorChanges', 100,
    'averageScore', (select round(avg(to_par), 2) from sc),
    'medianScore', (select percentile_cont(0.5) within group (order by to_par) from sc),
    'firstTimeAverage', (select round(avg(to_par), 2) from sc where play_date = first_date),
    'firstTimeRounds', (select count(*) from sc where play_date = first_date),
    'breakingParPct', (select round(100.0 * count(*) filter (where to_par < 0) / nullif(count(*), 0), 1) from sc),
    'fiveUnderPct', (select round(100.0 * count(*) filter (where to_par <= -5) / nullif(count(*), 0), 2) from sc),
    'tenUnderPct', (select round(100.0 * count(*) filter (where to_par <= -10) / nullif(count(*), 0), 3) from sc),
    'results', (select jsonb_object_agg(code, n) from (select code, count(*) n from hr group by code) x),
    'holesPlayed', (select count(*) from hr),
    'hioAlbatrossPct', (select round(100.0 * count(*) filter (where code in ('hio', 'albatross')) / nullif(count(*), 0), 2) from hr),
    'timeoutRatePct', (select round(100.0 * count(*) filter (where timed_out) / nullif(count(*), 0), 1) from hr),
    'unrecognisedPerHole', (select round(avg(practice_swings), 2) from hr),
    'unrecognisedRatePct', (select round(100.0 * sum(practice_swings) / nullif(sum(practice_swings) + count(*) filter (where best_key is not null), 0), 1) from hr),
    'completionRatePct', (select round(100.0 * count(*) filter (where finished_at is not null) / nullif(count(*), 0), 1) from started),
    'nextDayRetentionPct', (select round(100.0 * count(*) filter (where exists (select 1 from players p2 where p2.user_id = p.user_id and p2.play_date = p.play_date + 1))
                                     / nullif(count(*) filter (where p.play_date + 1 <= least(p_to, rw_today())), 0), 1) from players p),
    'sevenDayRetentionPct', (select round(100.0 * count(*) filter (where exists (select 1 from started s2 where s2.user_id = p.user_id and s2.play_date between p.play_date + 1 and p.play_date + 7))
                                     / nullif(count(*) filter (where p.play_date + 7 <= rw_today()), 0), 1)
                               from (select user_id, min(play_date) play_date from players group by user_id) p),
    'satisfaction', (select jsonb_build_object('ratings', count(*), 'average', round(avg(f.rating), 2))
                       from round_feedback f join started s on s.id = f.round_id),
    'byDay', (select coalesce(jsonb_agg(jsonb_build_object('date', play_date, 'rounds', n, 'average', a) order by play_date), '[]'::jsonb)
                from (select play_date, count(*) n, round(avg(to_par), 2) a from sc group by play_date) x)));
end $$;

-- Pin a question's rarest answer (null = automatic). Applies to days not yet opened.
create or replace function rw_admin_set_rarest(p_question text, p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform rw_require_admin();
  if p_key is not null and not exists (select 1 from valid_answers where question_id = p_question and key = p_key and active) then
    raise exception 'Not an accepted answer for %', p_question;
  end if;
  update questions set rarest_key = p_key, updated_at = now() where id = p_question;
  return jsonb_build_object('question', p_question, 'rarest_key', p_key);
end $$;

-- Most common unrecognised answers (practice swings): candidates to add to the lexicons.
create or replace function rw_admin_unrecognised(p_from date, p_to date, p_limit int default 200) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return (select coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) from (
    select u.question_id, u.sample, sum(u.count) as times
      from unrecognised_answers u join daily_challenges d on d.id = u.challenge_id
     where d.play_date between p_from and p_to
     group by u.question_id, u.input_norm, u.sample order by times desc limit p_limit) x);
end $$;

create or replace function rw_admin_metrics(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return (select jsonb_agg(row_to_json(x) order by x.play_date) from (
    select d.play_date,
           count(distinct r.user_id) as daily_active_players,
           count(r.finished_at) as completed_rounds,
           round(100.0 * count(r.finished_at) / nullif(count(r.id), 0), 1) as completion_rate,
           round(avg(r.attacks_used) filter (where r.finished_at is not null), 2) as attacks_per_round,
           round(100.0 * sum(r.attacks_improved) / nullif(sum(r.attacks_used), 0), 1) as attack_success_rate,
           round(avg(s.gross), 2) as mean_gross,
           count(distinct r.user_id) filter (where exists (select 1 from rounds r2 join daily_challenges d2 on d2.id = r2.challenge_id where r2.user_id = r.user_id and d2.play_date = d.play_date - 1)) as returning_from_yesterday
      from daily_challenges d left join rounds r on r.challenge_id = d.id left join scorecards s on s.round_id = r.id
     where d.play_date between p_from and p_to group by d.play_date) x);
end $$;

-- Per-question difficulty: how players actually score on each hole.
create or replace function rw_admin_question_difficulty(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return (select jsonb_agg(row_to_json(x)) from (
    select h.question_id, q.difficulty, count(*) as plays,
           round(avg(h.strokes - h.par), 2) as mean_to_par,
           round(100.0 * count(*) filter (where s.status = 'incorrect') / count(*), 1) as incorrect_pct,
           round(100.0 * count(*) filter (where s.status = 'skip') / count(*), 1) as skip_pct
      from round_holes h join rounds r on r.id = h.round_id join daily_challenges d on d.id = r.challenge_id
      join questions q on q.id = h.question_id
      join submitted_answers s on s.round_id = h.round_id and s.hole_number = h.hole_number and s.kind = 'initial'
     where d.play_date between p_from and p_to and h.strokes is not null
     group by h.question_id, q.difficulty order by mean_to_par) x);
end $$;

-- Rounds worth a human look: very fast answers combined with very rare ones.
create or replace function rw_admin_suspicious(p_date date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return (select coalesce(jsonb_agg(row_to_json(x)), '[]'::jsonb) from (
    select r.id as round_id, r.user_id, s.gross, s.under_par,
           percentile_cont(0.5) within group (order by sa.ms) as median_ms,
           count(*) filter (where sa.tier in ('albatross', 'eagle')) as rare_answers,
           (select coalesce(sum(count), 0) from rate_limits rl where rl.user_id = r.user_id and rl.window_start::date = p_date and rl.count > 20) as burst_attempts
      from rounds r join daily_challenges d on d.id = r.challenge_id join scorecards s on s.round_id = r.id
      join submitted_answers sa on sa.round_id = r.id
     where d.play_date = p_date
     group by r.id, r.user_id, s.gross, s.under_par
    having (percentile_cont(0.5) within group (order by sa.ms) < 4000 and count(*) filter (where sa.tier in ('albatross', 'eagle')) >= 5)
        or s.under_par >= 8) x);
end $$;

-- ───────────────────────── Grants ─────────────────────────
revoke all on all functions in schema public from public, anon;
grant execute on function
  rw_get_daily(date), rw_start_round(date), rw_open_hole(uuid, int), rw_begin_attack(uuid, int),
  rw_submit_answer(uuid, int, text, int, boolean, boolean), rw_skip_hole(uuid, int),
  rw_attack(uuid, int, text, int, boolean, boolean), rw_admin_set_rarest(text, text), rw_admin_unrecognised(date, date, int), rw_bank_hole(uuid, int), rw_next_hole(uuid), rw_dispute_answer(uuid, int, text, text),
  rw_leaderboard(date, uuid), rw_round_answers(uuid),
  rw_admin_resolve_dispute(bigint, boolean, text, text), rw_admin_set_config(jsonb), rw_admin_metrics(date, date),
  rw_admin_question_difficulty(date, date), rw_admin_suspicious(date),
  rw_admin_get_config(), rw_me(), rw_admin_preview(text, jsonb, date), rw_admin_set_difficulty(text, int), rw_rate_round(uuid, int, text), rw_admin_analytics(date, date), rw_admin_questions()
to authenticated;
-- rw_match / rw_normalise are internal; keep them off the public API so answers can't be probed.
revoke execute on function rw_match(text, text), rw_resolve(text, text, boolean, boolean), rw_timeout_hole(uuid, int), rw_validate_challenge(bigint), rw_reveal(bigint, text), rw_round_json(uuid), rw_finish_round(uuid), rw_schedule_day(date, text), rw_open_challenge(date), rw_rank_answers(text, jsonb, date) from authenticated;
