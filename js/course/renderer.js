// 2.5D perspective course renderer (Canvas 2D, no dependencies).
// The renderer only *illustrates* a result that has already been decided by the
// scoring engine: it receives a shot plan whose stroke count equals the score.

import { resolveShot, dist, M_TO_YD, M_TO_FT } from './geometry.js';
import { sfx } from './audio.js';
import { rngFor } from '../engine/daily.js';

const C = {
  skyTop: '#c9d3cf', skyBottom: '#eef0e8', haze: 'rgba(238,240,232,',
  sea: '#2f6273', seaFar: '#5d8a96', beach: '#d9cfae',
  rough: '#40623a', roughFar: '#7b9273', deepRough: '#9a9a6c', dune: '#a7a27c', duneEdge: '#8e8a66',
  fairway: '#4f8a43', fairwayStripe: '#5a9a4b', fringe: '#4a8d43', green: '#69ad5a', greenHi: '#7dbd69',
  bunker: '#eadfbd', bunkerEdge: '#c9b98d', water: '#2f6b80', waterEdge: '#9cc3c9', tee: '#5f9e50',
  gorse: '#2c4627', gorseHi: '#3b5a33', gorseFlower: '#d8b545',
  ball: '#ffffff', trail: 'rgba(255,255,255,', gold: '#c9a24a', charcoal: '#22292a', cream: '#f3eedf',
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = { inOut: t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), out3: t => 1 - (1 - t) ** 3, in2: t => t * t };
const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };

const CLUB = {
  driver: { apex: 34, roll: 0.11, name: 'Drive' }, wood: { apex: 30, roll: 0.09, name: 'Fairway wood' },
  iron: { apex: 26, roll: 0.05, name: 'Iron' }, wedge: { apex: 16, roll: 0.03, name: 'Pitch' },
  chip: { apex: 3.5, roll: 0.55, name: 'Chip' }, sand: { apex: 7, roll: 0.2, name: 'Bunker shot' },
  putter: { apex: 0, roll: 1, name: 'Putt' },
};

// Hero-shot timing (seconds, before slow motion). Tuned so whole holes land in:
// HIO 8–10 · albatross 7–9 · eagle 5–7 · birdie 4–5 · par/bogey/double 3–4 · wrong answer 2–3.
const HERO = {
  hio:       { addr: 1.1, back: 0.55, flight: 2.6, slowAt: 0.58, slow: 0.42, roll: 1.5, greenCam: true, murmur: true, whistle: 'rise', crowd: 'roar', roar: 1.3, celebrate: 1.9, hush: 'The crowd falls silent…' },
  albatross: { addr: 0.7, back: 0.5, flight: 2.45, slowAt: 0.6, slow: 0.45, roll: 1.1, greenCam: true, murmur: true, whistle: 'rise', crowd: 'roar', roar: 1.1, celebrate: 1.6 },
  eagle:     { addr: 0.55, back: 0.5, flight: 2.1, slowAt: 0.72, slow: 0.55, roll: 0.8, murmur: true, crowd: 'applause', celebrate: 0.7 },
  birdie:    { addr: 0.35, back: 0.42, flight: 1.7, roll: 0.65, crowd: 'applause', after: 0.2 },
  putt:      { addr: 0.5, back: 0.35, roll: 2.2, murmur: true, crowd: 'applause', celebrate: 0.5 },
  par:       { addr: 0.22, back: 0.38, flight: 1.15, roll: 0.4, after: 0.05 },
  bogey:     { addr: 0.25, back: 0.4, flight: 1.25, roll: 0.3, after: 0.12 },
  double:    { addr: 0.22, back: 0.38, flight: 1.15, roll: 0.25, after: 0.12 },
  incorrect: { addr: 0.2, back: 0.34, flight: 0.55, roll: 0.3, after: 0.2 },
  triple:    { addr: 0.3, back: 0.4, flight: 1.3, roll: 0.3, after: 0.2 },
  quad:      { addr: 0.3, back: 0.4, flight: 1.3, roll: 0.3, after: 0.2 },
};
// The exclusive rarest answer: the one premium sequence in the game.
HERO.rarest = { ...HERO.hio, addr: 1.0, roll: 1.0, crowd: 'roar', roar: 1.6, fanfare: true, fireworks: true, celebrate: 1.9, hush: 'The crowd falls silent…' };

const QUALITY_FOR = { hio: 'perfect', albatross: 'perfect', eagle: 'crisp', birdie: 'clean', par: 'standard', bogey: 'dull', double: 'mishit', triple: 'dull', quad: 'dull' };

export class CourseView {
  constructor(canvas, { onEvent = () => {} } = {}) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.onEvent = onEvent;
    this.reducedMotion = false;
    this.flightAngle = 0;
    this.particles = [];
    this.speed = 1;
    this.timeScale = 1;
    this.skipping = false;
    this.tweens = [];
    this.trails = [];
    this.live = null;
    this.ball = { x: 0, y: 0, z: 0, visible: true, holed: false };
    this.golfer = null;
    this.cam = { x: 0, y: 0, yaw: 0, dist: 60, height: 40, lookZ: 0 };
    this.camT = { ...this.cam };
    this.camK = 2.5;
    this.mode = 'idle';
    this.t = 0;
    this._last = performance.now();
    this._resize = () => this.resize();
    window.addEventListener('resize', this._resize);
    this.resize();
    this._raf = requestAnimationFrame(this._loop.bind(this));
  }

  destroy() { cancelAnimationFrame(this._raf); window.removeEventListener('resize', this._resize); }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
    this.canvas.width = Math.round(this.W * dpr); this.canvas.height = Math.round(this.H * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.F = Math.min(this.W * 0.95, this.H * 1.35);
  }

  // ───────────────────────── Scene setup ─────────────────────────

  setHole(hole, { snap = false } = {}) {
    this.hole = hole;
    this.splash = null;
    this.particles = [];
    this.flagShake = null;
    this.trails = []; this.live = null;
    this.ball = { x: 0, y: 0, z: 0, visible: true, holed: false };
    this.golfer = { x: 0, y: 0, aim: this.aimYaw({ x: 0, y: 0 }, hole.green.c), swing: 0, putt: false, visible: true };
    this.placeGolfer();
    this.mode = 'preview';
    this.skipping = false; this.timeScale = 1; this.tweens = [];
    // Fly in from above the green to the tee preview
    const L = hole.length;
    Object.assign(this.cam, { x: hole.green.c.x, y: hole.green.c.y, yaw: this.golfer.aim, dist: 20, height: L * 0.9 + 80, lookZ: 0 });
    this.previewCamera();
    if (snap) Object.assign(this.cam, this.camT);
    this.camK = this.reducedMotion ? 50 : 1.4;
  }

  previewCamera() {
    const h = this.hole, mid = h.pointAt(0.5);
    const mid2 = h.pointAt(0.42);
    Object.assign(this.camT, { x: mid2.x, y: mid2.y, yaw: this.aimYaw({ x: 0, y: 0 }, h.green.c), dist: h.length * 0.62 + 30, height: h.length * 0.2 + 22, lookZ: 0 });
  }

  summaryCamera() {
    const h = this.hole, mid = h.pointAt(0.5);
    Object.assign(this.camT, { x: mid.x, y: mid.y, yaw: this.aimYaw({ x: 0, y: 0 }, h.green.c), dist: h.length * 0.42 + 30, height: h.length * 0.95 + 60, lookZ: 0 });
    this.camK = this.reducedMotion ? 50 : 1.6;
  }

  aimYaw(a, b) { return Math.atan2(b.x - a.x, b.y - a.y); }

  placeGolfer() {
    const g = this.golfer, b = this.ball;
    const rx = Math.cos(g.aim), ry = -Math.sin(g.aim); // right-hand vector of aim
    g.x = b.x - rx * 0.8; g.y = b.y - ry * 0.8;
  }

  // ───────────────────────── Animation primitives ─────────────────────────

  animate(seconds, fn) {
    if (this.measuring) {   // dry run: accumulate the real time this tween would take
      for (let i = 1; i <= 10; i++) { fn(i / 10); this.measured += (seconds / 10) / (this.timeScale || 1); }
      return Promise.resolve();
    }
    if (this.skipping || this.reducedMotion) { fn(1); return Promise.resolve(); }
    return new Promise(res => this.tweens.push({ dur: Math.max(0.001, seconds / (this.speed * (this.boost || 1))), t: 0, fn, res }));
  }
  wait(seconds) { return this.animate(seconds, () => {}); }
  /** Real seconds for an animation-time span (sound lengths follow the boosted pace). */
  rt(seconds) { return seconds / ((this.speed || 1) * (this.boost || 1)); }
  skip() { this.skipping = true; for (const tw of this.tweens) { tw.fn(1); tw.res(); } this.tweens = []; this.timeScale = 1; }

  _loop(now) {
    const dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    this.t += dt;
    const sdt = dt * this.timeScale;
    this.stepParticles(sdt);
    for (const tw of this.tweens.slice()) {
      tw.t += sdt / tw.dur;
      const k = Math.min(1, tw.t);
      tw.fn(k);
      if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.res(); }
    }
    const a = 1 - Math.exp(-dt * this.camK * (this.reducedMotion ? 10 : 1) * Math.max(1, this.boost || 1));
    for (const k of ['x', 'y', 'dist', 'height', 'lookZ']) this.cam[k] = lerp(this.cam[k], this.camT[k], a);
    this.cam.yaw = angLerp(this.cam.yaw, this.camT.yaw, a);
    if (this.mode === 'preview' && !this.reducedMotion) this.camT.yaw += Math.sin(this.t * 0.25) * 0.0004;
    if (this.hole) this.draw();
    this._raf = requestAnimationFrame(this._loop.bind(this));
  }

  // ───────────────────────── Play a hole ─────────────────────────

  /** Sound only while actually animating; skips and reduced motion stay quiet apart from the finish. */
  sfx(name, ...args) {
    if (this.measuring) return () => {};
    const finish = name === 'cup' || name === 'crowd';
    if ((this.skipping || this.reducedMotion) && !finish) return () => {};
    if (this.skipping && this._quietFinish) return () => {};
    return sfx[name](...args) || (() => {});
  }

  /**
   * Illustrate a predetermined score. plan.shots.length === strokes (one hero shot,
   * the rest a quick montage). Resolves when the ball is in the hole.
   */
  async play(plan, seedKey, { instant = false, duration = null } = {}) {
    // Revision 5: every outcome has its own length (config.animation). Measure the
    // natural length of this hole's sequence with a silent dry run, then play it at
    // the pace that lands the outcome exactly on time.
    this.boost = 1;
    if (duration && !instant && !this.skipping && !this.reducedMotion) {
      const natural = await this.measure(plan, seedKey);
      if (natural > 0) this.boost = natural / duration;
    }
    try { await this._play(plan, seedKey, { instant }); } finally { this.boost = 1; }
  }

  /** Natural length (s) of a hole sequence. Restores the scene afterwards. */
  async measure(plan, seedKey) {
    const keys = ['ball', 'golfer', 'cam', 'camT', 'camK', 'trails', 'live', 'splash', 'flagShake', 'mode', 'timeScale', 'flightAngle', 'plan', 't0'];
    const saved = Object.fromEntries(keys.map(k => [k, structuredClone(this[k])]));
    const onEvent = this.onEvent;
    this.onEvent = () => {}; this.measuring = true; this.measured = 0;
    try { await this._play(plan, seedKey, {}); } finally {
      this.measuring = false; this.onEvent = onEvent;
      for (const k of keys) this[k] = saved[k];
    }
    return this.measured;
  }

  async _play(plan, seedKey, { instant = false } = {}) {
    const h = this.hole;
    const rng = rngFor('shots', seedKey);
    this.mode = 'play';
    this.skipping = this.skipping || instant; // a skip pressed before play starts still counts
    this.plan = plan;
    this.t0 = performance.now();
    this.onEvent({ type: 'start' });
    let stroke = 0;
    for (const shot of plan.shots) {
      if (shot.penalty) {
        stroke++;
        this.onEvent({ type: 'stroke', n: stroke, caption: 'Penalty stroke — taking a drop', tone: 'bad' });
        await this.wait(0.25);
        const drop = h.water?.drop || this.ball;
        Object.assign(this.ball, { x: drop.x, y: drop.y, z: 0, visible: true });
        await this.wait(0.15);
        continue;
      }
      const from = { x: this.ball.x, y: this.ball.y };
      const target = resolveShot(h, shot, from, rng);
      stroke++;
      if (shot.role === 'hero') await this.heroShot(shot, target, plan, stroke, rng);
      else await this.quickShot(shot, target, plan, stroke);
      if (target.lie === 'water') this.ball.visible = false;
      if (target.holed) break;
    }
    if (plan.cause === 'skip') { this.onEvent({ type: 'caption', caption: 'Picked up', tone: 'bad' }); await this.wait(0.45); }
    if (!plan.rarest && !instant) this.onEvent({ type: 'celebrate', label: plan.label, code: plan.code, rarest: false });
    this.timeScale = 1;
    this.mode = 'summary';
    this.summaryCamera();
    this.skipping = false;
    this.onEvent({ type: 'done', ms: performance.now() - this.t0 });
  }

  async playInstant(plan, seedKey, { quiet = false } = {}) {
    this._quietFinish = quiet;
    await this.play(plan, seedKey, { instant: true });
    this._quietFinish = false;
  }

  /** Montage stroke: fast low arc with a tracer, elevated camera, soft tick. */
  async quickShot(shot, target, plan, stroke) {
    const from = { x: this.ball.x, y: this.ball.y }, to = target.to, d = dist(from, to);
    const putt = shot.club === 'putter';
    const fast = plan.cause === 'incorrect' || plan.cause === 'skip';
    const dur = (putt ? 0.24 : 0.2) * (fast ? 0.55 : 1);
    this.golfer.visible = false;
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    Object.assign(this.camT, { x: mid.x, y: mid.y, yaw: this.aimYaw(from, this.hole.cup), dist: Math.max(18, d * 0.9), height: Math.max(10, d * 0.55), lookZ: 0 });
    this.camK = 7;
    this.sfx('quick', shot.club);
    this.onEvent({ type: 'stroke', n: stroke });
    this.live = { pts: [], gold: false, quick: true };
    const apex = putt ? 0 : Math.min(9, d * 0.18);
    await this.animate(dur, k => {
      const x = lerp(from.x, to.x, k), y = lerp(from.y, to.y, k), z = 4 * apex * k * (1 - k);
      Object.assign(this.ball, { x, y, z, visible: true });
      this.live.pts.push({ x, y, z: Math.max(0.05, z) });
    });
    this.finishTrail();
    if (target.holed) { this.ball.holed = true; this.ball.visible = false; this.sfx('cup'); this.onEvent({ type: 'caption', caption: putt ? 'In the hole' : 'Holed', tone: '' }); }
    else if (target.lie === 'bunker') this.burst('sand', to.x, to.y);
    await this.wait(fast ? 0.02 : 0.05);
  }

  /** The one shot per hole that gets the full broadcast treatment. */
  async heroShot(shot, target, plan, stroke, rng) {
    const h = this.hole, from = { x: this.ball.x, y: this.ball.y }, to = target.to;
    const code = plan.cause === 'incorrect' ? 'incorrect' : plan.code;
    const P = HERO[shot.cinematic === 'rarest' ? 'rarest' : shot.kind === 'long_putt' ? 'putt' : code] || HERO.par;
    const quality = plan.cause === 'incorrect' ? 'mishit' : plan.rarest ? 'perfect' : QUALITY_FOR[plan.code] || 'standard';
    const putt = shot.club === 'putter';
    const club = CLUB[shot.club] || CLUB.iron;
    const d = dist(from, to);

    // 1 · Address — cut to the ball like a TV director
    this.golfer.aim = this.aimYaw(from, target.holed ? h.cup : to);
    Object.assign(this.golfer, { putt, swing: 0, visible: true, pose: 'swing' });
    this.placeGolfer();
    Object.assign(this.camT, putt
      ? { x: from.x + Math.sin(this.golfer.aim) * d * 0.3, y: from.y + Math.cos(this.golfer.aim) * d * 0.3, yaw: this.golfer.aim, dist: 4 + d * 0.35, height: 2.2, lookZ: 0.2 }
      : { x: from.x + Math.sin(this.golfer.aim) * 4, y: from.y + Math.cos(this.golfer.aim) * 4, yaw: this.golfer.aim, dist: 13, height: 4, lookZ: 0.4 });
    Object.assign(this.cam, this.camT);
    this.camK = 2.4;
    if (P.hush) { this.sfx('crowd', 'hush'); this.onEvent({ type: 'caption', caption: P.hush, tone: '' }); }
    await this.wait(P.addr);

    // 2 · Swing and strike (with a brief hit-stop at impact)
    if (!putt) this.sfx('swing');
    await this.animate(P.back, k => { this.golfer.swing = ease.inOut(k) * (putt ? 0.5 : 0.55); });
    await this.animate(putt ? 0.16 : 0.11, k => { this.golfer.swing = (putt ? 0.5 : 0.55) + ease.in2(k) * (putt ? 0.25 : 0.2); });
    this.sfx('strike', shot.club, quality);
    this.onEvent({ type: 'stroke', n: stroke });
    if (shot.kind === 'mishit' && shot.mishit === 'divot') this.burst('divot', from.x, from.y);
    if (!putt && !this.skipping && !this.reducedMotion) { this.timeScale = 0.2; await this.wait(0.025); this.timeScale = 1; }
    this.animate(0.45, k => { this.golfer.swing = 0.75 + k * 0.25; });

    // 3 · Flight
    if (putt) await this.heroPutt(from, to, P, target);
    else await this.heroFlight(shot, target, from, to, club, P, plan);

    // 4 · Outcome
    if (target.holed) {
      this.ball.holed = true; this.ball.visible = false;
      this.sfx('cup');
      if (P.crowd === 'roar') { this.sfx('crowd', 'roar', P.roar || 1); this.burst('confetti', h.cup.x, h.cup.y); this.golfer.pose = 'celebrate'; }
      else if (P.crowd === 'applause') this.sfx('crowd', 'applause', 1);
      if (P.fanfare) this.sfx('fanfare');
      if (P.fireworks && !this.measuring) [0, 0.35, 0.75, 1.1].forEach((d, i) => setTimeout(() => this.burst('firework', h.cup.x + (i - 1.5) * 6, h.cup.y + (i % 2 ? 4 : -4)), d * 1000));
      if (plan.rarest) this.onEvent({ type: 'celebrate', label: plan.label, code: plan.code, rarest: true });
      this.onEvent({ type: 'caption', caption: this.caption(shot, club, from, target, d), tone: 'good' });
      await this.wait((P.celebrate || 0.4) + (shot.land === 'dunk' && P.greenCam ? 0.7 : 0));
    } else {
      this.onEvent({ type: 'caption', caption: this.caption(shot, club, from, target, d), tone: target.lie === 'water' || target.lie === 'bunker' || shot.kind === 'mishit' ? 'bad' : '' });
      if (shot.kind === 'mishit') { this.golfer.pose = 'dejected'; this.sfx('slideWhistle'); this.sfx('crowd', 'groan', 0.8); }
      else if (['bunker', 'water'].includes(target.lie) || code === 'bogey') this.sfx('crowd', 'groan', 0.5);
      await this.wait(P.after ?? 0.35);
    }
    this.golfer.visible = false;
  }

  async heroFlight(shot, target, from, to, club, P, plan) {
    const h = this.hole, rng = Math.random;
    const dir = (() => { const L = dist(from, to) || 1; return { x: (to.x - from.x) / L, y: (to.y - from.y) / L }; })();
    const at = (p, k) => ({ x: p.x + dir.x * k, y: p.y + dir.y * k });
    const land = shot.land || (target.lie === 'green' ? 'release' : null);
    const total = dist(from, to);
    // Where the ball first touches down, and what happens after
    let carry, after = [];
    if (target.lie === 'water' || target.lie === 'bunker') carry = { ...to };
    else if (shot.kind === 'mishit' && shot.mishit === 'top') carry = at(from, 2);
    else if (target.lie === 'rough') { carry = at(to, -1.2); after = [{ hop: 0.3, to, t: 0.3 }]; }
    else if (land === 'dunk') carry = { ...to };
    else if (land === 'spin') { const past = at(to, 3.6); carry = at(to, 2.4); after = [{ hop: 0.7, to: past, t: 0.35 }, { roll: true, to, t: target.holed ? 0.95 : 0.8 }]; }
    else if (land === 'stick') { carry = at(to, -0.9); after = [{ hop: 0.5, to: at(to, -0.15), t: 0.3 }, { roll: true, to, t: 0.35 }]; }
    else if (land === 'roll') { carry = at(to, -Math.min(9, total * 0.06)); after = [{ hop: 1.1, to: at(to, -Math.min(6, total * 0.04)), t: 0.4 }, { roll: true, to, t: P.roll }]; }
    else if (land === 'release') { carry = at(to, -Math.min(7, total * 0.12)); after = [{ hop: 0.9, to: at(to, -Math.min(5, total * 0.08)), t: 0.32 }, { roll: true, to, t: P.roll }]; }
    else { const r = Math.min(total * club.roll, 25); carry = at(to, -r); after = r > 0.5 ? [{ hop: Math.min(2, r * 0.12), to: at(to, -r * 0.6), t: 0.3 }, { roll: true, to, t: P.roll }] : []; }

    const carryD = dist(from, carry);
    let apex = Math.min(club.apex, Math.max(3, carryD * 0.3));
    let T = P.flight;
    if (shot.kind === 'mishit') ({ apex, T } = { shank: { apex: 3, T: 0.55 }, top: { apex: 0.4, T: 0.5 }, sky: { apex: 24, T: 0.85 }, divot: { apex: 2, T: 0.45 } }[shot.mishit]);
    const gold = !!plan.rarest; // the golden tracer belongs to the rarest answer alone
    this.flightAngle = carryD > 40 ? (h.side > 0 ? -0.42 : 0.42) : 0;
    this.live = { pts: [], gold };
    const rec = (x, y, z) => { this.live.pts.push({ x, y, z }); if (this.live.pts.length > 500) this.live.pts.shift(); };
    const stopWhistle = carryD > 25 ? this.sfx('whistle', this.rt(T * (P.slow ? 1.5 : 1)), P.whistle || 'normal') : () => {};
    let stopMurmur = () => {};
    let slowed = false, greenCut = false, murmured = false;

    await this.animate(T, k => {
      const u = 1 - (1 - k) ** 1.5;               // drag: fast early, slowing late
      const w = Math.pow(k, 1.25);                // peak around 57% then a steeper descent
      const x = lerp(from.x, carry.x, u), y = lerp(from.y, carry.y, u), z = 4 * apex * w * (1 - w);
      Object.assign(this.ball, { x, y, z });
      rec(x, y, z);
      if (!greenCut) {
        Object.assign(this.camT, { x: lerp(from.x, carry.x, Math.min(1, u * 1.05)), y: lerp(from.y, carry.y, Math.min(1, u * 1.05)), yaw: this.golfer.aim + this.flightAngle, dist: 16 + Math.min(40, carryD * 0.18), height: 6 + z * 0.55 + carryD * 0.04, lookZ: z * 0.5 });
        this.camK = 3.2;
      }
      if (P.murmur && !murmured && k > 0.3) { murmured = true; stopMurmur = this.sfx('crowd', 'murmur', 1); }
      if (P.greenCam && !greenCut && k > P.slowAt) {
        // Reverse angle from behind the flag: watch it come in
        greenCut = true;
        const back = this.aimYaw(h.cup, from), side = h.side > 0 ? 0.65 : -0.65;
        Object.assign(this.camT, { x: h.cup.x, y: h.cup.y, yaw: back + side + Math.PI, dist: 15, height: 3.4, lookZ: 1.6 });
        Object.assign(this.cam, this.camT);
        this.camK = 1.2;
        this.onEvent({ type: 'greencam' });
      }
      if (P.slow && !slowed && k > P.slowAt) { slowed = true; this.timeScale = P.slow; this.onEvent({ type: 'slowmo' }); }
    });
    stopWhistle();

    // Touchdown
    if (target.lie === 'water') { this.sfx('splash'); this.splash = { x: carry.x, y: carry.y, t: this.t }; this.burst('water', carry.x, carry.y); this.ball.visible = false; stopMurmur(); this.finishTrail(); this.timeScale = 1; return; }
    if (target.lie === 'bunker') { this.sfx('land', 'bunker'); this.burst('sand', carry.x, carry.y); stopMurmur(); this.finishTrail(); this.timeScale = 1; Object.assign(this.ball, { x: to.x, y: to.y, z: 0 }); return; }
    if (this.timeScale < 1) this.timeScale = 0.75; // ease out of slow motion for the roll
    this.sfx('land', target.lie === 'cup' ? 'green' : target.lie);
    if (land === 'dunk' && target.holed) { this.sfx('flagstick'); this.flagShake = this.t; }
    if (shot.kind === 'mishit' && shot.mishit === 'top') {
      // Dribbles along the ground with little bumps
      await this.animate(0.45, k => { const e = ease.out3(k); const x = lerp(carry.x, to.x, e), y = lerp(carry.y, to.y, e); Object.assign(this.ball, { x, y, z: Math.abs(Math.sin(k * 18)) * 0.25 * (1 - k) }); rec(x, y, this.ball.z + 0.05); });
    }
    let cur = { ...carry };
    for (const seg of after) {
      const a = { ...cur };
      if (seg.roll) {
        this.sfx('roll', this.rt(seg.t));
        await this.animate(seg.t, k => { const e = ease.out3(k); const x = lerp(a.x, seg.to.x, e), y = lerp(a.y, seg.to.y, e); Object.assign(this.ball, { x, y, z: 0 }); rec(x, y, 0.05); });
      } else {
        await this.animate(seg.t, k => { const x = lerp(a.x, seg.to.x, k), y = lerp(a.y, seg.to.y, k), z = 4 * seg.hop * k * (1 - k); Object.assign(this.ball, { x, y, z }); rec(x, y, z); });
        this.sfx('land', target.lie === 'cup' ? 'green' : target.lie, 0.5);
      }
      cur = { ...seg.to };
    }
    Object.assign(this.ball, { x: to.x, y: to.y, z: 0 });
    stopMurmur();
    this.timeScale = 1;
    this.finishTrail();
  }

  /** A hero putt: low camera, slow creep with a little break, drops at the end. */
  async heroPutt(from, to, P, target) {
    const L = dist(from, to) || 1, nx = -(to.y - from.y) / L, ny = (to.x - from.x) / L;
    const brk = Math.min(0.6, L * 0.05) * (Math.random() < 0.5 ? -1 : 1);
    this.live = { pts: [], gold: false };
    this.sfx('roll', this.rt(P.roll));
    let murmured = false, stopMurmur = () => {};
    await this.animate(P.roll, k => {
      const e = 1 - (1 - k) ** 2.2;
      const off = Math.sin(e * Math.PI) * brk;
      const x = lerp(from.x, to.x, e) + nx * off, y = lerp(from.y, to.y, e) + ny * off;
      Object.assign(this.ball, { x, y, z: 0 });
      this.live.pts.push({ x, y, z: 0.05 });
      if (P.murmur && !murmured && k > 0.35) { murmured = true; stopMurmur = this.sfx('crowd', 'murmur', 0.6); }
    });
    stopMurmur();
    this.finishTrail();
  }

  /** "Just a practice swing": the golfer rehearses without the ball. Purely cosmetic. */
  practiceSwing(seconds = 0.25) {
    sfx.practiceSwoosh();   // subtle swoosh, no ball impact
    if (this.mode !== 'preview' || this.reducedMotion || !this.golfer) return;
    Object.assign(this.golfer, { visible: true, putt: false, pose: 'swing' });
    const half = seconds / 2 / (this.speed || 1);
    // tweens are not scaled by boost here: the practice swing has its own fixed length
    this.tweens.push({ dur: half, t: 0, fn: k => { this.golfer.swing = ease.inOut(k) * 0.4; }, res: () => this.tweens.push({ dur: half, t: 0, fn: k => { this.golfer.swing = 0.4 - k * 0.4; }, res: () => {} }) });
  }

  finishTrail() { if (this.live && this.live.pts.length > 1) this.trails.push(this.live); this.live = null; }

  // ───────────────────────── Particles ─────────────────────────
  burst(kind, x, y) {
    if (this.skipping || this.reducedMotion || this.measuring) return;
    const N = { sand: 34, water: 46, divot: 14, confetti: 110, firework: 70 }[kind] || 20;
    const cols = { sand: ['#e9dcb5', '#d8c796', '#f3ead0'], water: ['#ffffff', '#cfe6ee', '#9cc3c9'], divot: ['#5b4a2f', '#4f8a43', '#6a5638'], confetti: ['#c9a24a', '#e3cf98', '#f4efe3', '#ffffff', '#123a2c'], firework: ['#ffe9a8', '#f6d36b', '#ffffff', '#c9a24a'] }[kind];
    if (kind === 'firework') { // golden starburst high above the green
      for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI - Math.PI / 2, sp = 6 + Math.random() * 4;
        this.particles.push({ x, y, z: 16 + Math.random() * 4, vx: Math.cos(a) * Math.cos(e) * sp, vy: Math.sin(a) * Math.cos(e) * sp, vz: Math.sin(e) * sp, g: 2.2, drag: 0.97, life: 0, max: 1.6, c: cols[i % cols.length], size: 0.18, kind: 'spark' });
      }
      return;
    }
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, sp = kind === 'confetti' ? 2 + Math.random() * 5 : 1 + Math.random() * 3;
      this.particles.push({
        x, y, z: kind === 'confetti' ? 0.5 : 0.05, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        vz: kind === 'confetti' ? 3 + Math.random() * 4.5 : kind === 'divot' ? 3 + Math.random() * 4 : 2 + Math.random() * 4,
        g: kind === 'confetti' ? 4.5 : 9.8, drag: kind === 'confetti' ? 0.985 : 0.995, life: 0, max: kind === 'confetti' ? 3.2 : 1.2,
        c: cols[i % cols.length], size: kind === 'divot' && i === 0 ? 0.35 : kind === 'confetti' ? 0.12 : 0.07, kind,
      });
    }
  }

  stepParticles(dt) {
    if (!this.particles.length) return;
    for (const p of this.particles) {
      p.life += dt; p.vz -= p.g * dt; p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt);
      if (p.z === 0) { p.vz *= -0.2; p.vx *= 0.6; p.vy *= 0.6; }
    }
    this.particles = this.particles.filter(p => p.life < p.max);
  }

  drawParticles() {
    const g = this.g;
    for (const p of this.particles) {
      const s = this.proj(p.x, p.y, p.z); if (!s) continue;
      const r = clamp(p.size * s.s, 1, 8), a = 1 - p.life / p.max;
      g.globalAlpha = Math.max(0, a); g.fillStyle = p.c;
      if (p.kind === 'spark') { g.shadowColor = '#ffe9a8'; g.shadowBlur = 8; g.beginPath(); g.arc(s.x, s.y, r, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0; continue; }
      if (p.kind === 'confetti') { g.save(); g.translate(s.x, s.y); g.rotate(p.life * 6 + p.vx); g.fillRect(-r, -r * 0.5, r * 2, r); g.restore(); }
      else { g.beginPath(); g.arc(s.x, s.y, r, 0, Math.PI * 2); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  caption(shot, club, from, target, d) {
    const yd = Math.round(d * M_TO_YD), ft = Math.max(1, Math.round(dist(target.to, this.hole.cup) * M_TO_FT));
    if (shot.kind === 'mishit') return { shank: 'Shanked!', top: 'Topped it…', sky: 'Skied it straight up', divot: 'More turf than ball' }[shot.mishit];
    if (target.holed) {
      if (shot.kind === 'holeout_tee') return 'Hole-in-one!';
      if (shot.kind === 'holeout_long') return `Holed from ${yd} yards!`;
      return d * M_TO_FT > 12 ? `Drained from ${Math.round(d * M_TO_FT)} ft` : 'In the hole';
    }
    const what = (shot.kind === 'fairway' && shot.leadIndex === 0 && this.hole.par > 3) || (shot.club === 'driver') ? 'Drive' : club.name;
    switch (target.lie) {
      case 'water': return `${what} — in the water`;
      case 'bunker': return shot.plugged ? `${what} — plugged in the bunker` : `${what} — in the bunker`;
      case 'rough': return `${what} · ${yd} yds — in the rough`;
      case 'green': return `${what} · ${ft} ft from the pin`;
      default: return `${what} · ${yd} yds — fairway`;
    }
  }

  // ───────────────────────── Projection ─────────────────────────

  setupCamera() {
    const c = this.cam;
    const hx = Math.sin(c.yaw), hy = Math.cos(c.yaw);
    const pos = { x: c.x - hx * c.dist, y: c.y - hy * c.dist, z: Math.max(1.2, c.height) };
    const tgt = { x: c.x, y: c.y, z: c.lookZ };
    let fx = tgt.x - pos.x, fy = tgt.y - pos.y, fz = tgt.z - pos.z;
    const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    let rx = fy, ry = -fx, rz = 0; const rl = Math.hypot(rx, ry) || 1; rx /= rl; ry /= rl;
    const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
    this.P = { pos, f: [fx, fy, fz], r: [rx, ry, rz], u: [ux, uy, uz], cx: this.W / 2, cy: this.H * 0.46 };
  }

  toCam(x, y, z = 0) {
    const P = this.P, vx = x - P.pos.x, vy = y - P.pos.y, vz = z - P.pos.z;
    return { x: vx * P.r[0] + vy * P.r[1] + vz * P.r[2], y: vx * P.u[0] + vy * P.u[1] + vz * P.u[2], z: vx * P.f[0] + vy * P.f[1] + vz * P.f[2] };
  }

  proj(x, y, z = 0) {
    const c = this.toCam(x, y, z);
    if (c.z < 0.3) return null;
    return { x: this.P.cx + this.F * c.x / c.z, y: this.P.cy - this.F * c.y / c.z, s: this.F / c.z, z: c.z };
  }

  /** Project a ground polygon with near-plane clipping. */
  polyPath(pts, z = 0) {
    const near = 0.5;
    const cam = pts.map(p => this.toCam(p.x, p.y, p.z ?? z));
    const out = [];
    for (let i = 0; i < cam.length; i++) {
      const a = cam[i], b = cam[(i + 1) % cam.length];
      const ain = a.z >= near, bin = b.z >= near;
      if (ain) out.push(a);
      if (ain !== bin) { const t = (near - a.z) / (b.z - a.z); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: near }); }
    }
    if (out.length < 3) return null;
    const path = new Path2D();
    out.forEach((c, i) => { const sx = this.P.cx + this.F * c.x / c.z, sy = this.P.cy - this.F * c.y / c.z; i ? path.lineTo(sx, sy) : path.moveTo(sx, sy); });
    path.closePath();
    return path;
  }

  fillPoly(pts, fill, stroke, lw = 1) {
    const p = this.polyPath(pts); if (!p) return null;
    const g = this.g;
    g.fillStyle = fill; g.fill(p);
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(p); }
    return p;
  }

  // ───────────────────────── Drawing ─────────────────────────

  draw() {
    const g = this.g, h = this.hole, W = this.W, H = this.H;
    this.setupCamera();

    // Sky + horizon
    const far = this.proj(this.P.pos.x + Math.sin(this.cam.yaw) * 2e4, this.P.pos.y + Math.cos(this.cam.yaw) * 2e4, 0);
    const horizon = far ? clamp(far.y, -50, H + 50) : -50;
    const sky = g.createLinearGradient(0, 0, 0, Math.max(10, horizon));
    sky.addColorStop(0, C.skyTop); sky.addColorStop(1, C.skyBottom);
    g.fillStyle = sky; g.fillRect(0, 0, W, Math.max(0, horizon) + 1);
    const ground = g.createLinearGradient(0, horizon, 0, H);
    ground.addColorStop(0, C.roughFar); ground.addColorStop(0.35, C.rough); ground.addColorStop(1, C.rough);
    g.fillStyle = ground; g.fillRect(0, Math.max(0, horizon), W, H);

    // Sea and beach on the coastal side
    const sx = h.seaSide * 170;
    this.fillPoly([{ x: sx, y: -3000 }, { x: sx + h.seaSide * 9000, y: -3000 }, { x: sx + h.seaSide * 9000, y: 9000 }, { x: sx, y: 9000 }], C.sea);
    this.fillPoly([{ x: sx - h.seaSide * 14, y: -3000 }, { x: sx, y: -3000 }, { x: sx, y: 9000 }, { x: sx - h.seaSide * 14, y: 9000 }], C.beach);

    for (const d of h.dunes) this.fillPoly(d.poly, C.dune, C.duneEdge, 1);

    // Fairway with mowing stripes
    const fwPath = this.polyPath(h.fairway);
    if (fwPath) {
      g.fillStyle = C.fairway; g.fill(fwPath);
      g.save(); g.clip(fwPath);
      const n = 26;
      for (let i = 0; i < n; i += 2) {
        const s0 = lerp(h.fwStart, h.fwEnd, i / n), s1 = lerp(h.fwStart, h.fwEnd, (i + 1) / n);
        const q = [h.pointAt(s0, -40), h.pointAt(s0, 40), h.pointAt(s1, 40), h.pointAt(s1, -40)];
        this.fillPoly(q, C.fairwayStripe);
      }
      g.restore();
    }
    // Tee
    this.fillPoly(h.tee.poly, C.tee);
    // Water
    if (h.water) {
      const wp = this.fillPoly(h.water.poly, C.water, C.waterEdge, 1.5);
      if (wp) {
        g.save(); g.clip(wp); g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
        for (let i = -4; i <= 4; i++) {
          const a = this.proj(h.water.c.x - 30, h.water.c.y + i * 5 + Math.sin(this.t * 0.6 + i) * 1.2), b = this.proj(h.water.c.x + 30, h.water.c.y + i * 5 + Math.sin(this.t * 0.6 + i + 1) * 1.2);
          if (a && b) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
        }
        g.restore();
      }
    }
    // Bunkers
    for (const b of h.bunkers) this.fillPoly(b.poly, C.bunker, C.bunkerEdge, 1.5);
    // Green
    this.fillPoly(h.green.fringe, C.fringe);
    const gp = this.fillPoly(h.green.poly, C.green);
    if (gp) {
      const c = this.proj(h.green.c.x, h.green.c.y);
      if (c) { const rg = g.createRadialGradient(c.x, c.y - 4, 1, c.x, c.y, Math.max(8, h.green.rx * c.s)); rg.addColorStop(0, 'rgba(255,255,255,0.18)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.clip(gp); g.fillStyle = rg; g.fillRect(0, 0, W, H); g.restore(); }
    }
    // Cup
    const cp = this.proj(h.cup.x, h.cup.y);
    if (cp) { g.fillStyle = '#1b2120'; g.beginPath(); g.ellipse(cp.x, cp.y, Math.max(2, 0.12 * cp.s), Math.max(1, 0.06 * cp.s), 0, 0, Math.PI * 2); g.fill(); }

    // Haze near the horizon
    if (horizon > 0) {
      const hz = g.createLinearGradient(0, horizon, 0, horizon + 70);
      hz.addColorStop(0, C.haze + '0.85)'); hz.addColorStop(1, C.haze + '0)');
      g.fillStyle = hz; g.fillRect(0, horizon, W, 70);
    }

    // Shot tracers
    for (const tr of this.trails) this.drawTrail(tr, 0.55);
    if (this.live) this.drawTrail(this.live, 1);

    // Billboards sorted far → near
    const items = [];
    for (const b of h.gorse) { const p = this.proj(b.x, b.y); if (p && p.y > horizon - 5 && p.x > -60 && p.x < W + 60) items.push({ z: p.z, draw: () => this.drawGorse(b, p) }); }
    const fp = this.proj(h.cup.x, h.cup.y); if (fp) items.push({ z: fp.z - 0.01, draw: () => this.drawFlag(h.cup) });
    if (this.golfer?.visible) { const p = this.proj(this.golfer.x, this.golfer.y); if (p) items.push({ z: p.z, draw: () => this.drawGolfer(p) }); }
    if (this.ball.visible) { const p = this.proj(this.ball.x, this.ball.y, 0); if (p) items.push({ z: p.z - 0.02, draw: () => this.drawBall() }); }
    items.sort((a, b) => b.z - a.z).forEach(i => i.draw());
    this.drawParticles();

    // Splash
    if (this.splash && this.t - this.splash.t < 1.2) {
      const p = this.proj(this.splash.x, this.splash.y); const k = (this.t - this.splash.t) / 1.2;
      if (p) { g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, p.y, 3 + k * 2.5 * p.s, 1 + k * 1.2 * p.s, 0, 0, Math.PI * 2); g.stroke(); }
    }
  }

  drawTrail(tr, alpha) {
    const g = this.g;
    const pts = tr.pts.map(p => this.proj(p.x, p.y, p.z)).filter(Boolean);
    if (pts.length < 2) return;
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (tr.gold) { g.shadowColor = C.gold; g.shadowBlur = 12; }
    g.strokeStyle = tr.gold ? `rgba(225,190,100,${alpha})` : C.trail + (alpha * 0.85) + ')';
    g.lineWidth = tr.gold ? 3 : 2;
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
    g.restore();
  }

  drawBall() {
    const g = this.g, b = this.ball;
    const sh = this.proj(b.x, b.y, 0), p = this.proj(b.x, b.y, b.z);
    if (!p || !sh) return;
    const r = clamp(0.11 * p.s, 2.2, 9);
    g.fillStyle = `rgba(0,0,0,${0.28 * clamp(1 - b.z / 30, 0.15, 1)})`;
    g.beginPath(); g.ellipse(sh.x, sh.y, r * 1.1, r * 0.45, 0, 0, Math.PI * 2); g.fill();
    if (this.live?.gold && b.z > 0.2) { // gold halo so a long-range ball stays visible
      const halo = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, 14);
      halo.addColorStop(0, 'rgba(255,236,170,0.9)'); halo.addColorStop(1, 'rgba(255,236,170,0)');
      g.fillStyle = halo; g.beginPath(); g.arc(p.x, p.y, 14, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = C.ball; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.8;
    g.beginPath(); g.arc(p.x, p.y - r * 0.2, r, 0, Math.PI * 2); g.fill(); g.stroke();
  }

  drawGorse(b, p) {
    const g = this.g, w = b.r * p.s, hgt = b.h * p.s;
    if (w < 0.6) return;
    g.fillStyle = C.gorse;
    g.beginPath(); g.ellipse(p.x, p.y - hgt * 0.45, w, hgt * 0.55, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.gorseHi;
    g.beginPath(); g.ellipse(p.x - w * 0.25, p.y - hgt * 0.62, w * 0.55, hgt * 0.32, 0, 0, Math.PI * 2); g.fill();
    if (w > 4) {
      g.fillStyle = C.gorseFlower;
      for (let i = 0; i < 6; i++) { const a = (b.seed * 50 + i * 2.3) % 6.28, rr = ((b.seed * 7 + i * 0.37) % 1) * 0.8; g.fillRect(p.x + Math.cos(a) * w * rr, p.y - hgt * 0.45 + Math.sin(a) * hgt * 0.45 * rr, Math.max(1, w * 0.06), Math.max(1, w * 0.06)); }
    }
  }

  drawFlag(cup) {
    const g = this.g;
    const base = this.proj(cup.x, cup.y, 0), top = this.proj(cup.x, cup.y, 2.3);
    if (!base || !top) return;
    g.strokeStyle = '#f5f2e8'; g.lineWidth = Math.max(1, 0.03 * base.s);
    g.beginPath(); g.moveTo(base.x, base.y); g.lineTo(top.x, top.y); g.stroke();
    const fl = Math.max(6, 0.7 * top.s), fh = fl * 0.62, shake = this.flagShake && this.t - this.flagShake < 1 ? Math.sin((this.t - this.flagShake) * 40) * (1 - (this.t - this.flagShake)) * 3 : 0, wave = Math.sin(this.t * 3) * fh * 0.12 + shake;
    g.fillStyle = C.gold;
    g.beginPath(); g.moveTo(top.x, top.y); g.quadraticCurveTo(top.x + fl * 0.5, top.y + wave, top.x + fl, top.y + fh * 0.5 + wave * 0.5); g.lineTo(top.x, top.y + fh); g.closePath(); g.fill();
    if (fl > 14) { g.fillStyle = '#14352a'; g.font = `600 ${Math.round(fh * 0.55)}px Inter, system-ui, sans-serif`; g.textBaseline = 'middle'; g.fillText(String(this.hole.number), top.x + fl * 0.22, top.y + fh * 0.48); }
  }

  /** Stylised golfer seen down the line; swing 0 → 1 (address → finish). */
  drawGolfer(p) {
    const g = this.g, s = p.s, gl = this.golfer;
    const px = clamp(s, 4, 160);
    if (px < 5) return;
    // Facing: the ball is to the golfer's right in world space; work out screen direction.
    const bp = this.proj(this.ball.x, this.ball.y, 0);
    const face = bp && bp.x < p.x ? -1 : 1;
    const X = (dx) => p.x + dx * px * face, Y = (dy) => p.y - dy * px;
    const putt = gl.putt;
    // Swing keyframes: [arm angle α, wrist hinge β]
    const sw = gl.swing;
    let a, b;
    if (putt) { const k = sw < 0.5 ? Math.sin(sw / 0.5 * Math.PI / 2) : sw < 0.75 ? 1 - (sw - 0.5) / 0.25 * 1.6 : -0.6; a = 0.28 * k; b = -0.12; }
    else if (sw <= 0.55) { const k = ease.inOut(sw / 0.55); a = lerp(0.05, 2.35, k); b = lerp(-0.35, 1.45, k); }
    else if (sw <= 0.75) { const k = (sw - 0.55) / 0.2; a = lerp(2.35, 0.0, k); b = lerp(1.45, -0.35, k); }
    else { const k = ease.out3((sw - 0.75) / 0.25); a = lerp(0.0, -2.55, k); b = lerp(-0.35, -1.25, k); }
    if (gl.pose === 'celebrate') { a = Math.PI * 0.92 + Math.sin(this.t * 8) * 0.12; b = 0.1; }
    if (gl.pose === 'dejected') { a = -0.15; b = -0.05; }
    const bend = gl.pose === 'celebrate' ? 0.05 : gl.pose === 'dejected' ? 0.75 : putt ? 0.55 : 0.42;
    const hip = { x: 0, y: 0.92 };
    const sh = { x: Math.sin(bend) * 0.5, y: hip.y + Math.cos(bend) * 0.5 };
    const head = { x: sh.x + 0.12, y: sh.y + 0.17 };
    const arm = putt ? 0.55 : 0.62;
    // α > 0 swings the arms back (away from the ball); 0 = hanging at address.
    const hand = { x: sh.x - Math.sin(a) * arm, y: sh.y - Math.cos(a) * arm };
    const clubLen = putt ? 0.85 : 1.05;
    const club = { x: hand.x - Math.sin(a + b) * clubLen, y: hand.y - Math.cos(a + b) * clubLen };

    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(p.x, p.y, 0.45 * px, 0.12 * px, 0, 0, Math.PI * 2); g.fill();
    // legs
    g.strokeStyle = C.charcoal; g.lineWidth = Math.max(1.5, 0.13 * px);
    g.beginPath(); g.moveTo(X(-0.14), Y(0)); g.lineTo(X(-0.05), Y(0.45)); g.lineTo(X(hip.x), Y(hip.y));
    g.moveTo(X(0.16), Y(0)); g.lineTo(X(0.12), Y(0.45)); g.lineTo(X(hip.x), Y(hip.y)); g.stroke();
    // torso
    g.strokeStyle = C.cream; g.lineWidth = Math.max(2, 0.24 * px);
    g.beginPath(); g.moveTo(X(hip.x), Y(hip.y)); g.lineTo(X(sh.x), Y(sh.y)); g.stroke();
    // club
    g.strokeStyle = '#9aa3a0'; g.lineWidth = Math.max(1, 0.035 * px);
    g.beginPath(); g.moveTo(X(hand.x), Y(hand.y)); g.lineTo(X(club.x), Y(club.y)); g.stroke();
    // arms
    g.strokeStyle = C.charcoal; g.lineWidth = Math.max(1.2, 0.09 * px);
    g.beginPath(); g.moveTo(X(sh.x), Y(sh.y)); g.lineTo(X(hand.x), Y(hand.y)); g.stroke();
    // head + cap
    g.fillStyle = C.charcoal; g.beginPath(); g.arc(X(head.x), Y(head.y), Math.max(1.5, 0.11 * px), 0, Math.PI * 2); g.fill();
    g.fillStyle = C.gold; g.beginPath(); g.ellipse(X(head.x + 0.04), Y(head.y + 0.07), Math.max(1.5, 0.13 * px), Math.max(0.8, 0.05 * px), 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}
