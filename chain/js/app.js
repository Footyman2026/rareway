// Chainoodle — router and mode selection. Online by default (server-authoritative);
// ?demo=1 forces the offline demo (public bank, device clock — for testing only).
import { RemoteChainService, LocalChainService, store } from './services.js';
import { mountGame, esc } from './game.js';
import { renderResults, renderVersus } from './results.js';
import { homePage, howPage, settingsPage, leaderboardPage, challengePage, dataPage, privacyPage } from './pages.js';
import { adminPage } from './admin.js';
import { settings } from './audio.js';

const rc = window.CHAIN_CONFIG || {};
const qp = new URLSearchParams(location.search);
let online = !!rc.supabaseUrl && rc.online !== false && qp.get('demo') !== '1';
let service = online ? new RemoteChainService(rc) : new LocalChainService();
// If the online game can't be reached (or isn't deployed yet), fall back to the offline demo.
const ready = online ? service.getDaily().then(() => true).catch(() => { online = false; service = new LocalChainService(); return false; }) : Promise.resolve(false);
const practiceService = new LocalChainService();
const main = document.getElementById('app');
let cleanup = null;
document.body.classList.toggle('rm', settings.get().reducedMotion);
ready.then(() => { document.getElementById('mode').textContent = online ? '' : 'DEMO'; });

async function playDaily(code = null) {
  main.innerHTML = '<p class="muted center">Loading today’s chain…</p>';
  try {
    const st = await service.start(code);
    cleanup = await mountGame(main, { service, state: st, onFinished: (s) => { location.hash = code ? `#/c/${code}/vs` : '#/results'; } });
  } catch (e) { main.innerHTML = `<section class="page"><p class="err">${esc(e.message)}</p><a class="btn ghost" href="#/">Home</a></section>`; }
}

async function route() {
  await ready;
  cleanup?.(); cleanup = null; window.scrollTo(0, 0);
  const h = location.hash.replace(/^#\/?/, '');
  const [page, a, b] = h.split('/');
  document.querySelectorAll('.nav a').forEach(x => x.classList.toggle('on', x.getAttribute('href') === `#/${page || ''}`));
  document.body.dataset.page = page || 'home';
  try {
    switch (page || '') {
      case '': { const daily = await service.getDaily().catch(() => null); cleanup = homePage(main, { daily, online }); break; }
      case 'play': await playDaily(); break;
      case 'results': {
        const d = await service.getDaily();
        if (!d.state?.finished) { location.hash = '#/play'; return; }
        await renderResults(main, { service, sessionId: d.state.session });
        break;
      }
      case 'practice': {
        main.innerHTML = '<p class="muted center">Setting up practice…</p>';
        const st = await practiceService.practice(store.get('chain:todayIds', []));
        cleanup = await mountGame(main, { service: practiceService, state: st, practice: true, onFinished: () => renderResults(main, { service: practiceService, sessionId: st.session }) });
        break;
      }
      case 'c': {
        if (!a) { location.hash = '#/'; return; }
        if (b === 'vs' || (b && b.length > 20)) {
          const st = await service.start(a);
          if (!st.finished) { await playDaily(a); return; }
          await renderResults(main, { service, sessionId: st.session, via: b === 'vs' ? a : null });
          if (b !== 'vs') { const vs = main.querySelector('#vs'); vs && renderVersus(vs, { service, code: a, opponent: b }); }
          break;
        }
        await challengePage(main, { service, code: a, onPlay: (code) => playDaily(code) });
        break;
      }
      case 'test': {
        main.innerHTML = '<p class="muted center">Setting up the test round…</p>';
        const st = await practiceService.testRound();
        cleanup = await mountGame(main, { service: practiceService, state: st, practice: true, onFinished: () => renderResults(main, { service: practiceService, sessionId: st.session }) });
        break;
      }
      case 'leaderboard': await leaderboardPage(main, { service }); break;
      case 'how': howPage(main); break;
      case 'settings': settingsPage(main, { service }); break;
      case 'data': await dataPage(main); break;
      case 'privacy': privacyPage(main); break;
      case 'admin': await adminPage(main, { service }); break;
      default: location.hash = '#/';
    }
  } catch (e) {
    main.innerHTML = `<section class="page"><h1>Something went wrong</h1><p class="err">${esc(e.message)}</p><a class="btn ghost" href="#/">Home</a></section>`;
  }
}
window.addEventListener('hashchange', route);
route();
