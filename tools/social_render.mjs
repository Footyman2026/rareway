// Renders social-media images from the brand (not published with the site):
//   docs/brand/social/profile-picture.png   1080×1080, logo centred for circle crops
//   docs/brand/social/x-header.png          1500×500, X (Twitter) header
// Needs Playwright and Chrome:  node tools/social_render.mjs [path/to/chrome]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright/index.mjs';
const { chromium } = await import(PW.startsWith('/') ? `file://${PW}` : PW);
const brand = JSON.parse(fs.readFileSync(path.join(ROOT, 'chain', 'brand.json'), 'utf8'));
const C = brand.colours;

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

pages.set('/_profile.html', shell(
  `<div style="width:1080px;height:1080px;display:grid;place-items:center"><img src="/chain/brand/mark.svg" style="width:778px;height:778px"></div>
   <script>document.body.dataset.ready = '1'</script>`));

// X header. X places the profile picture over the bottom-left corner (roughly x < 400, y > 320 at
// this size) and crops a little off the top and bottom on phones, so the text stays in the middle band.
pages.set('/_xheader.html', shell(`
  <div class="hd">
    <div class="hd-copy">
      <img class="hd-wm" src="/chain/brand/wordmark.svg" alt="">
      <p class="hd-tag">${dots(brand.tagline)}</p>
      <p class="hd-strap">${brand.strap}</p>
    </div>
    <div class="hd-links" id="chain"></div>
  </div>
  <script type="module">
    import { ChainView } from '/chain/js/chain-view.js';
    const v = new ChainView(document.getElementById('chain'), { reducedMotion: true });
    v.reset([['common', 10], ['uncommon', 31], ['rare', 68], ['epic', 114], ['mythical', 200]].map(([tier, points], i) => ({ linkNo: i + 1, tier, points })));
    document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });
  </script>`, `
  body{width:1500px;height:500px;background:
    radial-gradient(60% 120% at 78% 50%,#34197a 0%,transparent 70%),
    radial-gradient(40% 90% at 18% 0%,#2a1660 0%,transparent 70%),${C.night}}
  .hd{height:500px;display:grid;grid-template-columns:620px 1fr;align-items:center;column-gap:70px;padding:0 80px 0 130px;box-sizing:border-box}
  .hd-copy,.hd-links{transform:translateY(-30px)}
  .hd-wm{width:600px;height:auto;display:block}
  .hd-tag{margin:22px 0 0 4px;font:600 46px/1 var(--display);font-stretch:118%;color:${C.cream}}
  .hd-tag i{font-style:normal}.hd-tag i:nth-of-type(1){color:${C.bubblegum}}.hd-tag i:nth-of-type(2){color:${C.lemon}}.hd-tag i:nth-of-type(3){color:${C.mint}}
  .hd-strap{margin:16px 0 0 6px;padding:0;text-align:left;font:800 24px var(--body);color:${C.muted}}
  .hd-links{width:100%}.hd-links .chain-tags,.hd-links .reaction-text{display:none}
`));

const out = path.join(ROOT, 'docs', 'brand', 'social');
fs.mkdirSync(out, { recursive: true });
const jobs = [
  ['/_profile.html', 1080, 1080, 'profile-picture.png'],
  ['/_xheader.html', 1500, 500, 'x-header.png'],
];
const browser = await chromium.launch({ executablePath: process.argv[2] || '/usr/bin/google-chrome' });
for (const [url, w, h, name] of jobs) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + url);
  await page.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, name) });
  if (errors.length) throw new Error(`${url}: ${errors.join('; ')}`);
  console.log('wrote', path.relative(ROOT, path.join(out, name)));
  await page.close();
}
await browser.close();
server.close();
