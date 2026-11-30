-- Rareway Question Factory: provenance, review and storage monitoring.
-- Run after schema.sql and functions.sql. Idempotent.

-- Every dataset the factory may import, with its licence. Production only uses
-- rows where commercial_ok and licence_verified are both true.
create table if not exists data_sources (
  id                  text primary key,                 -- e.g. 'geonames'
  name                text not null,
  homepage            text not null,
  download_urls       text[] not null default '{}',
  licence             text not null,                    -- e.g. 'CC0-1.0', 'CC-BY-4.0', 'Public domain'
  licence_url         text,
  commercial_ok       boolean not null default false,
  attribution         text,                             -- credit line shown on the About page
  licence_verified    boolean not null default false,   -- an admin has read the licence
  licence_notes       text,
  status              text not null default 'active' check (status in ('active', 'disabled', 'blocked')),
  updated_at          timestamptz not null default now()
);

-- One row per import run of a source.
create table if not exists source_imports (
  id                  bigserial primary key,
  source_id           text not null references data_sources(id),
  started_at          timestamptz not null default now(),
  finished_at         timestamptz,
  files               jsonb not null default '[]',      -- [{url, bytes, sha256, fetched_at}]
  entities            int,
  questions_generated int,
  questions_published int,
  status              text not null default 'running' check (status in ('running', 'ok', 'failed')),
  notes               text
);

-- Question provenance and review status.
alter table questions add column if not exists source_id text references data_sources(id);
alter table questions add column if not exists generator text;          -- template id, e.g. 'wordnet.hyponyms'
alter table questions add column if not exists import_id bigint references source_imports(id);
alter table questions add column if not exists review_status text not null default 'approved'
  check (review_status in ('pending', 'approved', 'rejected'));
alter table questions add column if not exists review_notes text;
alter table questions add column if not exists checks jsonb;             -- automated validation report
alter table questions add column if not exists reviewed_at timestamptz;
alter table valid_answers add column if not exists source_ref text;      -- e.g. GeoNames id, WordNet synset
alter table valid_answers add column if not exists source_signal numeric;   -- raw prominence signal; seed_weight is the Zipf estimate (emit.zipf_estimate)

-- A generated question can only be scheduled once it is approved and its source is clean.
create or replace function rw_question_publishable(p_id text) returns boolean
language sql stable as $$
  select q.active and q.review_status = 'approved'
     and (q.source_id is null or exists (select 1 from data_sources s where s.id = q.source_id
                                          and s.commercial_ok and s.licence_verified and s.status = 'active'))
    from questions q where q.id = p_id $$;

-- ───────────────────────── Admin: review queue ─────────────────────────
create or replace function rw_admin_review_queue(p_limit int default 50) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform rw_require_admin();
  return coalesce((select jsonb_agg(x) from (
    select q.id, q.text, q.category, q.difficulty, q.source_id, q.generator, q.checks,
           (select count(*) from valid_answers v where v.question_id = q.id) as answers,
           (select jsonb_agg(v.canonical order by v.seed_weight desc) from (select * from valid_answers v where v.question_id = q.id order by v.seed_weight desc limit 15) v) as top,
           (select jsonb_agg(v.canonical) from (select * from valid_answers v where v.question_id = q.id order by v.seed_weight asc limit 15) v) as tail
      from questions q where q.review_status = 'pending' order by q.category, q.id limit p_limit) x), '[]'::jsonb);
end $$;

create or replace function rw_admin_review(p_question text, p_approve boolean, p_notes text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform rw_require_admin();
  update questions set review_status = case when p_approve then 'approved' else 'rejected' end,
         active = p_approve, review_notes = p_notes, reviewed_at = now()
   where id = p_question;
  return jsonb_build_object('ok', found);
end $$;

-- For the Supabase dashboard's SQL editor (runs as the database owner, no app login needed):
--   select * from factory_review_queue;                      -- what is waiting, with top and rarest answers
--   select factory_review('wn-cheese', true, 'checked');      -- approve (false = reject)
--   update data_sources set licence_verified = true where id = 'wordnet';   -- after reading the licence
create or replace view factory_review_queue as
  select q.id, q.text, q.category, q.difficulty, q.source_id, s.licence, s.licence_verified,
         (select count(*) from valid_answers v where v.question_id = q.id) as answers,
         (select string_agg(canonical, ', ') from (select canonical from valid_answers v where v.question_id = q.id order by seed_weight desc limit 12) t) as most_popular,
         (select string_agg(canonical, ', ') from (select canonical from valid_answers v where v.question_id = q.id order by seed_weight asc, key limit 12) t) as rarest,
         q.checks
    from questions q left join data_sources s on s.id = q.source_id
   where q.review_status = 'pending' order by q.category, q.id;
revoke all on factory_review_queue from anon, authenticated;

create or replace function factory_review(p_question text, p_approve boolean, p_notes text default null) returns text
language sql as $$
  update questions set review_status = case when p_approve then 'approved' else 'rejected' end,
         active = p_approve, review_notes = p_notes, reviewed_at = now()
   where id = p_question
  returning id || ' → ' || review_status || case when active and (source_id is null or exists (select 1 from data_sources s
      where s.id = source_id and s.commercial_ok and s.licence_verified and s.status = 'active'))
    then ' (live from the next unopened day)' else ' (not live: verify the source licence first)' end $$;
revoke all on function factory_review(text, boolean, text) from public, anon, authenticated;

-- ───────────────────────── Storage monitor ─────────────────────────
-- Supabase free plan: 500 MB database. Warn at 80 %.
create or replace function rw_storage_report(p_limit_mb numeric default 500) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'database_bytes', pg_database_size(current_database()),
    'limit_bytes', (p_limit_mb * 1024 * 1024)::bigint,
    'used_pct', round(100.0 * pg_database_size(current_database()) / (p_limit_mb * 1024 * 1024), 1),
    'warning', pg_database_size(current_database()) > 0.8 * p_limit_mb * 1024 * 1024,
    'tables', (select jsonb_agg(jsonb_build_object('table', c.relname, 'bytes', pg_total_relation_size(c.oid)) order by pg_total_relation_size(c.oid) desc)
                 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                where n.nspname = 'public' and c.relkind = 'r'),
    'questions', (select count(*) from questions),
    'answers', (select count(*) from valid_answers),
    'aliases', (select count(*) from answer_aliases)) $$;

create or replace function rw_admin_storage() returns jsonb
language plpgsql security definer set search_path = public as $$
begin perform rw_require_admin(); return rw_storage_report(); end $$;

alter table data_sources   enable row level security;
alter table source_imports enable row level security;
revoke all on data_sources, source_imports from anon, authenticated;
revoke all on function rw_storage_report(numeric) from public, anon, authenticated;
grant execute on function rw_admin_review_queue(int), rw_admin_review(text, boolean, text), rw_admin_storage() to authenticated;
