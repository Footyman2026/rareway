// Rasterise the brand's PNGs from the generated SVGs and fonts (run after tools/brand_build.py):
//   chain/og.png                     1200×630 social preview (X, WhatsApp, iMessage, Facebook)
//   chain/icons/icon-32.png          favicon fallback
//   chain/icons/apple-touch-icon.png 180×180, full-bleed (iOS rounds the corners itself)
//   chain/icons/icon-192.png, icon-512.png, icon-maskable-512.png   install icons
// Needs Playwright and Chrome:  node tools/brand_render.mjs [path/to/chrome]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHAIN = path.join(ROOT, 'chain');
const PW = process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright/index.mjs';
const { chromium } = await import(PW.startsWith('/') ? `file://${PW}` : PW);
const brand = JSON.parse(fs.readFileSync(path.join(CHAIN, 'brand.json'), 'utf8'));
const C = brand.colours;

// tiny static server so the page can load the game's own modules and fonts
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.css': 'text/css', '.json': 'application/json' };
const pages = new Map();
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (pages.has(url)) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(pages.get(url)); }
  const file = path.join(ROOT, url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const shell = (body, css = '') => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/chain/css/brand.css"><link rel="stylesheet" href="/chain/css/chain.css">
<style>html,body{margin:0;background:${C.night};overflow:hidden}${css}</style></head><body>${body}</body></html>`;

const dots = (t) => t.replace(/\./g, '<i>.</i>');
pages.set('/_og.html', shell(`
  <div class="og">
    <img class="og-wm" src="/chain/brand/wordmark.svg" alt="">
    <p class="og-tag">${dots(brand.tagline)}</p>
    <div class="og-chain" id="chain"></div>
    <p class="og-strap">${brand.strap}</p>
  </div>
  <script type="module">
    import { ChainView } from '/chain/js/chain-view.js';
    const v = new ChainView(document.getElementById('chain'), { reducedMotion: true });
    v.reset([['common', 10], ['uncommon', 31], ['rare', 68], ['epic', 114], ['mythical', 200]].map(([tier, points], i) => ({ linkNo: i + 1, tier, points })));
    document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });
  </script>`, `
  body{width:1200px;height:630px;background:radial-gradient(90% 75% at 50% 0%,#34197a 0%,transparent 70%),${C.night}}
  .og{height:630px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0}
  .og-wm{width:780px;height:auto;display:block}
  .og-tag{margin:30px 0 0;font:600 58px/1 var(--display);font-stretch:118%;color:${C.cream}}
  .og-tag i{font-style:normal}.og-tag i:nth-of-type(1){color:${C.bubblegum}}.og-tag i:nth-of-type(2){color:${C.lemon}}.og-tag i:nth-of-type(3){color:${C.mint}}
  .og-chain{width:560px;margin-top:22px}.og-chain .chain-tags,.og-chain .reaction-text{display:none}
  .og-strap{margin:6px 0 0;font:800 30px var(--body);color:${C.muted}}
`));

const tile = (size, { full = false, inset = 1 } = {}) => shell(
  `<div style="width:${size}px;height:${size}px;background:${C.night};border-radius:${full ? 0 : size * 0.22}px;display:grid;place-items:center">
     <img src="/chain/brand/mark.svg" style="width:${size * inset}px;height:${size * inset}px"></div>`,
  `body{width:${size}px;height:${size}px;background:transparent}html{background:transparent}`);

const out = (...p) => path.join(CHAIN, ...p);
fs.mkdirSync(out('icons'), { recursive: true });
const jobs = [
  ['/_og.html', null, 1200, 630, out('og.png')],
  ['/_i32.html', tile(32, { inset: 1.08 }), 32, 32, out('icons', 'icon-32.png')],
  ['/_i180.html', tile(180, { full: true, inset: 0.9 }), 180, 180, out('icons', 'apple-touch-icon.png')],
  ['/_i192.html', tile(192), 192, 192, out('icons', 'icon-192.png')],
  ['/_i512.html', tile(512), 512, 512, out('icons', 'icon-512.png')],
  ['/_im512.html', tile(512, { full: true, inset: 0.72 }), 512, 512, out('icons', 'icon-maskable-512.png')],
];
const browser = await chromium.launch({ executablePath: process.argv[2] || '/usr/bin/google-chrome' });
for (const [url, html, w, h, file] of jobs) {
  if (html) pages.set(url, html);
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + url);
  if (url === '/_og.html') await page.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: file, omitBackground: !url.startsWith('/_og') && !url.includes('180') && !url.includes('im512') });
  if (errors.length) throw new Error(`${url}: ${errors.join('; ')}`);
  console.log('wrote', path.relative(ROOT, file));
  await page.close();
}
await browser.close();
server.close();
