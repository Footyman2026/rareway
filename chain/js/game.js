// The gameplay screen. One controller for the daily game (online or demo) and practice.
// Input is never blocked: answers are queued and sent in order while animations play.
import { BRAND } from './brand.js';
import { ChainView, TIER_LABEL, TIER_ICON } from './chain-view.js';
import { sfx, settings, unlock } from './audio.js';
import { store } from './services.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Number(n || 0).toLocaleString('en-GB');
const DIFF = { 1: 'Easy', 2: 'Moderate', 3: 'Challenging', 4: 'Challenging' };
const mult = (m) => `×${Number(m).toFixed(2)}`;
export { esc, fmt, DIFF };

export async function mountGame(root, { service, state, onFinished, practice = false }) {
  let st = state, offset = 0, raf = 0, lastTick = null, queue = Promise.resolve(), view = null, ending = false, shownTotal = 0;
  const s = settings.get();
  const anim = () => st.config.animation || {};
  const cfg = () => st.config;
  const sync = (x) => { st = x; if (x.serverNow) offset = Date.parse(x.serverNow) - Date.now(); };
  sync(st);
  document.body.classList.toggle('rm', s.reducedMotion);

  const live = () => st.rounds.find(r => r.status === 'live');
  const nextPending = () => st.rounds.find(r => r.status === 'pending');
  const runningTotal = () => st.rounds.reduce((t, r) => t + r.score + r.bonus, 0);

  function header(r) {
    return `<div class="hud">
      <div class="hud-round"><span class="k">Round</span> <b>${r ? r.position : st.rounds.length}</b><span class="k"> of ${st.rounds.length}</span></div>
      <div class="hud-total"><span class="k">${practice ? (st.label || 'Practice') : 'Total'}</span> <b id="total">${fmt(runningTotal())}</b></div>
    </div>`;
  }

  // ───── between rounds / before the first round ─────
  function lobby() {
    cancelAnimationFrame(raf);
    const r = nextPending();
    if (!r) { onFinished(st); return; }
    const prev = st.rounds[r.position - 2];
    const askName = !practice && service.mode === 'online' && r.position === 2 && !store.get('chain:name');
    root.innerHTML = `
      ${header(r)}
      <section class="lobby fade-in">
        ${prev ? `
          <div class="kicker">Round ${prev.position} complete</div>
          <div class="lobby-score"><b>${fmt(prev.score + prev.bonus)}</b> <span>points · ${prev.answers}/${cfg().maxAnswers} links${prev.bonus ? ' · perfect chain' : ''}</span></div>
          <ul class="mini-links">${prev.links.map(l => `<li class="t-${l.tier}"><span>${esc(l.canonical)}</span><span>${TIER_ICON[l.tier]} ${TIER_LABEL[l.tier]}</span><span>+${l.points}</span></li>`).join('')}</ul>
          ${prev.reveal ? `<p class="reveal-note">Mythical answer: <b>${esc(prev.reveal.mythical)}</b> · most common: ${prev.reveal.top.map(t => esc(t.canonical)).join(', ')}</p>` : ''}` : `
          <div class="kicker">${practice ? (st.label || 'Practice') : `Challenge #${st.number}`}</div>
          <h2 class="lobby-title">Five rounds. Thirty seconds each.</h2>
          <p class="muted">Type up to five answers per question. Each answer links the chain — the rarer it is, the more it’s worth, and every link raises the multiplier for the next.</p>`}
        <div class="next-up"><span class="k">Next</span> <b>Round ${r.position}</b> · ${esc(r.category)} · ${DIFF[r.difficulty] || ''}</div>
        ${askName ? `<form class="name-form" id="nameForm"><label for="nm">Add a name so friends can see who beat them</label><div class="row"><input id="nm" maxlength="20" autocomplete="nickname" placeholder="Your name"><button class="btn ghost" type="submit">Save</button></div></form>` : ''}
        <button class="btn primary big" id="go">${r.position === 1 ? 'Start' : `Round ${r.position}`}</button>
        <p class="muted small">The ${cfg().roundSeconds}-second clock starts when the question appears.</p>
      </section>`;
    $('#go').addEventListener('click', () => { unlock(); sfx.ui(); begin(r.position); });
    $('#go').focus();
    $('#nameForm')?.addEventListener('submit', async (e) => {
      e.preventDefault(); const v = $('#nm').value.trim(); if (!v) return;
      try { await service.setName(v); store.set('chain:name', v); $('#nameForm').innerHTML = `<p class="ok">Saved as ${esc(v)}.</p>`; }
      catch (err) { $('#nameForm label').textContent = err.message; }
    });
  }

  async function begin(pos) {
    try { sync(await service.beginRound(st.session, pos)); } catch (e) { root.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
    play();
  }

  // ───── a live round ─────
  function play() {
    const r = live(); if (!r) { lobby(); return; }
    ending = false; lastTick = null; shownTotal = runningTotal();
    root.innerHTML = `
      ${header(r)}
      <section class="round fade-in">
        <div class="timer" id="timer" role="timer" aria-live="off"><div class="bar"><i id="bar"></i></div><b id="secs">${cfg().roundSeconds}</b></div>
        <div class="cat">${esc(r.category)} · ${DIFF[r.difficulty] || ''}</div>
        <h1 class="question">${esc(r.question)}</h1>
        <div id="chain"></div>
        <div class="round-stats"><span>Next link <b id="mult">${mult(cfg().multipliers[Math.min(r.answers, cfg().maxAnswers - 1)])}</b></span><span>Round <b id="rscore">${fmt(r.score + r.bonus)}</b></span></div>
        <form class="answer" id="form" autocomplete="off">
          <label class="sr" for="ans">Your answer</label>
          <input id="ans" type="text" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" maxlength="60" placeholder="Type an answer…">
          <button class="btn primary" type="submit">Link</button>
        </form>
        <div class="feedback" id="fb" aria-live="polite"></div>
        <ol class="links" id="list">${r.links.map(row).join('')}</ol>
      </section>`;
    view = new ChainView($('#chain'), { reducedMotion: s.reducedMotion });
    view.reset(r.links);
    const input = $('#ans');
    input.focus({ preventScroll: false });
    $('#form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value.trim();
      input.value = ''; input.focus();
      if (!v) return;
      queue = queue.then(() => send(r.position, v));
    });
    window.visualViewport?.addEventListener('resize', keepVisible);
    tick();
  }
  function keepVisible() { $('#form')?.scrollIntoView({ block: 'center', behavior: 'instant' }); }

  const row = (l) => `<li class="t-${l.tier}"><span class="c">${esc(l.canonical)}</span><span class="tier">${TIER_ICON[l.tier]} ${TIER_LABEL[l.tier]}</span><span class="calc">${l.base} ${mult(l.multiplier)}</span><b>+${l.points}</b></li>`;

  async function send(pos, text) {
    if (ending) return;
    let res;
    try { res = await service.submit(st.session, pos, text); } catch (e) { feedback(e.message, 'bad'); return; }
    const r = st.rounds[pos - 1];
    if (res.status === 'linked') {
      const before = r.score + r.bonus;
      r.links.push(res.link); r.answers = res.round.answers; r.score = res.round.score; r.bonus = res.round.bonus;
      const ms = anim()[res.link.tier] ?? 300;
      view.addLink(res.link, { ms });
      sfx.link(res.link.linkNo, res.link.tier);
      if (res.link.tier === 'mythical') { sfx.mythical(); feedback(`✶ Mythical! ${res.link.canonical}`, 'myth'); }
      else feedback(`${TIER_ICON[res.link.tier]} ${TIER_LABEL[res.link.tier]} · ${res.link.base} ${mult(res.link.multiplier)} = +${res.link.points}`, `t-${res.link.tier}`);
      $('#list')?.insertAdjacentHTML('beforeend', row(res.link));
      $('#mult') && ($('#mult').textContent = mult(cfg().multipliers[Math.min(r.answers, cfg().maxAnswers - 1)]));
      countTo($('#rscore'), before, r.score);
      countTo($('#total'), shownTotal, runningTotal()); shownTotal = runningTotal();
      if (res.round.closed) {
        r.status = 'closed'; ending = true; cancelAnimationFrame(raf);
        view.react(); sfx.chain();
        feedback(`${BRAND.perfectChain} +${r.bonus} bonus`, 'chain');
        countTo($('#rscore'), r.score, r.score + r.bonus);
        setTimeout(async () => { try { sync(await service.state(st.session)); } catch { /* keep local */ } lobby(); }, s.reducedMotion ? 300 : (anim().chain ?? 1300) + 400);
      }
    } else if (res.status === 'duplicate') { sfx.duplicate(); feedback('Already linked!', 'warn'); }
    else if (res.status === 'ambiguous') { sfx.noLink(); feedback(`Be more specific: ${(res.options || []).slice(0, 3).map(esc).join(' or ')}`, 'warn'); }
    else if (res.status === 'time-up' || res.status === 'closed') { if (!ending) timeUp(); }
    else { sfx.noLink(); feedback('No link. Try again.', 'bad'); }
  }

  let fbTimer = 0;
  function feedback(text, cls) {
    const el = $('#fb'); if (!el) return;
    el.className = `feedback show ${cls}`; el.innerHTML = text;
    clearTimeout(fbTimer); fbTimer = setTimeout(() => { el.className = 'feedback'; }, cls === 'chain' || cls === 'myth' ? 1800 : 1400);
  }

  function countTo(el, from, to) {
    if (!el) return;
    if (s.reducedMotion || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), d = 450;
    const step = (t) => { const k = Math.min(1, (t - t0) / d); el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function tick() {
    const r = live(); if (!r || ending) return;
    const left = Date.parse(r.deadline) - offset - Date.now();
    const secs = Math.max(0, Math.ceil(left / 1000));
    const el = $('#secs'), bar = $('#bar');
    if (el && el.textContent !== String(secs)) {
      el.textContent = secs;
      if (secs <= 5 && secs > 0 && lastTick !== secs) sfx.tick(secs === 1);
      $('#timer')?.classList.toggle('low', secs <= 5);
      lastTick = secs;
    }
    if (bar) bar.style.transform = `scaleX(${Math.max(0, left / (cfg().roundSeconds * 1000))})`;
    if (left <= 0) { timeUp(); return; }
    raf = requestAnimationFrame(tick);
  }

  async function timeUp() {
    if (ending) return; ending = true; cancelAnimationFrame(raf);
    const r = live();
    sfx.timeUp(); feedback('Time!', 'warn');
    $('#ans') && ($('#ans').disabled = true);
    await queue;   // let answers already sent finish first
    for (let i = 0; i < 4; i++) {
      try { sync(await service.endRound(st.session, r.position)); } catch { /* retry */ }
      if (st.rounds[r.position - 1].status === 'closed') break;
      await new Promise(res => setTimeout(res, 400));
    }
    setTimeout(lobby, anim().transition ?? 250);
  }

  function $(sel) { return root.querySelector(sel); }

  // resume wherever the game is
  if (st.finished) onFinished(st);
  else if (live()) play();
  else lobby();
  return () => { cancelAnimationFrame(raf); window.visualViewport?.removeEventListener('resize', keepVisible); };
}
