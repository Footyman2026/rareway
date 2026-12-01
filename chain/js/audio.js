// Procedural sound design (Web Audio, no samples — nothing to license).
// Metallic clicks that grow with the chain, tier colouring, an electrical discharge for a
// full chain, a distinct mythical sting, soft countdown ticks, and never a harsh error buzz.
import { store } from './services.js';

let ctx = null, master = null;
export const settings = {
  get() { return { volume: 0.7, muted: false, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, ...store.get('chain:settings', {}) }; },
  set(p) { store.set('chain:settings', { ...settings.get(), ...p }); applyVolume(); },
};
function applyVolume() { if (master) { const s = settings.get(); master.gain.value = s.muted ? 0 : s.volume * 0.9; } }
function ac() {
  if (settings.get().muted) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    master = ctx.createGain(); master.connect(ctx.destination); applyVolume();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function unlock() { ac(); }

function tone(c, { f = 440, f1 = null, type = 'sine', at = 0, dur = 0.2, gain = 0.2, attack = 0.004 }) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf = null;
function noise(c, { at = 0, dur = 0.08, f = 3000, f1 = null, q = 1.2, gain = 0.25, type = 'bandpass' }) {
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at;
  s.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}

const SEMI = (n) => Math.pow(2, n / 12);
export const sfx = {
  /** A link connecting: n = 1…5 (each louder, lower body, brighter ping); tier adds colour. */
  link(n, tier) {
    const c = ac(); if (!c) return;
    const lift = SEMI((n - 1) * 3);
    noise(c, { dur: 0.05, f: 3800, q: 4, gain: 0.18 + n * 0.04 });                         // metal click
    tone(c, { f: 1320 * lift, type: 'triangle', dur: 0.18 + n * 0.03, gain: 0.08 + n * 0.02 }); // ring
    tone(c, { f: 110 / (1 + n * 0.08), type: 'sine', dur: 0.12 + n * 0.04, gain: 0.12 + n * 0.05 }); // body
    if (tier === 'epic' || tier === 'legendary' || tier === 'mythical') tone(c, { f: 1980 * lift, type: 'sine', at: 0.04, dur: 0.25, gain: 0.06 });
    if (tier === 'legendary' || tier === 'mythical') [0, 4, 7].forEach((s, i) => tone(c, { f: 660 * SEMI(s) * lift, type: 'triangle', at: 0.06 + i * 0.05, dur: 0.35, gain: 0.05 }));
    if (n >= 3) noise(c, { at: 0.02, dur: 0.15 + n * 0.03, f: 6000, f1: 1500, q: 0.8, gain: 0.03 * n, type: 'bandpass' });   // electrical charge
  },
  mythical() {
    const c = ac(); if (!c) return;
    [0, 4, 7, 11, 14, 19].forEach((s, i) => tone(c, { f: 523 * SEMI(s), type: 'triangle', at: 0.05 + i * 0.07, dur: 0.6, gain: 0.07 }));
    tone(c, { f: 262, f1: 523, type: 'sawtooth', at: 0, dur: 0.5, gain: 0.03 });
  },
  /** The signature full-chain discharge. */
  chain() {
    const c = ac(); if (!c) return;
    noise(c, { dur: 0.9, f: 9000, f1: 300, q: 0.7, gain: 0.35, type: 'bandpass' });
    tone(c, { f: 80, f1: 40, type: 'sawtooth', dur: 0.7, gain: 0.12 });
    [0, 4, 7, 12].forEach((s, i) => tone(c, { f: 392 * SEMI(s), type: 'square', at: 0.12 + i * 0.06, dur: 0.5, gain: 0.035 }));
    [0, 0.15, 0.3, 0.45, 0.6].forEach((t, i) => noise(c, { at: t, dur: 0.06, f: 2500 + i * 700, q: 6, gain: 0.12 }));
  },
  noLink() { const c = ac(); if (c) tone(c, { f: 170, f1: 140, type: 'sine', dur: 0.12, gain: 0.08 }); },
  duplicate() { const c = ac(); if (!c) return; noise(c, { dur: 0.03, f: 2200, q: 5, gain: 0.08 }); noise(c, { at: 0.08, dur: 0.03, f: 2200, q: 5, gain: 0.08 }); },
  tick(final = false) { const c = ac(); if (c) tone(c, { f: final ? 660 : 880, type: 'sine', dur: 0.06, gain: final ? 0.08 : 0.04 }); },
  timeUp() { const c = ac(); if (c) tone(c, { f: 330, f1: 220, type: 'triangle', dur: 0.35, gain: 0.08 }); },
  ui() { const c = ac(); if (c) noise(c, { dur: 0.025, f: 4000, q: 3, gain: 0.06 }); },
};
