// Audit the question bank: structure, duplicates, alias collisions and balance.
// Run: node tools/audit_questions.mjs [--json]
import { QUESTIONS } from '../data/questions.js';
import { DEFAULT_CONFIG } from '../js/engine/config.js';
import { normalise } from '../js/engine/match.js';
import { seedShares } from '../js/engine/bank.js';
import { tierFor, strokesForTier, assignBands } from '../js/engine/scoring.js';
import { designateRarest, validateExclusive } from '../js/engine/rarest.js';

const cfg = DEFAULT_CONFIG;
const errors = [];
const notes = [];
const ids = new Set();
const rows = [];

for (const q of QUESTIONS) {
  if (ids.has(q.id)) errors.push(`duplicate id ${q.id}`);
  ids.add(q.id);
  if (![1, 2, 3, 4].includes(q.difficulty)) errors.push(`${q.id}: bad difficulty`);
  if (q.answers.length < 3) errors.push(`${q.id}: fewer than 3 answers`);

  const keys = new Set();
  const variantOwner = new Map();
  for (const a of q.answers) {
    if (keys.has(a.key)) errors.push(`${q.id}: duplicate answer key ${a.key}`);
    keys.add(a.key);
    if (!(a.w > 0)) errors.push(`${q.id}: ${a.c} has no weight`);
    for (const v of [a.c, ...a.al]) {
      const n = normalise(v);
      const owner = variantOwner.get(n);
      if (owner && owner !== a.key) notes.push(`${q.id}: "${v}" shared by ${owner} & ${a.key} (players will be asked to be specific)`);
      variantOwner.set(n, a.key);
    }
  }
  for (const r of q.reject) if (variantOwner.has(normalise(r))) errors.push(`${q.id}: reject "${r}" is also a valid answer`);

  const shares = seedShares(q);
  const des = designateRarest(q, shares, '2026-12-01', q.rarest || null, cfg.bestAnswer);
  errors.push(...validateExclusive(q, shares, des, cfg.bands));      // exactly one minimum-score answer
  const par = 4;
  const band = assignBands(q.answers.map(a => a.key), shares, des, cfg.bands, q.id);
  const tiers = q.answers.map(a => tierFor(band[a.key], a.key === des, par));
  const expected = q.answers.reduce((s, a, i) => s + shares[a.key] * (strokesForTier(par, tiers[i]) - par), 0);
  const tierCounts = {};
  for (const t of tiers) tierCounts[t] = (tierCounts[t] || 0) + 1;
  const ORDER = ['eagle', 'birdie', 'par', 'bogey', 'double'];
  const best = tiers.filter(t => t !== 'rarest').sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y))[0];
  if (q.active !== false && ['bogey', 'double'].includes(best)) errors.push(`${q.id}: active but no answer below bogey (no rarity spread)`);
  rows.push({ id: q.id, active: q.active !== false, d: q.difficulty, cat: q.category, n: q.answers.length, expected: +expected.toFixed(2), best, tiers: tierCounts });
}

const el = QUESTIONS.find(q => q.id === 'sci-elements');
if (el && el.answers.length !== 118) errors.push(`sci-elements has ${el.answers.length} answers, expected 118`);

const byD = {}; const byCat = {};
for (const r of rows.filter(r => r.active)) { byD[r.d] = (byD[r.d] || 0) + 1; byCat[r.cat] = (byCat[r.cat] || 0) + 1; }
const need = {}; for (const d of cfg.holeDifficulty) need[d] = (need[d] || 0) + 1;

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ total: rows.length, byDifficulty: byD, byCategory: byCat, errors, notes, rows }, null, 2));
} else {
  console.log(`Questions: ${rows.length} (${rows.filter(r => r.active).length} active)`);
  for (const d of [1, 2, 3, 4]) console.log(`  difficulty ${d}: ${byD[d] || 0} (uses ${need[d]}/day → ${Math.floor((byD[d] || 0) / need[d])}-day cycle)`);
  console.log('By category:', byCat);
  console.log('\nBalance on a par 4 (expected rel. score if players answered in proportion to estimated popularity; best = rarest tier reachable):');
  for (const d of [1, 2, 3, 4]) {
    const rs = rows.filter(r => r.d === d && r.active);
    const avg = rs.reduce((s, r) => s + r.expected, 0) / rs.length;
    console.log(`  difficulty ${d}: mean expected ${avg.toFixed(2)}; best-tier spread`, rs.reduce((m, r) => (m[r.best] = (m[r.best] || 0) + 1, m), {}));
  }
  if (notes.length) console.log(`\nNotes (${notes.length}):\n  ` + notes.join('\n  '));
  console.log(errors.length ? `\nERRORS (${errors.length}):\n  ` + errors.join('\n  ') : '\nNo structural errors.');
  process.exitCode = errors.length ? 1 : 0;
}
