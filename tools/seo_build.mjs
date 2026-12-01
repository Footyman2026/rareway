// Search-engine files for the published site (written into chain/, which becomes the site root):
//   chain/how-to-play/index.html   a plain HTML page Google can read without running the game
//   chain/robots.txt, chain/sitemap.xml
// The game's own pages live behind #/ links, which search engines don't index separately.
// Rules and numbers come from the game's scoring config, so this page can't drift from the game.
// Usage: node tools/seo_build.mjs   (after python3 tools/brand_build.py)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHAIN = path.join(ROOT, 'chain');
const { BRAND } = await import(`file://${CHAIN}/js/brand.js`);
const { DEFAULT_CHAIN: cfg } = await import(`file://${CHAIN}/js/scoring.js`);
const brand = JSON.parse(fs.readFileSync(path.join(CHAIN, 'brand.json'), 'utf8'));

const SITE = brand.siteUrl, V = BRAND.version;
const e = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = { mythical: '✶', legendary: '◆', epic: '▲', rare: '●', uncommon: '■', common: '—' };
const LABEL = { mythical: 'Mythical', legendary: 'Legendary', epic: 'Epic', rare: 'Rare', uncommon: 'Uncommon', common: 'Common' };
const pct = (x) => `${Math.round(x * 100)}%`;
const x2 = (m) => `×${m.toFixed(2)}`;

const order = ['common', 'uncommon', 'rare', 'epic', 'mythical'];
const example = order.map((t, i) => ({ t, base: cfg.points[t], m: cfg.multipliers[i], pts: Math.round(cfg.points[t] * cfg.multipliers[i]) }));
const exampleTotal = example.reduce((s, x) => s + x.pts, 0) + cfg.completionBonus;

const faq = [
  ['Is Chainoodle free?', `Yes. ${brand.name} is free to play in your web browser on a phone, tablet or computer. There’s no app to download and no sign-up.`],
  ['When is there a new quiz?', 'Every day at midnight UK time. Everyone gets the same five questions, so you can compare scores with friends.'],
  ['How many times can I play?', 'One scored game a day. Practice rounds are unlimited and don’t affect your daily score.'],
  ['What is a Mythical answer?', `Each question has one Mythical answer: not one most people think of, but one you’ll recognise straight away. It’s worth ${cfg.points.mythical} points before the multiplier. The day’s Mythical answers are revealed after midnight, when the challenge closes.`],
  ['How is rarity worked out?', 'Each answer’s rarity starts as an estimate of how likely people are to think of it, and real players’ answers refine it over time.'],
  ['Do wrong answers lose points?', 'No. Wrong guesses and repeats cost nothing, so keep typing until the clock runs out.'],
  ['Can I challenge my friends?', 'Yes. Share your result without spoilers, or send a friend a challenge link to play the same questions.'],
];

const title = `How to Play ${brand.name}: Rules, Scoring and FAQ`;
const desc = `How to play ${brand.name}, the free daily quiz game: five questions, ${cfg.roundSeconds} seconds each, up to ${cfg.maxAnswers} answers. Rarity, points, the chain multiplier and FAQs.`;
const url = `${SITE}how-to-play/`;
const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebPage', '@id': url, url, name: title, description: desc, inLanguage: 'en-GB', isPartOf: { '@id': `${SITE}#website` }, about: { '@id': `${SITE}#game` } },
  { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: brand.name, item: SITE },
    { '@type': 'ListItem', position: 2, name: 'How to play', item: url }] },
] };

const page = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<meta name="theme-color" content="${brand.colours.night}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${e(brand.name)}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:image" content="${SITE}og.png?v=${V}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}og.png?v=${V}">
<link rel="icon" href="../icon.svg?v=${V}" type="image/svg+xml">
<link rel="icon" href="../icons/icon-32.png?v=${V}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="../icons/apple-touch-icon.png?v=${V}">
<link rel="stylesheet" href="../css/brand.css?v=${V}">
<link rel="stylesheet" href="../css/chain.css?v=${V}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/<\//g, '<\\/')}</script>
</head>
<body data-page="how">
<header class="top">
  <a class="brand" href="../" aria-label="${e(brand.name)} home"><img src="../brand/wordmark.svg?v=${V}" alt="${e(brand.name)}" width="${Math.round(26 * BRAND.wordmarkRatio)}" height="26"></a>
  <nav class="nav" aria-label="Main"><a href="../#/play">Play</a><a href="../#/practice">Practice</a></nav>
</header>
<main id="app">
<section class="page">
  <h1>How to play ${e(brand.name)}</h1>
  <p><b>${e(brand.name)} is a free daily quiz game.</b> Every day at midnight UK time there are five new questions, the same for everyone. Each question has lots of right answers: name up to ${cfg.maxAnswers} in ${cfg.roundSeconds} seconds and link them into a chain. The rarer your answers, the more you score.</p>
  <p><a class="btn primary big" href="../#/play">Play today’s game</a></p>

  <h2>The rules</h2>
  <ol class="steps">
    <li><b>Five rounds, ${cfg.roundSeconds} seconds each.</b> Every round is one open question, such as “Name a fruit” or “Name a colour”.</li>
    <li><b>Type up to ${cfg.maxAnswers} answers.</b> Each accepted answer adds a link to your chain. Wrong guesses and repeats cost nothing.</li>
    <li><b>Rarer answers score more,</b> and every link raises the multiplier for the next one. Five links make a <b>perfect chain</b>, worth a ${cfg.completionBonus}-point bonus.</li>
  </ol>

  <h2>Rarity and points</h2>
  <table class="rules"><thead><tr><th>Tier</th><th>Points</th><th>Which answers</th></tr></thead><tbody>
    <tr class="t-mythical"><td>${ICON.mythical} Mythical</td><td>${cfg.points.mythical}</td><td>One special answer per question: uncommon, but you’ll kick yourself when you see it</td></tr>
    <tr class="t-legendary"><td>${ICON.legendary} Legendary</td><td>${cfg.points.legendary}</td><td>The rarest ${pct(cfg.allocation.legendary)} of the other answers</td></tr>
    <tr class="t-epic"><td>${ICON.epic} Epic</td><td>${cfg.points.epic}</td><td>The next ${pct(cfg.allocation.epic)}</td></tr>
    <tr class="t-rare"><td>${ICON.rare} Rare</td><td>${cfg.points.rare}</td><td>The next ${pct(cfg.allocation.rare)}</td></tr>
    <tr class="t-uncommon"><td>${ICON.uncommon} Uncommon</td><td>${cfg.points.uncommon}</td><td>The next ${pct(cfg.allocation.uncommon)}</td></tr>
    <tr class="t-common"><td>${ICON.common} Common</td><td>${cfg.points.common}</td><td>The most common ${pct(cfg.allocation.common)}: the answers everyone thinks of</td></tr>
  </tbody></table>

  <h2>The chain multiplier</h2>
  <p>${cfg.multipliers.map((m, i) => `Link ${i + 1}: ${x2(m)}`).join(' · ')}. Points are rounded to the nearest whole number, so save your best answer for the last link.</p>
  <p class="example">Example: ${example.map(x => x.m === 1 ? `${LABEL[x.t]} ${x.pts}` : `${LABEL[x.t]} ${x.base} ${x2(x.m)} = ${x.pts}`).join(' · ')} · perfect chain bonus ${cfg.completionBonus} → <b>${exampleTotal} points</b></p>

  <h2>Questions and answers</h2>
${faq.map(([q, a]) => `  <h3>${e(q)}</h3>\n  <p>${e(a)}</p>`).join('\n')}

  <p><a class="btn primary big" href="../#/play">Play today’s ${e(brand.name)}</a></p>
</section>
</main>
<footer class="foot">
  <span class="strap">${e(brand.strap)}</span>
  <a href="../">Home</a><a href="../#/practice">Practice</a><a href="../#/privacy">Privacy</a>
</footer>
</body>
</html>
`;

fs.mkdirSync(path.join(CHAIN, 'how-to-play'), { recursive: true });
fs.writeFileSync(path.join(CHAIN, 'how-to-play', 'index.html'), page);
fs.writeFileSync(path.join(CHAIN, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(CHAIN, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc><changefreq>daily</changefreq><priority>1.0</priority></url>
  <url><loc>${url}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>
</urlset>
`);
console.log(`wrote chain/how-to-play/index.html, robots.txt, sitemap.xml (example round ${exampleTotal})`);
