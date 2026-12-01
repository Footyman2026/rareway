// Administration dashboard (Revision 5). Demo mode edits this device's config and
// question bank; online it drives the rw_admin_* RPCs (admin rights checked on the server).
import { esc, $, $$, toast, DIFFICULTY } from './dom.js';
import { store } from '../game/store.js';
import { saveConfig, resetConfig, validateBands, DEFAULT_CONFIG, BAND_PRESETS } from '../engine/config.js';
import { seedShares } from '../engine/bank.js';
import { bandCounts, resultFor } from '../engine/scoring.js';
import { designateRarest, validateExclusive } from '../engine/rarest.js';
import { rarestPins, difficultyOverrides } from '../services/local-service.js';

const BAND_KEYS = ['eagle', 'birdie', 'par', 'bogey', 'double'];
const BAND_NAMES = { rarest: 'Hole-in-one / albatross', eagle: 'Eagle', birdie: 'Birdie', par: 'Par', bogey: 'Bogey', double: 'Double bogey' };
const ANIM = [['practice', 'Practice swing'], ['triple', 'Triple bogey'], ['double', 'Double bogey'], ['bogey', 'Bogey'], ['par', 'Par'], ['birdie', 'Birdie'], ['eagle', 'Eagle'], ['hio', 'Hole-in-one / albatross']];
const METHODS = { blended: 'Blended — familiarity estimates + real player submissions', estimate: 'Estimates only — curated familiarity data', 'player-led': 'Player-led — submissions dominate once a few dozen rounds exist' };
const pct = (x) => +(x * 100).toFixed(2);
const todayLondon = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const addDays = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

// ───────────── Config form (shared by demo and online) ─────────────
// Engine-shaped config ⇄ server scoring_config columns
export const toServer = (c) => ({
  b_eagle: c.bands.eagle, b_birdie: c.bands.birdie, b_par: c.bands.par, b_bogey: c.bands.bogey, b_double: c.bands.double,
  best_lo: c.bestAnswer.lo, best_hi: c.bestAnswer.hi, best_pool: c.bestAnswer.pool, rarity_method: c.rarityMethod, animation: c.animation,
  shot_clock_seconds: c.shotClock, timeout_rel: c.timeoutRel, attack_same_penalty: c.attackSameOrWorsePenalty,
  mulligan_timeout_penalty: c.mulliganTimeoutPenalty, mulligan_min_rel: c.mulliganMinRel, attacks_per_round: c.attacksPerRound, smoothing_prior: c.smoothingPrior,
});
export const fromServer = (s) => ({
  bands: { eagle: +s.b_eagle, birdie: +s.b_birdie, par: +s.b_par, bogey: +s.b_bogey, double: +s.b_double },
  bestAnswer: { lo: +s.best_lo, hi: +s.best_hi, pool: +(s.best_pool ?? 150) }, rarityMethod: s.rarity_method, animation: { ...DEFAULT_CONFIG.animation, ...(s.animation || {}) },
  shotClock: s.shot_clock_seconds, timeoutRel: s.timeout_rel, attackSameOrWorsePenalty: s.attack_same_penalty, mulliganTimeoutPenalty: s.mulligan_timeout_penalty,
  mulliganMinRel: s.mulligan_min_rel, attacksPerRound: s.attacks_per_round, smoothingPrior: s.smoothing_prior,
});

function configForm(c) {
  const num = (id, label, value, attrs = '', hint = '') => `<div class="form-row"><label for="${id}">${label}${hint ? `<small>${hint}</small>` : ''}</label><input class="num" id="${id}" type="number" ${attrs} value="${value}"></div>`;
  return `
  <form class="panel" id="cfgForm">
    <h3 style="margin-top:0">Scoring allocation</h3>
    <p class="muted" style="font-size:13px;margin-top:0">The exclusive best answer is reserved first. The remaining unique accepted answers are ranked rarest → most common and allocated <b>by answer count</b>, in this order. Aliases inherit their canonical answer. On a par 3 the eagle allocation scores a birdie.</p>
    <div class="row-actions" style="justify-content:flex-start;margin-bottom:8px">${Object.entries(BAND_PRESETS).map(([id, p]) => `<button class="btn btn-quiet preset" type="button" data-p="${id}">${esc(p.label)}</button>`).join('')}</div>
    ${BAND_KEYS.map(k => `<div class="form-row"><label for="b-${k}">${BAND_NAMES[k]}<small>Official ${pct(DEFAULT_CONFIG.bands[k])}%</small></label><span><input class="num band" id="b-${k}" type="number" step="0.5" min="0" max="100" value="${pct(c.bands[k] ?? 0)}"> %</span></div>`).join('')}
    <p class="hint" id="bandPreview"></p>
    <h3>Exclusive best answer</h3>
    <p class="muted" style="font-size:13px;margin-top:0">Only the most popular answers in the pool are eligible, so big data lists never offer an obscure tail entry. Within the pool, ranked rarest first, the answer is chosen between these two points (0% = the rarest in the pool). A pinned answer always wins.</p>
    ${num('best-pool', 'Recognisable pool (most popular answers)', c.bestAnswer.pool ?? 150, 'min="0" max="10000"', '0 = every answer')}
    ${num('best-lo', 'Window starts at (% from the rarest)', pct(c.bestAnswer.lo), 'step="0.5" min="0" max="100"')}
    ${num('best-hi', 'Window ends at (% from the rarest)', pct(c.bestAnswer.hi), 'step="0.5" min="0" max="100"')}
    <h3>Rarity ranking</h3>
    <div class="form-row"><label for="r-method">Methodology</label><select id="r-method">${Object.entries(METHODS).map(([k, v]) => `<option value="${k}" ${c.rarityMethod === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
    ${num('r-prior', 'Weight of the estimate (virtual plays)', c.smoothingPrior, 'min="0"', 'Blended method only')}
    <h3>Timer</h3>
    ${num('t-clock', 'Question timer (seconds)', c.shotClock, 'min="5" max="120"')}
    ${num('t-tout', 'Out of time / skip (strokes over par)', c.timeoutRel, 'min="1" max="6"', 'Triple bogey = 3')}
    ${num('t-atk', 'Mulligans per round (0 = off, the current design)', c.attacksPerRound, 'min="0" max="9"')}
    ${num('t-mpen', 'Mulligan not rarer / repeated / out of time (+ strokes)', c.attackSameOrWorsePenalty, 'min="0" max="3"')}
    ${num('t-mrel', 'Mulligan allowed from (strokes vs par, 0 = par or worse)', c.mulliganMinRel, 'min="-3" max="3"')}
    <h3>Animation length (seconds)</h3>
    ${ANIM.map(([k, l]) => num(`a-${k}`, l, c.animation[k], 'step="0.05" min="0.1" max="6"', `Default ${DEFAULT_CONFIG.animation[k]}`)).join('')}
    <div class="row-actions"><button class="btn btn-quiet" type="button" id="cfgReset">Restore defaults</button><button class="btn btn-primary" type="submit">Save</button></div>
    <div class="hint" id="cfgHint"></div>
  </form>`;
}

function readForm(root, base) {
  const v = (id) => Number($(`#${id}`, root).value);
  const bands = Object.fromEntries(BAND_KEYS.map(k => [k, v(`b-${k}`) / 100]));
  const c = {
    ...base, bands, bestAnswer: { lo: v('best-lo') / 100, hi: v('best-hi') / 100, pool: v('best-pool') }, rarityMethod: $('#r-method', root).value, smoothingPrior: v('r-prior'),
    shotClock: v('t-clock'), timeoutRel: v('t-tout'), skipRel: v('t-tout'), attacksPerRound: v('t-atk'),
    attackSameOrWorsePenalty: v('t-mpen'), mulliganTimeoutPenalty: v('t-mpen'), mulliganMinRel: v('t-mrel'),
    animation: Object.fromEntries(ANIM.map(([k]) => [k, v(`a-${k}`)])),
  };
  const err = validateBands(bands) || (c.bestAnswer.lo > c.bestAnswer.hi ? 'The best-answer window must start before it ends' : null)
    || (Object.values(c.animation).some(x => !(x > 0)) ? 'Animation lengths must be positive' : null);
  return { c, err };
}

function wireForm(root, base, { onSave, onReset }) {
  const show = () => {
    const { c, err } = readForm(root, base);
    const hint = $('#bandPreview', root);
    if (err) { hint.textContent = err; hint.className = 'hint warn'; return; }
    const n = bandCounts(1000, c.bands);
    hint.className = 'hint';
    hint.textContent = `Preview for 1,001 accepted answers: 1 hole-in-one · ${n.eagle} eagle · ${n.birdie} birdie · ${n.par} par · ${n.bogey} bogey · ${n.double} double bogey (par 3: ${n.eagle + n.birdie} birdie)`;
  };
  $$('input, select', $('#cfgForm', root)).forEach(i => i.addEventListener('input', show));
  show();
  $$('.preset', root).forEach(b => b.addEventListener('click', () => {
    const pb = BAND_PRESETS[b.dataset.p].bands; for (const k of BAND_KEYS) $(`#b-${k}`, root).value = pct(pb[k]); show();
    $('#cfgHint', root).textContent = 'Preset loaded — Save to apply'; $('#cfgHint', root).className = 'hint';
  }));
  $('#cfgForm', root).addEventListener('submit', async (e) => {
    e.preventDefault();
    const { c, err } = readForm(root, base);
    if (err) { $('#cfgHint', root).textContent = err; $('#cfgHint', root).className = 'hint warn'; return; }
    try { await onSave(c); toast('Scoring configuration saved — applies to days not yet opened'); }
    catch (ex) { $('#cfgHint', root).textContent = ex.message; $('#cfgHint', root).className = 'hint warn'; }
  });
  $('#cfgReset', root).addEventListener('click', onReset);
}

// ───────────── Preview ─────────────
function previewHtml(p) {
  const order = ['rarest', ...BAND_KEYS];
  return `<div class="panel" style="margin-top:8px">
    <b>${esc(p.question.text)}</b> <span class="muted">· ${esc(p.question.category)} · ${DIFFICULTY[p.question.difficulty]} · ${p.answers} accepted answers${p.estimated ? ' · popularity estimated' : ''}</span>
    <p style="margin:6px 0">Exclusive best answer: <b>${esc(p.best?.canonical || '—')}</b>${p.best ? ` <span class="muted">(popularity rank ${Math.round((1 - p.best.rankFromRarest) * p.answers)} of ${p.answers})</span>` : ''}</p>
    <table class="admin"><thead><tr><th>Allocation</th><th>Answers</th><th>Most common examples</th></tr></thead><tbody>
      ${order.map(b => `<tr><td>${BAND_NAMES[b]}</td><td>${p.counts?.[b] || 0}</td><td>${esc((p.examples?.[b] || []).join(', '))}</td></tr>`).join('')}</tbody></table>
    <p class="muted" style="font-size:13px;margin:6px 0 0">Answers at the minimum score — par 3: ${p.atMinimum?.[3] ?? '?'} · par 4: ${p.atMinimum?.[4] ?? '?'} · par 5: ${p.atMinimum?.[5] ?? '?'} (must be exactly 1). Par 4 strokes: ${Object.entries(p.perPar?.[4] || {}).map(([s, n]) => `${s} → ${n}`).join(' · ')}</p>
  </div>`;
}

// ───────────── Analytics ─────────────
function analyticsHtml(a, { local = false } = {}) {
  const f = (x, s = '') => (x == null ? '—' : `${x}${s}`);
  const res = a.results || {};
  const order = [['hio', 'Hole-in-one'], ['albatross', 'Albatross'], ['eagle', 'Eagle'], ['birdie', 'Birdie'], ['par', 'Par'], ['bogey', 'Bogey'], ['double', 'Double bogey'], ['triple+', 'Triple bogey+']];
  const holes = a.holesPlayed || 0;
  const sg = (x) => (x == null ? '—' : (x > 0 ? '+' : '') + x);
  return `<div class="panel">
    <p class="${a.genuineRounds >= 100 ? 'ok' : 'warn'}" style="margin-top:0"><b>${a.genuineRounds} genuine round${a.genuineRounds === 1 ? '' : 's'}</b>${a.genuineRounds >= 100 ? ' — enough to consider scoring adjustments.' : ` — collect at least 100 before making major scoring adjustments (${100 - a.genuineRounds} to go).`}${local ? ' Demo mode: this device only.' : ''}</p>
    <div class="stats-grid">
      <div class="stat"><b>${sg(a.averageScore)}</b><span>Average score</span></div>
      <div class="stat"><b>${sg(a.medianScore)}</b><span>Median score</span></div>
      <div class="stat"><b>${sg(a.firstTimeAverage)}</b><span>First-time players (${a.firstTimeRounds ?? 0})</span></div>
      <div class="stat"><b>${f(a.breakingParPct, '%')}</b><span>Breaking par (target 40–50%)</span></div>
      <div class="stat"><b>${f(a.fiveUnderPct, '%')}</b><span>−5 or better</span></div>
      <div class="stat"><b>${f(a.tenUnderPct, '%')}</b><span>−10 or better</span></div>
      <div class="stat"><b>${f(a.hioAlbatrossPct, '%')}</b><span>Holes-in-one / albatrosses (per hole)</span></div>
      <div class="stat"><b>${f(a.timeoutRatePct, '%')}</b><span>Question timeouts</span></div>
      <div class="stat"><b>${f(a.unrecognisedRatePct, '%')}</b><span>Unrecognised answers</span></div>
      <div class="stat"><b>${f(a.completionRatePct, '%')}</b><span>Round completion</span></div>
      <div class="stat"><b>${f(a.nextDayRetentionPct, '%')}</b><span>Next-day retention</span></div>
      <div class="stat"><b>${f(a.sevenDayRetentionPct, '%')}</b><span>Seven-day retention</span></div>
      <div class="stat"><b>${a.satisfaction?.average ?? '—'}</b><span>Satisfaction /5 (${a.satisfaction?.ratings ?? 0} ratings)</span></div>
    </div>
    <h4>Actual frequency of each result (${holes} holes)</h4>
    <table class="admin"><tbody>${order.map(([k, l]) => `<tr><td>${l}</td><td>${res[k] || 0}</td><td>${holes ? ((100 * (res[k] || 0)) / holes).toFixed(1) : '—'}%</td></tr>`).join('')}</tbody></table>
    <p class="muted" style="font-size:12px">Player results, not answer allocations: 10% of answers being eagles does not mean 10% of holes are eagles. Rarity figures labelled “estimated” are familiarity estimates, never player statistics.</p>
  </div>`;
}

/** Device-only analytics for demo mode, from the local round history. */
function localAnalytics() {
  const hist = store.get('rareway:history', []).filter(r => r.official);
  const fb = store.get('rareway:feedback', {});
  const sc = hist.map(r => r.toPar).sort((a, b) => a - b);
  const n = sc.length;
  const holes = hist.flatMap(r => r.holes || []);
  const results = {};
  for (const h of holes) { const code = h.rarest && h.par === 5 ? 'albatross' : resultFor(h.par, h.strokes).code; const k = ['triple', 'quad'].includes(code) ? 'triple+' : code; results[k] = (results[k] || 0) + 1; }
  const p = (f) => (n ? +((100 * hist.filter(f).length) / n).toFixed(1) : null);
  const ratings = Object.values(fb);
  const swings = holes.reduce((s, h) => s + (h.practice || 0), 0);
  return {
    genuineRounds: n, averageScore: n ? +(sc.reduce((s, x) => s + x, 0) / n).toFixed(2) : null,
    medianScore: n ? (n % 2 ? sc[(n - 1) / 2] : (sc[n / 2 - 1] + sc[n / 2]) / 2) : null,
    firstTimeAverage: n ? hist[0].toPar : null, firstTimeRounds: n ? 1 : 0,
    breakingParPct: p(r => r.toPar < 0), fiveUnderPct: p(r => r.toPar <= -5), tenUnderPct: p(r => r.toPar <= -10),
    results, holesPlayed: holes.length,
    hioAlbatrossPct: holes.length ? +((100 * ((results.hio || 0) + (results.albatross || 0))) / holes.length).toFixed(2) : null,
    timeoutRatePct: holes.length ? +((100 * holes.filter(h => h.timeout).length) / holes.length).toFixed(1) : null,
    unrecognisedRatePct: holes.length ? +((100 * swings) / (swings + holes.filter(h => !h.timeout && !h.skip).length || 1)).toFixed(1) : null,
    completionRatePct: null, nextDayRetentionPct: null, sevenDayRetentionPct: null,
    satisfaction: { ratings: ratings.length, average: ratings.length ? +(ratings.reduce((s, x) => s + x, 0) / ratings.length).toFixed(2) : null },
  };
}

// ───────────── Demo-mode dashboard ─────────────
export async function adminView(root, ctx) {
  if (ctx.service.mode !== 'demo') return onlineAdmin(root, ctx);
  const { cfg, onConfig, service } = ctx;
  const { QUESTIONS } = await import('../../data/questions.js');
  const disputes = store.get('rareway:disputes', []);
  const today = todayLondon();
  const pins = rarestPins.get();
  const rows = QUESTIONS.map(q => {
    const sh = seedShares(q);
    const des = designateRarest(q, sh, today, pins[q.id] || q.rarest || null, cfg.bestAnswer);
    const problems = validateExclusive(q, sh, des, cfg.bands);
    return { q, n: q.answers.length, desName: q.answers.find(a => a.key === des)?.c, pinned: !!pins[q.id], ok: problems.length === 0, problems };
  });
  const invalid = rows.filter(r => !r.ok);
  root.innerHTML = `
    <div class="kicker">Administration · demo mode</div>
    <h1 class="section-title" style="margin-top:0">Admin dashboard</h1>
    <p class="notice">Demo mode: changes are stored on this device only. Online, the same controls drive the server, where scores are frozen into each day’s snapshot when it opens — changes never affect a day already in play or completed rounds.</p>
    <div class="panel" style="margin-top:12px"><b>${invalid.length ? `⚠ ${invalid.length} question(s) fail validation` : `✓ Validation passed: every one of the ${rows.length} questions has exactly one canonical answer that can make the minimum score`}</b>${invalid.length ? `<ul>${invalid.flatMap(r => r.problems).map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div>
    <h2 class="section-title">Testing and analytics</h2>
    ${analyticsHtml(localAnalytics(), { local: true })}
    <h2 class="section-title">Scoring configuration</h2>
    ${configForm(cfg)}
    <h2 class="section-title">Reported answers (${disputes.length})</h2>
    ${disputes.length ? `<table class="admin"><thead><tr><th>When</th><th>Question</th><th>Answer given</th><th>Hole</th></tr></thead><tbody>${disputes.map(d => `<tr><td>${new Date(d.at).toLocaleString('en-GB')}</td><td>${esc(QUESTIONS.find(q => q.id === d.questionId)?.q || d.questionId)}</td><td><b>${esc(d.input)}</b></td><td>${d.hole}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No reports yet.</p>'}
    <h2 class="section-title">Question bank (${QUESTIONS.length}; ${QUESTIONS.filter(q => q.active !== false).length} active)</h2>
    <p class="muted" style="font-size:13px">“Best answer today” = the one answer that can make the minimum score today (rotates daily unless pinned — admin eyes only). Preview shows the full scoring distribution under the settings above before publication.</p>
    <div style="overflow-x:auto"><table class="admin"><thead><tr><th>ID</th><th>Question</th><th>Cat.</th><th>Difficulty</th><th>Answers</th><th>Best answer today</th><th>Valid</th><th></th></tr></thead>
    <tbody>${rows.map(r => `<tr><td><code>${r.q.id}</code></td><td>${esc(r.q.q)}${r.q.active === false ? ' <span class="warn">inactive</span>' : ''}</td><td>${esc(r.q.category)}</td>
      <td><select class="diff" data-q="${r.q.id}">${[1, 2, 3, 4].map(d => `<option value="${d}" ${r.q.difficulty === d ? 'selected' : ''}>${DIFFICULTY[d]}</option>`).join('')}</select></td><td>${r.n}</td>
      <td><span>${esc(r.desName || '')}</span>${r.pinned ? ' <span class="rarest-tag">pinned</span>' : ''}<br><input class="pin" data-q="${r.q.id}" list="dl-${r.q.id}" placeholder="Pin an answer…" style="width:150px;font-size:12px;padding:3px 6px;border:1px solid var(--line);border-radius:6px"><datalist id="dl-${r.q.id}">${r.q.answers.slice(0, 400).map(a => `<option value="${esc(a.c)}">`).join('')}</datalist>${r.pinned ? ` <button class="link-btn unpin" data-q="${r.q.id}">unpin</button>` : ''}</td>
      <td>${r.ok ? '<span class="ok">✓</span>' : '<span class="warn">✗</span>'}</td><td><button class="link-btn pv" data-q="${r.q.id}">Preview</button></td></tr>
      <tr class="pv-row" data-for="${r.q.id}" hidden><td colspan="8"></td></tr>`).join('')}</tbody></table></div>
    <div class="row-actions" style="margin-top:14px"><button class="btn btn-ghost" id="exportBank">Export question bank (JSON)</button></div>`;

  wireForm(root, cfg, {
    onSave: async (c) => { saveConfig(c); onConfig?.(c); },
    onReset: () => { resetConfig(); onConfig?.(null); toast('Defaults restored'); },
  });
  $$('.pv', root).forEach(b => b.addEventListener('click', () => {
    const row = $(`.pv-row[data-for="${b.dataset.q}"]`, root);
    if (!row.hidden) { row.hidden = true; return; }
    const { c, err } = readForm(root, cfg);
    row.firstElementChild.innerHTML = previewHtml(service.preview(b.dataset.q, err ? cfg : c, addDays(today, 1)));
    row.hidden = false;
  }));
  $$('select.diff', root).forEach(s => s.addEventListener('change', () => {
    const q = QUESTIONS.find(x => x.id === s.dataset.q);
    difficultyOverrides.set(q.id, Number(s.value)); q.difficulty = Number(s.value);
    toast(`${q.id}: ${DIFFICULTY[q.difficulty]} — applies to courses not yet started`);
  }));
  $('#exportBank', root).addEventListener('click', () => downloadJson('rareway-questions.json', QUESTIONS));
  $$('input.pin', root).forEach(inp => inp.addEventListener('change', () => {
    const q = QUESTIONS.find(x => x.id === inp.dataset.q), a = q.answers.find(x => x.c.toLowerCase() === inp.value.trim().toLowerCase());
    if (!a) { toast('Pick an accepted answer from the list'); return; }
    rarestPins.set(q.id, a.key); toast(`Pinned “${a.c}” as the exclusive best answer for days not yet played`); adminView(root, ctx);
  }));
  $$('.unpin', root).forEach(b => b.addEventListener('click', () => { rarestPins.set(b.dataset.q, null); adminView(root, ctx); }));
}

// ───────────── Online dashboard ─────────────
async function onlineAdmin(root, { service, cfg }) {
  root.innerHTML = '<div class="panel"><p class="muted">Loading administration…</p></div>';
  let me;
  try { me = await service.me(); } catch (e) { root.innerHTML = `<div class="panel"><p class="warn">${esc(e.message)}</p></div>`; return; }
  if (!me.isAdmin) {
    root.innerHTML = `<div class="panel"><p><b>This device isn’t signed in as an administrator.</b></p><p class="muted">Player ID: <code>${esc(me.id)}</code>. An existing admin can grant access with <code>update profiles set is_admin = true where id = '…'</code>.</p></div>`;
    return;
  }
  const today = todayLondon();
  const [server, analytics, questions] = await Promise.all([service.adminGetConfig(), service.adminAnalytics(addDays(today, -30), today), service.adminQuestions()]);
  const base = { ...cfg, ...fromServer(server) };
  const live = questions.filter(q => q.publishable && q.active !== false);
  root.innerHTML = `
    <div class="kicker">Administration · live</div>
    <h1 class="section-title" style="margin-top:0">Admin dashboard</h1>
    <p class="notice">Changes apply to days not yet opened. Today’s course and every completed round keep the scores frozen when they opened.</p>
    <h2 class="section-title">Testing and analytics <span class="muted" style="font-size:14px">· last 30 days</span></h2>
    ${analyticsHtml(analytics)}
    <h2 class="section-title">Scoring configuration</h2>
    ${configForm(base)}
    <h2 class="section-title">Questions (${live.length} live · ${questions.length - live.length} not published)</h2>
    <div class="form-row"><label for="qFilter">Filter</label><input id="qFilter" type="search" placeholder="Search id, text or category"></div>
    <div style="overflow-x:auto"><table class="admin"><thead><tr><th>ID</th><th>Question</th><th>Cat.</th><th>Difficulty</th><th>Answers</th><th>Status</th><th></th></tr></thead>
    <tbody>${questions.map(q => `<tr class="qrow" data-s="${esc((q.id + ' ' + q.text + ' ' + q.category).toLowerCase())}"><td><code>${esc(q.id)}</code></td><td>${esc(q.text)}</td><td>${esc(q.category)}</td>
      <td><select class="diff" data-q="${esc(q.id)}">${[1, 2, 3, 4].map(d => `<option value="${d}" ${q.difficulty === d ? 'selected' : ''}>${DIFFICULTY[d]}</option>`).join('')}</select></td>
      <td>${q.answers}</td><td>${q.publishable && q.active !== false ? '<span class="ok">live</span>' : `<span class="warn">${esc(q.review_status)}${q.active === false ? ' · inactive' : ''}</span>`}</td>
      <td><button class="link-btn pv" data-q="${esc(q.id)}">Preview</button></td></tr>
      <tr class="pv-row" data-for="${esc(q.id)}" hidden><td colspan="7"></td></tr>`).join('')}</tbody></table></div>`;

  wireForm(root, base, {
    onSave: async (c) => { await service.adminSetConfig(toServer(c)); },
    onReset: async () => { await service.adminSetConfig(toServer({ ...DEFAULT_CONFIG })); toast('Official defaults restored'); onlineAdmin(root, { service, cfg }); },
  });
  $('#qFilter', root).addEventListener('input', (e) => { const t = e.target.value.trim().toLowerCase(); $$('.qrow', root).forEach(r => { r.hidden = t && !r.dataset.s.includes(t); const pv = r.nextElementSibling; if (r.hidden) pv.hidden = true; }); });
  $$('.pv', root).forEach(b => b.addEventListener('click', async () => {
    const row = $(`.pv-row[data-for="${CSS.escape(b.dataset.q)}"]`, root);
    if (!row.hidden) { row.hidden = true; return; }
    const { c, err } = readForm(root, base);
    row.firstElementChild.innerHTML = '<p class="muted">Loading preview…</p>'; row.hidden = false;
    try { row.firstElementChild.innerHTML = previewHtml(await service.adminPreview(b.dataset.q, err ? null : toServer(c))); }
    catch (e) { row.firstElementChild.innerHTML = `<p class="warn">${esc(e.message)}</p>`; }
  }));
  $$('select.diff', root).forEach(s => s.addEventListener('change', async () => {
    try { await service.adminSetDifficulty(s.dataset.q, Number(s.value)); toast(`${s.dataset.q}: ${DIFFICULTY[s.value]} — applies to days not yet opened`); }
    catch (e) { toast(e.message); }
  }));
}

function downloadJson(name, data) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
