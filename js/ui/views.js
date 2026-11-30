// Secondary screens: home, scorecard, practice, profile, how to play, settings, admin.
import { esc, $, $$, toast, fmtDate, fmtCountdown, DIFFICULTY } from './dom.js';
import { mountGame, todayKey } from './game.js';
import { store, settings } from '../game/store.js';
import { discardRound } from '../game/session.js';
import { profile, ACHIEVEMENTS } from '../game/profile.js';
import { shareText, scorecardImage, EMOJI, LEGEND } from '../game/share.js';
import { summarise, resultFor, fmtShare, fmtToPar, relLabel } from '../engine/scoring.js';
import { fmtHandicap, netScore } from '../engine/handicap.js';
import { secondsToRollover, dayIndex } from '../engine/daily.js';
import { saveConfig, resetConfig, validateBands, DEFAULT_CONFIG, BAND_PRESETS } from '../engine/config.js';
import { setSoundEnabled } from '../course/audio.js';
import { seedShares } from '../engine/bank.js';
import { tierFor, strokesForTier, minStrokes, assignBands } from '../engine/scoring.js';
import { designateRarest, validateExclusive } from '../engine/rarest.js';
import { rarestPins } from '../services/local-service.js';
const tierLabel = (t) => ({ rarest: '★ the rarest answer', eagle: 'eagle band', birdie: 'birdie band', par: 'par band', bogey: 'bogey band', double: 'double-bogey band' }[t] || '');

const SYMCLS = { hio: 'hio', albatross: 'albatross', eagle: 'eagle', birdie: 'birdie', par: '', bogey: 'bogey', double: 'double', triple: 'triple', quad: 'quad' };
const sym = (par, strokes) => { const r = resultFor(par, strokes); return `<span class="sym ${SYMCLS[r.code]}" title="${r.label}">${strokes}</span>`; };

// ───────────────────────── Home ─────────────────────────
export function homeView(root, { cfg, service }) {
  const key = todayKey(cfg);
  const number = dayIndex(key, cfg.launchDate) + 1;
  let saved = store.get(`rareway:round:${key}`);
  if (saved && service.todayQuestionIds) {
    const ids = service.todayQuestionIds(key);
    if (!ids || saved.holes.some((h, i) => h.questionId !== ids[i])) { discardRound(key); saved = null; }
  }
  const done = saved?.finished;
  const inProgress = saved && !done && saved.holes.some(h => h.strokes != null);
  const s = done ? summarise(saved) : null;
  root.innerHTML = `
    <section class="hero">
      <svg class="art" viewBox="0 0 460 300" aria-hidden="true">
        <defs><linearGradient id="fw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f6b52"/><stop offset="1" stop-color="#3f8a5c"/></linearGradient></defs>
        <path d="M30 300 C 120 220, 150 170, 250 140 S 390 90, 430 40 L 470 60 C 420 120, 330 150, 280 180 S 150 250, 120 300Z" fill="url(#fw)" opacity=".75"/>
        <ellipse cx="420" cy="52" rx="34" ry="18" fill="#5aa152" opacity=".9"/>
        <ellipse cx="368" cy="80" rx="16" ry="7" fill="#eadfbd" opacity=".85"/>
        <line x1="424" y1="50" x2="424" y2="8" stroke="#f4efe3" stroke-width="2"/><path d="M424 8 l22 7 -22 7z" fill="#c9a24a"/>
        <path d="M70 280 Q 230 -20 420 52" fill="none" stroke="#e3cf98" stroke-width="2" stroke-dasharray="4 6" opacity=".8"/>
      </svg>
      <div class="meta">Rareway #${String(number).padStart(3, '0')} · The Coastal Open · ${fmtDate(key)}</div>
      <h1>The rarest answers<br>go the furthest.</h1>
      <p class="lead">Nine general-knowledge questions. Nine holes. Every correct answer scores — but the less common your answer, the better your shot.</p>
      <div class="hero-actions">
        ${done ? `<a class="btn btn-gold btn-lg" href="#/scorecard/${key}">Today: ${fmtToPar(s.toPar)} · view scorecard</a>`
               : `<a class="btn btn-gold btn-lg" href="#/play">${inProgress ? 'Continue today’s round' : 'Play today’s round'}</a>`}
        <a class="btn btn-ghost" style="color:var(--cream);box-shadow:inset 0 0 0 1.5px rgba(244,239,227,.6)" href="#/practice">Practice Range <span class="beta-tag">Beta</span></a>
      </div>
      <div class="sub" id="countdown"></div>
    </section>
    ${service.mode === 'demo' ? '<p class="notice" style="margin-top:16px">Demo mode: answer popularity is a curated <b>estimate</b> until real player data exists. Rankings appear once Rareway is online — none are invented here.</p>' : ''}
    <div class="grid3">
      <div class="card"><div class="kicker">1 · Tee off</div><h3>Answer the question</h3><p>Every hole is an open question with many correct answers — “Name a European capital”, “Name a chemical element”.</p></div>
      <div class="card"><div class="kicker">2 · Go rare</div><h3>Rarity sets your score</h3><p>Every question hides <b>one rarest answer</b> — the only answer that makes a hole-in-one (or an albatross on a par 5). Everything else scores by how few players give it. Wrong guesses are free practice swings.</p></div>
      <div class="card"><div class="kicker">3 · Mulligan</div><h3>One retake per round</h3><p>Once a round, on a hole at par or worse, try a rarer answer. Land it and your score improves — miss and you drop a shot.</p></div>
    </div>
    <h2 class="section-title">The scoring</h2>
    ${scoringTable(cfg)}
    <p class="muted" style="font-size:14px">Each hole’s strokes are par plus the result (never fewer than one). Five par 4s, two par 3s and two par 5s — par 36.</p>`;
  const cd = $('#countdown', root);
  const tick = () => { cd.textContent = `New course in ${fmtCountdown(secondsToRollover(new Date(), cfg.timeZone))} (midnight UK time)`; };
  tick();
  const t = setInterval(tick, 1000);
  return () => clearInterval(t);
}

export function scoringTable(cfg) {
  const b = cfg.bands, pc = (x) => `${+(x * 100).toFixed(2)}%`;
  const dbl = Math.max(0, 1 - b.eagle - b.birdie - b.par - b.bogey);
  return `<table class="rules">
    <thead><tr><th>Result</th><th>How</th><th style="text-align:center">Par 3</th><th style="text-align:center">Par 4</th><th style="text-align:center">Par 5</th></tr></thead>
    <tbody>
      <tr class="rarest-row"><td><span class="sym hio">★</span> <b>The rarest answer</b></td><td>The one designated answer — exclusive</td><td align="center"><b>1</b></td><td align="center"><b>1</b></td><td align="center"><b>2</b></td></tr>
      <tr><td><span class="sym eagle">E</span> Eagle</td><td>The rarest ${pc(b.eagle)} of the remaining answers</td><td align="center">—</td><td align="center">2</td><td align="center">3</td></tr>
      <tr><td><span class="sym birdie">B</span> Birdie</td><td>The next ${pc(b.birdie)} (on a par 3, eagle answers score a birdie)</td><td align="center">2</td><td align="center">3</td><td align="center">4</td></tr>
      <tr><td><span class="sym">P</span> Par</td><td>The next ${pc(b.par)}</td><td align="center">3</td><td align="center">4</td><td align="center">5</td></tr>
      <tr><td><span class="sym bogey">B</span> Bogey</td><td>The next ${pc(b.bogey)}</td><td align="center">4</td><td align="center">5</td><td align="center">6</td></tr>
      <tr><td><span class="sym double">D</span> Double bogey</td><td>The most common ${pc(dbl)} — the obvious answers</td><td align="center">5</td><td align="center">6</td><td align="center">7</td></tr>
      <tr><td><span class="sym triple">T</span> Triple bogey</td><td>No accepted answer before the ${cfg.shotClock}-second clock runs out, or picked up</td><td align="center">6</td><td align="center">7</td><td align="center">8</td></tr>
    </tbody></table>
    <p class="muted" style="font-size:14px;margin-top:8px">Answers are ranked from rarest to most common; the percentages are shares of all the answers players give. Unrecognised answers are <b>just a practice swing</b>: no penalty, the clock keeps running, try again.</p>`;
}

// ───────────────────────── Play / Practice ─────────────────────────
export async function playView(root, ctx) {
  return mountGame(root, { ...ctx, mode: 'daily', onFinish: (round) => { store.set(`rareway:round:${round.date}`, round); if (round.mode === 'daily') { const res = profile.recordRound(round, ctx.cfg); sessionStorage.setItem('rareway:justFinished', JSON.stringify({ date: round.date, unlocked: res.unlocked.map(a => a.name), before: res.before, after: res.after, isNewBest: res.isNewBest, bestBefore: res.bestBefore })); } location.hash = `#/scorecard/${round.date}`; } });
}

export async function practiceView(root, ctx) {
  const cats = ctx.service.categories();
  const chosen = sessionStorage.getItem('rareway:practiceCat') || '';
  root.innerHTML = `
    <div class="kicker">Practice Range <span class="beta-tag">Beta</span></div>
    <h1 class="section-title" style="margin-top:0">Unlimited practice holes</h1>
    <p class="muted">Random questions, instant feedback. Nothing here affects the daily leaderboard or your handicap.</p>
    <div class="cats" role="group" aria-label="Category">
      <button type="button" data-cat="" aria-pressed="${!chosen}">All categories</button>
      ${cats.map(c => `<button type="button" data-cat="${esc(c)}" aria-pressed="${chosen === c}">${esc(c)}</button>`).join('')}
    </div>
    <div id="pgame"></div>`;
  $$('.cats button', root).forEach(b => b.addEventListener('click', () => { sessionStorage.setItem('rareway:practiceCat', b.dataset.cat); practiceView(root, ctx); }));
  return mountGame($('#pgame', root), { ...ctx, mode: 'practice', practiceCategory: chosen || null });
}

// ───────────────────────── Scorecard ─────────────────────────
export async function scorecardView(root, { cfg, date, service }) {
  const round = store.get(`rareway:round:${date}`);
  if (!round || !round.finished) { root.innerHTML = `<div class="panel"><p>No finished round for ${esc(date)}.</p><a class="btn btn-primary" href="#/play">Play today’s round</a></div>`; return; }
  const s = summarise(round);
  const just = JSON.parse(sessionStorage.getItem('rareway:justFinished') || 'null');
  const fresh = just && just.date === date ? just : null;
  const hcp = profile.handicap(cfg);
  const history = profile.history();
  const p = profile.data();
  const prevBest = fresh ? fresh.bestBefore : history.filter(r => r.date !== date && r.official).reduce((m, r) => (m == null || r.strokes < m ? r.strokes : m), null);
  const qs = round.holes.map((h, i) => ({ q: round.questions?.[i]?.text || '' }));
  const net = netScore(s.strokes, fresh?.before?.index ?? hcp.index);

  root.innerHTML = `
    <div class="final">
      <section class="final-head">
        <div>
          <div class="meta">Rareway #${String(round.number).padStart(3, '0')} · The Coastal Open · ${fmtDate(date)}</div>
          <div class="big ${s.toPar < 0 ? 'under' : ''}">${fmtToPar(s.toPar)}</div>
          <div style="margin-top:6px;color:rgba(244,239,227,.85)">${s.strokes} strokes · par ${s.coursePar}${net != null ? ` · net ${net}` : ''}</div>
        </div>
        <div style="text-align:right">
          <a class="btn btn-gold" href="#share" id="jumpShare">Share scorecard</a>
        </div>
      </section>

      <div class="scorestrip">
        <table class="sc" aria-label="Final scorecard">
          <thead><tr><th>Hole</th>${round.holes.map(h => `<th>${h.number}</th>`).join('')}<th>Total</th></tr></thead>
          <tbody>
            <tr><td>Par</td>${round.holes.map(h => `<td>${h.par}</td>`).join('')}<td class="tot">${s.coursePar}</td></tr>
            <tr><td>Score</td>${round.holes.map(h => `<td>${sym(h.par, h.strokes)}</td>`).join('')}<td class="tot">${s.strokes}</td></tr>
            <tr><td>To par</td>${round.holes.map(h => `<td class="${h.strokes < h.par ? 'warn' : ''}" style="${h.strokes < h.par ? 'color:var(--under)' : ''}">${fmtToPar(h.strokes - h.par)}</td>`).join('')}<td class="tot">${fmtToPar(s.toPar)}</td></tr>
          </tbody>
        </table>
        <div class="legend"><span><span class="sym albatross">★</span> The rarest answer</span><span><span class="sym eagle">2</span> Eagle</span><span><span class="sym birdie">3</span> Birdie</span><span><span class="sym">4</span> Par</span><span><span class="sym bogey">5</span> Bogey</span><span><span class="sym double">6</span> Double bogey</span><span><span class="sym triple">7</span> Triple+</span></div>
      </div>

      <div class="stats">
        <div class="stat ${s.rarestFound.length ? 'rarest-stat' : ''}"><div class="k">${s.rarestFound.length ? '★ The rarest answer' : 'Rarest answer'}</div><div class="v">${s.rarest ? esc(s.rarest.canonical) : '—'}</div><div class="s">${s.rarestFound.length ? `Found on ${s.rarestFound.map(r => 'hole ' + r.hole).join(' & ')} — the single best answer` : s.rarest ? `${fmtShare(s.rarest.share)}${s.rarest.estimated ? ' (estimated)' : ''} · hole ${s.rarest.hole}` : 'No accepted answers'}</div></div>
        <div class="stat"><div class="k">Best hole</div><div class="v">${s.bestHole ? `Hole ${s.bestHole.hole}` : '—'}</div><div class="s">${s.bestHole ? `${resultFor(s.bestHole.par, s.bestHole.strokes).label} · ${relLabel(s.bestHole.rel)}` : ''}</div></div>
        <div class="stat"><div class="k">Mulligan</div><div class="v">${s.attacksUsed ? `${s.attacksImproved}/${s.attacksUsed}` : 'Not used'}</div><div class="s">${s.attacksUsed ? `${Math.round(s.attackSuccessRate * 100)}% success` : 'Mulligan not used'}</div></div>
        <div class="stat"><div class="k">Personal best</div><div class="v">${prevBest == null ? 'First round' : s.strokes < prevBest ? 'New best!' : `${prevBest} strokes`}</div><div class="s">${prevBest == null ? 'This sets your benchmark' : s.strokes < prevBest ? `Beat ${prevBest} by ${prevBest - s.strokes}` : `${s.strokes - prevBest} off your best`}</div></div>
        <div class="stat"><div class="k">Rareway Handicap</div><div class="v">${fmtHandicap(hcp.index)}${hcp.provisional && hcp.index != null ? ' <span style="font-size:14px" class="muted">prov.</span>' : ''}</div><div class="s">${fresh && fresh.before?.index != null && hcp.index != null ? `Was ${fmtHandicap(fresh.before.index)} → ${hcp.index < fresh.before.index ? 'down' : hcp.index > fresh.before.index ? 'up' : 'unchanged'}` : hcp.index == null ? `${Math.max(0, cfg.handicap.minRounds - hcp.rounds)} more round(s) for a provisional handicap` : `${hcp.rounds} rounds counted`}</div></div>
        <div class="stat"><div class="k">Global ranking</div><div class="v">${service.mode === 'demo' ? '—' : '…'}</div><div class="s">${service.mode === 'demo' ? 'Shown when online — demo mode never invents rankings' : 'Loading'}</div></div>
        <div class="stat"><div class="k">Friends ranking</div><div class="v">—</div><div class="s">Join a Private Clubhouse (Phase 3)</div></div>
      </div>

      <section class="panel" id="answersPanel">
        <div class="kicker">Your answers and every accepted answer</div>
        <p class="muted" style="margin:4px 0 12px;font-size:14px">Open a hole to see what you played and every answer we accepted, with its popularity and the result it would have scored on that hole.</p>
        ${round.holes.map((h, i) => `
          <details class="hole-ans" data-i="${i}">
            <summary>
              <span class="ha-num">${h.number}</span>
              <span class="ha-q">${esc(qs[i]?.q || '')}<small>Par ${h.par} · ${resultFor(h.par, h.strokes).label}</small></span>
              <span class="ha-you">${h.best ? esc(h.best.canonical) + (h.best.tier === 'rarest' ? ' ★' : '') : h.attempts[0]?.status === 'skip' ? 'Picked up' : 'Out of time'}</span>
              <span class="sym ${SYMCLS[resultFor(h.par, h.strokes).code]}">${h.strokes}</span>
            </summary>
            <div class="ha-body">
              <ol class="ha-plays">${h.attempts.map(at => `<li>${at.type === 'attack' ? '<b>Mulligan</b> ' : '<b>Shot</b> '}
                ${at.status === 'skip' ? 'Picked up' : at.status === 'timeout' ? 'Out of time' : esc(at.canonical || at.input || '—')}
                ${at.status === 'correct' ? ` · ${fmtShare(at.share)} · ${tierLabel(at.tier)}` : at.status === 'timeout' ? ' · <span class="warn">out of time</span>' : ''}
                ${at.type === 'attack' ? ` → ${{ improved: 'improved', 'not-rarer': '+1 stroke' }[at.result] || ''}` : ''}
                → ${at.strokesAfter} stroke${at.strokesAfter === 1 ? '' : 's'}</li>`).join('')}</ol>
              <div class="ha-list" data-loaded="0"><p class="muted">Loading…</p></div>
            </div>
          </details>`).join('')}
      </section>

      <section class="share-box" id="share">
        <div class="kicker">Share — spoiler-free</div>
        <pre id="shareText">${esc(shareText(round))}</pre>
        <div class="share-actions">
          <button class="btn btn-primary" id="shareBtn">Share…</button>
          <button class="btn btn-ghost" id="copyBtn">Copy</button>
          <a class="btn btn-ghost" id="waBtn" target="_blank" rel="noopener">WhatsApp</a>
          <button class="btn btn-ghost" id="imgBtn">Download image</button>
        </div>
        <div class="legend">${LEGEND.map(([e, l]) => `<span>${e} ${l}</span>`).join('')}</div>
      </section>
      ${fresh?.unlocked?.length ? `<section class="panel"><div class="kicker">Achievements unlocked</div><p>${fresh.unlocked.map(esc).join(' · ')}</p></section>` : ''}
      <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-primary" href="#/practice">Keep playing on the Practice Range</a><a class="btn btn-ghost" href="#/profile">Profile & handicap</a></div>
    </div>`;

  const text = shareText(round);
  $('#waBtn', root).href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  $('#copyBtn', root).addEventListener('click', async () => { try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); } catch { toast('Copy failed — select the text above'); } });
  $('#shareBtn', root).addEventListener('click', async () => {
    if (navigator.share) { try { await navigator.share({ text }); } catch { /* cancelled */ } }
    else { try { await navigator.clipboard.writeText(text); toast('Copied — paste it anywhere'); } catch { toast('Select the text above to share'); } }
  });
  $('#imgBtn', root).addEventListener('click', async () => {
    const blob = await scorecardImage(round);
    const file = new File([blob], `rareway-${round.number}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch { /* fall through */ } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  // Full answer lists load when a hole is opened (online: only after the round is finished).
  let allAnswers = null;
  const loadAll = async () => { if (!allAnswers) allAnswers = service.mode === 'demo' ? round.holes.map(h => service.allAnswers(h.questionId, round.date)) : (await service.roundAnswers(round.id)).holes.map(x => x.answers); return allAnswers; };
  $$('.hole-ans', root).forEach(d => d.addEventListener('toggle', async () => {
    const box = $('.ha-list', d);
    if (!d.open || box.dataset.loaded === '1') return;
    const i = Number(d.dataset.i), h = round.holes[i];
    let list;
    try { list = (await loadAll())[i]; } catch (e) { box.innerHTML = `<p class="warn">Couldn’t load answers: ${esc(e.message)}</p>`; return; }
    const mine = new Set(h.attempts.filter(a => a.key).map(a => a.key));
    const estimated = list.some(a => a.estimated);
    box.dataset.loaded = '1';
    box.innerHTML = `
      <div class="ha-tools"><input type="search" placeholder="Search ${list.length} accepted answers…" aria-label="Search accepted answers"><span class="muted">${estimated ? 'Popularity is estimated' : 'Popularity from players'} · result shown for par ${h.par}</span></div>
      <div class="ha-scroll"><table class="admin ha-table"><thead><tr><th>#</th><th>Answer</th><th style="text-align:right">Popularity</th><th>Would score</th></tr></thead>
      <tbody>${list.slice().sort((x, y) => (y.rarest - x.rarest) || (y.share - x.share)).map((a, n) => { const st = strokesForTier(h.par, tierFor(a.band ?? 'bogey', a.rarest, h.par)); const r = resultFor(h.par, st); return `<tr class="${mine.has(a.key) ? 'you' : ''} ${a.rarest ? 'rarest-row' : ''}" data-s="${esc(a.canonical.toLowerCase())}"><td>${a.rarest ? '★' : n}</td><td>${esc(a.canonical)}${a.rarest ? '<span class="rarest-tag">The rarest answer</span>' : ''}${mine.has(a.key) ? ' <b>· you</b>' : ''}</td><td style="text-align:right">${fmtShare(a.share)}</td><td><span class="sym ${SYMCLS[r.code]}">${st}</span> ${r.label}</td></tr>`; }).join('')}</tbody></table></div>`;
    const inp = $('input', box), rows = $$('tbody tr', box);
    inp.addEventListener('input', () => { const t = inp.value.trim().toLowerCase(); rows.forEach(r => { r.hidden = t && !r.dataset.s.includes(t); }); });
  }));

  if (service.mode === 'online') {
    service.leaderboard(date).then(lb => {
      const tile = $$('.stat', root).find(t => t.textContent.includes('Global ranking'));
      if (!tile || !lb?.me) return;
      const top = lb.me.percentile;
      tile.querySelector('.v').textContent = `${lb.me.rank} of ${lb.total}`;
      tile.querySelector('.s').textContent = `Top ${top}% today`;
      $('#shareText', root).textContent = shareText(round, { rank: `Top ${top}%` });
    }).catch(() => {});
  }
  $('#jumpShare', root).addEventListener('click', (e) => { e.preventDefault(); $('#share', root).scrollIntoView({ behavior: 'smooth' }); });
  if (fresh) {
    if (fresh.unlocked?.length) setTimeout(() => toast(`Achievement: ${fresh.unlocked[0]}`, { gold: true, ms: 3500 }), 600);
    sessionStorage.removeItem('rareway:justFinished');
  }
}

// ───────────────────────── Profile ─────────────────────────
export function profileView(root, { cfg }) {
  const history = profile.history().filter(r => r.official).sort((a, b) => a.date.localeCompare(b.date));
  const hcp = profile.handicap(cfg);
  const p = profile.data();
  const avg = history.length ? (history.reduce((s, r) => s + r.strokes, 0) / history.length).toFixed(1) : '—';
  // Handicap history: index after each round
  const series = history.map(r => ({ date: r.date, diff: r.strokes - (r.coursePar || 36) }));
  root.innerHTML = `
    <div class="kicker">Player profile</div>
    <h1 class="section-title" style="margin-top:0">Your game</h1>
    <div class="stats">
      <div class="stat"><div class="k">Rareway Handicap</div><div class="v">${fmtHandicap(hcp.index)}</div><div class="s">${hcp.index == null ? `${Math.max(0, cfg.handicap.minRounds - hcp.rounds)} more round(s) needed` : hcp.provisional ? `Provisional · best ${hcp.used} of ${hcp.rounds}` : `Best ${cfg.handicap.best} of last ${cfg.handicap.window}`}</div></div>
      <div class="stat"><div class="k">Rounds played</div><div class="v">${history.length}</div></div>
      <div class="stat"><div class="k">Best round</div><div class="v">${p.bestStrokes ?? '—'}</div><div class="s">strokes</div></div>
      <div class="stat"><div class="k">Scoring average</div><div class="v">${avg}</div></div>
    </div>
    <section class="panel" style="margin-top:14px">
      <div class="kicker">Score differentials (strokes − par)</div>
      ${history.length < 2 ? '<p class="muted">Play at least two daily rounds to see your trend.</p>' : chartSvg(series)}
    </section>
    <h2 class="section-title">Achievements</h2>
    <div class="ach">${ACHIEVEMENTS.map(a => `<div class="a ${p.achievements[a.id] ? '' : 'locked'}"><div class="medal">${p.achievements[a.id] ? '★' : '·'}</div><div><b>${esc(a.name)}</b><div class="muted" style="font-size:13px">${esc(a.desc)}${a.online ? ' · online' : ''}</div></div></div>`).join('')}</div>
    <h2 class="section-title">Round history</h2>
    ${history.length ? `<table class="admin"><thead><tr><th>Date</th><th>#</th><th>Strokes</th><th>To par</th><th>Rarest answer</th></tr></thead><tbody>${history.slice().reverse().map(r => `<tr><td><a href="#/scorecard/${r.date}">${fmtDate(r.date)}</a></td><td>${r.number}</td><td>${r.strokes}</td><td>${fmtToPar(r.toPar)}</td><td>${r.rarest ? esc(r.rarest.canonical) : '—'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No rounds yet.</p>'}
    <p class="muted" style="font-size:13px;margin-top:18px">The Rareway Handicap is a game-specific index inspired by golf — not an official golf handicap. It is your average of the best 8 score differentials from your last 20 Daily Nine rounds (provisional until you have 20).</p>`;
}

function chartSvg(series) {
  const W = 640, H = 180, pad = 28;
  const vals = series.map(s => s.diff);
  const lo = Math.min(...vals, -2), hi = Math.max(...vals, 2);
  const x = (i) => pad + (i / Math.max(1, series.length - 1)) * (W - pad * 2);
  const y = (v) => pad + (hi - v) / (hi - lo || 1) * (H - pad * 2);
  // Rolling handicap (best 40% / best 8 of 20) for the trend line
  const trend = series.map((_, i) => { const w = vals.slice(Math.max(0, i - 19), i + 1).sort((a, b) => a - b); const n = w.length < 20 ? Math.max(1, Math.round(w.length * 0.4)) : 8; return w.slice(0, n).reduce((a, b) => a + b, 0) / n; });
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Score differential chart">
    <line x1="${pad}" x2="${W - pad}" y1="${y(0)}" y2="${y(0)}" stroke="#d8d0bc" stroke-dasharray="4 4"/>
    <text x="${W - pad}" y="${y(0) - 6}" text-anchor="end" font-size="11" fill="#6f7773">par</text>
    <polyline fill="none" stroke="#c9a24a" stroke-width="2.5" points="${trend.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>
    ${series.map((s, i) => `<circle cx="${x(i)}" cy="${y(s.diff)}" r="4" fill="${s.diff < 0 ? '#b3322b' : '#123a2c'}"><title>${s.date}: ${fmtToPar(s.diff)}</title></circle>`).join('')}
  </svg><div class="legend"><span>● round</span><span style="color:#c9a24a">— handicap trend</span></div>`;
}

// ───────────────────────── How to play ─────────────────────────
export function howView(root, { cfg }) {
  root.innerHTML = `
    <div class="kicker">How to play</div>
    <h1 class="section-title" style="margin-top:0">Nine holes. Nine questions. Go rare.</h1>
    <div class="grid3" style="margin-top:10px">
      <div class="card"><h3>The course</h3><p>Every day at midnight UK time everyone gets the same nine questions — five par 4s, two par 3s and two par 5s (par 36). Each round has two accessible questions (the par 3s), four moderate, two difficult and one exceptional (hole 8).</p></div>
      <div class="card"><h3>Your answer is your shot</h3><p>Questions have many correct answers. The rarer your correct answer among all players, the better the shot. Spelling, capitals and punctuation are forgiven; small typos are accepted when they can’t be mistaken for another answer.</p></div>
      <div class="card"><h3>One rarest answer</h3><p>Hidden in every question is a single designated rarest answer — the only way to make a hole-in-one (an albatross on a par 5). It’s chosen before the day opens and revealed when your round ends.</p></div>
      <div class="card"><h3>${cfg.shotClock} seconds a shot</h3><p>Unrecognised answers are just a practice swing — no penalty, keep trying until the clock runs out. No accepted answer in time, or picking up, is a triple bogey.</p></div>
      <div class="card"><h3>Fewest strokes wins</h3><p>Ties are broken by most holes under par, then lowest combined answer popularity.</p></div>
    </div>
    <h2 class="section-title">Scoring</h2>
    ${scoringTable(cfg)}
    <h2 class="section-title">Mulligan</h2>
    <div class="panel">
      <p>You get <b>one mulligan</b> per round, on a hole you’ve scored <b>par or worse</b>. After a correct answer you can <b>bank</b> your score or take your <b>mulligan</b> and give a different answer to the same question:</p>
      <ul>
        <li><b>Rarer answer</b> (one that scores better than the one you hold — including the rarest answer) — your score becomes the new answer’s score.</li>
        <li><b>Equally rare, more common or the same answer again</b> — one stroke added.</li>
        <li><b>Unrecognised</b> — a free practice swing; try again. <b>Out of time</b> — one stroke added. Closing the mulligan doesn’t stop its clock.</li>
      </ul>
      <p class="muted">Once you play an accepted answer the mulligan is used, whatever the result. It can’t be used on a hole under par, it isn’t available once you’ve made the best possible score on a hole, and an unused mulligan expires at the end of the round. If your answer is ambiguous (for example “Roosevelt”), you’ll be asked to be more specific — no penalty, mulligan not used.</p>
    </div>
    <h2 class="section-title">Rarity — estimated vs measured</h2>
    <div class="panel"><p>Popularity is <b>frozen before each day’s course opens</b>, so everyone gets the same score for the same answer. Until enough people have played, popularity comes from curated estimates and is always labelled <i>estimated</i>. As real data arrives, estimates are blended with what players actually answered on previous days.</p>
    <p>Think an answer should count? Use <b>Report it</b> after a practice swing. Accepted answers are added from the next day, so scoring never changes mid-competition.</p></div>
    <h2 class="section-title">Rareway Handicap</h2>
    <div class="panel"><p>Your handicap is the average of your best 8 score differentials (strokes minus course par) from your last 20 daily rounds — provisional until you’ve played 20. Net score = gross − handicap, so players of different knowledge levels can compete. It’s a game handicap, not an official golf one.</p></div>
    <h2 class="section-title">Shareable scorecard</h2>
    <div class="panel"><div class="legend" style="font-size:15px">${LEGEND.map(([e, l]) => `<span>${e} ${l}</span>`).join('')}</div></div>
    <h2 class="section-title">Data credits</h2>
    <div class="panel" style="font-size:14px"><p>Some questions and answer lists are built from open datasets:</p>
      <ul>
        <li>Place data from <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>, licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</li>
        <li>Species data from the <a href="https://doi.org/10.15468/39omei" target="_blank" rel="noopener">GBIF Backbone Taxonomy</a> (GBIF Secretariat) and the <a href="https://www.catalogueoflife.org/" target="_blank" rel="noopener">Catalogue of Life</a>, both CC BY 4.0.</li>
        <li><a href="https://wordnet.princeton.edu/" target="_blank" rel="noopener">WordNet 3.1</a> © Princeton University. WordNet is provided “as is” without warranty.</li>
        <li>Food data from U.S. Department of Agriculture, Agricultural Research Service, <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">FoodData Central</a>.</li>
        <li>Also: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>, <a href="https://musicbrainz.org/" target="_blank" rel="noopener">MusicBrainz</a>, <a href="https://github.com/openfootball" target="_blank" rel="noopener">OpenFootball</a> and <a href="https://openlibrary.org/" target="_blank" rel="noopener">Open Library</a> (public domain / CC0).</li>
      </ul>
      <p class="muted">Rareway selects and ranks these facts into questions; popularity figures are Rareway’s own estimates.</p></div>`;
}

// ───────────────────────── Settings ─────────────────────────
export function settingsView(root, { onChange, cfg }) {
  const s = settings.get();
  root.innerHTML = `
    <div class="kicker">Settings</div>
    <h1 class="section-title" style="margin-top:0">Settings</h1>
    <div class="panel">
      <div class="form-row"><label for="sSound">Sound effects<small>Swing, landing, crowd reactions</small></label><input class="switch" type="checkbox" id="sSound" ${s.sound ? 'checked' : ''}></div>
      <div class="form-row"><label for="sMotion">Reduced motion<small>No ball flight or camera movement — results appear instantly with shot tracers</small></label><input class="switch" type="checkbox" id="sMotion" ${s.reducedMotion ? 'checked' : ''}></div>
      <div class="form-row"><label for="sSkip">Always skip animations<small>Keep motion, but jump straight to each result</small></label><input class="switch" type="checkbox" id="sSkip" ${s.autoSkip ? 'checked' : ''}></div>
      <div class="form-row"><label for="sSpeed">Animation speed</label><select id="sSpeed">${[1, 1.5, 2].map(v => `<option value="${v}" ${s.speed === v ? 'selected' : ''}>${v}×</option>`).join('')}</select></div>
    </div>
    <h2 class="section-title">Your data</h2>
    <div class="panel">
      <div class="form-row"><label>Export your rounds<small>Download everything stored on this device</small></label><button class="btn btn-ghost" id="exportBtn">Export JSON</button></div>
      <div class="form-row"><label>Reset today’s round<small>Clears today’s answers so you can replay today’s course from hole 1</small></label><button class="btn btn-primary" id="resetToday">Reset today</button></div>
      <div class="form-row"><label>Reset everything on this device<small>Deletes all rounds, history, handicap and achievements stored here</small></label><button class="btn btn-ghost" id="resetBtn" style="color:var(--bad);box-shadow:inset 0 0 0 1.5px var(--bad)">Reset</button></div>
    </div>`;
  const save = () => { const n = settings.set({ sound: $('#sSound').checked, reducedMotion: $('#sMotion').checked, autoSkip: $('#sSkip').checked, speed: Number($('#sSpeed').value) }); setSoundEnabled(n.sound); onChange?.(n); toast('Saved'); };
  ['#sSound', '#sMotion', '#sSkip', '#sSpeed'].forEach(id => $(id, root).addEventListener('change', save));
  $('#exportBtn', root).addEventListener('click', () => downloadJson('rareway-data.json', exportLocal()));
  $('#resetToday', root).addEventListener('click', () => {
    const key = todayKey(cfg);
    discardRound(key);
    sessionStorage.removeItem('rareway:justFinished');
    toast('Today’s round has been reset');
    location.hash = '#/play';
  });
  $('#resetBtn', root).addEventListener('click', (e) => {
    if (!e.target.dataset.armed) { e.target.dataset.armed = 1; e.target.textContent = 'Tap again to confirm'; return; }
    for (const k of store.keys('rareway:')) if (k !== 'rareway:settings') store.remove(k);
    toast('Device data reset'); location.hash = '#/';
  });
}

function exportLocal() { const out = {}; for (const k of store.keys('rareway:')) out[k] = store.get(k); return out; }
function downloadJson(name, data) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

// ───────────────────────── Admin (prototype) ─────────────────────────
export async function adminView(root, { cfg, onConfig, service }) {
  if (service.mode !== 'demo') { root.innerHTML = '<div class="panel"><p>Online administration uses the <code>rw_admin_*</code> functions (see README → Administration). This prototype page only edits demo-mode data.</p></div>'; return; }
  const { QUESTIONS } = await import('../../data/questions.js');
  const bd = cfg.bands;
  const disputes = store.get('rareway:disputes', []);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: cfg.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const pins = rarestPins.get();
  const rows = QUESTIONS.map(q => {
    const sh = seedShares(q);
    const des = designateRarest(q, sh, today, pins[q.id] || q.rarest || null);
    const problems = validateExclusive(q, sh, des, cfg.bands);
    const par = 4;
    const band = assignBands(q.answers.map(a => a.key), sh, des, cfg.bands);
    const exp = q.answers.reduce((s, a) => s + sh[a.key] * (strokesForTier(par, tierFor(band[a.key], a.key === des, par)) - par), 0);
    return { q, n: q.answers.length, des, desName: q.answers.find(a => a.key === des)?.c, pinned: !!pins[q.id], ok: problems.length === 0, problems, exp };
  });
  const invalid = rows.filter(r => !r.ok);
  root.innerHTML = `
    <div class="kicker">Administration · prototype</div>
    <h1 class="section-title" style="margin-top:0">Admin dashboard</h1>
    <p class="notice">In production this page sits behind Supabase Auth with an <code>admin</code> role and uses <code>rw_admin_set_config</code>, <code>rw_admin_set_rarest</code>, <code>rw_admin_resolve_dispute</code> and <code>rw_admin_unrecognised</code>. In demo mode, changes are stored on this device only. Thresholds and the rarest answers are frozen into each day’s snapshot when it opens — changes apply to days not yet opened.</p>
    <div class="panel" style="margin-top:12px"><b>${invalid.length ? `⚠ ${invalid.length} question(s) fail rarest-answer validation` : `✓ Validation passed: all ${rows.length} questions have exactly one answer that can make the minimum score (today’s designations)`}</b>${invalid.length ? `<ul>${invalid.flatMap(r => r.problems).map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div>
    <h2 class="section-title">Scoring bands</h2>
    <form class="panel" id="thrForm">
      <p class="muted" style="font-size:13px;margin-top:0">Answers other than the rarest are ranked rarest → most common. Each band takes this share of player responses, in order; double bogey takes the rest. Simulated balance: <code>npm run simulate</code>.</p>
      <div class="row-actions" style="justify-content:flex-start;margin-bottom:8px">${Object.entries(BAND_PRESETS).map(([id, p]) => `<button class="btn btn-quiet preset" type="button" data-p="${id}">${esc(p.label)}</button>`).join('')}</div>
      ${['eagle', 'birdie', 'par', 'bogey'].map(k => `<div class="form-row"><label for="t-${k}">${k[0].toUpperCase() + k.slice(1)} band<small>Default ${+(DEFAULT_CONFIG.bands[k] * 100).toFixed(2)}%</small></label><span><input class="num" id="t-${k}" type="number" step="0.1" min="0" max="100" value="${+(bd[k] * 100).toFixed(3)}"> %</span></div>`).join('')}
      <div class="form-row"><label for="t-tout">Out of time / pick up (strokes over par)</label><input class="num" id="t-tout" type="number" min="1" max="6" value="${cfg.timeoutRel}"></div>
      <div class="form-row"><label for="t-mpen">Mulligan not rarer, repeated or out of time (+ strokes)</label><input class="num" id="t-mpen" type="number" min="0" max="3" value="${cfg.attackSameOrWorsePenalty}"></div>
      <div class="form-row"><label for="t-mrel">Mulligan allowed from (strokes vs par, 0 = par or worse)</label><input class="num" id="t-mrel" type="number" min="-3" max="3" value="${cfg.mulliganMinRel}"></div>
      <div class="form-row"><label for="t-clock">Shot clock (seconds)</label><input class="num" id="t-clock" type="number" min="5" max="120" value="${cfg.shotClock}"></div>
      <div class="form-row"><label for="t-atk">Mulligans per round</label><input class="num" id="t-atk" type="number" min="0" max="9" value="${cfg.attacksPerRound}"></div>
      <div class="form-row"><label for="t-prior">Smoothing prior (virtual plays per estimate)</label><input class="num" id="t-prior" type="number" min="0" value="${cfg.smoothingPrior}"></div>
      <div class="row-actions"><button class="btn btn-quiet" type="button" id="thrReset">Restore defaults</button><button class="btn btn-primary" type="submit">Save</button></div>
      <div class="hint" id="thrHint"></div>
    </form>
    <h2 class="section-title">Reported answers (${disputes.length})</h2>
    ${disputes.length ? `<table class="admin"><thead><tr><th>When</th><th>Question</th><th>Answer given</th><th>Hole</th></tr></thead><tbody>${disputes.map(d => `<tr><td>${new Date(d.at).toLocaleString('en-GB')}</td><td>${esc(QUESTIONS.find(q => q.id === d.questionId)?.q || d.questionId)}</td><td><b>${esc(d.input)}</b></td><td>${d.hole}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No reports yet.</p>'}
    <h2 class="section-title">Question bank (${QUESTIONS.length}; ${QUESTIONS.filter(q => q.active !== false).length} active)</h2>
    <p class="muted" style="font-size:13px">“Rarest today” = the one answer that can make the minimum score today (rotates daily unless pinned — admin eyes only). “Exp.” = expected score vs par on a par 4 if players answered in proportion to estimated popularity (no time-outs).</p>
    <div style="overflow-x:auto"><table class="admin"><thead><tr><th>ID</th><th>Question</th><th>Cat.</th><th>Diff.</th><th>Answers</th><th>Rarest today</th><th>Valid</th><th>Exp.</th><th>Status</th><th>Verified</th><th>Source</th></tr></thead>
    <tbody>${rows.map(r => `<tr><td><code>${r.q.id}</code></td><td>${esc(r.q.q)}</td><td>${esc(r.q.category)}</td><td>${DIFFICULTY[r.q.difficulty]}</td><td>${r.n}</td>
      <td><span>${esc(r.desName || '')}</span>${r.pinned ? ' <span class="rarest-tag">pinned</span>' : ''}<br><input class="pin" data-q="${r.q.id}" list="dl-${r.q.id}" placeholder="Pin an answer…" style="width:150px;font-size:12px;padding:3px 6px;border:1px solid var(--line);border-radius:6px"><datalist id="dl-${r.q.id}">${r.q.answers.slice(0, 400).map(a => `<option value="${esc(a.c)}">`).join('')}</datalist>${r.pinned ? ` <button class="link-btn unpin" data-q="${r.q.id}">unpin</button>` : ''}</td>
      <td>${r.ok ? '<span class="ok">✓</span>' : '<span class="warn">✗</span>'}</td><td>${r.exp >= 0 ? '+' : ''}${r.exp.toFixed(2)}</td><td>${r.q.active === false ? `<span class="warn" title="${esc(r.q.inactiveReason || '')}">inactive</span>` : '<span class="ok">active</span>'}</td><td>${r.q.lastVerified ? esc(r.q.lastVerified) : '<span class="warn">not yet</span>'}</td><td>${esc(r.q.source || '')}</td></tr>`).join('')}</tbody></table></div>
    <div class="row-actions" style="margin-top:14px"><button class="btn btn-ghost" id="exportBank">Export question bank (JSON)</button></div>`;
  $('#thrForm', root).addEventListener('submit', (e) => {
    e.preventDefault();
    const nb = Object.fromEntries(['eagle', 'birdie', 'par', 'bogey'].map(k => [k, Number($(`#t-${k}`).value) / 100]));
    const err = validateBands(nb);
    if (err) { $('#thrHint').textContent = err; $('#thrHint').className = 'hint warn'; return; }
    const pen = Number($('#t-mpen').value), tout = Number($('#t-tout').value);
    const next = { ...cfg, bands: nb, timeoutRel: tout, skipRel: tout, attackSameOrWorsePenalty: pen, mulliganTimeoutPenalty: pen, mulliganMinRel: Number($('#t-mrel').value), shotClock: Number($('#t-clock').value), attacksPerRound: Number($('#t-atk').value), smoothingPrior: Number($('#t-prior').value) };
    saveConfig(next); onConfig?.(next); toast('Scoring configuration saved');
  });
  $$('.preset', root).forEach(b => b.addEventListener('click', () => { const pb = BAND_PRESETS[b.dataset.p].bands; for (const k of Object.keys(pb)) $(`#t-${k}`).value = +(pb[k] * 100).toFixed(3); $('#thrHint').textContent = 'Preset loaded — Save to apply'; $('#thrHint').className = 'hint'; }));
  $('#thrReset', root).addEventListener('click', () => { resetConfig(); onConfig?.(null); toast('Defaults restored'); });
  $('#exportBank', root).addEventListener('click', () => downloadJson('rareway-questions.json', QUESTIONS));
  $$('input.pin', root).forEach(inp => inp.addEventListener('change', () => {
    const q = QUESTIONS.find(x => x.id === inp.dataset.q), a = q.answers.find(x => x.c.toLowerCase() === inp.value.trim().toLowerCase());
    if (!a) { toast('Pick an accepted answer from the list'); return; }
    rarestPins.set(q.id, a.key); toast(`Pinned “${a.c}” as the rarest answer for days not yet played`); adminView(root, { cfg, onConfig, service });
  }));
  $$('.unpin', root).forEach(b => b.addEventListener('click', () => { rarestPins.set(b.dataset.q, null); adminView(root, { cfg, onConfig, service }); }));
}
