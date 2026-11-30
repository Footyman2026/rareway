// Runs the game's own scoring engine over Question Factory candidates.
//   node tools/factory_validate.mjs build/factory/engine_input.json
// For each question: designate the exclusive best answer, allocate the rest by answer
// count (Revision 5) and check that exactly one canonical answer can make the minimum
// score on a par 3, 4 and 5, and that every scoring band has answers.
import { readFileSync } from 'node:fs';
import { DEFAULT_CONFIG } from '../js/engine/config.js';
import { answerKey } from '../js/engine/match.js';
import { seedShares } from '../js/engine/bank.js';
import { designateRarest, validateExclusive } from '../js/engine/rarest.js';
import { assignBands, rankRarest } from '../js/engine/scoring.js';

const input = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = {};
for (const raw of input) {
  const q = { id: raw.id, answers: raw.answers.map(a => ({ key: answerKey(a.c), c: a.c, w: a.w })) };
  const problems = [];
  const keys = new Set();
  for (const a of q.answers) { if (keys.has(a.key)) problems.push(`duplicate key ${a.key}`); keys.add(a.key); }
  if (!q.answers.length) { out[q.id] = { problems: ['no answers'] }; continue; }
  const sh = seedShares(q);
  const des = designateRarest(q, sh, 'factory', null, DEFAULT_CONFIG.bestAnswer);
  problems.push(...validateExclusive(q, sh, des, DEFAULT_CONFIG.bands));
  const bands = assignBands(q.answers.map(a => a.key), sh, des, DEFAULT_CONFIG.bands, q.id);
  const count = {};
  for (const a of q.answers) { const b = bands[a.key]; count[b] = (count[b] || 0) + 1; }
  if (q.answers.length < 2) problems.push('needs at least two answers');
  const allBands = ['eagle', 'birdie', 'par', 'bogey', 'double'].every(b => count[b] > 0);
  const ranked = rankRarest(q.answers.map(a => a.key), sh, q.id);
  out[q.id] = { problems, rarest: q.answers.find(a => a.key === des).c,
    best: { canonical: q.answers.find(a => a.key === des).c, rank_from_rarest: +(ranked.indexOf(des) / ranked.length).toFixed(4) },
    bands: { count, all_bands: allBands } };
}
console.log(JSON.stringify(out));
