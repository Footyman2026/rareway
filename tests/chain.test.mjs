// Chain Reaction engine tests: tiers, points, multipliers, rounding, bonus, maxima, duplicates, comparison.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CHAIN as C, assignTiers, linkPoints, roundScore, maxRoundScore, roundHalfUp, tierCountsFor, compareChallenge, validateChainConfig, TIERS } from '../chain/js/scoring.js';
import { ChainRound } from '../chain/js/round.js';
import { QUESTIONS } from '../data/questions.js';
import { seedShares } from '../js/engine/bank.js';
import { designateRarest } from '../js/engine/rarest.js';
import { matchAnswer } from '../js/engine/match.js';

test('official parameters', () => {
  assert.equal(C.rounds, 5); assert.equal(C.roundSeconds, 30); assert.equal(C.maxAnswers, 5);
  assert.deepEqual(C.points, { mythical: 100, legendary: 85, epic: 65, rare: 45, uncommon: 25, common: 10 });
  assert.deepEqual(C.multipliers, [1, 1.25, 1.5, 1.75, 2]);
  assert.equal(C.completionBonus, 50);
  assert.equal(validateChainConfig(C), null);
});

test('half-up rounding', () => {
  assert.equal(roundHalfUp(31.25), 31); assert.equal(roundHalfUp(67.5), 68); assert.equal(roundHalfUp(37.5), 38);
  assert.equal(roundHalfUp(12.5), 13); assert.equal(roundHalfUp(148.75), 149); assert.equal(roundHalfUp(106.25), 106);
});

test('brief example scores 473', () => {
  const r = roundScore(['common', 'uncommon', 'rare', 'epic', 'mythical']);
  assert.deepEqual(r.links.map(l => l.points), [10, 31, 68, 114, 200]);
  assert.equal(r.bonus, 50); assert.equal(r.total, 473); assert.equal(r.complete, true);
});

test('order matters: same answers, different order, different score', () => {
  const a = roundScore(['mythical', 'common', 'common', 'common', 'common']).total;
  const b = roundScore(['common', 'common', 'common', 'common', 'mythical']).total;
  assert.ok(b > a, `${b} > ${a}`);
});

test('no bonus without five links; no negative scoring', () => {
  const r = roundScore(['rare', 'rare', 'rare', 'rare']);
  assert.equal(r.bonus, 0); assert.equal(r.complete, false);
  assert.ok(r.links.every(l => l.points > 0));
  assert.equal(roundScore([]).total, 0);
  assert.throws(() => linkPoints('rare', 6));
});

test('maximum: 718 per category, 3,590 per day when Legendary answers suffice', () => {
  assert.equal(maxRoundScore({ mythical: 1, legendary: 10, epic: 30 }), 718);
  assert.equal(5 * maxRoundScore({ mythical: 1, legendary: 4 }), 3590);
  // a short list caps the maximum by what actually exists
  assert.equal(maxRoundScore({ mythical: 1, legendary: 1, epic: 3 }), roundScore(['epic', 'epic', 'epic', 'legendary', 'mythical']).total);
});

test('tier allocation: 1,001 answers → 1 / 100 / 300 / 400 / 150 / 50, every answer one tier', () => {
  assert.deepEqual(tierCountsFor(1000, C.allocation), { mythical: 1, legendary: 100, epic: 300, rare: 400, uncommon: 150, common: 50 });
  for (let m = 4; m <= 200; m++) { const c = tierCountsFor(m, C.allocation); assert.equal(Object.values(c).reduce((s, x) => s + x, 0), m + 1); }
});

test('every eligible bank question: exactly one mythical, every answer one tier, ≥5 answers', () => {
  for (const q of QUESTIONS.filter(x => x.answers.length >= 30)) {
    const sh = seedShares(q);
    const myth = designateRarest(q, sh, '2026-12-02', q.rarest || null, C.mythical);
    const t = assignTiers(q.answers.map(a => a.key), sh, myth, C.allocation, q.id);
    assert.equal(Object.values(t).filter(x => x === 'mythical').length, 1, q.id);
    assert.ok(q.answers.every(a => TIERS.includes(t[a.key])), q.id);
  }
});

test('a round: duplicates and unrecognised answers cost nothing; aliases cannot double-count', () => {
  const q = QUESTIONS.find(x => x.id === 'evd-vehicles');
  const r = new ChainRound(q, { cfg: C, dateKey: '2026-12-02', now: () => 0 });
  assert.equal(r.submit('bike').status, 'linked');
  assert.equal(r.submit('Bicycle').status, 'duplicate');          // alias of the same canonical answer
  assert.equal(r.submit('zzzqqq').status, 'no-link');
  assert.equal(r.links.length, 1); assert.equal(r.multiplierNext, 1.25);
  for (const w of ['train', 'tram', 'hovercraft', 'canoe']) assert.equal(r.submit(w).status, 'linked');
  assert.equal(r.complete, true); assert.equal(r.bonus, 50);
  assert.equal(r.submit('ferry').status, 'closed');                // sixth answer refused
  assert.equal(r.unrecognised, 1); assert.equal(r.duplicates, 1);
});

test('timer expiry closes the round and keeps what was linked', () => {
  let t = 0;
  const q = QUESTIONS.find(x => x.id === 'evd-furniture');
  const r = new ChainRound(q, { cfg: C, dateKey: '2026-12-02', now: () => t });
  r.start();
  assert.equal(r.submit('chair').status, 'linked');
  t = 29_900; assert.equal(r.submit('table').status, 'linked');
  t = 30_001; assert.equal(r.submit('sofa').status, 'time-up');
  assert.equal(r.links.length, 2); assert.equal(r.bonus, 0); assert.equal(r.closed, true);
});

test('fuzzy matching never accepts unrelated words', () => {
  const q = QUESTIONS.find(x => x.id === 'evd-clothing');
  for (const w of ['car', 'apple', 'paris', 'hatstand']) assert.notEqual(matchAnswer(w, q).status, 'correct', w);
});

test('friend comparison: categories first, then points, else draw', () => {
  const c = compareChallenge([100, 200, 300, 0, 0], [50, 250, 100, 10, 10]);
  assert.deepEqual(c.wins, { a: 2, b: 3 }); assert.equal(c.winner, 'b'); assert.equal(c.decidedBy, 'categories');
});

test('friend comparison tiebreaks', () => {
  assert.equal(compareChallenge([10, 0, 5, 5, 5], [0, 10, 5, 5, 5]).decidedBy, 'draw');
  const p = compareChallenge([30, 0, 5, 5, 5], [0, 10, 5, 5, 5]);
  assert.equal(p.decidedBy, 'points'); assert.equal(p.winner, 'a');
});
