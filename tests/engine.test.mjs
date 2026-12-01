// Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG } from '../js/engine/config.js';
import { normalise, answerKey, matchAnswer } from '../js/engine/match.js';
import {
  tierFor, strokesForTier, minStrokes, resultFor, newRound, applyInitial, applyAttack, applyAttackTimeout,
  canAttack, assignBands, bandCounts, rankRarest, validateBands, bankHole, advance, summarise, compareForLeaderboard,
} from '../js/engine/scoring.js';
import { designateRarest, validateExclusive, bestWindow } from '../js/engine/rarest.js';
import { md5 } from '../js/engine/md5.js';
import { seedShares } from '../js/engine/bank.js';
import { QUESTIONS } from '../data/questions.js';
import { planHole, countStrokes } from '../js/engine/shots.js';
import { computeHandicap } from '../js/engine/handicap.js';
import { buildDailyCourse, dayIndex, rngFor } from '../js/engine/daily.js';

const V = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url)));
const cfg = structuredClone(DEFAULT_CONFIG);
test('mulligan switched off by default (1 Dec): score, then next hole', () => assert.equal(DEFAULT_CONFIG.attacksPerRound, 0));
cfg.attacksPerRound = 3; // mechanics below are tested with several retakes
cfg.mulliganMinRel = -9;  // …and on any hole (the default restriction is tested separately)
const ok = (key, band, rarest = false) => ({ status: 'correct', key, canonical: key, share: 0.1, band, estimated: true, rarest });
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

test('Revision 5 allocation: by answer count, 1,001 answers → 1 / 100 / 300 / 400 / 150 / 50', () => {
  const B = DEFAULT_CONFIG.bands;
  assert.deepEqual(B, { eagle: 0.10, birdie: 0.30, par: 0.40, bogey: 0.15, double: 0.05 });
  const keys = Array.from({ length: 1001 }, (_, i) => 'k' + String(i).padStart(4, '0'));
  const sh = Object.fromEntries(keys.map((k, i) => [k, (i + 1) / 501501]));   // k0000 rarest … k1000 most common
  const m = assignBands(keys, sh, 'k0050', B, 'q');
  const n = (b) => Object.values(m).filter(x => x === b).length;
  assert.deepEqual([n('rarest'), n('eagle'), n('birdie'), n('par'), n('bogey'), n('double')], [1, 100, 300, 400, 150, 50]);
  // the eagle allocation is the RAREST answers, double bogey the most common
  assert.ok(keys.slice(0, 101).filter(k => k !== 'k0050').every(k => m[k] === 'eagle'));
  assert.ok(keys.slice(951).every(k => m[k] === 'double'));
  // par 3: eagle merges into birdie → 40% birdie, still exactly one hole-in-one
  const t3 = Object.entries(m).map(([k, b]) => tierFor(b, k === 'k0050', 3));
  assert.equal(t3.filter(t => t === 'birdie').length, 400);
  assert.equal(t3.filter(t => t === 'rarest').length, 1);
  assert.deepEqual(bandCounts(1000, B), { eagle: 100, birdie: 300, par: 400, bogey: 150, double: 50 });
  // every answer gets exactly one band for every size of list (deterministic cumulative rounding)
  for (let size = 1; size <= 300; size++) { const c = bandCounts(size, B); assert.equal(Object.values(c).reduce((s, x) => s + x, 0), size); }
  // equal popularity is ordered by md5(question|answer): input order never matters, and it is not alphabetical
  const t = Object.fromEntries('abcdefghijklmnopqrst'.split('').map(k => [k, 0.05]));
  const k1 = Object.keys(t);
  assert.deepEqual(assignBands(k1, t, null, B, 'q1'), assignBands([...k1].reverse(), t, null, B, 'q1'));
  assert.notDeepEqual(rankRarest(k1, t, 'q1'), [...k1].sort());
  assert.equal(validateBands({ eagle: 0.1, birdie: 0.3, par: 0.4, bogey: 0.15, double: 0.05 }), null);
  assert.ok(validateBands({ eagle: 0.1, birdie: 0.3, par: 0.4, bogey: 0.15, double: 0.10 }));
});

test('md5 matches PostgreSQL md5()', () => {
  assert.equal(md5(''), 'd41d8cd98f00b204e9800998ecf8427e');
  assert.equal(md5('2026-12-01|geo-x|paris'), 'f164a926000ffe7d5b1f3267fd0f0a81');
});

test('exclusive best answer: recognisable window, not the most obscure answer', () => {
  const keys = Array.from({ length: 200 }, (_, i) => 'a' + String(i).padStart(3, '0'));
  const q = { id: 'w', answers: keys.map(k => ({ key: k, c: k, al: [] })) };
  const sh = Object.fromEntries(keys.map((k, i) => [k, (i + 1) / 20100]));
  // 200 answers, pool 150: only the 150 most popular are eligible (ranks 50–199); window 5–15% of the pool
  assert.deepEqual(bestWindow(200, DEFAULT_CONFIG.bestAnswer), [57, 72]);
  for (let d = 1; d <= 28; d++) {
    const des = designateRarest(q, sh, `2026-12-${String(d).padStart(2, '0')}`, null, DEFAULT_CONFIG.bestAnswer);
    const r = keys.indexOf(des);
    assert.ok(r >= 57 && r <= 72, `rank ${r}`);
  }
  assert.deepEqual(bestWindow(20, DEFAULT_CONFIG.bestAnswer), [1, 2]);                    // small list: whole list is the pool
  assert.equal(designateRarest(q, sh, '2026-12-01', null, { lo: 0, hi: 0, pool: 0 }), 'a000');   // old rule available
  assert.deepEqual(bestWindow(3, DEFAULT_CONFIG.bestAnswer), [0, 0]);
});

test('scoring table: exclusive rarest + rank bands, every par', () => {
  const table = { 3: { rarest: 1, birdie: 2, par: 3, bogey: 4, double: 5 }, 4: { rarest: 1, eagle: 2, birdie: 3, par: 4, bogey: 5, double: 6 }, 5: { rarest: 2, eagle: 3, birdie: 4, par: 5, bogey: 6, double: 7 } };
  for (const [par, row] of Object.entries(table)) for (const [tier, n] of Object.entries(row)) assert.equal(strokesForTier(Number(par), tier), n, `par ${par} ${tier}`);
  assert.equal(tierFor('eagle', false, 3), 'birdie');   // no eagle on a par 3
  assert.equal(tierFor('double', true, 4), 'rarest');
  assert.equal(resultFor(4, 1).label, 'Hole-in-one');
  assert.equal(resultFor(5, 2).label, 'Albatross');
  assert.equal(minStrokes(3), 1); assert.equal(minStrokes(5), 2);
});

function round(pars = [4, 3, 5, 4, 4, 3, 4, 5, 4], c = cfg) {
  return newRound({ date: '2026-12-01', number: 1, courseId: 'x', holes: pars.map((par, i) => ({ par, questionId: 'q' + i })), cfg: c });
}

test('first answers, timeouts (triple bogey) and pick-ups', () => {
  for (const par of [3, 4, 5]) {
    const r = round([par]); applyInitial(r, 0, ok('x', 'double', true), cfg);
    assert.equal(r.holes[0].strokes, minStrokes(par)); assert.equal(r.holes[0].best.tier, 'rarest');
    const t = round([par]); applyInitial(t, 0, TIMEOUT, cfg); assert.equal(t.holes[0].strokes, par + 3);
    const s = round([par]); applyInitial(s, 0, { status: 'skip' }, cfg); assert.equal(s.holes[0].strokes, par + 3);
    const d = round([par]); applyInitial(d, 0, ok('x', 'double'), cfg); assert.equal(d.holes[0].strokes, par + 2);
    const c = round([par]); applyInitial(c, 0, ok('x', 'eagle'), cfg); assert.ok(c.holes[0].strokes > minStrokes(par), 'non-rarest never reaches the minimum');
  }
});

test('mulligan: rarer improves; same, worse or a repeat +1; can reach the rarest', () => {
  const r = round([4]);
  applyInitial(r, 0, ok('paris', 'bogey'), cfg);              // bogey 5
  assert.equal(applyAttack(r, 0, ok('paris', 'bogey'), cfg).result, 'not-rarer');   // replay → +1, mulligan used
  assert.equal(r.attacksLeft, 2); assert.equal(r.holes[0].strokes, 6);
  assert.equal(applyAttack(r, 0, ok('rome', 'bogey'), cfg).result, 'not-rarer');
  assert.equal(r.holes[0].strokes, 7);
  assert.equal(applyAttack(r, 0, ok('vilnius', 'eagle'), cfg).result, 'improved'); // eagle 2
  assert.equal(r.holes[0].strokes, 2);
  const r2 = round([4]); applyInitial(r2, 0, ok('a', 'par'), cfg);
  assert.equal(applyAttack(r2, 0, ok('nicosia', 'bogey', true), cfg).result, 'improved'); // the rarest → 1
  assert.equal(r2.holes[0].strokes, 1);
  assert.equal(canAttack(r2, r2.holes[0]), false);            // minimum reached
  assert.throws(() => applyAttack(r2, 0, { status: 'incorrect' }, cfg));
});

test('mulligan timeout costs a stroke and uses the mulligan', () => {
  const r = round([4]); applyInitial(r, 0, ok('a', 'double'), cfg);
  assert.equal(applyAttackTimeout(r, 0, cfg).result, 'timeout');
  assert.equal(r.holes[0].strokes, 7); assert.equal(r.attacksUsed, 1);
});

test('mulligan when switched back on (1 per round): only on a hole at par or worse', () => {
  const d = { ...structuredClone(DEFAULT_CONFIG), attacksPerRound: 1 };
  const r = round([4, 4, 4], d);
  applyInitial(r, 0, ok('a', 'birdie'), d); assert.equal(r.holes[0].status, 'banked', 'under par: no mulligan');
  applyInitial(r, 1, ok('b', 'par'), d); assert.equal(canAttack(r, r.holes[1]), true);
  applyAttack(r, 1, ok('c', 'double'), d); bankHole(r, 1);
  applyInitial(r, 2, ok('d', 'double'), d); assert.equal(r.holes[2].status, 'banked', 'mulligan already used');
});

test('par 3: eagle-band answer cannot improve on a birdie (same score) → +1', () => {
  const r = round([3]);
  applyInitial(r, 0, ok('a', 'birdie'), cfg);                 // birdie 2
  assert.equal(applyAttack(r, 0, ok('b', 'eagle'), cfg).result, 'not-rarer');
  assert.equal(r.holes[0].strokes, 3);
});

test('mulligan unavailable after timeout / pick-up / at minimum / none left', () => {
  const r = round([3, 4, 4, 4]);
  applyInitial(r, 0, ok('a', 'par', true), cfg); assert.equal(r.holes[0].status, 'banked');
  applyInitial(r, 1, TIMEOUT, cfg); assert.equal(r.holes[1].status, 'done');
  assert.throws(() => applyAttack(r, 1, ok('b', 'eagle'), cfg));
  r.attacksLeft = 0; applyInitial(r, 2, ok('a', 'bogey'), cfg); assert.equal(r.holes[2].status, 'banked');
});

test('summary, expiry and leaderboard ordering', () => {
  const r = round([4, 4]);
  applyInitial(r, 0, { ...ok('a', 'birdie'), share: 0.02 }, cfg); bankHole(r, 0); advance(r);
  applyInitial(r, 1, { ...ok('b', 'bogey', true), share: 0.2 }, cfg); bankHole(r, 1); advance(r);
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
      const des = designateRarest(q, sh, date, q.rarest || null, cfg.bestAnswer);
      problems.push(...validateExclusive(q, sh, des, cfg.bands));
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
  for (let d = 1; d <= 4; d++) for (let i = 0; i < (d === 2 ? 40 : d === 4 ? 10 : 20); i++) qs.push({ id: `d${d}-${String(i).padStart(2, '0')}`, difficulty: d, category: ['a', 'b', 'c'][i % 3] });
  const dayKey = (n) => new Date(Date.UTC(2026, 10, 30) + n * 86400000).toISOString().slice(0, 10); // launch + n days
  const a = buildDailyCourse(qs, dayKey(4), cfg);
  assert.deepEqual(a, buildDailyCourse(qs, dayKey(4), cfg));
  assert.equal(a.number, 5);
  assert.equal(buildDailyCourse(qs, dayKey(0), cfg).number, 1);
  assert.deepEqual(a.holes.map(h => h.par), cfg.layout);
  assert.equal(a.holes.reduce((s, h) => s + h.par, 0), 36);
  a.holes.forEach((h, i) => assert.equal(Number(h.questionId[1]), cfg.holeDifficulty[i]));
  const count = (d) => cfg.holeDifficulty.filter(x => x === d).length;
  assert.deepEqual([1, 2, 3, 4].map(count), [2, 4, 2, 1]);   // two accessible, four moderate, two difficult, one exceptional
  for (let day = 0; day < 10; day++) {
    const ids = buildDailyCourse(qs, dayKey(day), cfg).holes.map(h => h.questionId);
    assert.equal(new Set(ids).size, 9, `no repeats within a round (day ${day})`);
  }
  assert.equal(dayIndex('2027-01-01', '2026-12-01'), 31);
});

test('real bank: daily rounds use at most one question per structure family', () => {
  for (let day = 0; day < 120; day++) {
    const key = new Date(Date.UTC(2026, 10, 30) + day * 86400000).toISOString().slice(0, 10);
    const qs = buildDailyCourse(QUESTIONS, key, DEFAULT_CONFIG).holes.map(h => QUESTIONS.find(q => q.id === h.questionId));
    const fam = qs.map(q => q.family || q.id.replace(/-[a-z]$/, ''));
    assert.equal(new Set(fam).size, 9, `${key}: ${fam.join(', ')}`);
    qs.forEach((q, i) => assert.equal(q.difficulty, DEFAULT_CONFIG.holeDifficulty[i]));
  }
});

test('balance simulation runs 10,000 rounds through the real engine', async () => {
  const { simulate } = await import('../tools/simulate.mjs');
  const r = simulate({ rounds: 10000, seed: 3, days: 60 });
  assert.equal(r.overall.rounds, 10000);
  assert.ok(r.overall.tenUnderOrBetter < 0.5, '-10 or better stays extraordinary');
  assert.ok(r.byType.Expert.average < r.byType.Strong.average && r.byType.Strong.average < r.byType.Novice.average, 'knowledge is rewarded');
  const h = r.overall.holes;
  assert.ok(h.hioOrAlbatross < h.eagle && h.eagle < h.birdie, 'hole-in-one rarer than eagle, eagle rarer than birdie');
  assert.ok(r.overall.roundsWithBirdieOrBetter > 50, 'birdies are regularly achievable');
});

test('mulligan off: every accepted answer banks straight away', () => {
  const d = structuredClone(DEFAULT_CONFIG);
  const r = round([4, 4], d);
  applyInitial(r, 0, ok('a', 'double'), d);
  assert.equal(canAttack(r, r.holes[0]), false);
  assert.equal(r.holes[0].status, 'banked');
});
