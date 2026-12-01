// One Chainoodle round played locally (practice and offline demo). The daily game
// runs the same rules on the server (cr_submit), which is authoritative.
import { seedShares } from '../../js/engine/bank.js';
import { designateRarest } from '../../js/engine/rarest.js';
import { matchAnswer, buildIndex } from '../../js/engine/match.js';
import { DEFAULT_CHAIN, assignTiers, linkPoints, maxRoundScore } from './scoring.js';

export class ChainRound {
  constructor(question, { cfg = DEFAULT_CHAIN, dateKey = 'practice', now = () => performance.now() } = {}) {
    this.q = question; this.cfg = cfg; this.now = now;
    const shares = seedShares(question);
    this.mythical = designateRarest(question, shares, dateKey, question.rarest || null,
      question.mythicalPool ? { ...cfg.mythical, pool: question.mythicalPool } : cfg.mythical);
    this.tiers = assignTiers(question.answers.map(a => a.key), shares, this.mythical, cfg.allocation, question.id);
    this.shares = shares;
    this.index = buildIndex(question);
    this.links = []; this.unrecognised = 0; this.duplicates = 0;
    this.startedAt = null; this.closed = false;
    const counts = {}; for (const t of Object.values(this.tiers)) counts[t] = (counts[t] || 0) + 1;
    this.max = maxRoundScore(counts, cfg);
  }
  start() { if (this.startedAt == null) this.startedAt = this.now(); return this; }
  get deadline() { return (this.startedAt ?? this.now()) + this.cfg.roundSeconds * 1000; }
  get remainingMs() { return this.closed ? 0 : Math.max(0, this.deadline - this.now()); }
  get complete() { return this.links.length === this.cfg.maxAnswers; }
  get bonus() { return this.complete ? this.cfg.completionBonus : 0; }
  get score() { return this.links.reduce((s, l) => s + l.points, 0) + this.bonus; }
  get multiplierNext() { return this.cfg.multipliers[Math.min(this.links.length, this.cfg.maxAnswers - 1)]; }

  submit(input) {
    if (this.closed || this.complete) return { status: 'closed' };
    this.start();
    if (this.now() > this.deadline) { this.closed = true; return { status: 'time-up' }; }
    const m = matchAnswer(input, this.q, this.index);
    if (m.status === 'ambiguous') return { status: 'ambiguous', options: m.options };
    if (m.status !== 'correct') { this.unrecognised++; return { status: 'no-link' }; }
    if (this.links.some(l => l.key === m.key)) { this.duplicates++; return { status: 'duplicate', canonical: m.canonical }; }
    const tier = this.tiers[m.key] ?? 'uncommon';
    const link = { key: m.key, canonical: m.canonical, input, tier, linkNo: this.links.length + 1, ...linkPoints(tier, this.links.length + 1, this.cfg), share: this.shares[m.key] };
    this.links.push(link);
    if (this.complete) this.closed = true;
    return { status: 'linked', link, complete: this.complete, bonus: this.bonus, score: this.score };
  }
  expire() { this.closed = true; }
  /** End-of-round reveal (practice only — the daily game keeps the mythical secret until the day ends). */
  reveal() {
    const top = [...this.q.answers].sort((a, b) => this.shares[b.key] - this.shares[a.key]).slice(0, 5).map(a => ({ canonical: a.c, share: this.shares[a.key] }));
    return { mythical: this.q.answers.find(a => a.key === this.mythical)?.c, top, total: this.q.answers.length };
  }
}
