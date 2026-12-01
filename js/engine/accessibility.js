// Chainoodle question accessibility: the rules every published question must pass, and the
// recall-difficulty grade used by the daily mix. Shared by the browser (demo/practice
// selection), the audit tool, the tests and — mirrored in factory/accessibility.py — the
// Question Factory.
//
// Weight scale for Chainoodle-authored lists (data/chainoodle/*): an answer's weight is the
// estimated percentage of casual players who would come up with it unprompted within
// 30 seconds (1–100). Answers left at the tail weight (0.5) are valid but rarely thought of.
// "Core recall" = Σ min(w,95)/100 over the answers at least 1 in 20 players would think of
// (w ≥ 5): a conservative estimate of how many different valid answers a casual player
// comes up with in a round. Long tails of rare answers don't inflate it.

export const RULES = {
  maxWords: 9,            // readable in about two seconds
  maxChars: 48,
  minAnswers: 25,         // every rarity tier needs at least one answer (common = 5%)
  minRecognisable: 15,    // answers most players would recognise as right (weight ≥ 1)
  minCasual: 5,           // answers a casual player could recall in 30 s (weight ≥ 10)
  preferredCasual: 8,
  recognisableWeight: 1,
  casualWeight: 10,
  coreWeight: 5,          // answers counted in core recall
  // core recall (answers a casual player would name in 30 s) → grade
  easyRecall: 4.5,        // a full five-link chain is the usual outcome
  moderateRecall: 3.5,    // four or five answers for most players
  challengingRecall: 2.5, // below this a question is too hard to publish
};

export const GRADE = { 1: 'Easy', 2: 'Moderate', 3: 'Challenging' };

// Phrases that signal date limits, statistical thresholds or specialist framing.
const PROBLEMS = [
  [/\d/, 'contains a number or date'],
  [/\(|\)|\[|\]/, 'has a bracketed qualifier'],
  [/\b(before|after|since|until|between|up to|over|under|more than|fewer than|less than|at least|at most|including|excluding|except|not the)\b/i, 'has a date limit, threshold or exception'],
  [/\b(species|genus|genera|taxon|phylum|dynasty|incarnation|sovereign|member state|member country|UN member|founding|discovered|population|recurring|official|named|classic line-up|line-up|era|century|decade|metropolitan|administrative|province|territor(y|ies)|monarch|symbol|unit of|alphabet)\b/i, 'uses specialist or technical framing'],
  [/\b(and|or)\b.*\b(and|or)\b/i, 'has more than one condition'],
];

/** Text rules: short, plain, no dates, thresholds or specialist terms. */
export function textProblems(text) {
  const t = String(text || '').trim();
  const out = [];
  const words = t.split(/\s+/).filter(Boolean).length;
  if (words > RULES.maxWords) out.push(`too long (${words} words; max ${RULES.maxWords})`);
  if (t.length > RULES.maxChars) out.push(`too long (${t.length} characters; max ${RULES.maxChars})`);
  for (const [re, why] of PROBLEMS) if (re.test(t)) out.push(why);
  return out;
}

/** Recall profile of a Chainoodle-scaled answer list. */
export function recallProfile(answers) {
  const w = answers.map(a => a.w ?? 0.5);
  return {
    answers: w.length,
    recognisable: w.filter(x => x >= RULES.recognisableWeight).length,
    casual: w.filter(x => x >= RULES.casualWeight).length,
    expected: Math.round(w.filter(x => x >= RULES.coreWeight).reduce((s, x) => s + Math.min(x, 95) / 100, 0) * 100) / 100,
  };
}

/** 1 Easy · 2 Moderate · 3 Challenging · 0 too hard to publish. */
export function gradeFromRecall(expected) {
  if (expected >= RULES.easyRecall) return 1;
  if (expected >= RULES.moderateRecall) return 2;
  if (expected >= RULES.challengingRecall) return 3;
  return 0;
}

/** Every rule for a Chainoodle-scaled question. Returns {ok, grade, profile, problems}. */
export function checkQuestion(q) {
  const problems = textProblems(q.q);
  const p = recallProfile(q.answers);
  if (p.answers < RULES.minAnswers) problems.push(`only ${p.answers} answers (min ${RULES.minAnswers})`);
  if (p.recognisable < RULES.minRecognisable) problems.push(`only ${p.recognisable} readily recognisable answers (min ${RULES.minRecognisable})`);
  if (p.casual < RULES.minCasual) problems.push(`only ${p.casual} answers a casual player would recall (min ${RULES.minCasual})`);
  const grade = gradeFromRecall(p.expected);
  if (!grade) problems.push(`too hard: a casual player would recall about ${p.expected} answers in 30 s`);
  return { ok: problems.length === 0, grade, profile: p, problems };
}

/**
 * Expected accepted answers in a round (cap = maxAnswers) for a casual player who recalls
 * each core answer independently with probability min(w, 95)/100 (rarer answers ignored, so
 * this is a conservative floor). Exact, by dynamic programming. Estimates only, until real
 * players' rounds replace them.
 */
export function expectedAccepted(answers, cap = 5) {
  let dist = new Array(cap + 1).fill(0); dist[0] = 1;
  for (const a of answers) {
    if ((a.w ?? 0.5) < RULES.coreWeight) continue;
    const p = Math.min(a.w, 95) / 100;
    if (p <= 0) continue;
    const next = new Array(cap + 1).fill(0);
    for (let k = 0; k <= cap; k++) {
      if (!dist[k]) continue;
      next[k] += dist[k] * (1 - p);
      next[Math.min(cap, k + 1)] += dist[k] * p;
    }
    dist = next;
  }
  return { mean: dist.reduce((s, x, k) => s + x * k, 0), full: dist[cap] };
}

/** Daily mix, in round order: three Easy and two Moderate (Easy, Easy, Moderate, Easy, Moderate).
 *  One day in `challengeEvery` the last Moderate becomes a Challenging question. dayIndex 0 = 1 Dec 2026. */
export const BASE_MIX = Object.freeze([1, 1, 2, 1, 2]);
export function dailyMix(dayIndex, challengeEvery = 5, base = BASE_MIX) {
  const mix = [...base];
  if (challengeEvery > 0 && ((dayIndex % challengeEvery) + challengeEvery) % challengeEvery === challengeEvery - 1) mix[mix.length - 1] = 3;
  return mix;
}
