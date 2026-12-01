// The Chainoodle question bank: 100 accessible questions written for a 30-second, five-answer game.
// Each question's difficulty is graded from the recall profile of its answers (js/engine/accessibility.js),
// not from how many answers are stored.
import { QUESTIONS } from '../questions.js';
import { merge } from './format.js';
import { checkQuestion, RULES } from '../../js/engine/accessibility.js';
import { normalise } from '../../js/engine/match.js';
import { food } from './food.js';
import { nature } from './nature.js';
import { home, fliesAnswers } from './home.js';
import { places } from './places.js';
import { screen } from './screen.js';
import { games } from './games.js';

const byId = new Map(QUESTIONS.map(q => [q.id, q]));

// Typed answers that genuinely mean two different things: the game asks the player to be
// more specific ("Trousers or Underwear?") instead of guessing.
export const INTENDED_AMBIGUITY = { 'cn-clothing': ['Pants'], 'cn-africa': ['Congo'] };

/** Where two different answers share an alias, keep it only on the more popular one. */
function resolveAliases(q) {
  const allow = new Set((INTENDED_AMBIGUITY[q.id] || []).map(normalise));
  const owner = new Map();
  for (const a of [...q.answers].sort((x, y) => y.w - x.w)) {
    for (const v of [a.c, ...a.al]) { const n = normalise(v); if (n && !owner.has(n)) owner.set(n, a.key); }
  }
  for (const a of q.answers) a.al = a.al.filter(x => { const n = normalise(x); return allow.has(n) || owner.get(n) === a.key; });
}
const base = (id) => { const q = byId.get(id); if (!q) throw new Error(`Base question ${id} not found`); return q; };

function build() {
  const all = [...food(base), ...nature(base), ...home(base), ...places(base), ...screen(base), ...games(base)];
  const flies = all.find(q => q.id === 'cn-flies');
  flies.answers = merge(fliesAnswers(base));
  for (const q of all) {
    resolveAliases(q);
    // Mythical candidates come from the answers players would recognise, never the obscure tail.
    q.mythicalPool = Math.min(150, Math.max(20, q.answers.filter(a => a.w >= RULES.recognisableWeight).length));
    const c = checkQuestion(q);
    q.difficulty = c.grade || 3;
    q.recall = c.profile;
    q.accessibility = c;
  }
  return all;
}

export const CHAINOODLE_QUESTIONS = build();
