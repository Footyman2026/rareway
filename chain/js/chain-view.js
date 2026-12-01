// The chain: five link slots in SVG. Each accepted answer forges a metallic link in its
// rarity colour that hooks onto the previous one; the chain charges up as it grows and a
// full chain fires the signature CHAIN REACTION sequence. All CSS/SVG, interruptible.
export const TIER_LABEL = { mythical: 'Mythical', legendary: 'Legendary', epic: 'Epic', rare: 'Rare', uncommon: 'Uncommon', common: 'Common' };
export const TIER_ICON = { mythical: '✶', legendary: '◆', epic: '▲', rare: '●', uncommon: '■', common: '—' };

const W = 64, GAP = 50, H = 96;   // link width, pitch, svg height

function linkSvg(i) {
  const x = 10 + i * GAP, odd = i % 2 === 1;
  // even links face-on (tall ring), odd links seen edge-on (narrow) — reads as interlocking chain
  return odd
    ? `<g class="lk" data-i="${i}" style="--i:${i};--c:${Math.abs(i - 2)}">
         <rect class="ghost" x="${x}" y="${H / 2 - 9}" width="${W}" height="18" rx="9"/>
         <rect class="aura" x="${x}" y="${H / 2 - 9}" width="${W}" height="18" rx="9"/>
         <rect class="metal" x="${x}" y="${H / 2 - 9}" width="${W}" height="18" rx="9"/>
         <rect class="shine" x="${x + 10}" y="${H / 2 - 5}" width="${W - 20}" height="3" rx="1.5"/>
       </g>`
    : `<g class="lk" data-i="${i}" style="--i:${i};--c:${Math.abs(i - 2)}">
         <rect class="ghost" x="${x}" y="${H / 2 - 24}" width="${W}" height="48" rx="24"/>
         <rect class="aura" x="${x}" y="${H / 2 - 24}" width="${W}" height="48" rx="24"/>
         <rect class="metal" x="${x}" y="${H / 2 - 24}" width="${W}" height="48" rx="24"/>
         <path class="shine" d="M${x + 18} ${H / 2 - 17} Q${x + W / 2} ${H / 2 - 22} ${x + W - 18} ${H / 2 - 17}"/>
       </g>`;
}

export function chainMarkup(slots = 5) {
  const w = 20 + (slots - 1) * GAP + W;
  return `
  <div class="chain" data-energy="0" role="img" aria-label="Chain: 0 of ${slots} links">
    <svg viewBox="0 0 ${w} ${H}" width="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f2f5fa"/><stop offset=".35" stop-color="#9aa6b8"/><stop offset=".55" stop-color="#5d6878"/><stop offset="1" stop-color="#c9d1dd"/>
        </linearGradient>
        <linearGradient id="iris" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffe27a"/><stop offset=".33" stop-color="#ff7ad9"/><stop offset=".66" stop-color="#6fe7ff"/><stop offset="1" stop-color="#ffd23f"/>
        </linearGradient>
      </defs>
      <path class="current" d="M18 ${H / 2} H${w - 18}"/>
      ${Array.from({ length: slots }, (_, i) => linkSvg(i)).join('')}
    </svg>
    <ol class="chain-tags">${Array.from({ length: slots }, (_, i) => `<li data-i="${i}"><span class="t"></span><span class="p"></span></li>`).join('')}</ol>
    <div class="reaction-text" aria-hidden="true">CHAIN REACTION!</div>
  </div>`;
}

export class ChainView {
  constructor(root, { reducedMotion = false } = {}) { this.root = root; this.rm = reducedMotion; this.variant = 0; }
  reset(links = []) {
    this.root.innerHTML = chainMarkup(5);
    this.el = this.root.firstElementChild;
    links.forEach(l => this.addLink(l, { instant: true }));
    if (links.length === 5) this.el.classList.add('done');
  }
  /** link: {linkNo, tier, points, multiplier}; ms = animation length for this tier. */
  addLink(link, { instant = false, ms = 300 } = {}) {
    const i = link.linkNo - 1;
    const g = this.el.querySelector(`.lk[data-i="${i}"]`), tag = this.el.querySelector(`.chain-tags li[data-i="${i}"]`);
    if (!g) return;
    g.setAttribute('class', `lk on t-${link.tier}${instant || this.rm ? '' : ' forge'}`);
    g.style.setProperty('--ms', `${ms}ms`);
    tag.className = `on t-${link.tier}`;
    tag.querySelector('.t').textContent = `${TIER_ICON[link.tier]} ${TIER_LABEL[link.tier]}`;
    tag.querySelector('.p').textContent = `+${link.points}`;
    this.el.dataset.energy = String(link.linkNo);
    this.el.setAttribute('aria-label', `Chain: ${link.linkNo} of 5 links`);
    if (link.tier === 'mythical' && !instant && !this.rm) { this.el.classList.remove('myth'); void this.el.offsetWidth; this.el.classList.add('myth'); }
  }
  /** The signature moment. Three variations so it doesn't repeat. */
  react() {
    this.variant = (this.variant % 3) + 1;
    this.el.classList.remove('reacting', 'v1', 'v2', 'v3'); void this.el.offsetWidth;
    this.el.classList.add('done', ...(this.rm ? [] : ['reacting', `v${this.variant}`]));
  }
}
