// Results, spoiler-free sharing (text, X, WhatsApp, image) and friend challenges.
import { esc, fmt } from './game.js';
import { TIER_LABEL, TIER_ICON } from './chain-view.js';
import { store } from './services.js';
import { sfx } from './audio.js';

const LINK = '⛓️';
export function shareText(r, url) {
  const lines = r.rounds.map(x => `${LINK} ${x.answers}/${r.config.maxAnswers} — ${fmt(x.score + x.bonus)}`);
  return [`CHAIN REACTION #${String(r.number).padStart(3, '0')}`, '', ...lines, '',
    `Total: ${fmt(r.total)} points`, `Answers: ${r.answersAccepted}/${r.answersMax}`, `Chains completed: ${r.chainsCompleted}/${r.rounds.length}`,
    `Mythical answers: ${r.mythicals}`, '', 'Think you can beat me?', url].filter(x => x !== undefined).join('\n');
}

export function challengeUrl(code) { return `${location.origin}${location.pathname}#/c/${code}`; }

/** 1080×1350 result card — recognisable, no answers. */
export function drawCard(r) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  g.fillStyle = '#0b0d12'; g.fillRect(0, 0, 1080, 1350);
  for (let y = -1080; y < 1350; y += 22) { g.strokeStyle = 'rgba(255,255,255,0.025)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, y); g.lineTo(1080, y + 1080); g.stroke(); }
  g.textAlign = 'center'; g.fillStyle = '#49e6ff'; g.font = '700 64px "Chakra Petch", sans-serif';
  g.fillText('CHAIN REACTION', 540, 140);
  g.fillStyle = '#8b95a7'; g.font = '600 34px Inter, sans-serif'; g.fillText(`#${String(r.number).padStart(3, '0')} · ${r.date}`, 540, 196);
  g.fillStyle = '#ffffff'; g.font = '800 170px "Chakra Petch", sans-serif'; g.fillText(fmt(r.total), 540, 400);
  g.fillStyle = '#8b95a7'; g.font = '600 36px Inter, sans-serif'; g.fillText('POINTS', 540, 452);
  const col = { full: '#ffd23f', part: '#5d6878' };
  r.rounds.forEach((x, i) => {
    const y = 560 + i * 120;
    for (let k = 0; k < 5; k++) {
      const on = k < x.answers, cx = 250 + k * 92;
      g.lineWidth = k % 2 ? 12 : 14; g.strokeStyle = on ? (x.answers === 5 ? col.full : '#c9d1dd') : '#262d3a';
      g.beginPath(); if (g.roundRect) g.roundRect(cx - 44, y - (k % 2 ? 11 : 32), 88, k % 2 ? 22 : 64, k % 2 ? 11 : 32); else g.rect(cx - 44, y - 32, 88, 64); g.stroke();
    }
    g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.font = '700 54px "Chakra Petch", sans-serif'; g.fillText(fmt(x.score + x.bonus), 930, y + 18);
    g.textAlign = 'center';
  });
  g.fillStyle = '#e9edf5'; g.font = '600 38px Inter, sans-serif';
  g.fillText(`${r.answersAccepted}/${r.answersMax} answers · ${r.chainsCompleted}/${r.rounds.length} chains · ${r.mythicals} mythical`, 540, 1200);
  g.fillStyle = '#49e6ff'; g.font = '700 40px "Chakra Petch", sans-serif'; g.fillText('Think you can beat me?', 540, 1280);
  return c;
}

export async function renderResults(root, { service, sessionId, via = null }) {
  root.innerHTML = '<p class="muted center">Counting your links…</p>';
  let r;
  try { r = await service.results(sessionId); } catch (e) { root.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const online = service.mode === 'online', practice = r.kind === 'practice';
  const best = r.bestRound ? r.rounds[r.bestRound.position - 1] : null;
  const pb = r.personalBest;
  const rating = store.get(`chain:rating:${r.session}`);
  root.innerHTML = `
    <section class="results fade-in">
      <div class="kicker">${practice ? 'Practice' : `Chain Reaction #${String(r.number).padStart(3, '0')}`}</div>
      <div class="big-total" id="bigTotal">${fmt(r.total)}</div>
      <div class="muted">points${r.maxTotal ? ` · best possible today ${fmt(r.maxTotal)}` : ''}</div>
      <div class="stat-row">
        <div><b>${r.answersAccepted}/${r.answersMax}</b><span>answers</span></div>
        <div><b>${r.chainsCompleted}/${r.rounds.length}</b><span>chains</span></div>
        <div><b>${r.mythicals}</b><span>mythical</span></div>
        <div><b>${r.position ? `#${r.position}` : '—'}</b><span>${r.players ? `of ${fmt(r.players)} today` : online ? 'position' : 'online only'}</span></div>
      </div>
      <ol class="round-bars">${r.rounds.map(x => `
        <li><span class="rb-n">${x.position}</span><span class="rb-cat">${esc(x.category)}</span>
          <span class="rb-links">${Array.from({ length: r.config.maxAnswers }, (_, i) => `<i class="${x.links[i] ? 't-' + x.links[i].tier : ''}" title="${x.links[i] ? esc(TIER_LABEL[x.links[i].tier]) : 'empty'}"></i>`).join('')}</span>
          <b>${fmt(x.score + x.bonus)}</b></li>`).join('')}</ol>
      <p class="muted small">${best ? `Highest-scoring chain: round ${best.position} (${fmt(r.bestRound.score)})` : ''}${pb != null ? ` · Personal best ${fmt(Math.max(pb, r.total))}${r.total > pb ? ' — new best!' : ''}` : r.kind !== 'practice' ? ' · Your first game sets your personal best' : ''}</p>
      ${r.mythicalAnswers ? `<p class="reveal-note">Mythical answers: ${r.mythicalAnswers.map(m => `R${m.position} <b>${esc(m.canonical)}</b>`).join(' · ')}</p>`
        : !practice ? `<p class="muted small">Mythical answers are revealed after midnight, when today’s challenge closes.</p>` : ''}
      <details class="my-answers"><summary>Your answers</summary>
        ${r.rounds.map(x => `<h4>Round ${x.position}: ${esc(x.question || x.category)}</h4><ul class="mini-links">${x.links.map(l => `<li class="t-${l.tier}"><span>${esc(l.canonical)}</span><span>${TIER_ICON[l.tier]} ${TIER_LABEL[l.tier]}</span><span>+${l.points}</span></li>`).join('') || '<li class="muted">No links</li>'}</ul>`).join('')}
      </details>
      ${practice ? `<div class="actions"><a class="btn primary big" href="#/practice">PRACTISE AGAIN</a><a class="btn ghost" href="#/">Home</a></div>` : `
      <div class="share">
        <button class="btn primary big" id="challengeBtn" ${online ? '' : 'disabled title="Online only"'}>CHALLENGE A FRIEND</button>
        <div class="share-row">
          <button class="btn ghost" id="copyBtn">Copy result</button>
          <a class="btn ghost" id="xBtn" target="_blank" rel="noopener">Share to X</a>
          <a class="btn ghost" id="waBtn" target="_blank" rel="noopener">WhatsApp</a>
          <button class="btn ghost" id="imgBtn">Download image</button>
        </div>
        <p class="muted small" id="shareMsg">Your result never includes your answers.</p>
      </div>
      <div id="vs"></div>`}
      <div class="rate" aria-label="Rate today’s game">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" class="${rating >= n ? 'on' : ''}" aria-label="${n} out of 5">★</button>`).join('')}<span class="muted small">How was today’s game?</span></div>
      ${online && !practice ? '<a class="btn ghost" href="#/leaderboard">Leaderboard</a>' : ''}
    </section>`;
  const $ = (s) => root.querySelector(s);
  root.querySelectorAll('.rate button').forEach(b => b.addEventListener('click', async () => {
    const n = Number(b.dataset.n); store.set(`chain:rating:${r.session}`, n);
    root.querySelectorAll('.rate button').forEach(x => x.classList.toggle('on', Number(x.dataset.n) <= n));
    try { await service.rate(r.session, n); } catch { /* optional */ }
  }));
  if (practice) return;

  let code = r.code;
  const getCode = async () => { if (!code && online) code = (await service.createChallenge(r.session)).code; return code; };
  const url = () => (code ? challengeUrl(code) : `${location.origin}${location.pathname}`);
  const refreshLinks = () => {
    const text = shareText(r, url());
    $('#xBtn').href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    $('#waBtn').href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  };
  if (online) { try { await getCode(); } catch { /* share without a challenge link */ } }
  refreshLinks();
  const msg = (t) => { $('#shareMsg').textContent = t; };
  $('#copyBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(shareText(r, url())); msg('Copied — paste it anywhere.'); } catch { msg('Copy failed — select and copy from the X or WhatsApp button instead.'); }
    service.logEvent('share_copy', r.date); sfx.ui();
  });
  $('#xBtn').addEventListener('click', () => service.logEvent('share_x', r.date));
  $('#waBtn').addEventListener('click', () => service.logEvent('share_whatsapp', r.date));
  $('#imgBtn').addEventListener('click', () => {
    const a = document.createElement('a'); a.download = `chain-reaction-${r.number}.png`; a.href = drawCard(r).toDataURL('image/png'); a.click();
    service.logEvent('share_image', r.date); msg('Image saved.');
  });
  $('#challengeBtn').addEventListener('click', async () => {
    try {
      const c = await getCode(); refreshLinks();
      const link = challengeUrl(c), text = `I scored ${fmt(r.total)} on Chain Reaction #${r.number}. Think you can beat me? ${link}`;
      if (navigator.share) { await navigator.share({ title: 'Chain Reaction challenge', text, url: link }); service.logEvent('share_native', r.date); }
      else { await navigator.clipboard.writeText(link); msg(`Challenge link copied: ${link}`); }
    } catch (e) { if (e?.name !== 'AbortError') msg(e.message); }
  });
  if (via) renderVersus($('#vs'), { service, code: via });
  else if (online && code) {
    try {
      const info = await service.challenge(code);
      const done = (info.opponents || []).filter(o => o.finished);
      if (done.length) $('#vs').innerHTML = `<h3>Friend challenges</h3>${done.map(o => `<a class="btn ghost" href="#/c/${code}/${o.userId}">See ${esc(o.name)}’s game</a>`).join('')}`;
    } catch { /* none yet */ }
  }
}

export async function renderVersus(el, { service, code, opponent = null }) {
  el.innerHTML = '<p class="muted">Loading the head-to-head…</p>';
  let c;
  try { c = await service.compare(code, opponent); } catch (e) { el.innerHTML = `<p class="muted">${esc(e.message)}</p>`; return; }
  const head = c.winner === 'draw' ? 'It’s a draw' : c.winner === 'you' ? 'You win!' : `${esc(c.them.name)} wins`;
  el.innerHTML = `
    <section class="versus">
      <div class="kicker">Head-to-head</div>
      <h2>${head}</h2>
      <p class="muted">${c.wins.you}–${c.wins.them} on categories${c.decidedBy === 'points' ? ` · decided on points (${fmt(c.totals.you)} v ${fmt(c.totals.them)})` : ` · ${fmt(c.totals.you)} v ${fmt(c.totals.them)} points`}</p>
      <table class="vs-table"><thead><tr><th>Round</th><th>You</th><th>${esc(c.them.name)}</th></tr></thead><tbody>
      ${c.you.rounds.map((y, i) => { const t = c.them.rounds[i]; return `<tr><td>${esc(y.question)}</td>
        <td class="${y.score > t.score ? 'win' : ''}"><b>${fmt(y.score)}</b>${y.complete ? ' ⛓' : ''}<div class="vs-links">${y.links.map(l => `<span class="t-${l.tier}">${esc(l.canonical)}</span>`).join(' ')}</div></td>
        <td class="${t.score > y.score ? 'win' : ''}"><b>${fmt(t.score)}</b>${t.complete ? ' ⛓' : ''}<div class="vs-links">${t.links.map(l => `<span class="t-${l.tier}">${esc(l.canonical)}</span>`).join(' ')}</div></td></tr>`; }).join('')}
      </tbody></table>
      <p class="muted small">All-time head-to-head: ${c.headToHead.won} won · ${c.headToHead.lost} lost · ${c.headToHead.drawn} drawn</p>
    </section>`;
}
