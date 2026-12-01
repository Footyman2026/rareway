// Game services. Online: every decision is made by the server (supabase/chain.sql); the browser
// sends text and receives results. Offline demo and practice: the same rules run locally on the
// public question bank, with the same response shapes so one game screen serves all modes.
import { SupabaseService } from '../../js/services/supabase-service.js';
import { ChainRound } from './round.js';
import { DEFAULT_CHAIN } from './scoring.js';
import { BASE_MIX, dailyMix } from '../../js/engine/accessibility.js';

const londonToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
export { store, londonToday };

// ───────────────────────── Online ─────────────────────────
export class RemoteChainService {
  constructor(rc) {
    this.mode = 'online';
    this.api = new SupabaseService(DEFAULT_CHAIN, { url: rc.supabaseUrl, anonKey: rc.supabaseAnonKey });
  }
  rpc(n, a) { return this.api.rpc(n, a); }
  getDaily() { return this.rpc('cr_get_daily', { p_date: null }); }
  start(code = null) { return this.rpc('cr_start', { p_date: null, p_code: code }); }
  state(sid) { return this.rpc('cr_state', { p_session: sid }); }
  beginRound(sid, pos) { return this.rpc('cr_begin_round', { p_session: sid, p_position: pos }); }
  submit(sid, pos, input) { return this.rpc('cr_submit', { p_session: sid, p_position: pos, p_input: input }); }
  endRound(sid, pos) { return this.rpc('cr_end_round', { p_session: sid, p_position: pos }); }
  results(sid) { return this.rpc('cr_results', { p_session: sid }); }
  leaderboard(date = null) { return this.rpc('cr_leaderboard', { p_date: date }); }
  setName(n) { return this.rpc('cr_set_name', { p_name: n }); }
  rate(sid, n) { return this.rpc('cr_rate', { p_session: sid, p_rating: n }); }
  logEvent(kind, date) { return this.rpc('cr_log_event', { p_kind: kind, p_date: date }).catch(() => {}); }
  createChallenge(sid) { return this.rpc('cr_create_challenge', { p_session: sid }); }
  challenge(code) { return this.rpc('cr_challenge', { p_code: code }); }
  compare(code, opp = null) { return this.rpc('cr_compare', { p_code: code, p_opponent: opp }); }
  // admin
  me() { return this.rpc('rw_me', {}); }
  adminGetConfig() { return this.rpc('cr_admin_get_config', {}); }
  adminSetConfig(p) { return this.rpc('cr_admin_set_config', { p }); }
  adminPreview(q, draft = null) { return this.rpc('cr_admin_preview', { p_question: q, p_draft: draft }); }
  adminSchedule(date) { return this.rpc('cr_admin_schedule', { p_date: date }); }
  adminSetQuestion(date, pos, q) { return this.rpc('cr_admin_set_question', { p_date: date, p_position: pos, p_question: q }); }
  adminUnrecognised() { return this.rpc('cr_admin_unrecognised', { p_limit: 100 }); }
  adminAnalytics(from, to) { return this.rpc('cr_admin_analytics', { p_from: from, p_to: to }); }
}

// ───────────────────────── Offline (demo daily + practice) ─────────────────────────
let BANK = null;
// Test round (1 Dec 2026 difficulty rebalance): Easy, Easy, Moderate, Easy, Moderate, five categories.
export const TEST_ROUND = ['cn-fruit', 'cn-animal-s', 'cn-board-game', 'cn-disney-film', 'cn-celebration'];
async function bank() {
  // The audited Chainoodle pool: 100 accessible questions plus approved legacy ones.
  if (!BANK) { const m = await import('../../data/chainoodle/pool.js'); BANK = m.chainoodlePool(); }
  return BANK;
}

/** Five questions in round order for a mix of difficulties (see dailyMix), five different
 *  categories where possible and never two from the same family (e.g. two letter questions). */
function pickFive(pool, seed, mix = BASE_MIX, exclude = new Set()) {
  const chosen = [];
  for (const [i, want] of mix.entries()) {
    const fits = (q, strict) => !exclude.has(q.id) && !chosen.includes(q) && q.difficulty === want
      && !chosen.some(c => c.family && c.family === q.family)
      && (!strict || !chosen.some(c => c.category === q.category));
    const order = [...pool].sort((a, b) => hash(`${seed}:${i}:${a.id}`) - hash(`${seed}:${i}:${b.id}`));
    chosen.push(order.find(q => fits(q, true)) || order.find(q => fits(q, false)) || order.find(q => !chosen.includes(q)));
  }
  return chosen;
}

/** A local game with the server's response shapes. Timing uses the device clock (demo only). */
class LocalGame {
  constructor({ id, date, number, kind, questions, cfg, label = null }) {
    this.id = id; this.date = date; this.number = number; this.kind = kind; this.cfg = cfg; this.label = label;
    this.questions = questions;
    this.rounds = questions.map(q => new ChainRound(q, { cfg, dateKey: date, now: () => Date.now() }));
    this.saved = store.get(`chain:game:${id}`) || { started: {}, inputs: {} };
    // replay saved inputs so a refresh resumes exactly (and can't restart a clock)
    for (const [pos, t0] of Object.entries(this.saved.started)) {
      const r = this.rounds[pos - 1]; r.startedAt = t0;
      for (const inp of this.saved.inputs[pos] || []) { const now = r.now; r.now = () => t0; r.submit(inp); r.now = now; }
      if (Date.now() > r.deadline || r.complete || this.saved.closed?.[pos]) r.closed = true;
    }
  }
  persist() { store.set(`chain:game:${this.id}`, this.saved); }
  get finished() { return this.rounds.every((r, i) => this.saved.started[i + 1] && r.closed); }
  state() {
    for (const r of this.rounds) if (r.startedAt && !r.closed && Date.now() > r.deadline) r.closed = true;
    const fin = this.finished;
    if (fin && !this.saved.finishedAt) { this.saved.finishedAt = Date.now(); this.persist(); }
    return {
      session: this.id, date: this.date, number: this.number, kind: this.kind, label: this.label, finished: fin,
      total: this.rounds.reduce((s, r) => s + r.score, 0), serverNow: new Date().toISOString(),
      config: this.cfg, maxTotal: this.rounds.reduce((s, r) => s + r.max, 0),
      rounds: this.rounds.map((r, i) => ({
        position: i + 1, category: r.q.category, difficulty: r.q.difficulty, max: r.max,
        status: !this.saved.started[i + 1] ? 'pending' : r.closed ? 'closed' : 'live',
        question: this.saved.started[i + 1] ? r.q.q : null, deadline: r.startedAt ? new Date(r.deadline).toISOString() : null,
        answers: r.links.length, score: r.links.reduce((s, l) => s + l.points, 0), bonus: r.bonus,
        links: r.links.map(l => ({ linkNo: l.linkNo, canonical: l.canonical, tier: l.tier, base: l.base, multiplier: l.multiplier, points: l.points })),
        reveal: this.kind === 'practice' && r.closed ? r.reveal() : undefined,
      })),
    };
  }
  beginRound(pos) {
    const st = this.state();
    if (this.saved.started[pos]) return st;
    const next = st.rounds.find(r => r.status === 'pending');
    if (!next || next.position !== pos) throw new Error('Rounds are played in order');
    if (st.rounds.some(r => r.status === 'live')) throw new Error('Finish the current round first');
    const r = this.rounds[pos - 1]; r.startedAt = Date.now();
    this.saved.started[pos] = r.startedAt; this.persist();
    return this.state();
  }
  submit(pos, input) {
    const r = this.rounds[pos - 1];
    const res = r.submit(input);
    if (res.status === 'linked') { (this.saved.inputs[pos] ||= []).push(input); this.persist(); }
    if (res.status === 'time-up' || r.closed) { (this.saved.closed ||= {})[pos] = true; this.persist(); }
    if (res.status === 'linked') return { status: 'linked', link: { linkNo: res.link.linkNo, canonical: res.link.canonical, tier: res.link.tier, base: res.link.base, multiplier: res.link.multiplier, points: res.link.points },
      round: { answers: r.links.length, score: r.links.reduce((s, l) => s + l.points, 0), bonus: r.bonus, closed: r.closed },
      runningTotal: this.rounds.reduce((s, x) => s + x.score, 0) };
    return res;
  }
  endRound(pos) {
    const r = this.rounds[pos - 1];
    if (Date.now() >= r.deadline - 750 || r.complete) { r.closed = true; (this.saved.closed ||= {})[pos] = true; this.persist(); }
    return this.state();
  }
  results() {
    const st = this.state();
    const best = [...st.rounds].sort((a, b) => (b.score + b.bonus) - (a.score + a.bonus) || a.position - b.position)[0];
    const hist = store.get('chain:history', {});
    if (this.kind === 'demo' && st.finished && !hist[this.date]) { hist[this.date] = st.total; store.set('chain:history', hist); }
    const others = Object.entries(hist).filter(([d]) => d !== this.date).map(([, t]) => t);
    return { ...st,
      answersAccepted: st.rounds.reduce((s, r) => s + r.answers, 0), answersMax: this.cfg.rounds * this.cfg.maxAnswers,
      chainsCompleted: st.rounds.filter(r => r.answers === this.cfg.maxAnswers).length,
      mythicals: st.rounds.reduce((s, r) => s + r.links.filter(l => l.tier === 'mythical').length, 0),
      bestRound: { position: best.position, score: best.score + best.bonus },
      personalBest: others.length ? Math.max(...others) : null, position: null, players: null,
      mythicalAnswers: this.kind === 'practice' ? this.rounds.map((r, i) => ({ position: i + 1, canonical: r.reveal().mythical })) : null,
      mythicalRevealedAfter: null, code: null };
  }
}

export class LocalChainService {
  constructor(cfg = DEFAULT_CHAIN) { this.mode = 'demo'; this.cfg = cfg; this.games = new Map(); }
  async _daily() {
    const date = new URLSearchParams(location.search).get('date') || londonToday();
    const id = `demo2-${date}`;   // demo2: the accessible bank (1 Dec 2026); earlier saved demo games are left alone
    if (!this.games.has(id)) {
      const pool = await bank();
      const number = Math.max(1, Math.round((Date.parse(date) - Date.parse('2026-12-01')) / 864e5) + 1);
      this.games.set(id, new LocalGame({ id, date, number, kind: 'demo', questions: pickFive(pool, date, dailyMix(number - 1)), cfg: this.cfg }));
    }
    return this.games.get(id);
  }
  async getDaily() {
    const g = await this._daily(); const st = g.state();
    return { date: g.date, today: g.date, number: g.number, maxTotal: st.maxTotal,
      categories: st.rounds.map(r => ({ position: r.position, category: r.category, difficulty: r.difficulty })),
      state: g.saved.started[1] ? st : null };
  }
  async start() { const g = await this._daily(); return g.state(); }
  async practice(excludeIds = []) {
    const pool = await bank();
    const id = `practice-${Date.now()}`;
    const g = new LocalGame({ id, date: 'practice', number: 0, kind: 'practice', questions: pickFive(pool, id, BASE_MIX, new Set(excludeIds)), cfg: this.cfg });
    this.games.set(id, g);
    return g.state();
  }
  /** The fixed five-question test round (3 Easy, 2 Moderate) for checking the new difficulty. */
  async testRound() {
    const pool = await bank();
    const questions = TEST_ROUND.map(id => pool.find(q => q.id === id)).filter(Boolean);
    const id = `test-${Date.now()}`;
    const g = new LocalGame({ id, date: 'practice', number: 0, kind: 'practice', label: 'Test round', questions, cfg: this.cfg });
    this.games.set(id, g);
    return g.state();
  }
  _g(sid) { const g = this.games.get(sid); if (!g) throw new Error('Game not found'); return g; }
  async state(sid) { return this._g(sid).state(); }
  async beginRound(sid, pos) { return this._g(sid).beginRound(pos); }
  async submit(sid, pos, input) { return this._g(sid).submit(pos, input); }
  async endRound(sid, pos) { return this._g(sid).endRound(pos); }
  async results(sid) { return this._g(sid).results(); }
  async leaderboard() { return { offline: true }; }
  async setName(n) { store.set('chain:name', n); return { name: n }; }
  async rate(sid, n) { store.set(`chain:rating:${sid}`, n); return { ok: true }; }
  async logEvent() { /* offline: nothing leaves the device */ }
  async createChallenge() { throw new Error('Friend challenges need the online game'); }
  async challenge() { throw new Error('Friend challenges need the online game'); }
  async compare() { throw new Error('Friend challenges need the online game'); }
  async me() { return { isAdmin: true, id: 'demo' }; }
}
