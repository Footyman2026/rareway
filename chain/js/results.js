// Results, spoiler-free sharing (text, X, WhatsApp, image) and friend challenges.
import { esc, fmt } from './game.js';
import { TIER_LABEL, TIER_ICON } from './chain-view.js';
import { store } from './services.js';
import { sfx } from './audio.js';
import { BRAND } from './brand.js';

const EMOJI = { mythical: '🌟', legendary: '🟠', epic: '🟣', rare: '🔵', uncommon: '🟢', common: '⚪' };
const EMPTY = '⚫';
const pad3 = (n) => String(n).padStart(3, '0');

/** Spoiler-free result: each round as a row of coloured links (rarity only, never answers). */
export function shareText(r, url, { hashtag = false } = {}) {
  const max = r.config.maxAnswers;
  const lines = r.rounds.map(x => `${Array.from({ length: max }, (_, i) => (x.links[i] ? EMOJI[x.links[i].tier] : EMPTY)).join('')}  ${fmt(x.score + x.bonus)}`);
  return [`${BRAND.name} #${pad3(r.number)} ⛓️ ${fmt(r.total)} points`, '', ...lines, '',
    `${r.answersAccepted}/${r.answersMax} answers · ${r.chainsCompleted}/${r.rounds.length} perfect chains · ${r.mythicals} mythical`,
    `Think you can beat me?${hashtag ? ` ${BRAND.hashtag}` : ''}`, url].join('\n');
}

export function challengeUrl(code) { return `${location.origin}${location.pathname}#/c/${code}`; }

// ── downloadable scorecard ───────────────────────────────────────────────────
const TIER_DARK = { common: '#8a7fb3', uncommon: '#16a873', rare: '#1d7fc4', epic: '#8a4fd6', legendary: '#c9640f', mythical: '#c99a00' };

function stadium(g, x0, y0, x1, y1) {
  const r = (y1 - y0) / 2;
  g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(x1 - r, y0); g.arc(x1 - r, y0 + r, r, -Math.PI / 2, Math.PI / 2);
  g.lineTo(x0 + r, y1); g.arc(x0 + r, y0 + r, r, Math.PI / 2, Math.PI * 1.5); g.closePath();
}

/** Five interlocking links, same geometry and over/under rule as the logo and the game. */
export function drawChain(g, x, cy, h, tiers, bg = BRAND.colours.night) {
  const S = h * 0.24, RC = (h - S) / 2, OV = RC + S, W = h * 1.69, P = W - OV, gap = S * 0.28;
  const box = (i) => [x + i * P + S / 2, cy - h / 2 + S / 2, x + i * P + W - S / 2, cy + h / 2 - S / 2];
  const line = (i, style, width, dy = 0) => { const b = box(i); stadium(g, b[0], b[1] + dy, b[2], b[3] + dy); g.lineWidth = width; g.strokeStyle = style; g.stroke(); };
  const colourOf = (i) => {
    if (tiers[i] !== 'mythical') return BRAND.tiers[tiers[i]];
    const b = box(i), gr = g.createLinearGradient(b[0], b[1], b[2], b[3]);
    [[0, 'lemon'], [0.35, 'bubblegum'], [0.7, 'sky'], [1, 'mint']].forEach(([o, c]) => gr.addColorStop(o, BRAND.colours[c]));
    return gr;
  };
  const paint = (i) => { line(i, TIER_DARK[tiers[i]], S, h * 0.07); line(i, colourOf(i), S); };
  // clip to one half of the overlap between links i-1 and i, so fixing one crossing never disturbs another
  const half = (i, upper) => { const x0 = Math.floor(box(i)[0] - S), x1 = Math.ceil(box(i - 1)[2] + S), y = Math.round(cy); g.beginPath(); g.rect(x0, upper ? y - h : y, x1 - x0, h); g.clip(); };   // pixel-aligned: no seams
  g.save(); g.setLineDash([S * 0.12, S * 0.55]); g.lineCap = 'round';
  tiers.forEach((t, i) => { if (!t) line(i, BRAND.colours.line, S * 0.42); });
  g.restore();
  tiers.forEach((t, i) => {
    if (!t) return;
    if (i > 0 && tiers[i - 1]) { g.save(); half(i, true); line(i, bg, S + 2 * gap); g.restore(); }   // this link over the last one at the top
    paint(i);
    if (i > 0 && tiers[i - 1]) { g.save(); half(i, false); line(i - 1, bg, S + 2 * gap); paint(i - 1); g.restore(); }   // and under it at the bottom
  });
  return W + (tiers.length - 1) * P;
}

function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}

/** 1080×1350 scorecard: recognisable at thumbnail size, never shows answers. */
export async function drawCard(r) {
  const C = BRAND.colours;
  await Promise.all(['700 200px Fredoka', '600 48px Fredoka', '800 36px Nunito', '900 60px Nunito'].map(f => document.fonts.load(f).catch(() => null)));
  const logo = await loadImage(`brand/wordmark.svg?v=${BRAND.version}`).catch(() => null);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  // setting g.font resets fontStretch, so always set the stretch afterwards
  const font = (spec, stretch = 'normal') => { g.font = spec; if ('fontStretch' in g) g.fontStretch = stretch; };
  g.fillStyle = C.night; g.fillRect(0, 0, 1080, 1350);
  const glow = g.createRadialGradient(540, -80, 40, 540, -80, 900); glow.addColorStop(0, '#34197a'); glow.addColorStop(1, 'rgba(26,15,60,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 1080, 700);
  if (logo) { const w = 640, h = w / BRAND.wordmarkRatio; g.drawImage(logo, 540 - w / 2, 92, w, h); }
  g.textAlign = 'center';
  g.fillStyle = C.muted; font('800 34px Nunito, sans-serif');
  g.fillText(`Challenge #${pad3(r.number)} · ${new Date(`${r.date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, 540, 232);
  font('700 184px Fredoka, sans-serif', 'expanded');
  g.fillStyle = C.bubblegum; g.fillText(fmt(r.total), 548, 438);
  g.fillStyle = C.lemon; g.fillText(fmt(r.total), 540, 430);
  g.fillStyle = C.muted; font('800 34px Nunito, sans-serif'); g.fillText('points', 540, 488);
  r.rounds.forEach((x, k) => {
    const cy = 600 + k * 112;
    g.fillStyle = C.panel; g.beginPath(); if (g.roundRect) g.roundRect(90, cy - 50, 900, 100, 24); else g.rect(90, cy - 50, 900, 100); g.fill();
    g.textAlign = 'left'; g.fillStyle = C.muted; font('900 36px Nunito, sans-serif'); g.fillText(String(x.position), 126, cy + 13);
    drawChain(g, 184, cy, 70, Array.from({ length: r.config.maxAnswers }, (_, i) => x.links[i]?.tier || null), C.panel);
    const perfect = x.answers === r.config.maxAnswers;
    g.textAlign = 'right'; g.fillStyle = perfect ? C.lemon : C.cream; font('700 54px Fredoka, sans-serif', 'expanded');
    g.fillText(fmt(x.score + x.bonus), 950, cy + 19);
  });
  g.textAlign = 'center'; g.fillStyle = C.cream; font('800 36px Nunito, sans-serif');
  g.fillText(`${r.answersAccepted}/${r.answersMax} answers · ${r.chainsCompleted} perfect chain${r.chainsCompleted === 1 ? '' : 's'} · ${r.mythicals} mythical`, 540, 1200);
  // tagline with the logo's coloured full stops
  font('600 46px Fredoka, sans-serif', 'semi-expanded');
  const parts = BRAND.tagline.split(/(\.)/).filter(Boolean), dots = [C.bubblegum, C.lemon, C.mint];
  const total = parts.reduce((w, p) => w + g.measureText(p).width, 0);
  let cx = 540 - total / 2, d = 0; g.textAlign = 'left';
  parts.forEach(p => { g.fillStyle = p === '.' ? dots[d++ % 3] : C.cream; g.fillText(p, cx, 1278); cx += g.measureText(p).width; });
  g.textAlign = 'center'; g.fillStyle = C.muted; font('700 28px Nunito, sans-serif');
  g.fillText(BRAND.siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''), 540, 1322);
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
      <div class="kicker">${practice ? esc(r.label || 'Practice') : `${esc(BRAND.name)} #${pad3(r.number)}`}</div>
      <div class="big-total" id="bigTotal">${fmt(r.total)}</div>
      <div class="muted">points${r.maxTotal ? ` · best possible today ${fmt(r.maxTotal)}` : ''}</div>
      <div class="stat-row">
        <div><b>${r.answersAccepted}/${r.answersMax}</b><span>answers</span></div>
        <div><b>${r.chainsCompleted}/${r.rounds.length}</b><span>perfect chains</span></div>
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
      ${practice ? `<div class="actions">${r.label ? '<a class="btn primary big" href="#/play">Play today’s game</a><a class="btn ghost" href="#/test">Play the test round again</a>' : '<a class="btn primary big" href="#/practice">Practise again</a>'}<a class="btn ghost" href="#/">Home</a></div>` : `
      <div class="share">
        <button class="btn primary big" id="challengeBtn" ${online ? '' : 'disabled title="Online only"'}>Challenge a friend</button>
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
    $('#xBtn').href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText(r, url(), { hashtag: true }))}`;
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
  $('#imgBtn').addEventListener('click', async () => {
    try {
      const canvas = await drawCard(r);
      const a = document.createElement('a'); a.download = `${BRAND.slug}-${pad3(r.number)}.png`; a.href = canvas.toDataURL('image/png'); a.click();
      service.logEvent('share_image', r.date); msg('Image saved.');
    } catch (e) { msg(`Couldn’t make the image: ${e.message}`); }
  });
  $('#challengeBtn').addEventListener('click', async () => {
    try {
      const c = await getCode(); refreshLinks();
      const link = challengeUrl(c), text = `I scored ${fmt(r.total)} on ${BRAND.name} #${pad3(r.number)}. Think you can beat me? ${link}`;
      if (navigator.share) { await navigator.share({ title: `${BRAND.name} challenge`, text, url: link }); service.logEvent('share_native', r.date); }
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
        <td class="${y.score > t.score ? 'win' : ''}"><b>${fmt(y.score)}</b>${y.complete ? ' ⛓️' : ''}<div class="vs-links">${y.links.map(l => `<span class="t-${l.tier}">${esc(l.canonical)}</span>`).join(' ')}</div></td>
        <td class="${t.score > y.score ? 'win' : ''}"><b>${fmt(t.score)}</b>${t.complete ? ' ⛓️' : ''}<div class="vs-links">${t.links.map(l => `<span class="t-${l.tier}">${esc(l.canonical)}</span>`).join(' ')}</div></td></tr>`; }).join('')}
      </tbody></table>
      <p class="muted small">All-time head-to-head: ${c.headToHead.won} won · ${c.headToHead.lost} lost · ${c.headToHead.drawn} drawn</p>
    </section>`;
}
