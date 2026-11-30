// Game sessions: one interface, two implementations.
//  LocalSession  — demo/prototype: engine runs in the browser, saved to localStorage.
//  RemoteSession — production: every decision comes from the Supabase RPCs.

import { newRound, applyInitial, applyAttack, applyAttackTimeout, bankHole, advance, canAttack, holeComplete, recordPractice } from '../engine/scoring.js';
import { store } from './store.js';

/** Remove a day's saved round and its history entry (used for stale rounds and manual resets). */
export function discardRound(date) {
  store.remove(`rareway:round:${date}`);
  store.set('rareway:history', store.get('rareway:history', []).filter(r => r.date !== date));
}

export class LocalSession {
  constructor({ service, cfg, daily, mode = 'daily' }) {
    this.service = service; this.cfg = cfg; this.daily = daily; this.mode = mode;
    this.key = mode === 'daily' ? `rareway:round:${daily.date}` : null;
    const saved = this.key ? store.get(this.key) : null;
    // Every result is saved the moment it is decided, so reloading the page
    // resumes exactly where the player was and can never undo a score.
    // A saved round only counts if it was played on today's actual questions. If the
    // question bank changed since (e.g. an update), the stale round is discarded.
    const sameCourse = saved && saved.v === 2 && saved.holes.length === daily.holes.length
      && saved.holes.every((h, i) => h.questionId === daily.holes[i].questionId);
    if (saved && !sameCourse) discardRound(daily.date);
    this.round = sameCourse ? saved : newRound({ ...daily, cfg, mode });
    this.round.questions = daily.questions; // public text only, for the scorecard
  }

  save() { if (this.key) store.set(this.key, this.round); }
  get hole() { return this.round.holes[this.round.current]; }
  question(i = this.round.current) { return this.daily.questions[i]; }

  /** Starts the 25-second shot clock once per hole; reloading never resets it. */
  markOpened() {
    if (this.round.openedHole !== this.round.current) { this.round.openedHole = this.round.current; this.round.openedAt = Date.now(); this.save(); }
    return this.round.openedAt;
  }
  // Re-opening the mulligan on the same hole does not restart its clock.
  markAttackOpened() { if (this.round.attackHole !== this.round.current || !this.round.attackOpenedAt) { this.round.attackHole = this.round.current; this.round.attackOpenedAt = Date.now(); this.save(); } return this.round.attackOpenedAt; }

  /**
   * Resolve "Did you mean…?" / ambiguity. With final=true (clock ran out or the
   * player declined the suggestion) a single suggestion is accepted, otherwise it's wrong.
   */
  async resolve(i, input, final, declined = false) {
    const dk = this.daily.date;
    let res = await this.service.check(this.question(i).id, input, dk);
    if (final && (res.status === 'suggest' || res.status === 'ambiguous')) {
      const only = res.status === 'suggest' && res.options.length === 1 && input.trim().length >= 3 ? res.options[0] : null;
      res = only && !declined ? await this.service.check(this.question(i).id, only.canonical, dk) : { status: 'incorrect' };
    }
    return res;
  }

  async submit(input, ms, { final = false, declined = false } = {}) {
    const i = this.round.current;
    if (declined) final = true;
    if (Date.now() > (this.round.openedAt || 0) + ((this.cfg.shotClock || 25) + 3) * 1000) final = true; // late = final
    if (final && !String(input).trim()) return this.timeout();
    const res = await this.resolve(i, input, final && !declined, declined);
    if (res.status === 'empty' || res.status === 'ambiguous' || res.status === 'suggest') return { kind: res.status, options: res.options };
    if (res.status === 'incorrect') {
      if (final && !declined) return this.timeout();          // clock ran out without an accepted answer
      recordPractice(this.round, i); this.save();
      return { kind: 'practice' };                             // "Just a practice swing. Try again."
    }
    const { attempt } = applyInitial(this.round, i, res, this.cfg, { input, ms });
    this.save();
    return { kind: 'scored', attempt, hole: this.hole };
  }

  /** Clock ran out with no accepted answer: double bogey. */
  async timeout() {
    const i = this.round.current;
    const { attempt } = applyInitial(this.round, i, { status: 'timeout' }, this.cfg, { input: '' });
    this.save();
    return { kind: 'scored', attempt, hole: this.hole };
  }

  async skip() {
    const i = this.round.current;
    const { attempt } = applyInitial(this.round, i, { status: 'skip' }, this.cfg, { input: '' });
    this.save();
    return { kind: 'scored', attempt, hole: this.hole };
  }

  async attack(input, ms, { final = false, declined = false } = {}) {
    const i = this.round.current;
    if (declined) final = true;
    if (Date.now() > (this.round.attackOpenedAt || 0) + ((this.cfg.shotClock || 25) + 3) * 1000) final = true;
    const outOfTime = () => { const out = applyAttackTimeout(this.round, i, this.cfg); this.save(); return { kind: 'scored', result: 'timeout', attempt: out.attempt, hole: this.hole }; };
    if (final && !String(input).trim()) return outOfTime();
    const res = await this.resolve(i, input, final && !declined, declined);
    if (res.status === 'empty' || res.status === 'ambiguous' || res.status === 'suggest') return { kind: res.status, options: res.options };
    if (res.status === 'incorrect') return final && !declined ? outOfTime() : { kind: 'practice' };
    const out = applyAttack(this.round, i, res, this.cfg, { input, ms });
    this.save();
    return { kind: 'scored', result: out.result, attempt: out.attempt, hole: this.hole };
  }

  canAttack() { return canAttack(this.round, this.hole); }
  async bank() { bankHole(this.round, this.round.current); this.save(); }
  async next() { advance(this.round); this.save(); return this.round; }
  reveal(i = this.round.current) { return this.service.reveal(this.question(i).id, this.daily.date); }
  holeComplete() { return holeComplete(this.hole); }
  async dispute(input, note) { return this.service.dispute({ date: this.daily.date, questionId: this.question().id, hole: this.round.current + 1, input, note, at: Date.now() }); }
  /** Report an answer the game didn't recognise (no score change; reviewed by an admin). */
  report(input) { return this.dispute(input, 'unrecognised'); }
}

/**
 * RemoteSession mirrors LocalSession but every state change is decided by the
 * server. The server returns the round in the same shape as engine/scoring.js.
 */
export class RemoteSession {
  constructor({ service, daily }) { this.service = service; this.daily = daily; this.mode = 'daily'; this.round = null; }
  async init() {
    this.round = await this.service.startRound(this.daily.date);
    this.round.holes.forEach((h, i) => { if (h.question) this.daily.questions[i] = h.question; });
    this.round.questions = this.daily.questions;
    return this;
  }
  get hole() { return this.round.holes[this.round.current]; }
  question(i = this.round.current) { return this.round.holes[i]?.question || this.daily.questions[i]; }
  async markOpened() {
    const h = this.hole, i = this.round.current;
    if (h.openedAt) return h.openedAt;                       // resumed: the clock kept running
    const r = await this.service.openHole(this.round.id, h.number);
    this.daily.questions[i] = r.question; h.question = r.question; h.openedAt = Date.now();
    return h.openedAt;
  }
  async markAttackOpened() { const r = await this.service.beginAttack(this.round.id, this.round.current + 1); return Number(r?.openedAt) || Date.now(); }
  _apply(r) {
    if (r.round) {
      const opened = this.round?.holes.map(h => h.openedAt);
      this.round = r.round;
      this.round.holes.forEach((h, i) => { if (h.question) this.daily.questions[i] = h.question; if (opened?.[i] && !h.openedAt) h.openedAt = opened[i]; });
      this.round.questions = this.daily.questions;
    }
    return r;
  }
  async submit(input, ms, { final = false, declined = false } = {}) { const r = await this.service.submit(this.round.id, this.round.current + 1, input, ms, final, declined); if (r.kind !== 'scored') return r; this._apply(r); return { ...r, hole: this.hole }; }
  async skip() { const r = this._apply(await this.service.skipHole(this.round.id, this.round.current + 1)); return { ...r, hole: this.hole }; }
  async attack(input, ms, { final = false, declined = false } = {}) { const r = await this.service.attack(this.round.id, this.round.current + 1, input, ms, final, declined); if (r.kind !== 'scored') return r; this._apply(r); return { ...r, hole: this.hole }; }
  canAttack() { return !!this.hole.can_attack; }
  async bank() { this._apply(await this.service.bank(this.round.id, this.round.current + 1)); }
  async next() { this._apply(await this.service.next(this.round.id)); return this.round; }
  reveal() { return Promise.resolve(this.hole.reveal || null); }
  holeComplete() { return this.hole.status === 'banked' || this.hole.status === 'done'; }
  dispute(input, note) { return this.service.dispute({ roundId: this.round.id, hole: this.round.current + 1, input, note }); }
  report(input) { return this.dispute(input, 'unrecognised'); }
  async timeout() { return this.submit('', null, { final: true }); }
}
