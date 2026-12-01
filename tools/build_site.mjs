// Assembles the website for a custom domain (e.g. chainoodle.com), with Chainoodle at the root:
//   /            Chainoodle (chain/ moved to the top level)
//   /js/engine, /js/services, /data, /factory/registry.json   shared code and questions it imports
//   /rareway/    the original Rareway game, unchanged
//   /chain/      redirect to /, keeping ?query and #/challenge links working
// Relative imports such as '../../js/engine/x.js' from /js/round.js resolve to /js/engine/x.js,
// so the game's files are copied as they are.
// Usage: node tools/build_site.mjs [outDir=_site] [domain]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(ROOT, process.argv[2] || '_site');
const DOMAIN = process.argv[3] || null;
const cp = (from, to) => fs.cpSync(path.join(ROOT, from), path.join(OUT, to), { recursive: true });

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// Chainoodle at the root
for (const f of fs.readdirSync(path.join(ROOT, 'chain'))) cp(path.join('chain', f), f);
// what it imports from the rest of the repository
cp('js/engine', 'js/engine');
cp('js/services', 'js/services');
cp('data', 'data');
fs.mkdirSync(path.join(OUT, 'factory'), { recursive: true });
cp('factory/registry.json', 'factory/registry.json');

// Rareway, unchanged, under /rareway/
for (const f of ['index.html', 'assets', 'config.js', 'css', 'data', 'js', 'manifest.webmanifest', 'sw.js']) {
  if (fs.existsSync(path.join(ROOT, f))) cp(f, path.join('rareway', f));
}
fs.mkdirSync(path.join(OUT, 'rareway', 'factory'), { recursive: true });
cp('factory/registry.json', 'rareway/factory/registry.json');
// the legacy game stays playable but out of search results, so it doesn't compete with Chainoodle
const rw = path.join(OUT, 'rareway', 'index.html');
if (fs.existsSync(rw)) fs.writeFileSync(rw, fs.readFileSync(rw, 'utf8').replace(/<head>/i, '<head>\n<meta name="robots" content="noindex">'));

// old /chain/ links (including friend challenges in the #hash) → the new home
const redirect = `<!doctype html><meta charset="utf-8"><title>Chainoodle</title>
<meta name="robots" content="noindex"><link rel="canonical" href="../">
<script>location.replace('../' + location.search + location.hash);</script>
<p><a href="../">Go to Chainoodle</a></p>`;
fs.mkdirSync(path.join(OUT, 'chain'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'chain', 'index.html'), redirect);

if (DOMAIN) fs.writeFileSync(path.join(OUT, 'CNAME'), DOMAIN + '\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`site built in ${path.relative(ROOT, OUT)}: ${count(OUT)} files${DOMAIN ? ` for ${DOMAIN}` : ''}`);
