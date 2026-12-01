// Home, how to play, settings, leaderboard, friend-challenge landing, data sources, privacy.
import { esc, fmt } from './game.js';
import { chainMarkup, ChainView, TIER_LABEL, TIER_ICON } from './chain-view.js';
import { settings, sfx, unlock } from './audio.js';
import { store } from './services.js';
import { DEFAULT_CHAIN, roundScore } from './scoring.js';
import { BRAND } from './brand.js';

/** Tagline with each full stop in one of the logo's colours. */
export const taglineHtml = (t = BRAND.tagline) => esc(t).replace(/\./g, '<i>.</i>');

export function homePage(root, { daily, online }) {
  const st = daily?.state;
  const done = st?.finished, started = st && !done;
  root.innerHTML = `
    <section class="hero">
      <h1 class="hero-wordmark">${BRAND.wordmarkSvg}</h1>
      <p class="tagline">${taglineHtml()}</p>
      <div class="demo" id="demo" aria-label="Example: five answers linking into a chain"></div>
      <div class="demo-caption" id="demoCap">Name an animal beginning with L</div>
      <a class="btn primary big" href="#/play">${done ? 'See today’s result' : started ? 'Continue today’s game' : 'Play today’s game'}</a>
      <p class="sub"><b>${esc(BRAND.strap)}</b><br>The rarer the answer, the more it scores.</p>
      <p class="muted small">${daily ? `Challenge #${String(daily.number).padStart(3, '0')}. ` : ''}${online ? '' : 'Offline demo. '}A new challenge every midnight, UK time. No sign-up.</p>
      <div class="home-links"><a href="#/practice">Practice</a><a href="#/how">How to play</a>${online ? '<a href="#/leaderboard">Leaderboard</a>' : ''}</div>
    </section>`;
  const v = new ChainView(root.querySelector('#demo'), { reducedMotion: settings.get().reducedMotion });
  const words = [['Lion', 'common'], ['Leopard', 'uncommon'], ['Lemur', 'rare'], ['Lynx', 'epic'], ['Lamprey', 'mythical']];
  const sc = roundScore(words.map(w => w[1]));
  let i = 0, alive = true;
  const step = () => {
    if (!alive || !root.querySelector('#demo')) return;
    if (i === 0) { v.reset(); root.querySelector('#demoCap').textContent = 'Name an animal beginning with L'; }
    if (i < 5) {
      const l = sc.links[i];
      v.addLink({ linkNo: i + 1, tier: words[i][1], points: l.points }, { ms: 300 });
      root.querySelector('#demoCap').textContent = `${words[i][0]} · ${TIER_LABEL[words[i][1]]} · ${l.base} ×${l.multiplier.toFixed(2)} = +${l.points}`;
      i++; setTimeout(step, 750);
    } else { v.react(); root.querySelector('#demoCap').textContent = `${BRAND.perfectChain} +50 bonus, ${sc.total} points (example)`; i = 0; setTimeout(step, 2600); }
  };
  v.reset(); setTimeout(step, 500);
  return () => { alive = false; };
}

export function howPage(root, cfg = DEFAULT_CHAIN) {
  const ex = roundScore(['common', 'uncommon', 'rare', 'epic', 'mythical'], cfg);
  root.innerHTML = `
    <section class="page">
      <h1>How to play</h1>
      <ol class="steps">
        <li><b>Five rounds, ${cfg.roundSeconds} seconds each.</b> Every round is one open question with lots of right answers.</li>
        <li><b>Type up to five answers.</b> Each accepted answer forges a link in your chain. Wrong guesses and repeats cost nothing — keep typing.</li>
        <li><b>Rarer answers score more,</b> and every link raises the multiplier for the next. Five links make a <b>perfect chain</b> and earn a ${cfg.completionBonus}-point bonus.</li>
      </ol>
      <h2>Rarity</h2>
      <table class="rules"><thead><tr><th>Tier</th><th>Points</th><th>Which answers</th></tr></thead><tbody>
        <tr class="t-mythical"><td>${TIER_ICON.mythical} Mythical</td><td>${cfg.points.mythical}</td><td>One special answer per question — uncommon, but you’ll kick yourself when you see it</td></tr>
        <tr class="t-legendary"><td>${TIER_ICON.legendary} Legendary</td><td>${cfg.points.legendary}</td><td>The rarest ${cfg.allocation.legendary * 100}% of the other answers</td></tr>
        <tr class="t-epic"><td>${TIER_ICON.epic} Epic</td><td>${cfg.points.epic}</td><td>The next ${cfg.allocation.epic * 100}%</td></tr>
        <tr class="t-rare"><td>${TIER_ICON.rare} Rare</td><td>${cfg.points.rare}</td><td>The next ${cfg.allocation.rare * 100}%</td></tr>
        <tr class="t-uncommon"><td>${TIER_ICON.uncommon} Uncommon</td><td>${cfg.points.uncommon}</td><td>The next ${cfg.allocation.uncommon * 100}%</td></tr>
        <tr class="t-common"><td>${TIER_ICON.common} Common</td><td>${cfg.points.common}</td><td>The most common ${cfg.allocation.common * 100}% — the answers everyone thinks of</td></tr>
      </tbody></table>
      <h2>The chain multiplier</h2>
      <p>${cfg.multipliers.map((m, i) => `Link ${i + 1}: ×${m.toFixed(2)}`).join(' · ')}. Points are rounded to the nearest whole number. Order matters — save your best answer for the last link. Links can’t be reordered once submitted.</p>
      <p class="example">Example: Common 10 · Uncommon 25×1.25 = 31 · Rare 45×1.5 = 68 · Epic 65×1.75 = 114 · Mythical 100×2 = 200 · bonus 50 → <b>${ex.total}</b></p>
      <h2>Fair play</h2>
      <p>Everyone gets the same five questions and the same scoring, frozen before the day opens. One scored game per day; practise as much as you like. Rarity is an <i>estimate</i> of how likely people are to think of an answer until real players’ answers refine it — never presented as player statistics.</p>
      <a class="btn primary big" href="#/play">Play today’s game</a>
    </section>`;
}

export function settingsPage(root, { service }) {
  const s = settings.get();
  root.innerHTML = `
    <section class="page">
      <h1>Settings</h1>
      <div class="field"><label for="vol">Sound volume</label><input id="vol" type="range" min="0" max="1" step="0.05" value="${s.volume}"></div>
      <div class="field check"><input id="mute" type="checkbox" ${s.muted ? 'checked' : ''}><label for="mute">Mute all sound</label></div>
      <div class="field check"><input id="rm" type="checkbox" ${s.reducedMotion ? 'checked' : ''}><label for="rm">Reduce motion (simpler animations)</label></div>
      <button class="btn ghost" id="test">Test sound</button>
      ${service.mode === 'online' ? `<h2>Your name</h2><form class="name-form" id="nf"><label for="nm">Shown on the leaderboard and in friend challenges</label><div class="row"><input id="nm" maxlength="20" value="${esc(store.get('chain:name') || '')}"><button class="btn ghost">Save</button></div><p class="muted small" id="nmsg"></p></form>
      <p class="muted small">You play as a guest on this device — no email or password. Clearing your browser data starts a new guest.</p>` : ''}
    </section>`;
  const $ = (q) => root.querySelector(q);
  $('#vol').addEventListener('input', e => settings.set({ volume: Number(e.target.value) }));
  $('#mute').addEventListener('change', e => settings.set({ muted: e.target.checked }));
  $('#rm').addEventListener('change', e => { settings.set({ reducedMotion: e.target.checked }); document.body.classList.toggle('rm', e.target.checked); });
  $('#test').addEventListener('click', () => { unlock(); let n = 0; const t = setInterval(() => { n++; sfx.link(n, ['common', 'rare', 'epic', 'legendary', 'mythical'][n - 1]); if (n === 5) { clearInterval(t); setTimeout(() => sfx.chain(), 300); } }, 280); });
  $('#nf')?.addEventListener('submit', async e => {
    e.preventDefault(); const v = $('#nm').value.trim();
    try { await service.setName(v); store.set('chain:name', v); $('#nmsg').textContent = 'Saved.'; } catch (err) { $('#nmsg').textContent = err.message; }
  });
}

export async function leaderboardPage(root, { service }) {
  if (service.mode !== 'online') { root.innerHTML = '<section class="page"><h1>Leaderboard</h1><p class="muted">The leaderboard needs the online game — none is shown in the offline demo, and none is ever invented.</p></section>'; return; }
  root.innerHTML = '<section class="page"><h1>Today’s leaderboard</h1><p class="muted">Loading…</p></section>';
  let lb; try { lb = await service.leaderboard(); } catch (e) { root.querySelector('.page').insertAdjacentHTML('beforeend', `<p class="err">${esc(e.message)}</p>`); return; }
  root.innerHTML = `<section class="page"><h1>Today’s leaderboard</h1>
    <p class="muted">${fmt(lb.players)} player${lb.players === 1 ? '' : 's'} have finished today’s challenge${lb.me ? ` · you’re #${lb.me.rank}` : ''}.</p>
    ${lb.top.length ? `<table class="board"><thead><tr><th>#</th><th>Player</th><th>Chains</th><th>Mythical</th><th>Points</th></tr></thead><tbody>
      ${lb.top.map(r => `<tr class="${r.you ? 'you' : ''}"><td>${r.rank}</td><td>${esc(r.name)}${r.you ? ' (you)' : ''}</td><td>${r.chains}/5</td><td>${r.mythicals}</td><td><b>${fmt(r.total)}</b></td></tr>`).join('')}</tbody></table>`
      : '<p>No finished games yet today — be the first.</p>'}
    <p class="muted small">Ties share a position. Replays of past days and practice games never count.</p></section>`;
}

export async function challengePage(root, { service, code, onPlay }) {
  if (service.mode !== 'online') { root.innerHTML = '<section class="page"><h1>Friend challenge</h1><p class="muted">Friend challenges need the online game.</p></section>'; return; }
  root.innerHTML = '<section class="page"><p class="muted">Loading challenge…</p></section>';
  let c; try { c = await service.challenge(code); } catch (e) { root.innerHTML = `<section class="page"><h1>Friend challenge</h1><p class="err">${esc(e.message)}</p></section>`; return; }
  if (c.isCreator) { location.hash = '#/play'; return; }
  const past = c.date < c.today;
  root.innerHTML = `
    <section class="page challenge">
      <div class="kicker">Friend challenge · #${String(c.number).padStart(3, '0')}</div>
      <h1>${esc(c.creator)} challenged you</h1>
      <p>Same five questions, same scoring. Win more of the five categories to win the match — total points break a tie. Answers are revealed once you’ve both finished.</p>
      ${past ? '<p class="muted small">This challenge is from an earlier day: your game counts for the head-to-head, not the daily leaderboard.</p>' : ''}
      ${c.myFinished ? `<a class="btn primary big" href="#/c/${esc(c.code)}/vs">See the head-to-head</a>` : `<button class="btn primary big" id="accept">${c.mySession ? 'Continue' : 'Accept and play'}</button>`}
    </section>`;
  root.querySelector('#accept')?.addEventListener('click', () => { unlock(); onPlay(c.code); });
}

export async function dataPage(root) {
  root.innerHTML = '<section class="page"><h1>Data sources and licences</h1><p class="muted">Loading…</p></section>';
  let src = [];
  try { const j = await (await fetch('../factory/registry.json')).json(); src = Array.isArray(j) ? j : (j.sources || []); } catch { /* offline */ }
  const used = src.filter(s => s.commercial_ok && s.licence_verified && s.status !== 'blocked');
  root.innerHTML = `<section class="page"><h1>Data sources and licences</h1>
    <p>Questions and accepted answers come from hand-checked lists written for the game and from open datasets whose licences allow commercial use. Rarity is estimated from familiarity data and refined by real players’ answers.</p>
    <ul class="sources">${used.map(s => `<li><b><a href="${esc(s.homepage)}" target="_blank" rel="noopener">${esc(s.name)}</a></b> — ${s.licence_url ? `<a href="${esc(s.licence_url)}" target="_blank" rel="noopener">${esc(s.licence)}</a>` : esc(s.licence)}${s.attribution ? `<br><span class="muted small">${esc(s.attribution)}</span>` : ''}</li>`).join('')}
      <li><b>${esc(BRAND.name)} editorial lists</b>: written and checked for this game.</li></ul>
    <p class="muted small">Sounds are generated in your browser; no third-party audio or images are used.</p></section>`;
}

export function privacyPage(root) {
  root.innerHTML = `<section class="page"><h1>Privacy</h1>
    <p>${esc(BRAND.name)} has no adverts and no third-party tracking. Fonts and sounds are served with the game itself, not by third parties.</p>
    <ul>
      <li><b>Guest play:</b> the first time you play, your browser gets an anonymous guest ID (no email, no password). It keeps your game, your scores and your place on the leaderboard.</li>
      <li><b>What we store:</b> your answers and scores, an optional display name, optional ratings, and simple counts of shares and challenge links, used to balance the game and measure whether people come back.</li>
      <li><b>Friends:</b> a friend you challenge sees your display name, scores and — only after you’ve both finished — your answers.</li>
      <li><b>On your device:</b> settings (sound, motion) and game progress are kept in your browser’s local storage.</li>
      <li><b>Deleting:</b> clear this site’s data in your browser to start again; ask the operator to delete server records for your guest ID.</li>
    </ul>
    <p class="muted small">Data is held in Supabase (EU – London region).</p></section>`;
}
