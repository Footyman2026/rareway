// The chain: five link slots in SVG, drawn like the logo's interlocking links. Each accepted
// answer pops a candy-coloured link (its rarity colour) that hooks over the previous one:
// the new link passes over its neighbour at the top crossing and under it at the bottom,
// with small cut-outs so the over-and-under reads. A full chain fires the perfect-chain moment.
// Colour is never the only signal: every link also gets a text label and an icon.
import { BRAND } from './brand.js';

export const TIER_LABEL = { mythical: 'Mythical', legendary: 'Legendary', epic: 'Epic', rare: 'Rare', uncommon: 'Uncommon', common: 'Common' };
export const TIER_ICON = { mythical: '✶', legendary: '◆', epic: '▲', rare: '●', uncommon: '■', common: '—' };

// geometry (SVG units): each link is a stadium W×H with stroke S; neighbours overlap so
// their end-arc centres sit one radius apart, the same rule as the logo.
const H = 52, S = 12.5, RC = (H - S) / 2, OV = RC + S, W = 88, PAD_X = 12, PAD_Y = 22, GAP = S * 0.26;
const PITCH = W - OV;
export const CHAIN_GEOMETRY = { H, S, RC, OV, W, PITCH };

function stadium(x0, y0, x1, y1) {
  const r = (y1 - y0) / 2;
  return `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}H${x0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;
}
const linkPath = (i) => { const x = PAD_X + i * PITCH; return stadium(x + S / 2, PAD_Y + S / 2, x + W - S / 2, PAD_Y + H - S / 2); };

let seq = 0;
export function chainMarkup(slots = 5) {
  const id = `ch${++seq}`;
  const vw = PAD_X * 2 + W + (slots - 1) * PITCH, vh = PAD_Y * 2 + H, cy = PAD_Y + H / 2;
  const box = `x="0" y="0" width="${vw}" height="${vh}"`;
  const cut = (j, half) => (j < 0 || j >= slots) ? '' :
    `<g clip-path="url(#${id}-${half})"><path class="cut" data-of="${j}" d="${linkPath(j)}" fill="none" stroke="#000" stroke-width="${S + 2 * GAP}" visibility="hidden"/></g>`;
  // link i is cut by link i+1 in the upper half (i+1 passes over) and by link i-1 in the lower half
  const masks = Array.from({ length: slots }, (_, i) =>
    `<mask id="${id}-m${i}" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff"/>${cut(i + 1, 'up')}${cut(i - 1, 'dn')}</mask>`).join('');
  const links = Array.from({ length: slots }, (_, i) => {
    const d = linkPath(i), x = PAD_X + i * PITCH;
    return `<g class="lk" data-i="${i}" style="--i:${i};--d:${Math.abs(i - 2)}">
      <path class="aura" d="${d}"/>
      <g class="body" mask="url(#${id}-m${i})">
        <path class="edge" d="${d}"/>
        <path class="metal" d="${d}"/>
        <path class="shine" d="M${x + H / 2} ${PAD_Y + S * 0.62}H${x + W - H / 2 - 4}"/>
      </g>
    </g>`;
  }).join('');
  const span = (n) => ((PAD_X + W / 2 - PITCH / 2 + n * PITCH) / vw * 100).toFixed(2);
  return `
  <div class="chain" data-energy="0" role="img" aria-label="Chain: 0 of ${slots} links">
    <svg viewBox="0 0 ${vw} ${vh}" width="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <clipPath id="${id}-up"><rect x="0" y="0" width="${vw}" height="${cy}"/></clipPath>
        <clipPath id="${id}-dn"><rect x="0" y="${cy}" width="${vw}" height="${vh - cy}"/></clipPath>
        <linearGradient id="${id}-iris" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${BRAND.colours.lemon}"/><stop offset=".35" stop-color="${BRAND.colours.bubblegum}"/>
          <stop offset=".7" stop-color="${BRAND.colours.sky}"/><stop offset="1" stop-color="${BRAND.colours.mint}"/>
        </linearGradient>
        ${masks}
      </defs>
      <g class="ghosts">${Array.from({ length: slots }, (_, i) => `<path class="ghost" data-i="${i}" d="${linkPath(i)}"/>`).join('')}</g>
      ${links}
    </svg>
    <ol class="chain-tags" style="padding:0 ${span(0)}% 0 ${span(0)}%">${Array.from({ length: slots }, (_, i) => `<li data-i="${i}"><span class="t"></span><span class="p"></span></li>`).join('')}</ol>
    <div class="reaction-text" aria-hidden="true">${BRAND.perfectChain}</div>
  </div>`;
}

export class ChainView {
  constructor(root, { reducedMotion = false } = {}) { this.root = root; this.rm = reducedMotion; this.variant = 0; }
  reset(links = []) {
    this.root.innerHTML = chainMarkup(5);
    this.el = this.root.firstElementChild;
    this.iris = this.el.querySelector('linearGradient').id;
    links.forEach(l => this.addLink(l, { instant: true }));
    if (links.length === 5) this.el.classList.add('done');
  }
  /** link: {linkNo, tier, points, multiplier}; ms = animation length for this tier. */
  addLink(link, { instant = false, ms = 300 } = {}) {
    const i = link.linkNo - 1;
    const g = this.el.querySelector(`.lk[data-i="${i}"]`), tag = this.el.querySelector(`.chain-tags li[data-i="${i}"]`);
    if (!g) return;
    g.setAttribute('class', `lk on t-${link.tier}${instant || this.rm ? '' : ' forge'}`);
    this.el.querySelector(`.ghost[data-i="${i}"]`)?.classList.add('off');
    g.style.setProperty('--ms', `${ms}ms`);
    if (link.tier === 'mythical') g.querySelector('.metal').style.stroke = `url(#${this.iris})`;
    // open the crossings between this link and any neighbour already in the chain
    for (const j of [i - 1, i + 1]) {
      if (!this.el.querySelector(`.lk.on[data-i="${j}"]`)) continue;
      this.el.querySelectorAll(`.cut[data-of="${i}"]`).forEach(c => { if (c.closest('mask').id.endsWith(`m${j}`)) c.setAttribute('visibility', 'visible'); });
      this.el.querySelectorAll(`.cut[data-of="${j}"]`).forEach(c => { if (c.closest('mask').id.endsWith(`m${i}`)) c.setAttribute('visibility', 'visible'); });
    }
    tag.className = `on t-${link.tier}`;
    tag.querySelector('.t').textContent = TIER_LABEL[link.tier];
    tag.querySelector('.p').textContent = `+${link.points}`;
    this.el.dataset.energy = String(link.linkNo);
    this.el.setAttribute('aria-label', `Chain: ${link.linkNo} of 5 links`);
    if (link.tier === 'mythical' && !instant && !this.rm) { this.el.classList.remove('myth'); void this.el.offsetWidth; this.el.classList.add('myth'); }
  }
  /** The perfect-chain moment. Three variations so it doesn't repeat. */
  react() {
    this.variant = (this.variant % 3) + 1;
    this.el.classList.remove('reacting', 'v1', 'v2', 'v3'); void this.el.offsetWidth;
    this.el.classList.add('done', ...(this.rm ? [] : ['reacting', `v${this.variant}`]));
  }
}
