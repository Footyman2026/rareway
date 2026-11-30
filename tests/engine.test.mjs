// Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG } from '../js/engine/config.js';
import { normalise, answerKey, matchAnswer } from '../js/engine/match.js';
import {
  tierFor, strokesForTier, minStrokes, resultFor, newRound, applyInitial, applyAttack,
  canAttack, bankHole, advance, summarise, compareForLeaderboard,
} from '../js/engine/scoring.js';
import { designateRarest, validateExclusive } from '../js/engine/rarest.js';
import { seedShares } from '../js/engine/bank.js';
import { QUESTIONS } from '../data/questions.js';
import { planHole, countStrokes } from '../js/engine/shots.js';
import { computeHandicap } from '../js/engine/handicap.js';
import { buildDailyCourse, dayIndex, rngFor } from '../js/engine/daily.js';

const V = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url)));
const cfg = structuredClone(DEFAULT_CONFIG);
const ok = (key, share, rarest = false) => ({ status: 'correct', key, canonical: key, share, estimated: true, rarest });
const TIMEOUT = { status: 'timeout' };

test('normalise', () => {
  assert.equal(normalise("  The Midsummer Night's Dream! "), 'midsummernightsdream');
  assert.equal(normalise('Bosnia & Herzegovina'), 'bosniaandherzegovina');
  assert.equal(normalise('Zürich'), 'zurich');
  assert.equal(answerKey('Hammersmith & City'), 'hammersmith-city');
});

test('match vectors', () => {
  for (const [input, status, key] of V.match) {
    const r = matchAnswer(input, V.question);
    assert.equal(r.status, status, `"${input}" → ${JSON.stringify(r)}`);
    if (key) assert.equal(r.key, key, `"${input}"`);
  }
});

test('scoring table: exclusive rarest + popularity bands, every par', () => {
  for (const [share, rarest, par, strokes] of V.tiers) {
    assert.equal(strokesForTier(par, tierFor(share, rarest, par, cfg.thresholds)), strokes, `share ${share} rarest ${rarest} par ${par}`);
  }
  // The brief's table
  const table = { 3: { rarest: 1, birdie: 2, par: 3, bogey: 4 }, 4: { rarest: 1, eagle: 2, birdie: 3, par: 4, bogey: 5 }, 5: { rarest: 2, eagle: 3, birdie: 4, par: 5, bogey: 6 } };
  for (const [par, row] of Object.entries(table)) for (const [tier, n] of Object.entries(row)) assert.equal(strokesForTier(Number(par), tier), n, `par ${par} ${tier}`);
  assert.equal(tierFor(0.001, false, 3, cfg.thresholds), 'birdie');   // no eagle on a par 3
  assert.equal(resultFor(4, 1).label, 'Hole-in-one');
  assert.equal(resultFor(5, 2).label, 'Albatross');
  assert.equal(minStrokes(3), 1); assert.equal(minStrokes(5), 2);
});

function round(pars = [4, 3, 5, 4, 4, 3, 4, 5, 4]) {
  return newRound({ date: '2026-12-01', number: 1, courseId: 'x', holes: pars.map((par, i) => ({ par, questionId: 'q' + i })), cfg });
}

test('first answers, timeouts and pick-ups', () => {
  for (const par of [3, 4, 5]) {
    const r = round([par]); applyInitial(r, 0, ok('x', 0.5, true), cfg);
    assert.equal(r.holes[0].strokes, minStrokes(par)); assert.equal(r.holes[0].best.tier, 'rarest');
    const t = round([par]); applyInitial(t, 0, TIMEOUT, cfg); assert.equal(t.holes[0].strokes, par + 2);
    const s = round([par]); applyInitial(s, 0, { status: 'skip' }, cfg); assert.equal(s.holes[0].strokes, par + 3);
    const c = round([par]); applyInitial(c, 0, ok('x', 0.0001), cfg); assert.ok(c.holes[0].strokes > minStrokes(par), 'non-rarest never reaches the minimum');
  }
});

test('attack: rarer improves; same or worse +1; can reach the rarest; duplicates are free', () => {
  const r = round([4]);
  applyInitial(r, 0, ok('paris', 0.30), cfg);                // bogey 5
  assert.equal(applyAttack(r, 0, ok('paris', 0.30), cfg).result, 'duplicate');
  assert.equal(r.attacksLeft, 3);
  assert.equal(applyAttack(r, 0, ok('rome', 0.2), cfg).result, 'not-rarer');   // also bogey → +1
  assert.equal(r.holes[0].strokes, 6);
  assert.equal(applyAttack(r, 0, ok('vilnius', 0.004), cfg).result, 'improved'); // eagle 2
  assert.equal(r.holes[0].strokes, 2);
  assert.equal(applyAttack(r, 0, ok('nicosia', 0.3, true), cfg).result, 'improved'); // the rarest → 1
  assert.equal(r.holes[0].strokes, 1);
  assert.equal(canAttack(r, r.holes[0]), false);             // minimum reached
  assert.throws(() => applyAttack(r, 0, { status: 'incorrect' }, cfg));
});

test('par 3: eagle-band answer cannot improve on a birdie (same score) → +1', () => {
  const r = round([3]);
  applyInitial(r, 0, ok('a', 0.02), cfg);                    // birdie 2
  assert.equal(applyAttack(r, 0, ok('b', 0.001), cfg).result, 'not-rarer');
  assert.equal(r.holes[0].strokes, 3);
});

test('attack unavailable after timeout / pick-up / at minimum / none left', () => {
  const r = round([3, 4, 4, 4]);
  applyInitial(r, 0, ok('a', 0.5, true), cfg); assert.equal(r.holes[0].status, 'banked');
  applyInitial(r, 1, TIMEOUT, cfg); assert.equal(r.holes[1].status, 'done');
  assert.throws(() => applyAttack(r, 1, ok('b', 0.0001), cfg));
  r.attacksLeft = 0; applyInitial(r, 2, ok('a', 0.3), cfg); assert.equal(r.holes[2].status, 'banked');
});

test('summary, expiry and leaderboard ordering', () => {
  const r = round([4, 4]);
  applyInitial(r, 0, ok('a', 0.02), cfg); bankHole(r, 0); advance(r);
  applyInitial(r, 1, ok('b', 0.2, true), cfg); bankHole(r, 1); advance(r);
  assert.equal(r.finished, true); assert.equal(r.attacksLeft, 0);
  const s = summarise(r);
  assert.equal(s.strokes, 4); assert.equal(s.toPar, -4);
  assert.equal(s.rarest.key, 'b'); assert.equal(s.rarestFound.length, 1);
  assert.equal(s.bestHole.hole, 2);
  const A = { strokes: 30, underPar: 5, combinedPopularity: 0.5 }, B = { strokes: 30, underPar: 6, combinedPopularity: 0.9 }, C = { strokes: 30, underPar: 6, combinedPopularity: 0.4 };
  assert.deepEqual([A, B, C].sort(compareForLeaderboard), [C, B, A]);
});

test('VALIDATION: every question has exactly one answer that can make the minimum score', () => {
  const problems = [];
  for (const q of QUESTIONS) {
    const sh = seedShares(q);
    for (const date of ['2026-11-30', '2026-12-01', '2026-12-25', 'practice']) {
      const des = designateRarest(q, sh, date, q.rarest || null);
      problems.push(...validateExclusive(q, sh, des, cfg.thresholds));
    }
    // aliases of the designated answer score identically (they resolve to the same key)
    const des = designateRarest(q, sh, '2026-12-01');
    const a = q.answers.find(x => x.key === des);
    for (const v of [a.c, ...a.al]) { const m = matchAnswer(v, q); if (m.status === 'correct') assert.equal(m.key, des, `${q.id}: alias "${v}"`); }
  }
  assert.deepEqual(problems, []);
});

test('rarest designation is deterministic, rotates by date and honours admin pins', () => {
  const q = QUESTIONS.find(x => x.id === 'open-pantry'), sh = seedShares(q);
  assert.equal(designateRarest(q, sh, '2026-12-01'), designateRarest(q, sh, '2026-12-01'));
  const days = new Set(Array.from({ length: 10 }, (_, i) => designateRarest(q, sh, `2026-12-${String(i + 1).padStart(2, '0')}`)));
  assert.ok(days.size > 5, 'rotates between days');
  assert.equal(designateRarest(q, sh, '2026-12-01', 'rice'), 'rice');
  assert.notEqual(designateRarest(q, sh, '2026-12-01', 'not-a-key'), 'not-a-key');
});

test('shot plans: exactly the final strokes, one hero shot, every cause and variant', () => {
  const seen = new Set();
  for (const par of [3, 4, 5]) {
    for (let strokes = 1; strokes <= par + 7; strokes++) {
      for (const cause of ['answer', 'incorrect', 'skip']) {
        if (cause === 'incorrect' && strokes < par + 2) continue;
        if (cause === 'skip' && strokes !== par + 3) continue;
        for (const hasWater of [false, true]) {
          for (let seed = 0; seed < 12; seed++) {
            const plan = planHole(par, strokes, { hasWater, rng: rngFor('t', par, strokes, seed, cause), cause });
            const tag = `par ${par} strokes ${strokes} ${cause} ${plan.variant}`;
            seen.add(`${plan.code}/${cause}/${plan.variant}`);
            assert.equal(countStrokes(plan), strokes, tag);
            assert.ok(['tapin', 'long_putt', 'holeout_tee', 'holeout_long'].includes(plan.shots.at(-1).kind), tag);
            assert.ok(plan.shots.filter(s => s.role === 'hero').length <= 1, tag);
            if (cause !== 'skip') assert.equal(plan.shots.filter(s => s.role === 'hero').length, 1, tag);
            if (!hasWater) assert.ok(!plan.shots.some(s => s.kind === 'into_water'), tag);
            if (cause === 'incorrect') assert.equal(plan.shots[0].kind, 'mishit', tag);
          }
        }
      }
    }
  }
  // Several animation variations exist for every outcome
  for (const code of ['hio', 'eagle', 'birdie', 'par', 'bogey']) {
    assert.ok([...seen].filter(k => k.startsWith(code + '/answer/')).length >= 2, `variants for ${code}: ${[...seen].filter(k => k.startsWith(code))}`);
  }
  assert.ok([...seen].filter(k => k.includes('/incorrect/')).map(k => k.split('/')[2]).filter((v, i, a) => a.indexOf(v) === i).length >= 3);
});

test('"Did you mean…?" suggestions and plurals', () => {
  const months = { answers: [{ c: 'January', w: 30 }, { c: 'March', w: 10 }, { c: 'May', w: 5 }, { c: 'July', w: 5 }] };
  assert.deepEqual(matchAnswer('Jan', months), { status: 'suggest', options: [{ key: 'january', canonical: 'January' }] });
  assert.equal(matchAnswer('Januray', months).status, 'suggest');   // transposition beyond tolerance
  assert.equal(matchAnswer('Ju', months).status, 'incorrect');      // too short to suggest
  assert.equal(matchAnswer('Janury', months).status, 'correct');    // within tolerance: no prompt
  const pantry = { answers: [{ c: 'Lentils', w: 5 }, { c: 'Cookies', w: 5 }, { c: 'Pie', w: 1 }] };
  assert.equal(matchAnswer('lentil', pantry).key, 'lentils');
  assert.equal(matchAnswer('cookie', pantry).key, 'cookies');
  assert.equal(matchAnswer('pies', pantry).key, 'pie');
});

test('handicap: provisional then best 8 of 20', () => {
  const mk = (n, diffs) => diffs.slice(0, n).map((d, i) => ({ official: true, date: `2026-12-${String(i + 1).padStart(2, '0')}`, strokes: 36 + d, coursePar: 36 }));
  const diffs = [5, -3, 2, 0, 1, -1, 4, 3, -2, 6, 2, 1, 0, -4, 3, 2, 1, 5, 0, -1, 7];
  assert.equal(computeHandicap(mk(2, diffs), cfg).index, null);
  const p = computeHandicap(mk(5, diffs), cfg);
  assert.equal(p.provisional, true);
  assert.equal(p.used, 2);              // 40% of 5
  assert.equal(p.index, -1.5);          // best two of [5,-3,2,0,1] → -3 and 0
  const full = computeHandicap(mk(21, diffs), cfg);
  assert.equal(full.provisional, false);
  assert.equal(full.rounds, 20);        // oldest round dropped
  assert.equal(full.index, -1.4);       // best 8: -4,-3,-2,-1,-1,0,0,0 → -1.375
});

test('daily course: deterministic, correct pars and difficulty, no repeats within a cycle', () => {
  const qs = [];
  for (let d = 1; d <= 3; d++) for (let i = 0; i < (d === 2 ? 50 : 25); i++) qs.push({ id: `d${d}-${String(i).padStart(2, '0')}`, difficulty: d, category: ['a', 'b', 'c'][i % 3] });
  const dayKey = (n) => new Date(Date.UTC(2026, 10, 30) + n * 86400000).toISOString().slice(0, 10); // launch + n days
  const a = buildDailyCourse(qs, dayKey(4), cfg);
  assert.deepEqual(a, buildDailyCourse(qs, dayKey(4), cfg));
  assert.equal(a.number, 5);
  assert.equal(buildDailyCourse(qs, dayKey(0), cfg).number, 1);
  assert.deepEqual(a.holes.map(h => h.par), cfg.layout);
  assert.equal(a.holes.reduce((s, h) => s + h.par, 0), 36);
  for (const h of a.holes) assert.equal(Number(h.questionId[1]), cfg.difficultyForPar[h.par]);
  const seen = new Set();
  for (let day = 0; day < 10; day++) {              // 10 days = one full cycle for every pool
    for (const h of buildDailyCourse(qs, dayKey(day), cfg).holes) { assert.ok(!seen.has(h.questionId), `repeat ${h.questionId} on day ${day}`); seen.add(h.questionId); }
  }
  assert.equal(dayIndex('2027-01-01', '2026-12-01'), 31);
});
