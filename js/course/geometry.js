// Procedural hole layouts for "The Coastal Open" (original British links design)
// and resolution of the shot planner's semantic targets into world positions.
// World units are metres; +y runs from tee towards green, z is height.

import { rngFor } from '../engine/daily.js';

const lerp = (a, b, t) => a + (b - a) * t;
export const M_TO_YD = 1.0936;
export const M_TO_FT = 3.2808;

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

function blob(cx, cy, rx, ry, rng, n = 28, wobble = 0.18, rot = 0) {
  const pts = [];
  const ph = [rng() * 6.28, rng() * 6.28, rng() * 6.28];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wobble * (0.5 * Math.sin(2 * a + ph[0]) + 0.3 * Math.sin(3 * a + ph[1]) + 0.2 * Math.sin(5 * a + ph[2]));
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    pts.push({ x: cx + x * Math.cos(rot) - y * Math.sin(rot), y: cy + x * Math.sin(rot) + y * Math.cos(rot) });
  }
  return pts;
}

export function pointInPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Build a hole. Deterministic for (courseId, date, holeNumber). */
export function generateHole({ par, number, seed }) {
  const rng = rngFor('hole', seed, number, par);
  const L = par === 3 ? lerp(140, 185, rng()) : par === 4 ? lerp(330, 410, rng()) : lerp(455, 530, rng());
  const side = rng() < 0.5 ? -1 : 1;
  const amp = par === 3 ? lerp(0, 14, rng()) : par === 4 ? lerp(35, 70, rng()) : lerp(40, 65, rng());
  const p0 = { x: 0, y: 0 };
  const p3 = { x: par === 5 ? -side * amp * 0.4 : side * amp * 0.75, y: L };
  const p1 = { x: par === 5 ? side * amp : 0, y: L * 0.38 };
  const p2 = { x: par === 5 ? -side * amp : side * amp, y: L * 0.66 };

  // Sample centreline by arc length
  const raw = [];
  for (let i = 0; i <= 240; i++) raw.push(bezier(p0, p1, p2, p3, i / 240));
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y));
  const length = cum.at(-1);

  function atS(s) {
    const target = Math.min(Math.max(s, 0), 1) * length;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < target) i++;
    const t = (target - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    const p = { x: lerp(raw[i - 1].x, raw[i].x, t), y: lerp(raw[i - 1].y, raw[i].y, t) };
    const dx = raw[i].x - raw[i - 1].x, dy = raw[i].y - raw[i - 1].y, dl = Math.hypot(dx, dy) || 1;
    return { p, tx: dx / dl, ty: dy / dl, nx: dy / dl, ny: -dx / dl }; // n = right-hand normal
  }
  const pointAt = (s, d = 0) => { const a = atS(s); return { x: a.p.x + a.nx * d, y: a.p.y + a.ny * d }; };

  // Fairway (par 4/5) with gently varying width
  const fwBase = lerp(15, 19, rng());
  const ph = rng() * 6;
  const fwWidth = (s) => fwBase * (0.85 + 0.15 * Math.sin(s * 11 + ph)) * (s > 0.86 ? Math.max(0.55, 1 - (s - 0.86) * 3) : 1);
  const fwStart = par === 3 ? 0.62 : 0.14, fwEnd = 0.95;
  const left = [], right = [];
  for (let i = 0; i <= 60; i++) {
    const s = lerp(fwStart, fwEnd, i / 60);
    const w = par === 3 ? fwWidth(s) * 0.7 : fwWidth(s);
    left.push(pointAt(s, -w)); right.push(pointAt(s, w));
  }
  const fairway = [...left, ...right.reverse()];

  const green = { c: pointAt(1), rx: lerp(13, 17, rng()), ry: lerp(15, 20, rng()) };
  const gDir = atS(1);
  green.rot = Math.atan2(gDir.ty, gDir.tx) - Math.PI / 2;
  green.poly = blob(green.c.x, green.c.y, green.rx, green.ry, rng, 32, 0.12, green.rot);
  green.fringe = blob(green.c.x, green.c.y, green.rx + 2.6, green.ry + 2.6, rngFor('fringe', seed, number), 32, 0.1, green.rot);
  const ca = rng() * Math.PI * 2, cr = rng() * 0.45;
  const cup = { x: green.c.x + Math.cos(ca) * green.rx * cr, y: green.c.y + Math.sin(ca) * green.ry * cr };

  // Greenside bunkers (front-left / front-right) + a fairway bunker on long holes
  const bunkers = [];
  const gsides = rng() < 0.5 ? [-1] : [-1, 1];
  for (const sd of gsides) {
    const a = atS(0.985);
    const off = (Math.max(green.rx, green.ry) + 6) * sd;
    const c = { x: a.p.x + a.nx * off - a.tx * 6, y: a.p.y + a.ny * off - a.ty * 6 };
    bunkers.push({ c, poly: blob(c.x, c.y, lerp(4.5, 6.5, rng()), lerp(3, 4.5, rng()), rng, 22, 0.25, rng() * 3), side: sd });
  }
  if (par > 3) {
    const s = lerp(0.5, 0.62, rng());
    const sd = par === 4 ? -side : side;
    const c = pointAt(s, (fwWidth(s) + 2) * sd);
    bunkers.push({ c, poly: blob(c.x, c.y, lerp(5, 8, rng()), lerp(3, 5, rng()), rng, 22, 0.28, rng() * 3), side: sd, fairway: true });
  }

  // Water: par 3s often carry over water; longer holes sometimes have a pond.
  let water = null;
  if ((par === 3 && rng() < 0.55) || (par > 3 && rng() < 0.4)) {
    if (par === 3) {
      const c = pointAt(0.5, lerp(-6, 6, rng()));
      water = { c, poly: blob(c.x, c.y, lerp(22, 30, rng()), lerp(16, 24, rng()), rng, 30, 0.2), drop: pointAt(0.25, 0) };
    } else {
      const s = lerp(0.72, 0.84, rng());
      const sd = rng() < 0.5 ? -1 : 1;
      const c = pointAt(s, (fwWidth(s) + 13) * sd);
      water = { c, poly: blob(c.x, c.y, lerp(12, 18, rng()), lerp(16, 26, rng()), rng, 30, 0.22), drop: pointAt(s - 0.03, fwWidth(s) * 0.5 * sd), side: sd, s };
    }
  }

  // Links scenery: dunes and gorse along the edges, sea on one side
  const gorse = [];
  const dunes = [];
  for (let i = 0; i < 70; i++) {
    const s = rng() * 1.05 - 0.02;
    const sd = rng() < 0.5 ? -1 : 1;
    const d = (par === 3 ? 22 : fwWidth(Math.min(s, 1)) + 14) + rng() * 45;
    const p = pointAt(s, d * sd);
    if (water && pointInPoly(p, water.poly)) continue;
    if (Math.hypot(p.x - green.c.x, p.y - green.c.y) < 30) continue;
    gorse.push({ x: p.x, y: p.y, r: lerp(1.6, 3.4, rng()), h: lerp(1.2, 2.4, rng()), seed: rng() });
  }
  for (let i = 0; i < 14; i++) {
    const s = rng() * 1.1 - 0.05;
    const sd = rng() < 0.5 ? -1 : 1;
    const p = pointAt(s, (55 + rng() * 60) * sd);
    dunes.push({ poly: blob(p.x, p.y, lerp(18, 40, rng()), lerp(10, 22, rng()), rng, 24, 0.3, rng() * 3), c: p });
  }
  const seaSide = rng() < 0.5 ? -1 : 1;

  const tee = { c: { x: 0, y: 0 }, poly: rect({ x: 0, y: 0 }, 5, 3.5, Math.atan2(atS(0).ty, atS(0).tx) - Math.PI / 2) };
  const yards = Math.round(length * M_TO_YD / 5) * 5;

  return { par, number, length, yards, side, atS, pointAt, fwWidth, fwStart, fwEnd, fairway, green, cup, bunkers, water, gorse, dunes, seaSide, tee, raw };
}

function rect(c, hw, hh, rot) {
  const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  return pts.map(([x, y]) => ({ x: c.x + x * Math.cos(rot) - y * Math.sin(rot), y: c.y + x * Math.sin(rot) + y * Math.cos(rot) }));
}

// ───────────────────────── Target resolution ─────────────────────────

const around = (c, r, rng) => { const a = rng() * Math.PI * 2; return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const toward = (from, to, d) => { const L = dist(from, to) || 1; return { x: from.x + (to.x - from.x) / L * d, y: from.y + (to.y - from.y) / L * d }; };

/** Keep a point on the putting surface. */
function onGreen(h, p) {
  const g = h.green;
  const dx = p.x - g.c.x, dy = p.y - g.c.y, r = Math.min(g.rx, g.ry) * 0.82, L = Math.hypot(dx, dy);
  return L <= r ? p : { x: g.c.x + dx / L * r, y: g.c.y + dy / L * r };
}

/**
 * Resolve one planned shot to {to, lie, holed} given the current ball position.
 * lie: 'fairway'|'rough'|'bunker'|'green'|'water'|'cup'|'tee'
 */
export function resolveShot(h, shot, ball, rng) {
  const cup = h.cup;
  const fw = (s) => h.fwWidth(Math.min(s, 0.95));
  switch (shot.kind) {
    case 'fairway': {
      const A = h.par === 3 ? 0.42 : h.par === 4 ? 0.66 : 0.74;
      const s = A * (shot.leadIndex + 1) / shot.leadCount;
      if (shot.poor) { const sd = rng() < 0.5 ? -1 : 1; return { to: h.pointAt(s, (fw(s) + 6 + rng() * 6) * sd), lie: 'rough' }; }
      const p = h.pointAt(s, (rng() - 0.5) * fw(s) * 0.8);
      return { to: p, lie: h.par === 3 ? 'rough' : 'fairway' };
    }
    case 'approach_close': return { to: onGreen(h, around(cup, 0.9 + rng() * 1.4, rng)), lie: 'green' };
    case 'chip_close': return { to: onGreen(h, around(cup, 0.6 + rng() * 0.9, rng)), lie: 'green' };
    case 'approach_green': return { to: onGreen(h, toward(cup, ball, shot.far ? 12 + rng() * 6 : 6 + rng() * 4)), lie: 'green' };
    case 'pitch_green': case 'splash_green': return { to: onGreen(h, around(cup, 4.5 + rng() * 3.5, rng)), lie: 'green' };
    case 'chip_green': return { to: onGreen(h, toward(cup, ball, 3.5 + rng() * 3)), lie: 'green' };
    case 'lag': { const p = toward(cup, ball, 0.35 + rng() * 0.5); return { to: { x: p.x + (rng() - 0.5) * 0.3, y: p.y }, lie: 'green' }; }
    case 'lag_miss': return { to: onGreen(h, toward(cup, ball, -(1.2 + rng() * 0.8))), lie: 'green' };
    case 'short_putt': return { to: toward(cup, ball, 0.45), lie: 'green' };
    case 'tapin': case 'long_putt': case 'holeout_tee': case 'holeout_long': return { to: { ...cup }, lie: 'cup', holed: true };
    case 'advance': {
      // Quick montage stroke: progress evenly towards the green; the last one finds the putting surface.
      const s0 = nearestS(h, ball);
      if (shot.step >= shot.steps - 1) return { to: onGreen(h, around(cup, 3 + rng() * 4, rng)), lie: 'green' };
      const s = Math.min(0.92, s0 + (0.95 - s0) * (shot.step + 1) / shot.steps);
      const sd = rng() < 0.5 ? -1 : 1;
      return { to: h.pointAt(s, (rng() * 0.9) * fw(s) * sd), lie: 'fairway' };
    }
    case 'mishit': {
      const aim = Math.atan2(cup.x - ball.x, cup.y - ball.y);
      const ang = (dir, d) => ({ x: ball.x + Math.sin(dir) * d, y: ball.y + Math.cos(dir) * d });
      switch (shot.mishit) {
        case 'shank': return { to: ang(aim + (rng() < 0.5 ? 1 : -1) * (1.05 + rng() * 0.3), 28 + rng() * 14), lie: 'rough' };
        case 'top': return { to: ang(aim + (rng() - 0.5) * 0.2, 14 + rng() * 12), lie: 'fairway' };
        case 'sky': return { to: ang(aim + (rng() - 0.5) * 0.3, 30 + rng() * 20), lie: 'fairway' };
        default: return { to: ang(aim + (rng() - 0.5) * 0.2, 8 + rng() * 8), lie: 'fairway' }; // divot
      }
    }
    case 'approach_rough': {
      const a = h.atS(0.97), sd = rng() < 0.5 ? -1 : 1, off = (Math.max(h.green.rx, h.green.ry) + 7 + rng() * 5) * sd;
      return { to: { x: a.p.x + a.nx * off, y: a.p.y + a.ny * off }, lie: 'rough' };
    }
    case 'approach_bunker': {
      const b = h.bunkers.filter(x => !x.fairway)[Math.floor(rng() * h.bunkers.filter(x => !x.fairway).length)] || h.bunkers[0];
      return { to: { x: b.c.x + (rng() - 0.5) * 2, y: b.c.y + (rng() - 0.5) * 1.5 }, lie: 'bunker' };
    }
    case 'into_water': {
      if (!h.water) return { to: { ...ball }, lie: 'rough' };
      return { to: { x: h.water.c.x + (rng() - 0.5) * 6, y: h.water.c.y + (rng() - 0.5) * 6 }, lie: 'water' };
    }
    case 'poor_shot': {
      const s = h.par === 3 ? 0.3 : 0.28, sd = rng() < 0.5 ? -1 : 1;
      return { to: h.pointAt(s, ((h.par === 3 ? 14 : fw(s)) + 12 + rng() * 6) * sd), lie: 'rough' };
    }
    case 'recovery': {
      const sNow = nearestS(h, ball);
      const s = Math.min(0.82, sNow + 0.14 + rng() * 0.06), sd = rng() < 0.5 ? -1 : 1;
      return { to: h.pointAt(s, ((h.par === 3 ? 10 : fw(s)) + 3 + rng() * 4) * sd), lie: 'rough' };
    }
    default: return { to: { ...ball }, lie: 'rough' };
  }
}

export function nearestS(h, p) {
  let best = 0, bd = Infinity;
  for (let i = 0; i <= 100; i++) { const q = h.pointAt(i / 100); const d = dist(p, q); if (d < bd) { bd = d; best = i / 100; } }
  return best;
}

export { dist, toward };
