-- Rareway API surface. Run LAST (after schema, functions, factory).
-- Supabase grants EXECUTE on new functions to anon/authenticated by default;
-- this resets every function to private, then opens only the player and admin RPCs.
-- Internal helpers (rw_lock, rw_rate_limit, rw_require_*, rw_match, …) stay private.
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant execute on function
  rw_get_daily(date), rw_start_round(date), rw_open_hole(uuid, int), rw_begin_attack(uuid, int),
  rw_submit_answer(uuid, int, text, int, boolean, boolean), rw_skip_hole(uuid, int),
  rw_attack(uuid, int, text, int, boolean, boolean), rw_bank_hole(uuid, int), rw_next_hole(uuid),
  rw_dispute_answer(uuid, int, text, text), rw_leaderboard(date, uuid), rw_round_answers(uuid),
  -- admin RPCs check rw_require_admin() inside
  rw_admin_set_rarest(text, text), rw_admin_unrecognised(date, date, int), rw_admin_resolve_dispute(bigint, boolean, text, text),
  rw_admin_set_config(jsonb), rw_admin_metrics(date, date), rw_admin_question_difficulty(date, date), rw_admin_suspicious(date),
  rw_admin_review_queue(int), rw_admin_review(text, boolean, text), rw_admin_storage(),
  -- Revision 5
  rw_me(), rw_rate_round(uuid, int, text), rw_admin_get_config(), rw_admin_preview(text, jsonb, date),
  rw_admin_set_difficulty(text, int), rw_admin_analytics(date, date), rw_admin_questions()
to authenticated;

-- Fixed search_path on the small helper functions (Supabase security advisor 0011).
alter function rw_stem(text) set search_path = public;
alter function rw_tolerance(int) set search_path = public;
alter function rw_tier(text, boolean, int) set search_path = public;
alter function rw_tier_strokes(int, text) set search_path = public;
alter function rw_min_strokes(int) set search_path = public;
alter function rw_today() set search_path = public;
alter function rw_question_publishable(text) set search_path = public;
alter function factory_review(text, boolean, text) set search_path = public;
