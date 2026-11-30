// Rareway balance simulator.
//
//   node tools/simulate.mjs [rounds=20000] [--seed=1] [--json]
//
// Plays simulated Daily Nine rounds through the REAL scoring engine, question
// bank, daily scheduler, rarest-answer designation and rarity bands, using a
// population of player types with plausible answer-selection behaviour.
//
// Player model (assumptions — replace with real player data when it exists):
//   • Recall: a player thinks of up to `recall` accepted answers. Each comes from
//     the answer popularity distribution sharpened by `focus` (share^focus):
//     focus > 1 → sticks to the obvious answers, < 1 → reaches further down the list.
//   • Choice: of the answers recalled, the player plays the one they BELIEVE is
//     rarest. Beliefs are noisy (true share × log-normal noise, σ = `noise`).
//   • Time: the chance of finding no accepted answer inside the shot clock
//     depends on question difficulty and skill (`blank`).
//   • Mulligan: taken on a hole at bogey or worse with probability `mulligan`,
//     with a fresh recall that excludes answers already played; blanks are
//     more likely on a second try (×1.5).
// Population mix is a guess at a launch audience; per-type results are printed
// so the balance can be judged for each kind of player as well.

import { QUESTIONS } from '../data/questions.js';
import { DEFAULT_CONFIG } from '../js/engine/config.js';
import { seedShares } from '../js/engine/bank.js';
import { buildDailyCourse, mulberry32 } from '../js/engine/daily.js';
import { designateRarest } from '../js/engine/rarest.js';
import { assignBands, newRound, applyInitial, applyAttack, applyAttackTimeout, canAttack, bankHole, advance, summarise, resultFor } from '../js/engine/scoring.js';

const args = process.argv.slice(2);
const N = Number(args.find(a => /^\d+$/.test(a)) || 20000);
const SEED = Number((args.find(a => a.startsWith('--seed=')) || '--seed=1').split('=')[1]);
const JSON_OUT = args.includes('--json');

export const PLAYERS = [
  { name: 'Novice',  mix: 0.25, focus: 1.35, recall: 1, noise: 1.0, blank: { 1: 0.06, 2: 0.15, 3: 0.35, 4: 0.60 }, mulligan: 0.5 },
  { name: 'Casual',  mix: 0.35, focus: 1.15, recall: 2, noise: 0.9, blank: { 1: 0.04, 2: 0.10, 3: 0.25, 4: 0.50 }, mulligan: 0.7 },
  { name: 'Regular', mix: 0.25, focus: 1.00, recall: 2, noise: 0.7, blank: { 1: 0.03, 2: 0.07, 3: 0.18, 4: 0.40 }, mulligan: 0.85 },
  { name: 'Strong',  mix: 0.12, focus: 0.85, recall: 3, noise: 0.6, blank: { 1: 0.02, 2: 0.05, 3: 0.12, 4: 0.30 }, mulligan: 0.95 },
  { name: 'Expert',  mix: 0.03, focus: 0.70, recall: 4, noise: 0.5, blank: { 1: 0.01, 2: 0.03, 3: 0.08, 4: 0.20 }, mulligan: 1.0 },
];

export function simulate({ rounds = N, seed = SEED, cfg = DEFAULT_CONFIG, players = PLAYERS, days = 120 } = {}) {
  const rng = mulberry32(seed);
  const gauss = () => { let u = 0; while (!u) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };
  const byId = new Map(QUESTIONS.map(q => [q.id, q]));
  const launch = Date.UTC(...cfg.launchDate.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0)));

  // Pre-compute each day's course with frozen shares, designation and bands.
  const courses = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(launch + d * 86400000).toISOString().slice(0, 10);
    const course = buildDailyCourse(QUESTIONS, date, cfg);
    courses.push({ date, holes: course.holes.map(h => {
      const q = byId.get(h.questionId), sh = seedShares(q);
      const des = designateRarest(q, sh, date, q.rarest || null, cfg.bestAnswer);
      const band = assignBands(q.answers.map(a => a.key), sh, des, cfg.bands, q.id);
      return { ...h, q, sh, des, band, keys: q.answers.map(a => a.key) };
    }) });
  }

  const pick = (h, p, exclude) => {
    // sample `recall` answers from share^focus, then play the believed-rarest
    const w = h.keys.map(k => (exclude.has(k) ? 0 : Math.pow(h.sh[k], p.focus)));
    const tot = w.reduce((s, x) => s + x, 0);
    let best = null, bestBelief = Infinity;
    for (let r = 0; r < p.recall; r++) {
      let x = rng() * tot, i = 0;
      while (i < w.length - 1 && x > w[i]) { x -= w[i]; i++; }
      const k = h.keys[i], belief = h.sh[k] * Math.exp(p.noise * gauss());
      if (belief < bestBelief) { best = k; bestBelief = belief; }
    }
    return best;
  };
  const outcome = (h, k) => ({ status: 'correct', key: k, canonical: k, share: h.sh[k], band: h.band[k], rarest: k === h.des, estimated: true });

  const cum = []; let acc = 0; for (const p of players) { acc += p.mix; cum.push(acc); }
  const results = [];
  for (let n = 0; n < rounds; n++) {
    const x = rng() * acc, pi = cum.findIndex(c => x <= c), p = players[pi < 0 ? players.length - 1 : pi];
    const c = courses[n % courses.length];
    const round = newRound({ date: c.date, number: 1, courseId: 'sim', holes: c.holes.map(h => ({ par: h.par, questionId: h.questionId })), cfg });
    const holeCodes = [];
    c.holes.forEach((h, i) => {
      const diff = h.q.difficulty;
      if (rng() < p.blank[diff]) applyInitial(round, i, { status: 'timeout' }, cfg);
      else applyInitial(round, i, outcome(h, pick(h, p, new Set())), cfg);
      const hole = round.holes[i];
      if (hole.status === 'answered' && canAttack(round, hole) && hole.strokes - hole.par >= 1 && rng() < p.mulligan) {
        if (rng() < Math.min(0.95, p.blank[diff] * 1.5)) applyAttackTimeout(round, i, cfg);
        else applyAttack(round, i, outcome(h, pick(h, p, new Set(hole.usedKeys))), cfg);
      }
      bankHole(round, i);
      holeCodes.push(hole.best?.tier === 'rarest' ? (hole.par === 5 ? 'albatross' : 'hio') : resultFor(hole.par, hole.strokes).code);
      advance(round);
    });
    const s = summarise(round);
    results.push({ type: p.name, toPar: s.toPar, codes: holeCodes, attacksUsed: s.attacksUsed, attacksImproved: s.attacksImproved });
  }
  return report(results, players);
}

function report(results, players) {
  const stats = (rs) => {
    const n = rs.length, sc = rs.map(r => r.toPar).sort((a, b) => a - b);
    const pct = (f) => (100 * rs.filter(f).length) / n;
    const holes = rs.flatMap(r => r.codes);
    const hp = (codes) => (100 * holes.filter(c => codes.includes(c)).length) / holes.length;
    const used = rs.reduce((s, r) => s + r.attacksUsed, 0), imp = rs.reduce((s, r) => s + r.attacksImproved, 0);
    return {
      rounds: n,
      average: sc.reduce((s, x) => s + x, 0) / n,
      median: n % 2 ? sc[(n - 1) / 2] : (sc[n / 2 - 1] + sc[n / 2]) / 2,
      p10: sc[Math.floor(n * 0.1)], p90: sc[Math.floor(n * 0.9)], best: sc[0],
      breakingPar: pct(r => r.toPar < 0),
      fiveUnderOrBetter: pct(r => r.toPar <= -5),
      tenUnderOrBetter: pct(r => r.toPar <= -10),
      roundsWithBirdieOrBetter: pct(r => r.codes.some(c => ['birdie', 'eagle', 'hio', 'albatross'].includes(c))),
      roundsWithEagle: pct(r => r.codes.includes('eagle')),
      roundsWithHioOrAlbatross: pct(r => r.codes.some(c => c === 'hio' || c === 'albatross')),
      holes: { hioOrAlbatross: hp(['hio', 'albatross']), eagle: hp(['eagle']), birdie: hp(['birdie']), par: hp(['par']), bogey: hp(['bogey']), double: hp(['double']), triplePlus: hp(['triple', 'quad']) },
      mulligansPerRound: used / n,
      mulliganSuccess: used ? (100 * imp) / used : null,
    };
  };
  return { overall: stats(results), byType: Object.fromEntries(players.map(p => [p.name, stats(results.filter(r => r.type === p.name))])) };
}

// Revision 5 initial balancing targets (testing targets, not predetermined outcomes).
// -5 and -10 have no numeric target in the brief: -10 should stay "extraordinary" (we flag above 0.5%).
export const TARGETS = { average: [0, 3], breakingPar: [40, 50], tenUnderOrBetter: [0, 0.5] };

// How much the result depends on the player model (the model is a guess until 100+ real rounds exist).
export function sensitivity(rounds = 12000) {
  const half = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v / 2]));
  const variants = {
    'Model as is': PLAYERS,
    'Time-outs halved': PLAYERS.map(p => ({ ...p, blank: half(p.blank) })),
    'Players avoid the obvious answers': PLAYERS.map(p => ({ ...p, focus: p.focus - 0.3 })),
    'Both of the above': PLAYERS.map(p => ({ ...p, focus: p.focus - 0.3, blank: half(p.blank) })),
    'Both, and recall one more answer': PLAYERS.map(p => ({ ...p, recall: p.recall + 1, focus: p.focus - 0.3, blank: half(p.blank) })),
  };
  return Object.fromEntries(Object.entries(variants).map(([k, players]) => [k, simulate({ rounds, players }).overall]));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const t0 = Date.now();
  const r = simulate();
  if (JSON_OUT) { console.log(JSON.stringify(r, null, 2)); process.exit(0); }
  const f = (x, d = 1) => (x == null ? '—' : x.toFixed(d));
  const o = r.overall;
  const sgn = (x) => (x > 0 ? '+' : '') + f(x, 2);
  console.log(`Rareway balance simulation · ${o.rounds.toLocaleString('en-GB')} rounds · seed ${SEED} · ${((Date.now() - t0) / 1000).toFixed(1)}s\n`);
  const chk = (k, v) => { if (!TARGETS[k]) return 'no numeric target'; const [lo, hi] = TARGETS[k]; return v >= lo && v <= hi ? 'on target' : `target ${lo}–${hi}`; };
  console.log(`Average score        ${sgn(o.average)}   (${chk('average', o.average)})`);
  console.log(`Median score         ${sgn(o.median)}    p10 ${sgn(o.p10)}  p90 ${sgn(o.p90)}  best ${sgn(o.best)}`);
  console.log(`Breaking par         ${f(o.breakingPar, 2)}%  (${chk('breakingPar', o.breakingPar)})`);
  console.log(`-5 or better         ${f(o.fiveUnderOrBetter, 2)}%  (${chk('fiveUnderOrBetter', o.fiveUnderOrBetter)})`);
  console.log(`-10 or better        ${f(o.tenUnderOrBetter, 3)}%  (${chk('tenUnderOrBetter', o.tenUnderOrBetter)})`);
  console.log(`Rounds with a birdie or better  ${f(o.roundsWithBirdieOrBetter)}%   with an eagle ${f(o.roundsWithEagle, 2)}%   with a hole-in-one/albatross ${f(o.roundsWithHioOrAlbatross, 2)}%`);
  console.log(`Per hole: HIO/alb ${f(o.holes.hioOrAlbatross, 2)}% · eagle ${f(o.holes.eagle, 2)}% · birdie ${f(o.holes.birdie)}% · par ${f(o.holes.par)}% · bogey ${f(o.holes.bogey)}% · double ${f(o.holes.double)}% · triple+ ${f(o.holes.triplePlus)}%`);
  console.log(`Mulligans: ${f(o.mulligansPerRound, 2)} per round, ${f(o.mulliganSuccess)}% successful\n`);
  console.log('Type       Rounds   Avg    Median  <Par%   ≤-5%   ≤-10%   Mull.succ%');
  if (args.includes('--sensitivity')) {
    console.log('\nSensitivity to the player model:');
    for (const [k, v] of Object.entries(sensitivity())) console.log(`  ${k.padEnd(36)} avg ${sgn(v.average)}  under par ${f(v.breakingPar)}%  ≤-5 ${f(v.fiveUnderOrBetter, 2)}%  ≤-10 ${f(v.tenUnderOrBetter, 3)}%`);
    console.log('');
  }
  for (const [name, s] of Object.entries(r.byType)) console.log(`${name.padEnd(9)} ${String(s.rounds).padStart(6)}  ${sgn(s.average).padStart(6)}  ${sgn(s.median).padStart(6)}  ${f(s.breakingPar).padStart(5)}  ${f(s.fiveUnderOrBetter, 2).padStart(5)}  ${f(s.tenUnderOrBetter, 3).padStart(6)}   ${f(s.mulliganSuccess).padStart(5)}`);
}
