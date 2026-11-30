// The gameplay screen: course, question, answer, reveal, mulligan, scorecard strip.
import { esc, $, toast, DIFFICULTY } from './dom.js';
import { CourseView } from '../course/renderer.js';
import { generateHole } from '../course/geometry.js';
import { setSoundEnabled, unlockAudio, sfx } from '../course/audio.js';
import { planHole } from '../engine/shots.js';
import { resultFor, relLabel, fmtShare, fmtToPar, holeComplete, minStrokes } from '../engine/scoring.js';
import { rngFor } from '../engine/daily.js';
import { LocalSession, RemoteSession } from '../game/session.js';
import { settings } from '../game/store.js';

const SYM = (code) => ({ hio: 'hio', albatross: 'albatross', eagle: 'eagle', birdie: 'birdie', par: '', bogey: 'bogey', double: 'double', triple: 'triple', quad: 'quad' }[code] ?? '');

export async function mountGame(root, { service, cfg, mode = 'daily', practiceCategory = null, onFinish }) {
  const st = settings.get();
  setSoundEnabled(st.sound);

  let daily, session;
  if (mode === 'daily') {
    daily = await service.getDaily(todayKey(cfg));
    session = service.mode === 'online' ? await new RemoteSession({ service, daily }).init() : new LocalSession({ service, cfg, daily });
    if (session.round.finished) { onFinish?.(session.round); return () => {}; }
  } else {
    session = newPracticeSession(service, cfg, practiceCategory, []);
    daily = session.daily;
  }

  root.innerHTML = `
    <div class="game">
      <div>
        <div class="hud" id="hud" aria-live="polite"></div>
        <div class="stage" id="stage" style="margin-top:10px">
          <canvas id="course" aria-label="Animated golf hole" role="img"></canvas>
          <div class="slowmo" id="slowmo"></div>
          <div class="ov-tl"><span class="pill" id="strokePill" hidden></span></div>
          <div class="ov-tr"><span class="pill" id="skipPill" hidden><button type="button" id="skipBtn">Skip ▸▸</button></span></div>
          <div class="holecard" id="holecard"></div>
          <div class="caption" id="caption"></div>
          <div class="celebrate" id="celebrate" aria-live="polite"></div>
        </div>
      </div>
      <section class="panel" id="panel" aria-live="polite"></section>
      ${mode === 'daily' ? '<div class="scorestrip" id="strip"></div>' : ''}
    </div>`;

  const view = new CourseView($('#course', root), { onEvent: onCourseEvent });
  view.reducedMotion = st.reducedMotion; view.speed = st.speed;
  let geom = null;
  let animating = false;
  let captionTimer = null;

  function onCourseEvent(e) {
    const pill = $('#strokePill', root);
    if (e.type === 'stroke') { pill.hidden = false; pill.textContent = `Stroke ${e.n}`; if (e.caption) showCaption(e.caption, e.tone); }
    if (e.type === 'caption') showCaption(e.caption, e.tone);
    if (e.type === 'slowmo') $('#slowmo', root).classList.add('on');
    if (e.type === 'done') { $('#slowmo', root).classList.remove('on'); lastAnimMs = e.ms; root.dataset.lastAnimMs = Math.round(e.ms); }
    if (e.type === 'celebrate') {
      const el = $('#celebrate', root);
      // Animated typography for every outcome; the exclusive best answer gets the full treatment.
      el.innerHTML = e.rarest ? `${esc(e.label)}<small>The exclusive best answer</small>` : esc(e.label);
      const ms = e.rarest ? 2600 : 1300;
      el.style.animationDuration = `${ms}ms`;
      el.className = 'celebrate'; void el.offsetWidth;
      el.className = `celebrate show ${e.rarest ? 'rarest' : e.code}`;
      clearTimeout(celebrateTimer); celebrateTimer = setTimeout(() => { el.className = 'celebrate'; }, ms);
    }
  }
  let lastAnimMs = 0, celebrateTimer = null;
  // Animation length for each outcome (Revision 5): the frozen server config when online, else local config.
  const anim = () => ({ ...cfg.animation, ...(session.daily?.config?.animation || {}) });
  const durationFor = (plan) => {
    const a = anim();
    if (plan.rarest || plan.code === 'hio' || plan.code === 'albatross') return a.hio;
    return a[plan.code] ?? a.triple;
  };
  function showCaption(text, tone = '') {
    const c = $('#caption', root);
    c.textContent = text; c.className = `caption show ${tone || ''}`;
    clearTimeout(captionTimer); captionTimer = setTimeout(() => { c.className = 'caption'; }, 2200);
  }

  $('#skipBtn', root).addEventListener('click', () => view.skip());

  // ───────────── Rendering helpers ─────────────
  const round = () => session.round;
  const hole = () => session.hole;
  const q = () => session.question();

  function scoreSoFar() {
    let rel = 0, thru = 0;
    for (const h of round().holes) if (h.strokes != null) { rel += h.strokes - h.par; thru += holeComplete(h) ? 1 : 0; }
    return { rel, thru };
  }

  function renderHud() {
    const r = round(), h = hole(), { rel, thru } = scoreSoFar();
    const atk = Array.from({ length: cfg.attacksPerRound }, (_, i) => `<i class="${i < r.attacksLeft ? 'on' : ''}"></i>`).join('');
    $('#hud', root).innerHTML = mode === 'daily' ? `
      <span class="chip">Hole <b>${h.number}</b>/9</span>
      <span class="chip">Par <b>${h.par}</b></span>
      <span class="chip score">Score <b class="${rel < 0 ? 'under' : ''}">${fmtToPar(rel)}</b> <span class="muted">thru ${thru}</span></span>
      <span class="chip" title="Mulligan left this round">Mulligan <span class="attacks" aria-label="${r.attacksLeft} of ${cfg.attacksPerRound} left">${atk}</span></span>`
      : `<span class="chip">Practice Range <span class="beta-tag">Beta</span></span><span class="chip">Par <b>${h.par}</b></span>
         <span class="chip">Mulligan <span class="attacks" aria-label="${r.attacksLeft} left">${atk}</span></span>
         <span class="chip muted">Doesn’t count towards rankings or handicap</span>`;
  }

  function renderStrip() {
    if (mode !== 'daily') return;
    const r = round();
    const cells = r.holes.map((h, i) => {
      const code = h.strokes != null ? resultFor(h.par, h.strokes).code : null;
      return `<td class="${i === r.current && !r.finished ? 'cur' : ''}">${h.strokes != null ? `<span class="sym ${SYM(code)}" title="${resultFor(h.par, h.strokes).label}">${h.strokes}</span>` : '<span class="muted">·</span>'}</td>`;
    }).join('');
    const tot = r.holes.reduce((s, h) => s + (h.strokes ?? 0), 0);
    $('#strip', root).innerHTML = `
      <table class="sc" aria-label="Scorecard">
        <thead><tr><th>Hole</th>${r.holes.map(h => `<th>${h.number}</th>`).join('')}<th>Out</th></tr></thead>
        <tbody>
          <tr><td>Par</td>${r.holes.map(h => `<td>${h.par}</td>`).join('')}<td class="tot">${r.holes.reduce((s, h) => s + h.par, 0)}</td></tr>
          <tr><td>Score</td>${cells}<td class="tot">${tot || '–'}</td></tr>
        </tbody>
      </table>`;
  }

  function renderHoleCard() {
    $('#holecard', root).innerHTML = `Hole ${hole().number} · Par ${hole().par}<b>${geom.yards} yds</b>${mode === 'daily' ? 'The Coastal Open' : 'Practice Range'}`;
  }

  function setupHole({ snap = false } = {}) {
    const seed = mode === 'daily' ? `${daily.date}:${daily.courseId}` : `practice:${q().id}`;
    geom = generateHole({ par: hole().par, number: hole().number, seed });
    view.reducedMotion = settings.get().reducedMotion;
    view.setHole(geom, { snap });
    $('#strokePill', root).hidden = true;
    renderHoleCard(); renderHud(); renderStrip();
  }

  // ───────────── Panels ─────────────
  const CLOCK = cfg.shotClock || 25;
  let clockTimer = null;
  const stopClock = () => { clearInterval(clockTimer); clockTimer = null; };

  async function questionPanel({ attack = false, hint = '', warn = false } = {}) {
    stopClock();
    // Opening the hole releases the question (online) and starts its shot clock.
    const openedAt = attack ? await session.markAttackOpened() : await session.markOpened();
    const h = hole(), qq = q();
    const deadline = openedAt + CLOCK * 1000;
    const best = h.best;
    $('#panel', root).innerHTML = `
      <div class="q-head">
        <div class="q-meta">
          <span class="tag">Hole ${h.number} · Par ${h.par}</span>
          <span class="tag gold">${esc(qq.category)}</span>
        </div>
        <div class="clock" id="clock" role="timer" aria-label="Time left">
          <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="clock-bg"/><circle cx="22" cy="22" r="19" class="clock-fg" id="clockArc"/></svg>
          <span id="clockNum">${CLOCK}</span>
        </div>
      </div>
      ${attack ? `<div class="kicker">Mulligan — your one retake this round</div>` : ''}
      <h2 class="question">${esc(qq.text)}</h2>
      ${attack ? `<p class="attack-note" style="margin-top:-6px">Holding <b>${esc(best.canonical)}</b>. A <b>rarer</b> answer replaces your score. Same, more common, a repeat or out of time: <b>+1 stroke</b>. Unrecognised: free practice swing.</p>` : ''}
      <form class="answer-row" id="ansForm" autocomplete="off">
        <label class="sr-only" for="ans">Your answer</label>
        <input id="ans" name="ans" type="text" inputmode="text" autocapitalize="words" spellcheck="false" maxlength="80" placeholder="${attack ? 'A different, rarer answer…' : 'Your answer…'}">
        <button class="btn ${attack ? 'btn-gold' : 'btn-primary'}" type="submit">${attack ? 'Take mulligan' : 'Play shot'}</button>
      </form>
      <div class="hint ${warn ? 'warn' : ''}" id="hint">${hint}</div>
      <div class="row-actions">
        ${attack ? '<button class="btn btn-quiet" type="button" id="cancelAtk">‹ Back (the clock keeps running)</button>'
                 : `<button class="btn btn-quiet" type="button" id="skipQ" title="Picking up scores a triple bogey">Pick up (+3)</button>`}
        <span class="muted" style="font-size:13px">${attack ? 'Out of time costs a stroke — or decline the mulligan.' : 'Wrong guesses are free — no accepted answer by the buzzer is a triple bogey.'}</span>
      </div>`;
    const input = $('#ans', root);
    setTimeout(() => input.focus({ preventScroll: window.innerWidth < 980 }), 50);
    let busy = false;
    let lastTick = null;

    const tick = () => {
      const left = Math.max(0, deadline - Date.now());
      const secs = Math.ceil(left / 1000);
      const num = $('#clockNum', root), arc = $('#clockArc', root), box = $('#clock', root);
      if (!num) { stopClock(); return; }
      num.textContent = secs;
      arc.style.strokeDashoffset = String(119.4 * (1 - left / (CLOCK * 1000)));
      box.classList.toggle('urgent', secs <= 5);
      if (secs <= 5 && secs > 0 && secs !== lastTick) { lastTick = secs; sfx.tick(true); }
      if (left <= 0) { stopClock(); timeUp(); }
    };
    clockTimer = setInterval(tick, 100);
    tick();

    async function send(value, { final = false, declined = false } = {}) {
      if (busy || animating) return;
      busy = true;
      unlockAudio();
      const ms = Date.now() - openedAt;
      const res = attack ? await session.attack(value, ms, { final, declined }) : await session.submit(value, ms, { final, declined });
      busy = false;
      if (res.kind === 'empty') return nudge('Type an answer — keep swinging until the clock runs out.');
      if (res.kind === 'cancelled') { stopClock(); toast('Out of time — your score is kept'); resultPanel(lastOutcome); return; }
      if (res.kind === 'ambiguous' || res.kind === 'suggest') return offer(res, value);
      if (res.kind === 'duplicate') return nudge('You’ve already played that answer on this hole. Try a different one — mulligan not used.');
      if (res.kind === 'practice') return practiceSwing(value);
      stopClock();
      if (res.result === 'timeout') { sfx.groan?.(); toast('Out of time — mulligan used, +1'); renderHud(); renderStrip(); lastOutcome = { ...res, attack: true, input: '' }; resultPanel(lastOutcome); return; }
      await playOut(res, { attack, input: value });
    }

    /** Unrecognised answer: no penalty, clock keeps running, try again. */
    function practiceSwing(typed) {
      view.practiceSwing(anim().practice);
      const hintEl = $('#hint', root);
      hintEl.className = 'hint practice';
      hintEl.innerHTML = `<b>Just a practice swing. Try again.</b> <button type="button" class="link-btn" id="reportBtn">Should “${esc(typed)}” count? Report it</button>`;
      $('#reportBtn', root).addEventListener('click', async (ev) => { await session.report(typed); ev.target.outerHTML = '<span class="muted" style="font-size:13px">Thanks — we’ll review it.</span>'; input.focus(); });
      input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
      input.select(); input.focus();
    }

    function offer(res, typed) {
      const opts = (res.options || []).map(o => typeof o === 'string' ? o : o.canonical);
      const hintEl = $('#hint', root);
      hintEl.className = 'hint suggest';
      hintEl.innerHTML = `${res.kind === 'suggest' ? 'Did you mean' : 'Which one?'} ${opts.map((o, i) => `<button type="button" class="chip-btn" data-i="${i}">${esc(o)}</button>`).join(' or ')}?
        <button type="button" class="link-btn" id="keepTyped">No — play “${esc(typed)}”</button>`;
      hintEl.querySelectorAll('.chip-btn').forEach(b => b.addEventListener('click', () => { input.value = opts[Number(b.dataset.i)]; send(opts[Number(b.dataset.i)]); }));
      $('#keepTyped', root).addEventListener('click', () => send(typed, { declined: true }));
      hintEl.querySelector('.chip-btn')?.focus();
    }

    async function timeUp() {
      if (animating) return;
      const value = input.value.trim();
      sfx.buzzer();
      if (!value) {
        if (attack) { busy = false; await send('', { final: true }); return; }
        const res = await session.timeout(); await playOut(res, { attack: false, input: '' }); return;
      }
      busy = false;
      await send(value, { final: true });   // accepted → scored; not recognised → out of time (triple bogey)
    }

    $('#ansForm', root).addEventListener('submit', (ev) => { ev.preventDefault(); send(input.value.trim()); });
    const skipQ = $('#skipQ', root);
    skipQ?.addEventListener('click', async () => {
      if (animating || busy) return;
      if (!confirmInline(skipQ, 'Pick up for +3?')) return;
      stopClock();
      const res = await session.skip();
      await playOut(res, { attack: false, input: '' });
    });
    $('#cancelAtk', root)?.addEventListener('click', () => { stopClock(); resultPanel(lastOutcome); });
    function nudge(msg) {
      const hintEl = $('#hint', root);
      hintEl.textContent = msg; hintEl.className = 'hint warn';
      input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
      input.focus();
    }
  }

  function confirmInline(btn, text) {
    if (btn.dataset.armed) return true;
    btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = text + ' Tap again';
    setTimeout(() => { delete btn.dataset.armed; btn.textContent = old; }, 3000);
    return false;
  }

  let lastOutcome = null;
  const causeOf = (attempt) => ['timeout', 'incorrect'].includes(attempt?.status) ? 'incorrect' : attempt?.status === 'skip' ? 'skip' : 'answer';
  const planFor = (h) => planHole(h.par, h.strokes, { hasWater: !!geom.water, rng: rngFor('plan', geom.number, h.attempts.length, daily.date), cause: causeOf(h.attempts.at(-1)), rarest: h.best?.tier === 'rarest' });
  const shownAnswer = (a, typed) => a.status === 'skip' ? 'Picked up' : a.status === 'timeout' ? 'Out of time' : typed || '—';

  /** Show only the typed answer, play the (already decided) score, then reveal rarity and result. */
  async function playOut(res, { attack, input }) {
    animating = true;
    const h = hole();
    lastOutcome = { ...res, attack, input };
    $('#panel', root).innerHTML = `
      <div class="reveal">
        <div class="yours">Your ${attack ? 'mulligan' : 'answer'}</div>
        <div class="answer">${esc(shownAnswer(res.attempt, input))}</div>
        <p class="muted suspense">${settings.get().reducedMotion || settings.get().autoSkip ? '' : 'Watch the shot…'}</p>
      </div>`;
    const plan = planFor(h);
    if (attack) setupHole({ snap: true });
    $('#skipPill', root).hidden = false;
    const instant = settings.get().reducedMotion || settings.get().autoSkip;
    const key = `${daily.date}:${h.number}:${h.attempts.length}`;
    if (instant) await view.playInstant(plan, key);
    else { if (!attack) await wait(250); await view.play(plan, key, { duration: durationFor(plan) }); }
    $('#skipPill', root).hidden = true;
    animating = false;
    renderHud(); renderStrip();
    resultPanel(lastOutcome);
  }

  function resultPanel(res) {
    const h = hole(), a = res.attempt;
    const r = resultFor(h.par, h.strokes);
    const isRarest = h.best?.tier === 'rarest' && (!res.attack || res.result === 'improved');
    const cls = isRarest ? 'special rarest' : r.rel < 0 ? 'under' : r.rel > 0 ? 'over' : '';
    let head = '';
    if (res.attack) head = res.result === 'improved' ? '<div class="kicker">Mulligan pays off — rarer answer!</div>' : res.result === 'timeout' ? '<div class="kicker">Mulligan ran out of time — one stroke added</div>' : '<div class="kicker">Not rarer — one stroke added</div>';
    const can = h.status === 'answered' && session.canAttack();
    const atMin = h.strokes <= minStrokes(h.par);
    $('#panel', root).innerHTML = `
      <div class="reveal">
        ${head}
        <div class="yours">Your answer</div>
        <div class="answer">${esc(a.status === 'correct' ? a.canonical : shownAnswer(a, res.input))}</div>
        <div class="pop">${a.status === 'correct' ? (a.rarest ? 'The single best answer to this question — nobody can beat it' : `${h.best?.estimated ? 'Estimated answer popularity' : 'Answer popularity'}: <b>${fmtShare(a.share)}</b>`) : a.status === 'timeout' ? 'No accepted answer before the clock ran out' : 'Picked up'}</div>
        ${isRarest ? `<div class="badge special rarest"><span class="name">The exclusive best answer!</span><span class="rel">${esc(r.label)} · ${relLabel(r.rel)}</span></div>`
                   : `<div class="badge ${cls}"><span class="name">${esc(r.label)}</span><span class="rel">${relLabel(r.rel)}</span></div>`}
        <div class="strokes-line">${h.strokes} stroke${h.strokes === 1 ? '' : 's'} on a par ${h.par}${h.best && res.attack && res.result !== 'improved' ? ` · still holding ${esc(h.best.canonical)}` : ''}</div>
        ${can ? `
          <div class="choice">
            <button class="btn btn-primary" id="bankBtn">Bank the score</button>
            <button class="btn btn-gold" id="atkBtn">Take a mulligan</button>
          </div>
          <p class="attack-note">Mulligan: give a different answer. Rarer → your score becomes the new result. Same, more common, a repeat or out of time → +1. Unrecognised answers are free practice swings. ${cfg.attacksPerRound === 1 ? 'One mulligan' : cfg.attacksPerRound + ' mulligans'} per round, only on a hole at par or worse.</p>`
        : `
          <div class="choice" style="grid-template-columns:1fr">
            <button class="btn btn-primary" id="contBtn">Continue</button>
          </div>
          ${h.best && atMin ? '<p class="attack-note">Best possible score on this hole — no mulligan needed.</p>' : ''}
          ${h.best && !atMin && round().attacksLeft === 0 ? '<p class="attack-note">Mulligan already used this round.</p>' : ''}
          ${h.best && !atMin && round().attacksLeft > 0 && h.strokes < h.par ? '<p class="attack-note">Under par — the mulligan is saved for a hole at par or worse.</p>' : ''}`}
      </div>`;
    $('#bankBtn', root)?.addEventListener('click', async () => { sfx.ui(); await session.bank(); afterHole(); });
    $('#contBtn', root)?.addEventListener('click', async () => { sfx.ui(); if (h.status === 'answered') await session.bank(); afterHole(); });
    $('#atkBtn', root)?.addEventListener('click', () => { sfx.ui(); questionPanel({ attack: true }); });
    if (isRarest && !res.celebrated) { res.celebrated = true; toast('Achievement: The Exclusive Answer', { gold: true, ms: 3200 }); }
    $('#bankBtn, #contBtn', root)?.focus({ preventScroll: true });
  }

  async function afterHole() {
    renderHud(); renderStrip();
    const h = hole();
    const rv = await session.reveal();
    const last = mode === 'daily' && round().current === round().holes.length - 1;
    const mine = h.best?.key;
    $('#panel', root).innerHTML = `
      <div class="reveal" style="text-align:left">
        <div class="kicker">Hole ${h.number} complete · ${resultFor(h.par, h.strokes).label}</div>
        <h2 class="question" style="font-size:22px">${esc(q().text)}</h2>
        ${rv ? `
          <div class="muted" style="font-size:14px">Most common answers${rv.estimated ? ' (estimated)' : ''}</div>
          <ul class="toplist">${rv.top.map(t => `<li class="${t.key === mine ? 'you' : ''}"><span>${esc(t.canonical)}${t.key === mine ? ' · you' : ''}</span><span>${fmtShare(t.share)}</span></li>`).join('')}</ul>
          <p class="est">${rv.total} accepted answers · the exclusive best answer is revealed when your round ends${rv.source ? ` · Source: ${esc(rv.source)}` : ''}</p>` : ''}
        <div class="choice" style="grid-template-columns:1fr">
          <button class="btn btn-primary btn-lg" id="nextBtn">${mode !== 'daily' ? 'Next practice hole ›' : last ? 'See your scorecard ›' : `Hole ${h.number + 1} ›`}</button>
        </div>
      </div>`;
    $('#nextBtn', root).focus({ preventScroll: true });
    $('#nextBtn', root).addEventListener('click', async () => {
      sfx.ui();
      if (mode !== 'daily') {
        session = newPracticeSession(service, cfg, practiceCategory, [q().id], round().attacksLeft);
        daily = session.daily;
        setupHole(); questionPanel(); return;
      }
      await session.next();
      if (round().finished) { onFinish?.(round()); return; }
      setupHole(); questionPanel();
    });
  }

  // ───────────── Start / resume ─────────────
  setupHole();
  const h = hole();
  if (h.status === 'pending') questionPanel();
  else if (h.status === 'answered') {
    const lastAttempt = h.attempts.at(-1);
    lastOutcome = { kind: 'scored', attempt: lastAttempt, attack: lastAttempt.type === 'attack', result: lastAttempt.result, input: lastAttempt.input };
    await view.playInstant(planFor(h), `${daily.date}:${h.number}:${h.attempts.length}`, { quiet: true });
    resultPanel(lastOutcome);
  } else {
    await view.playInstant(planFor(h), `${daily.date}:${h.number}:${h.attempts.length}`, { quiet: true });
    afterHole();
  }

  return () => { stopClock(); view.destroy(); };
}

export function todayKey(cfg) {
  const override = new URLSearchParams(location.search).get('date'); // demo: ?date=2026-12-03
  if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) return override;
  return new Intl.DateTimeFormat('en-CA', { timeZone: cfg.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function newPracticeSession(service, cfg, category, exclude, attacksLeft = null) {
  const qq = service.practiceQuestion(category, exclude);
  const par = { 1: 3, 2: 4, 3: 4, 4: 5 }[qq.difficulty] || 4;
  const daily = { date: 'practice', number: 0, courseId: 'range', holes: [{ par, questionId: qq.id }], questions: [qq] };
  const pcfg = { ...cfg, attacksPerRound: 3 };
  const s = new LocalSession({ service, cfg: pcfg, daily, mode: 'practice' });
  if (attacksLeft != null) s.round.attacksLeft = attacksLeft > 0 ? attacksLeft : 3; // refill after running out
  return s;
}

const wait = (ms) => new Promise(r => setTimeout(r, ms));
