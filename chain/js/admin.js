// Chain Reaction administration: scoring and timing config (with live preview), per-question
// preview, the next week's schedule (swap questions before a day opens), unrecognised answers
// for the Question Factory, and analytics. Every admin RPC re-checks rights on the server.
import { esc, fmt } from './game.js';
import { DEFAULT_CHAIN, validateChainConfig, tierCountsFor, maxRoundScore } from './scoring.js';
import { TIER_LABEL } from './chain-view.js';
import { londonToday } from './services.js';

const addDays = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const pct = (x) => +(x * 100).toFixed(2);
const T5 = ['legendary', 'epic', 'rare', 'uncommon', 'common'];

export async function adminPage(root, { service }) {
  if (service.mode !== 'online') {
    root.innerHTML = `<section class="page"><h1>Administration</h1><p class="muted">The admin dashboard works on the online game. Offline, scoring uses the defaults below.</p>${configForm(DEFAULT_CHAIN, true)}</section>`;
    wire(root, DEFAULT_CHAIN, null); return;
  }
  root.innerHTML = '<section class="page"><h1>Administration</h1><p class="muted">Checking access…</p></section>';
  const me = await service.me().catch(() => ({ isAdmin: false }));
  if (!me.isAdmin) { root.innerHTML = `<section class="page"><h1>Administration</h1><p>This device isn’t an administrator. Player ID: <code>${esc(me.id || '?')}</code></p></section>`; return; }
  const today = londonToday();
  const [cfg, an, unrec] = await Promise.all([service.adminGetConfig(), service.adminAnalytics(addDays(today, -30), today).catch(() => null), service.adminUnrecognised().catch(() => [])]);
  root.innerHTML = `<section class="page admin">
    <h1>Administration</h1>
    <p class="muted">Changes apply to days not yet opened. Open days and completed games keep the settings frozen when they opened.</p>
    <h2>Analytics (30 days)</h2>${an ? analytics(an) : '<p class="muted">No data yet.</p>'}
    <h2>Scoring and timing</h2>${configForm(cfg)}
    <h2>Preview a question</h2>
    <form id="pvf" class="row"><input id="pvq" placeholder="Question id, e.g. sci-elements"><button class="btn ghost">Preview</button></form><div id="pv"></div>
    <h2>Schedule</h2><div id="sched"><p class="muted">Loading the next 7 days…</p></div>
    <h2>Unrecognised answers (for review)</h2>
    ${unrec.length ? `<table class="board"><thead><tr><th>Question</th><th>Typed</th><th>Times</th></tr></thead><tbody>${unrec.map(u => `<tr><td>${esc(u.text)}</td><td>${esc(u.example)}</td><td>${u.count}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">None yet.</p>'}
  </section>`;
  wire(root, cfg, service);
  root.querySelector('#pvf').addEventListener('submit', async e => {
    e.preventDefault();
    const out = root.querySelector('#pv'); out.innerHTML = '<p class="muted">Loading…</p>';
    try { const p = await service.adminPreview(root.querySelector('#pvq').value.trim(), null); out.innerHTML = previewHtml(p); }
    catch (err) { out.innerHTML = `<p class="err">${esc(err.message)}</p>`; }
  });
  const days = await Promise.all(Array.from({ length: 7 }, (_, i) => service.adminSchedule(addDays(today, i)).catch(e => ({ date: addDays(today, i), error: e.message }))));
  root.querySelector('#sched').innerHTML = days.map(d => `<div class="sched-day"><b>${d.date}</b> <span class="muted">${d.status === 'open' ? 'open — frozen' : d.error ? esc(d.error) : 'not yet open'}</span>
    <ol>${(d.questions || []).map(q => `<li>${esc(q.text)} <span class="muted small">· ${esc(q.category)} · d${q.difficulty}${q.max ? ` · max ${q.max}` : ''} · <code>${esc(q.id)}</code></span>
      ${d.status !== 'open' ? `<button class="link-btn swap" data-d="${d.date}" data-p="${q.position}">swap</button>` : ''}</li>`).join('')}</ol></div>`).join('');
  root.querySelectorAll('.swap').forEach(b => b.addEventListener('click', async () => {
    const id = prompt('New question id for this slot:'); if (!id) return;
    try { await service.adminSetQuestion(b.dataset.d, Number(b.dataset.p), id.trim()); adminPage(root, { service }); } catch (e) { alert(e.message); }
  }));
}

function configForm(c, readonly = false) {
  const n = (id, label, v, a = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="number" value="${v}" ${a} ${readonly ? 'disabled' : ''}></div>`;
  return `<form id="cfg" class="cfg">
    <div class="grid">${n('rounds', 'Rounds per day', c.rounds, 'min="1" max="9"')}${n('secs', 'Seconds per round', c.roundSeconds, 'min="5" max="120"')}${n('max', 'Answers per round', c.maxAnswers, 'min="1" max="9"')}${n('bonus', 'Completion bonus', c.completionBonus, 'min="0"')}</div>
    <h3>Allocation (% of answers, after the one Mythical)</h3><div class="grid">${T5.map(t => n(`a-${t}`, TIER_LABEL[t], pct(c.allocation[t]), 'step="0.5" min="0" max="100"')).join('')}</div>
    <h3>Base points</h3><div class="grid">${['mythical', ...T5].map(t => n(`p-${t}`, TIER_LABEL[t], c.points[t], 'min="0"')).join('')}</div>
    <h3>Chain multipliers</h3><div class="grid">${c.multipliers.map((m, i) => n(`m-${i}`, `Link ${i + 1}`, m, 'step="0.05" min="0"')).join('')}</div>
    <h3>Mythical answer</h3><div class="grid">${n('my-pool', 'Recognisable pool (most popular)', c.mythical.pool, 'min="0"')}${n('my-lo', 'Window from (% of pool, rarest first)', pct(c.mythical.lo), 'step="0.5"')}${n('my-hi', 'Window to (%)', pct(c.mythical.hi), 'step="0.5"')}</div>
    <h3>Animation (ms) and sound</h3><div class="grid">${Object.entries(c.animation).map(([k, v]) => n(`an-${k}`, k, v, 'min="0" max="3000"')).join('')}${n('vol', 'Default volume (0–1)', c.sound?.defaultVolume ?? 0.7, 'step="0.05" min="0" max="1"')}</div>
    <p class="hint" id="cfgHint"></p>
    ${readonly ? '' : '<button class="btn primary">Save for future days</button>'}
  </form>`;
}

function read(root, base) {
  const v = (id) => Number(root.querySelector('#' + id).value);
  const c = { ...base,
    rounds: v('rounds'), roundSeconds: v('secs'), maxAnswers: v('max'), completionBonus: v('bonus'),
    allocation: Object.fromEntries(T5.map(t => [t, v(`a-${t}`) / 100])),
    points: Object.fromEntries(['mythical', ...T5].map(t => [t, v(`p-${t}`)])),
    multipliers: base.multipliers.map((_, i) => v(`m-${i}`)),
    mythical: { pool: v('my-pool'), lo: v('my-lo') / 100, hi: v('my-hi') / 100 },
    animation: Object.fromEntries(Object.keys(base.animation).map(k => [k, v(`an-${k}`)])),
    sound: { defaultVolume: v('vol') } };
  return { c, err: validateChainConfig(c) };
}

function wire(root, base, service) {
  const f = root.querySelector('#cfg'), hint = root.querySelector('#cfgHint');
  const show = () => {
    const { c, err } = read(root, base);
    if (err) { hint.textContent = err; hint.className = 'hint warn'; return; }
    const counts = tierCountsFor(1000, c.allocation);
    hint.className = 'hint';
    hint.textContent = `Preview for 1,001 answers: ${['mythical', ...T5].map(t => `${counts[t]} ${TIER_LABEL[t]}`).join(' · ')} · best possible round ${maxRoundScore(counts, c)} · best day ${fmt(c.rounds * maxRoundScore(counts, c))}`;
  };
  f.querySelectorAll('input').forEach(i => i.addEventListener('input', show)); show();
  if (!service) return;
  f.addEventListener('submit', async e => {
    e.preventDefault(); const { c, err } = read(root, base);
    if (err) return;
    try { await service.adminSetConfig(c); hint.textContent = 'Saved — applies from the next day that opens.'; } catch (x) { hint.textContent = x.message; hint.className = 'hint warn'; }
  });
}

function previewHtml(p) {
  return `<div class="panel"><b>${esc(p.question?.text)}</b> <span class="muted">· ${p.answers} answers · ${p.eligible ? 'eligible' : 'not eligible'} · max ${p.max}</span>
    <p>Mythical: <b>${esc(p.mythical)}</b></p>
    <table class="board"><tbody>${['mythical', ...T5].map(t => `<tr class="t-${t}"><td>${TIER_LABEL[t]}</td><td>${p.counts?.[t] || 0}</td><td>${esc((p.examples?.[t] || []).join(', '))}</td></tr>`).join('')}</tbody></table></div>`;
}

function analytics(a) {
  const k = (v, s = '') => (v == null ? '—' : `${v}${s}`);
  const items = [['Games finished', a.games], ['Daily active (avg)', a.dailyActiveAvg], ['Monthly active', a.monthlyActive], ['First-time completion', k(a.firstTimeCompletionPct, '%')],
    ['Answers per category', a.avgAnswersPerCategory], ['Full chains', k(a.fullChainPct, '%')], ['Avg round score', a.avgRoundScore], ['Avg daily score', a.avgDailyScore],
    ['Unrecognised', k(a.unrecognisedPct, '%')], ['Duplicates', k(a.duplicatePct, '%')], ['Timer expiry', k(a.timerExpiryPct, '%')],
    ['Challenges created', a.challengesCreated], ['Challenges accepted', a.challengesAccepted], ['Share rate', k(a.sharePct, '%')],
    ['Next-day return', k(a.nextDayReturnPct, '%')], ['7-day retention', k(a.sevenDayRetentionPct, '%')], ['Satisfaction', a.satisfaction?.average != null ? `${a.satisfaction.average}/5 (${a.satisfaction.ratings})` : '—']];
  return `<div class="stats">${items.map(([l, v]) => `<div><b>${esc(String(v ?? '—'))}</b><span>${l}</span></div>`).join('')}</div>
    <p class="muted small">Rarity outcomes: ${Object.entries(a.tierFrequency || {}).map(([t, n]) => `${TIER_LABEL[t]} ${n}`).join(' · ') || 'none yet'}</p>`;
}
