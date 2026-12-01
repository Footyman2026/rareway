// Chainoodle audit of every existing question (231 hand-written Rareway questions and the 69
// Question Factory questions in the live database, 1 Dec 2026). Classified by how hard the
// question is for a casual player to answer five times in 30 seconds, not by how many
// answers are stored. Nothing is deleted: Rareway keeps its questions; this only decides
// which ones Chainoodle may schedule.
//
//   approved     playable in Chainoodle (grade 1 Easy · 2 Moderate · 3 Challenging)
//   superseded   accessible, but a new Chainoodle question covers the same ground better
//   quarantined  too hard, specialist, date-limited, ambiguous or too short a list
import { textProblems, RULES } from '../../js/engine/accessibility.js';

// Accessible legacy questions kept for Chainoodle, with plainer wording where needed.
export const APPROVED = {
  'lit-shakespeare': { grade: 3, text: 'Name a Shakespeare play', why: 'Familiar subject; most players know a few titles, few know five' },
  'sci-bones': { grade: 3, text: 'Name a bone in the human body', why: 'Skull, rib, femur come quickly; five is a stretch' },
  'fod-uk-cheese': { grade: 3, text: 'Name a British cheese', why: 'Cheddar and Stilton are easy; the rest reward knowledge' },
  'his-us-presidents': { grade: 3, text: 'Name a US president', why: 'Well known names, but recalling five takes thought' },
  'geo-landlocked': { grade: 3, text: 'Name a landlocked country', why: 'Simple idea, genuinely hard to list five quickly' },
  'ftv-pixar': { grade: 2, text: 'Name a Pixar film', why: 'Toy Story, Finding Nemo, Cars, Up — most players reach five' },
  'open-shed': { grade: 1, text: 'Name something you find in a garden shed', why: 'Everyday, lots of obvious answers' },
};

// Accessible, but replaced by a new Chainoodle question with a fuller, re-weighted list.
export const SUPERSEDED = {
  'open-animals': 'cn-animal', 'open-animals-s': 'cn-animal-s', 'open-animals-b': 'cn-animal-b', 'open-animals-c': 'cn-animal-c',
  'open-birds': 'cn-bird', 'open-sea': 'cn-sea-creature', 'open-dogbreeds': 'cn-dog-breed', 'open-flowers': 'cn-flower',
  'open-countries': 'cn-country', 'open-instruments': 'cn-instrument', 'open-colours': 'cn-colour', 'open-jobs': 'cn-job',
  'open-body': 'cn-body', 'open-kitchen': 'cn-kitchen', 'open-pantry': 'cn-kitchen', 'open-fruitveg': 'cn-fruit',
  'open-ukplaces': 'cn-uk-place', 'open-hobbies': 'cn-hobby', 'open-sports': 'cn-sport', 'open-transport': 'cn-transport',
  'open-clothing': 'cn-clothing', 'evd-clothing': 'cn-clothing', 'evd-vehicles': 'cn-transport', 'evd-furniture': 'cn-furniture',
  'fod-pasta': 'cn-pasta', 'sci-elements': 'cn-element', 'geo-us-states': 'cn-us-state', 'geo-asia': 'cn-asia',
  'geo-africa': 'cn-africa', 'geo-europe-capitals': 'cn-capital', 'geo-rivers-england': 'cn-river', 'ftv-bond-films': 'cn-bond-film',
   'wn-tree': 'cn-tree', 'wn-furniture': 'cn-furniture', 'wn-garment': 'cn-clothing',
  'wn-vehicle': 'cn-transport', 'wn-worker': 'cn-job', 'wn-hand-tool': 'cn-tool', 'wn-city': 'cn-capital', 'gn-towns-us': 'cn-us-city',
  'mus-strings': 'cn-instrument', 'mus-woodwind': 'cn-instrument', 'mus-brass': 'cn-instrument',
};

// Specific reasons where the wording alone doesn't tell the story.
const NOTES = {
  'open-cities': 'Open-ended ("any city in the world") and the 301-answer list is not complete enough to verify',
  'wn-writer': 'Good accessible idea, but the WordNet list is not weighted by familiarity — candidate for the next batch',
  'wn-food': 'Bracketed wording; WordNet food list mixes dishes and ingredients, not checked for coverage',
  'wn-dish': 'Dictionary list with unfamiliar dishes; not checked for everyday coverage',
  'wn-plant': 'Thousands of botanical names; casual players will type answers missing from the list',
  'wn-animal': 'Bracketed wording and mixed levels (“mammal”, “beagle”) make it confusing',
  'wn-disease': 'Medical subject — not a fun, casual topic',
  'wn-device': 'Previously pulled: poor everyday coverage',
  'ftv-ghibli': 'Specialist film knowledge',
  'geo-capital-b': 'Two-step reasoning (country → capital → first letter)',
  'geo-london-boroughs': 'Local knowledge and a number in the wording',
  'tec-nato-alphabet': 'Specialist code words',
  'sci-saturn-moons': 'Specialist astronomy',
};

const isLetterVariant = (t) => /beginning with the letter|starting with the letter/i.test(t);

/**
 * q: {id, text, n (answer count), source, active?, review?}. Returns the audit row.
 */
export function auditQuestion(q) {
  if (APPROVED[q.id]) {
    const a = APPROVED[q.id];
    return { id: q.id, decision: 'approved', grade: a.grade, text: q.text, chainText: a.text, n: q.n, reasons: a.why, textProblems: textProblems(a.text) };
  }
  if (SUPERSEDED[q.id]) return { id: q.id, decision: 'superseded', grade: null, text: q.text, n: q.n, reasons: `Covered by ${SUPERSEDED[q.id]} (fuller list, recall-weighted)`, textProblems: textProblems(q.text) };
  const reasons = [];
  const tp = textProblems(q.text);
  if (NOTES[q.id]) reasons.push(NOTES[q.id]);
  if (tp.length) reasons.push(`Wording: ${tp.join('; ')}`);
  if (isLetterVariant(q.text)) reasons.push('Letter variant with a thin answer list (most valid answers would be rejected)');
  if (q.n < RULES.minAnswers) reasons.push(`Only ${q.n} accepted answers — too few for a five-answer chain`);
  if (q.factory && !reasons.length) reasons.push('Dataset list weighted by prominence, not by what players recall; coverage of everyday answers not verified');
  if (!reasons.length) reasons.push('Specialist or niche knowledge for a casual 30-second round');
  return { id: q.id, decision: 'quarantined', grade: null, text: q.text, n: q.n, reasons: reasons.join(' · '), textProblems: tp };
}
