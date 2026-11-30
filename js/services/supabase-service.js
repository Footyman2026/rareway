// Production game service: server-authoritative scoring via Supabase RPCs
// (supabase/functions.sql). The browser never receives the answer list; it
// sends text and gets back the server's decision.
//
// Enable by setting window.RAREWAY_CONFIG = { supabaseUrl, supabaseAnonKey }
// in config.js. Guests use Supabase anonymous sign-in.

export class SupabaseService {
  constructor(cfg, { url, anonKey }) {
    this.cfg = cfg; this.url = url.replace(/\/$/, ''); this.key = anonKey; this.mode = 'online';
    this.session = null;
  }

  async _auth() {
    if (this.session && this.session.expires_at * 1000 > Date.now() + 60000) return this.session.access_token;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('rareway:session') || 'null'); } catch { /* ignore */ }
    if (saved && saved.expires_at * 1000 > Date.now() + 60000) { this.session = saved; return saved.access_token; }
    const path = saved?.refresh_token ? '/auth/v1/token?grant_type=refresh_token' : '/auth/v1/signup';
    const body = saved?.refresh_token ? { refresh_token: saved.refresh_token } : { data: {} }; // anonymous sign-up
    const r = await fetch(this.url + path, { method: 'POST', headers: { apikey: this.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`Sign-in failed (${r.status})`);
    const s = await r.json();
    this.session = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600) };
    try { localStorage.setItem('rareway:session', JSON.stringify(this.session)); } catch { /* ignore */ }
    return this.session.access_token;
  }

  async rpc(name, args) {
    const token = await this._auth();
    const r = await fetch(`${this.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: this.key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const data = await r.json().catch(() => null);
    if (!r.ok) throw new Error(data?.message || `Server error (${r.status})`);
    return data;
  }

  getDaily(dateKey) { return this.rpc('rw_get_daily', { p_date: dateKey }); }
  startRound(dateKey) { return this.rpc('rw_start_round', { p_date: dateKey }); }
  /** Server validates, scores, records and returns the hole state. */
  openHole(roundId, hole) { return this.rpc('rw_open_hole', { p_round_id: roundId, p_hole: hole }); }
  beginAttack(roundId, hole) { return this.rpc('rw_begin_attack', { p_round_id: roundId, p_hole: hole }); }
  submit(roundId, hole, input, ms, final = false, declined = false) { return this.rpc('rw_submit_answer', { p_round_id: roundId, p_hole: hole, p_input: input, p_ms: ms, p_final: final, p_declined: declined }); }
  skipHole(roundId, hole) { return this.rpc('rw_skip_hole', { p_round_id: roundId, p_hole: hole }); }
  attack(roundId, hole, input, ms, final = false, declined = false) { return this.rpc('rw_attack', { p_round_id: roundId, p_hole: hole, p_input: input, p_ms: ms, p_final: final, p_declined: declined }); }
  bank(roundId, hole) { return this.rpc('rw_bank_hole', { p_round_id: roundId, p_hole: hole }); }
  /** Advances to the next hole; after hole 9 the server finishes the round and writes the scorecard. */
  next(roundId) { return this.rpc('rw_next_hole', { p_round_id: roundId }); }
  dispute(record) { return this.rpc('rw_dispute_answer', { p_round_id: record.roundId, p_hole: record.hole, p_input: record.input, p_note: record.note || null }); }
  /** Full accepted-answer lists for a finished round (server refuses before the round ends). */
  roundAnswers(roundId) { return this.rpc('rw_round_answers', { p_round_id: roundId }); }
  leaderboard(dateKey) { return this.rpc('rw_leaderboard', { p_date: dateKey }); }
  /** Optional 1–5 satisfaction rating for a finished round. */
  rateRound(round, rating) { return this.rpc('rw_rate_round', { p_round_id: round.id, p_rating: rating, p_comment: null }); }

  // Administration (each RPC re-checks admin rights on the server)
  me() { return this.rpc('rw_me', {}); }
  adminGetConfig() { return this.rpc('rw_admin_get_config', {}); }
  adminSetConfig(p) { return this.rpc('rw_admin_set_config', { p }); }
  adminPreview(questionId, draft = null) { return this.rpc('rw_admin_preview', { p_question: questionId, p_config: draft, p_date: null }); }
  adminAnalytics(from, to) { return this.rpc('rw_admin_analytics', { p_from: from, p_to: to }); }
  adminQuestions() { return this.rpc('rw_admin_questions', {}); }
  adminSetDifficulty(questionId, d) { return this.rpc('rw_admin_set_difficulty', { p_question: questionId, p_difficulty: d }); }
  adminSetRarest(questionId, key) { return this.rpc('rw_admin_set_rarest', { p_question: questionId, p_key: key }); }
}
