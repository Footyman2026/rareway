// Rareway sound design — everything synthesised with WebAudio (no audio files).
//
// Strike = club character × answer quality:
//   club:    driver PING–CRACK · wood hollow THWACK · iron crisp TICK–THWACK · wedge sharp CLIP · putter soft CLICK
//   quality: perfect (albatross / hole-in-one) · crisp (eagle) · clean (birdie) · standard (par) · dull (bogey) · mishit (double / wrong)

let ctx = null, master = null, enabled = true;
let noiseBuf = null;

function ac() {
  if (!enabled) return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createDynamicsCompressor();
      master.threshold.value = -14; master.ratio.value = 4;
      const out = ctx.createGain(); out.gain.value = 0.7;
      master.connect(out).connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setSoundEnabled(on) { enabled = !!on; if (!on && ctx) ctx.suspend?.().catch(() => {}); if (on && ctx) ctx.resume?.().catch(() => {}); }
export function unlockAudio() { ac(); }

// ── primitives ──
function env(g, t, a, peak, d, sustain = 0.0001) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t + a + d);
}
function noise(c, { at = 0, dur, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, gain = 0.4, attack = 0.002, to = master }) {
  const t = c.currentTime + at;
  const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const flt = c.createBiquadFilter(); flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(f0, t); flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + Math.max(0.01, dur));
  const g = c.createGain(); env(g, t, attack, gain, dur);
  src.connect(flt).connect(g).connect(to);
  src.start(t, Math.random() * 3); src.stop(t + attack + dur + 0.05);
  return { src, g, flt };
}
function tone(c, { at = 0, f0, f1 = f0, dur, gain = 0.3, type = 'sine', attack = 0.002, to = master }) {
  const t = c.currentTime + at;
  const o = c.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = c.createGain(); env(g, t, attack, gain, dur);
  o.connect(g).connect(to); o.start(t); o.stop(t + attack + dur + 0.05);
  return o;
}

// ── club strikes ──
const QUALITY = {
  perfect:  { bright: 1.25, crack: 1.3, body: 1.1, ring: 1.5, dull: false },
  crisp:    { bright: 1.15, crack: 1.15, body: 1.0, ring: 1.2, dull: false },
  clean:    { bright: 1.05, crack: 1.0, body: 1.0, ring: 1.0, dull: false },
  standard: { bright: 1.0, crack: 0.85, body: 0.9, ring: 0.8, dull: false },
  dull:     { bright: 0.6, crack: 0.45, body: 1.25, ring: 0.3, dull: true },
  mishit:   { bright: 0.5, crack: 0.35, body: 1.0, ring: 0.2, dull: true, rattle: true },
};

function strike(club, quality = 'standard', volume = 1) {
  const c = ac(); if (!c) return;
  const Q = QUALITY[quality] || QUALITY.standard, v = volume;
  switch (club) {
    case 'driver': // powerful metallic PING–CRACK
      noise(c, { dur: 0.035, type: 'highpass', f0: 2600 * Q.bright, gain: 0.55 * Q.crack * v });
      [1850, 2780, 4170].forEach((f, i) => tone(c, { f0: f * Q.bright, f1: f * Q.bright * 0.985, dur: 0.18 * Q.ring + 0.04, gain: (0.14 - i * 0.03) * Q.ring * v, type: 'sine' }));
      tone(c, { f0: 190, f1: 70, dur: 0.12, gain: 0.35 * Q.body * v });
      break;
    case 'wood': // hollow, punchy THWACK
      noise(c, { dur: 0.08, f0: 950 * Q.bright, f1: 600, q: 2.5, gain: 0.6 * Q.crack * v });
      tone(c, { f0: 430 * Q.bright, f1: 210, dur: 0.1, gain: 0.3 * Q.body * v, type: 'triangle' });
      tone(c, { f0: 140, f1: 70, dur: 0.1, gain: 0.25 * Q.body * v });
      break;
    case 'iron': // crisp, compressed TICK–THWACK
      noise(c, { dur: 0.01, type: 'highpass', f0: 5200 * Q.bright, gain: 0.45 * Q.crack * v });
      noise(c, { at: 0.012, dur: 0.065, f0: 1500 * Q.bright, f1: 900, q: 1.8, gain: 0.55 * Q.crack * v });
      tone(c, { at: 0.012, f0: 320, f1: 150, dur: 0.08, gain: 0.22 * Q.body * v, type: 'triangle' });
      if (!Q.dull) tone(c, { at: 0.01, f0: 3400 * Q.bright, f1: 3300, dur: 0.09 * Q.ring, gain: 0.05 * Q.ring * v });
      break;
    case 'wedge': case 'sand': case 'chip': // short, sharp CLIP
      noise(c, { dur: 0.035, f0: 2600 * Q.bright, f1: 1800, q: 1.5, gain: 0.45 * Q.crack * v });
      tone(c, { f0: 520, f1: 300, dur: 0.05, gain: 0.15 * Q.body * v, type: 'triangle' });
      if (club === 'sand') noise(c, { at: 0.01, dur: 0.35, type: 'highpass', f0: 2500, f1: 1400, gain: 0.3 * v, attack: 0.01 });
      break;
    case 'putter': // soft, clean CLICK
      tone(c, { f0: 2250, f1: 1900, dur: 0.03, gain: 0.16 * v });
      noise(c, { dur: 0.012, type: 'highpass', f0: 4000, gain: 0.08 * v });
      break;
    default:
      noise(c, { dur: 0.05, f0: 1500, gain: 0.4 * v });
  }
  if (Q.dull) tone(c, { f0: 110, f1: 55, dur: 0.16, gain: 0.3 * v }); // heavy thud
  if (Q.rattle) { // off-centre clunk: detuned buzz
    tone(c, { f0: 230, f1: 180, dur: 0.18, gain: 0.12 * v, type: 'sawtooth' });
    tone(c, { f0: 243, f1: 175, dur: 0.18, gain: 0.1 * v, type: 'sawtooth' });
  }
  if (quality === 'perfect') tone(c, { at: 0.01, f0: 5200, f1: 5000, dur: 0.35, gain: 0.04 * v }); // shimmering ring-out
}

// ── flight whistle: returns a stopper ──
function whistle(seconds, mode = 'normal') {
  const c = ac(); if (!c) return () => {};
  const t = c.currentTime;
  const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = mode === 'rise' ? 16 : 11;
  const g = c.createGain();
  const f0 = mode === 'rise' ? 950 : 1500, f1 = mode === 'rise' ? 2100 : 850;
  bp.frequency.setValueAtTime(f0, t);
  bp.frequency.linearRampToValueAtTime(f1, t + seconds * (mode === 'rise' ? 0.75 : 1));
  if (mode === 'rise') bp.frequency.linearRampToValueAtTime(1500, t + seconds);
  const peak = mode === 'rise' ? 0.22 : mode === 'soft' ? 0.06 : 0.12;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.25, seconds * 0.2));
  g.gain.setValueAtTime(peak, t + seconds * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(bp).connect(g).connect(master);
  src.start(t, Math.random() * 3); src.stop(t + seconds + 0.1);
  return () => { try { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0.0001, n, 0.05); src.stop(n + 0.3); } catch { /* already stopped */ } };
}

// ── crowd ──
function crowd(kind, intensity = 1) {
  const c = ac(); if (!c) return () => {};
  if (kind === 'murmur') { // anticipation that keeps building until stopped
    const t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.8;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * intensity, t + 0.8); g.gain.exponentialRampToValueAtTime(0.22 * intensity, t + 3.2);
    bp.frequency.linearRampToValueAtTime(820, t + 3.2);
    src.connect(bp).connect(g).connect(master); src.start(t, Math.random() * 3);
    return () => { try { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0.0001, n, 0.12); src.stop(n + 0.8); } catch { /* ignore */ } };
  }
  if (kind === 'roar') {
    noise(c, { dur: 3.2 * intensity, f0: 1000, f1: 700, q: 0.5, gain: 0.42 * intensity, attack: 0.12 });
    for (let i = 0; i < 6; i++) { const f = 520 + Math.random() * 380; tone(c, { at: 0.1 + Math.random() * 0.3, f0: f, f1: f * 1.35, dur: 0.9 + Math.random() * 0.5, gain: 0.03, type: 'sawtooth', attack: 0.1 }); }
    for (let i = 0; i < 70 * intensity; i++) noise(c, { at: 0.25 + Math.random() * 2.6 * intensity, dur: 0.025, type: 'highpass', f0: 1600 + Math.random() * 2500, gain: 0.05 + Math.random() * 0.07 });
  } else if (kind === 'applause') {
    noise(c, { dur: 1.6, f0: 1200, q: 0.6, gain: 0.12 * intensity, attack: 0.08 });
    for (let i = 0; i < 30 * intensity; i++) noise(c, { at: 0.05 + Math.random() * 1.4, dur: 0.022, type: 'highpass', f0: 1800 + Math.random() * 2000, gain: 0.05 + Math.random() * 0.05 });
  } else if (kind === 'groan') {
    noise(c, { dur: 1.0, f0: 520, f1: 300, q: 2.2, gain: 0.14 * intensity, attack: 0.12 });
  } else if (kind === 'hush') {
    noise(c, { dur: 0.9, f0: 600, f1: 400, q: 0.7, gain: 0.05, attack: 0.05 });
  }
  return () => {};
}

export const sfx = {
  strike,
  quick(club) { strike(club === 'putter' ? 'putter' : club || 'iron', 'standard', 0.35); },
  whistle,
  crowd,
  land(lie = 'fairway', strength = 1) {
    const c = ac(); if (!c) return;
    if (lie === 'green') { tone(c, { f0: 150, f1: 90, dur: 0.08, gain: 0.18 * strength }); noise(c, { dur: 0.04, type: 'lowpass', f0: 900, gain: 0.12 * strength }); }
    else if (lie === 'rough') noise(c, { dur: 0.22, type: 'bandpass', f0: 2600, f1: 1200, q: 0.6, gain: 0.22 * strength, attack: 0.01 });
    else if (lie === 'bunker') { tone(c, { f0: 120, f1: 60, dur: 0.12, gain: 0.25 * strength }); noise(c, { dur: 0.32, type: 'highpass', f0: 2600, f1: 1400, gain: 0.28 * strength, attack: 0.005 }); }
    else { tone(c, { f0: 160, f1: 70, dur: 0.11, gain: 0.28 * strength }); noise(c, { dur: 0.05, type: 'lowpass', f0: 700, gain: 0.15 * strength }); }
  },
  roll(seconds) { const c = ac(); if (c) noise(c, { dur: seconds, type: 'lowpass', f0: 380, f1: 200, gain: 0.035, attack: 0.05 }); },
  splash() { const c = ac(); if (!c) return; noise(c, { dur: 0.8, type: 'lowpass', f0: 2600, f1: 280, gain: 0.5, attack: 0.008 }); tone(c, { f0: 320, f1: 90, dur: 0.28, gain: 0.16 }); for (let i = 0; i < 6; i++) tone(c, { at: 0.15 + Math.random() * 0.4, f0: 900 + Math.random() * 600, f1: 500, dur: 0.05, gain: 0.04 }); },
  cup() { // hollow RATTLE–CLUNK
    const c = ac(); if (!c) return;
    [0, 0.055, 0.1, 0.14].forEach((at, i) => tone(c, { at, f0: 2100 - i * 260, f1: 1500 - i * 200, dur: 0.045, gain: 0.16 - i * 0.025 }));
    tone(c, { at: 0.17, f0: 190, f1: 120, dur: 0.2, gain: 0.3 });
    noise(c, { at: 0.17, dur: 0.15, f0: 420, q: 3, gain: 0.25 });
  },
  flagstick() { const c = ac(); if (c) { tone(c, { f0: 1250, f1: 1200, dur: 0.4, gain: 0.12, type: 'triangle' }); tone(c, { f0: 1880, f1: 1850, dur: 0.3, gain: 0.05 }); } },
  fanfare() { // a short brass-like flourish reserved for the rarest answer
    const c = ac(); if (!c) return;
    const t = c.currentTime, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(master);
    [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.42]].forEach(([f, at], i) => {
      [0, 4].forEach(det => {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        const g = c.createGain(); const dur = i === 3 ? 1.3 : 0.5;
        g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(0.06, t + at + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
        o.connect(g).connect(lp); o.start(t + at); o.stop(t + at + dur + 0.05);
      });
    });
  },
  slideWhistle() { const c = ac(); if (c) { tone(c, { f0: 1100, f1: 260, dur: 0.55, gain: 0.12, attack: 0.02 }); } },
  boing() { const c = ac(); if (c) tone(c, { f0: 160, f1: 520, dur: 0.25, gain: 0.12, type: 'triangle' }); },
  swing() { const c = ac(); if (c) noise(c, { dur: 0.2, f0: 500, f1: 2600, q: 0.8, gain: 0.18, attack: 0.12 }); },
  practiceSwoosh() { const c = ac(); if (c) noise(c, { dur: 0.22, f0: 700, f1: 2200, q: 0.9, gain: 0.07, attack: 0.09 }); },   // quieter, no strike
  tick(urgent = false) { const c = ac(); if (c) tone(c, { f0: urgent ? 1500 : 1000, dur: 0.03, gain: urgent ? 0.08 : 0.04 }); },
  buzzer() { const c = ac(); if (c) { tone(c, { f0: 220, dur: 0.35, gain: 0.12, type: 'square' }); } },
  ui() { const c = ac(); if (c) tone(c, { f0: 880, f1: 1320, dur: 0.08, gain: 0.06 }); },
};
