// Local (demo) game service. Implements the same interface as the Supabase
// service so the UI never touches the answer bank directly.
//
// ⚠ Demo mode ships the question bank to the browser so the game runs with no
// backend. Production uses SupabaseService, where answers stay on the server.

import { QUESTIONS } from '../../data/questions.js';
import { buildIndex, matchAnswer } from '../engine/match.js';
import { seedShares } from '../engine/bank.js';
import { buildDailyCourse, rngFor, shuffled } from '../engine/daily.js';
import { designateRarest } from '../engine/rarest.js';
import { assignBands, rankRarest, strokesForTier, tierFor, minStrokes } from '../engine/scoring.js';

const PINS = 'rareway:rarestPins';
export const rarestPins = {
  get() { try { return JSON.parse(localStorage.getItem(PINS) || '{}'); } catch { return {}; } },
  set(qid, key) { const p = rarestPins.get(); if (key) p[qid] = key; else delete p[qid]; try { localStorage.setItem(PINS, JSON.stringify(p)); } catch { /* ignore */ } },
};

// Admin difficulty overrides (demo mode): applied to the bank before any course is built.
const DIFF = 'rareway:difficulty';
export const difficultyOverrides = {
  get() { try { return JSON.parse(localStorage.getItem(DIFF) || '{}'); } catch { return {}; } },
  set(qid, d) { const o = difficultyOverrides.get(); o[qid] = d; try { localStorage.setItem(DIFF, JSON.stringify(o)); } catch { /* ignore */ } },
};

export class LocalService {
  constructor(cfg) {
    this.cfg = cfg;
    this.mode = 'demo';
    const ov = difficultyOverrides.get();
    for (const q of QUESTIONS) if (ov[q.id]) { q.originalDifficulty ??= q.difficulty; q.difficulty = ov[q.id]; }
    this.byId = new Map(QUESTIONS.map(q => [q.id, q]));
    this.indexes = new Map();
    this.shares = new Map();
  }

  _q(id) { const q = this.byId.get(id); if (!q) throw new Error(`Unknown question ${id}`); return q; }
  _index(id) { if (!this.indexes.has(id)) this.indexes.set(id, buildIndex(this._q(id))); return this.indexes.get(id); }
  _shares(id) { if (!this.shares.has(id)) this.shares.set(id, seedShares(this._q(id))); return this.shares.get(id); }

  /** Public view of a question: no answers. */
  publicQuestion(id) { const q = this._q(id); return { id: q.id, text: q.q, category: q.category, difficulty: q.difficulty }; }

  todayQuestionIds(dateKey) { try { return buildDailyCourse(QUESTIONS, dateKey, this.cfg).holes.map(h => h.questionId); } catch { return null; } }

  async getDaily(dateKey) {
    // A day already started on this device keeps its questions, whatever admin edits happen later.
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(`rareway:round:${dateKey}`) || 'null'); } catch { /* ignore */ }
    if (saved?.v === 2 && saved.holes?.every(h => this.byId.has(h.questionId))) {
      return { date: dateKey, number: saved.number, courseId: saved.courseId, holes: saved.holes.map(h => ({ par: h.par, questionId: h.questionId })),
        courseName: 'The Coastal Open', questions: saved.holes.map(h => this.publicQuestion(h.questionId)) };
    }
    const course = buildDailyCourse(QUESTIONS, dateKey, this.cfg);
    return { ...course, courseName: 'The Coastal Open', questions: course.holes.map(h => this.publicQuestion(h.questionId)) };
  }

  /** The day's exclusive rarest answer (frozen per question + date). Never sent to the UI before the round ends. */
  designated(questionId, dateKey) {
    const k = `${questionId}|${dateKey}`;
    this._des ||= new Map();
    if (!this._des.has(k)) { const q = this._q(questionId); this._des.set(k, designateRarest(q, this._shares(questionId), dateKey, rarestPins.get()[questionId] || q.rarest || null, this.cfg.bestAnswer)); }
    return this._des.get(k);
  }

  /** Rarity band of every answer for the day (frozen with the snapshot). */
  bands(questionId, dateKey) {
    const k = `${questionId}|${dateKey}`;
    this._bandCache ||= new Map();
    if (!this._bandCache.has(k)) { const q = this._q(questionId); this._bandCache.set(k, assignBands(q.answers.map(a => a.key), this._shares(questionId), this.designated(questionId, dateKey), this.cfg.bands, questionId)); }
    return this._bandCache.get(k);
  }

  /** Validate an answer and return its frozen (estimated) popularity and whether it is the rarest. */
  async check(questionId, input, dateKey = 'practice') {
    const q = this._q(questionId);
    const m = matchAnswer(input, q, this._index(questionId));
    if (m.status !== 'correct') return m;
    return { ...m, share: this._shares(questionId)[m.key], band: this.bands(questionId, dateKey)[m.key], estimated: true, rarest: m.key === this.designated(questionId, dateKey) };
  }

  /** After a hole is finished: the most popular answers and one rare one. */
  async reveal(questionId, dateKey = 'practice') {
    const q = this._q(questionId), sh = this._shares(questionId), des = this.designated(questionId, dateKey);
    const sorted = q.answers.filter(a => a.key !== des).map(a => ({ key: a.key, canonical: a.c, share: sh[a.key] })).sort((a, b) => b.share - a.share);
    return { total: q.answers.length, top: sorted.slice(0, 5), estimated: true, source: q.source }; // the rarest stays hidden until the round ends
  }

  /** Every accepted answer with its (estimated) popularity, most popular first. */
  allAnswers(questionId, dateKey = 'practice') {
    const q = this._q(questionId), sh = this._shares(questionId), des = this.designated(questionId, dateKey), bd = this.bands(questionId, dateKey);
    return q.answers.map(a => ({ key: a.key, canonical: a.c, share: sh[a.key], band: bd[a.key], estimated: true, rarest: a.key === des })).sort((a, b) => b.share - a.share || a.canonical.localeCompare(b.canonical));
  }

  practiceQuestion(category, excludeIds = []) {
    const pool = QUESTIONS.filter(q => (q.active !== false || q.practice) && (!category || q.category === category) && !excludeIds.includes(q.id));
    const list = pool.length ? pool : QUESTIONS.filter(q => q.active !== false && (!category || q.category === category));
    const pick = shuffled(list, rngFor('practice', Date.now(), Math.random()))[0];
    return this.publicQuestion(pick.id);
  }

  categories() { return [...new Set(QUESTIONS.filter(q => q.active !== false).map(q => q.category))]; }

  async dispute(record) {
    const key = 'rareway:disputes';
    try { const list = JSON.parse(localStorage.getItem(key) || '[]'); list.push(record); localStorage.setItem(key, JSON.stringify(list)); } catch { /* ignore */ }
    return { ok: true };
  }

  /** Optional satisfaction rating (kept on this device in demo mode). */
  async rateRound(round, rating) {
    try { const k = 'rareway:feedback'; const all = JSON.parse(localStorage.getItem(k) || '{}'); all[round.date] = rating; localStorage.setItem(k, JSON.stringify(all)); } catch { /* ignore */ }
    return { ok: true };
  }

  /** Scoring distribution of a question under a (draft) config — admin preview, nothing is stored. */
  preview(questionId, cfg = this.cfg, dateKey = 'preview') {
    const q = this._q(questionId), sh = this._shares(questionId);
    const des = designateRarest(q, sh, dateKey, rarestPins.get()[questionId] || q.rarest || null, cfg.bestAnswer);
    const band = assignBands(q.answers.map(a => a.key), sh, des, cfg.bands, q.id);
    const ranked = rankRarest(q.answers.map(a => a.key), sh, q.id);
    const counts = {}, perPar = { 3: {}, 4: {}, 5: {} }, atMinimum = { 3: 0, 4: 0, 5: 0 }, examples = {};
    for (const a of [...q.answers].sort((x, y) => sh[y.key] - sh[x.key])) {
      const b = band[a.key]; counts[b] = (counts[b] || 0) + 1;
      (examples[b] ||= []).length < 5 && examples[b].push(a.c);
      for (const par of [3, 4, 5]) { const st = strokesForTier(par, tierFor(b, a.key === des, par)); perPar[par][st] = (perPar[par][st] || 0) + 1; if (st === minStrokes(par)) atMinimum[par]++; }
    }
    const d = q.answers.find(a => a.key === des);
    return { question: { id: q.id, text: q.q, category: q.category, difficulty: q.difficulty }, answers: q.answers.length, counts, perPar, atMinimum, examples, estimated: true,
      best: { key: des, canonical: d.c, share: sh[des], rankFromRarest: +(ranked.indexOf(des) / ranked.length).toFixed(4) } };
  }

  // Leaderboards and rankings need real players. Demo mode never invents them.
  async leaderboard() { return null; }
}
