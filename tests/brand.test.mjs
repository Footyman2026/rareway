// Brand checks: generated files match chain/brand.json, metadata is complete, the old name is
// gone from public files, and shared results never contain answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHAIN = path.join(ROOT, 'chain');
const read = (...p) => fs.readFileSync(path.join(CHAIN, ...p), 'utf8');
const brand = JSON.parse(read('brand.json'));
const { BRAND } = await import('../chain/js/brand.js');
const { shareText } = await import('../chain/js/results.js');

function pngSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 1, 4), 'PNG', `${file} is a PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
}

test('generated runtime brand matches brand.json', () => {
  for (const k of ['name', 'wordmark', 'tagline', 'strap', 'perfectChain', 'hashtag', 'slug', 'siteUrl']) assert.equal(BRAND[k], brand[k], k);
  assert.deepEqual(BRAND.colours, brand.colours);
  assert.match(BRAND.wordmarkSvg, new RegExp(`aria-label="${brand.name}"`));
});

test('page metadata uses the brand', () => {
  const html = read('index.html');
  const title = `${brand.name} — ${brand.tagline}`;
  assert.ok(html.includes(`<title>${brand.seo.title}</title>`), 'search title');
  assert.ok(brand.seo.title.length <= 60 && brand.seo.description.length <= 160, 'fits in search results');
  assert.ok(html.includes(`<meta name="description" content="${brand.seo.description}">`));
  assert.ok(html.includes(`<meta property="og:title" content="${title}">`));
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  const types = ld['@graph'].map(n => [].concat(n['@type']).join('+'));
  assert.deepEqual(types, ['WebSite', 'Organization', 'VideoGame+WebApplication']);
  assert.equal(ld['@graph'][0].url, brand.siteUrl);
  assert.deepEqual(ld['@graph'][1].sameAs, Object.values(brand.social));
  assert.ok(html.includes(`<meta property="og:image" content="${brand.siteUrl}og.png?v=`), 'absolute og:image');
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
  assert.ok(html.includes('<link rel="manifest"'));
  assert.ok(html.includes('rel="apple-touch-icon"'));
  assert.ok(html.includes(`alt="${brand.name}"`), 'header logo alt text');
  assert.ok(html.includes(brand.strap));
  assert.ok(!html.includes('fonts.googleapis.com'), 'fonts are self-hosted');
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, brand.name);
  assert.equal(m.theme_color, brand.colours.night);
});

test('the old working name is gone from public files', () => {
  const files = walk(CHAIN).filter(f => /\.(html|js|css|json|svg|webmanifest)$/.test(f));
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8');
    assert.ok(!/chain reaction/i.test(t), `${path.relative(ROOT, f)} still says Chain Reaction`);
  }
});

test('logo and icons exist at the right sizes', () => {
  const wm = read('brand', 'wordmark.svg');
  assert.ok(!wm.includes('<text'), 'wordmark is outlined, needs no web font');
  assert.deepEqual(pngSize(path.join(CHAIN, 'og.png')), [1200, 630]);
  assert.deepEqual(pngSize(path.join(CHAIN, 'icons', 'apple-touch-icon.png')), [180, 180]);
  assert.deepEqual(pngSize(path.join(CHAIN, 'icons', 'icon-192.png')), [192, 192]);
  assert.deepEqual(pngSize(path.join(CHAIN, 'icons', 'icon-512.png')), [512, 512]);
  assert.deepEqual(pngSize(path.join(CHAIN, 'icons', 'icon-maskable-512.png')), [512, 512]);
  assert.deepEqual(pngSize(path.join(CHAIN, 'icons', 'icon-32.png')), [32, 32]);
});

test('shared results carry the brand but never the answers', () => {
  const link = (canonical, tier, points) => ({ canonical, tier, points });
  const r = {
    number: 7, total: 612, answersAccepted: 7, answersMax: 10, chainsCompleted: 1, mythicals: 1, config: { maxAnswers: 5 },
    rounds: [
      { score: 450, bonus: 50, answers: 5, links: [link('Lion', 'common', 10), link('Lynx', 'rare', 56), link('Lemur', 'epic', 98), link('Llama', 'legendary', 149), link('Lamprey', 'mythical', 200)] },
      { score: 112, bonus: 0, answers: 2, links: [link('Paris', 'uncommon', 25), link('Lyon', 'epic', 81)] },
    ],
  };
  const t = shareText(r, 'https://example.test/#/c/ABC1234');
  assert.match(t, new RegExp(`^${brand.name} #007`));
  assert.ok(t.includes('⚪🔵🟣🟠🌟  500'));
  assert.ok(t.includes('🟢🟣⚫⚫⚫  112'));
  for (const a of ['Lion', 'Lynx', 'Lemur', 'Llama', 'Lamprey', 'Paris', 'Lyon']) assert.ok(!t.includes(a), `share text leaks ${a}`);
  assert.ok(!t.includes(brand.hashtag));
  assert.ok(shareText(r, 'u', { hashtag: true }).includes(brand.hashtag));
});
