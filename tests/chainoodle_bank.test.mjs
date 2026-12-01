// Chainoodle question bank: accessibility rules, answer coverage (independent probes through
// the real matcher), no ambiguous variants, valid rarity tiers with one recognisable Mythical.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAINOODLE_QUESTIONS as Q, INTENDED_AMBIGUITY } from '../data/chainoodle/index.js';
import { PROBES } from './chainoodle_probes.mjs';
import { matchAnswer, buildIndex, normalise } from '../js/engine/match.js';
import { checkQuestion, textProblems, dailyMix } from '../js/engine/accessibility.js';
import { ChainRound } from '../chain/js/round.js';

test('there are 100 questions with unique ids and texts', () => {
  assert.equal(Q.length, 100);
  assert.equal(new Set(Q.map(q => q.id)).size, 100);
  assert.equal(new Set(Q.map(q => normalise(q.q))).size, 100);
});

test('every question passes the accessibility rules', () => {
  const bad = Q.map(q => [q.id, checkQuestion(q)]).filter(([, c]) => !c.ok).map(([id, c]) => `${id}: ${c.problems.join('; ')}`);
  assert.deepEqual(bad, []);
});

test('text rules catch specialist framing', () => {
  assert.deepEqual(textProblems('Name a fruit'), []);
  for (const t of ['Name a UK Prime Minister who held office at any time between 1945 and 2025',
    'Name a town or city in Africa with over 20,000 people', 'Name one of the five species of the big-cat genus Panthera',
    'Name an item of clothing (footwear and hats count)', 'Name a letter of the Greek alphabet']) assert.ok(textProblems(t).length, t);
});

test('no typed answer can match two different answers (ambiguity)', () => {
  const problems = [];
  for (const q of Q) {
    const allow = new Set((INTENDED_AMBIGUITY[q.id] || []).map(normalise));
    const seen = new Map();
    for (const a of q.answers) for (const v of [a.c, ...a.al]) {
      const n = normalise(v); if (!n) continue;
      if (seen.has(n) && seen.get(n) !== a.key && !allow.has(n)) problems.push(`${q.id}: "${v}" → ${seen.get(n)} and ${a.key}`);
      seen.set(n, a.key);
    }
    if (new Set(q.answers.map(a => a.key)).size !== q.answers.length) problems.push(`${q.id}: duplicate keys`);
  }
  assert.deepEqual(problems, []);
});

test('likely player answers are accepted (coverage probes)', () => {
  const misses = [], wrong = [];
  for (const q of Q) {
    const p = PROBES[q.id];
    assert.ok(p, `no probes for ${q.id}`);
    const idx = buildIndex(q);
    for (const input of p.yes.split('|')) {
      const r = matchAnswer(input, q, idx);
      if (r.status !== 'correct') misses.push(`${q.id}: "${input}" → ${r.status}${r.options ? ' ' + JSON.stringify(r.options.map(o => o.canonical || o)) : ''}`);
    }
    for (const input of (p.amb || '').split('|').filter(Boolean)) {
      const r = matchAnswer(input, q, idx);
      if (r.status !== 'ambiguous') misses.push(`${q.id}: "${input}" should ask which one, got ${r.status}`);
    }
    for (const input of (p.no || '').split('|').filter(Boolean)) {
      const r = matchAnswer(input, q, idx);
      if (r.status === 'correct') wrong.push(`${q.id}: "${input}" accepted as ${r.canonical}`);
    }
  }
  assert.deepEqual(misses, [], `${misses.length} probes missed`);
  assert.deepEqual(wrong, []);
});

test('every question has exactly one recognisable Mythical answer and every tier filled', () => {
  const problems = [];
  for (const q of Q) {
    const r = new ChainRound(q, { dateKey: '2026-12-02', now: () => 0 });
    const counts = {};
    for (const t of Object.values(r.tiers)) counts[t] = (counts[t] || 0) + 1;
    if (counts.mythical !== 1) problems.push(`${q.id}: ${counts.mythical} mythical`);
    for (const t of ['legendary', 'epic', 'rare', 'uncommon', 'common']) if (!counts[t]) problems.push(`${q.id}: no ${t}`);
    const m = q.answers.find(a => a.key === r.mythical);
    if (!m || m.w < 1) problems.push(`${q.id}: mythical "${m?.c}" is obscure (w ${m?.w})`);
  }
  assert.deepEqual(problems, []);
});

test('daily mix: three easy, two moderate; one day in five swaps in a challenging question', () => {
  const mixes = Array.from({ length: 30 }, (_, i) => dailyMix(i).join(''));
  assert.equal(mixes.filter(m => m === '11212').length, 24);
  assert.equal(mixes.filter(m => m === '11213').length, 6);
  assert.equal(dailyMix(4).join(''), '11213');
});

test('the test round is 3 Easy + 2 Moderate from five different categories', async () => {
  const { TEST_ROUND } = await import('../chain/js/services.js');
  const qs = TEST_ROUND.map(id => Q.find(q => q.id === id));
  assert.ok(qs.every(Boolean));
  assert.deepEqual(qs.map(q => q.difficulty).sort().join(''), '11122');
  assert.equal(new Set(qs.map(q => q.category)).size, 5);
});
