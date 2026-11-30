// Rareway — app bootstrap and hash router.
import { loadConfig } from './engine/config.js';
import { homeView, playView, practiceView, scorecardView, profileView, howView, settingsView, adminView } from './ui/views.js';

let cfg = loadConfig();
const rc = window.RAREWAY_CONFIG || {};
// Demo mode plays through LocalService. When Supabase is configured the
// SupabaseService/RemoteSession pair takes over scoring (see README).
// The answer bank is only loaded in demo mode — online, answers never reach the browser.
// Staged roll-out: with online: 'test', only browsers that opened the site with ?online=1
// use Supabase (remembered until ?online=0). online: true switches everyone.
const qp = new URLSearchParams(location.search);
if (qp.has('online')) { try { localStorage.setItem('rareway:online', qp.get('online')); } catch { /* ignore */ } }
let optIn = false;
try { optIn = localStorage.getItem('rareway:online') === '1'; } catch { /* ignore */ }
const useOnline = !!rc.supabaseUrl && (rc.online === true || (rc.online === 'test' && optIn));
const service = useOnline
  ? new (await import('./services/supabase-service.js')).SupabaseService(cfg, { url: rc.supabaseUrl, anonKey: rc.supabaseAnonKey })
  : new (await import('./services/local-service.js')).LocalService(cfg);

const pill = document.getElementById('modePill');
pill.hidden = false;
pill.textContent = service.mode === 'demo' ? 'Demo · estimated rarity' : 'Live';

const app = document.getElementById('app');
let cleanup = null;

async function route() {
  if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignore */ } }
  cleanup = null;
  const hash = location.hash || '#/';
  const [, page = '', arg] = hash.split('/');
  document.querySelectorAll('.nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === `#/${page}`));
  if (a11yFocus) app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  const ctx = { cfg, service };
  try {
    switch (page) {
      case '': cleanup = homeView(app, ctx); break;
      case 'play': cleanup = await playView(app, ctx); break;
      case 'practice': cleanup = await practiceView(app, ctx); break;
      case 'scorecard': await scorecardView(app, { ...ctx, date: arg }); break;
      case 'profile': profileView(app, ctx); break;
      case 'how': howView(app, ctx); break;
      case 'settings': settingsView(app, ctx); break;
      case 'admin': await adminView(app, { ...ctx, onConfig: (c) => { cfg = c || loadConfig(); service.cfg = cfg; route(); } }); break;
      default: app.innerHTML = '<div class="panel"><p>Page not found.</p><a class="btn btn-primary" href="#/">Home</a></div>';
    }
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="panel"><p><b>Something went wrong.</b></p><p class="muted">${String(err.message || err)}</p><a class="btn btn-primary" href="#/">Home</a></div>`;
  }
}

let a11yFocus = false;
window.addEventListener('hashchange', () => { a11yFocus = true; route(); });
route();

try {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
} catch { /* sandboxed frames refuse service workers */ }
