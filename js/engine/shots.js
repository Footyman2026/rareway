// Shot planner: turns a predetermined hole score into a short, cinematic
// sequence. The score is decided first; the animation only illustrates it.
//
// Each hole has ONE hero shot (full broadcast treatment) and the remaining
// strokes play as a quick montage, so standard holes last ~3–5 s and only
// exceptional results run long (up to ~10 s). Every plan contains exactly
// `strokes` strokes (shots + penalty drops) — tested in tests/engine.test.mjs.

import { resultFor } from './scoring.js';

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];
const S = (kind, role = 'quick', extra = {}) => ({ kind, role, ...extra });

/** Leading quick shots that move the ball down the hole before the hero shot. */
function leadShots(n, par) {
  return Array.from({ length: Math.max(0, n) }, (_, i) => S('fairway', 'quick', { leadIndex: i, leadCount: n, club: i === 0 && par > 3 ? 'driver' : 'wood' }));
}

/** Quick finishing strokes from wherever the ball is: advances, then lag + tap-in. */
function finishShots(r) {
  if (r <= 0) return [];
  if (r === 1) return [S('tapin', 'quick', { club: 'putter' })];
  const out = [];
  for (let i = 0; i < r - 2; i++) out.push(S('advance', 'quick', { step: i, steps: r - 2, club: 'iron' }));
  out.push(S('lag', 'quick', { club: 'putter' }), S('tapin', 'quick', { club: 'putter' }));
  return out;
}

/**
 * @param {number} par
 * @param {number} strokes final strokes (≥ 1)
 * @param {{hasWater?:boolean, rng?:()=>number, cause?:'answer'|'incorrect'|'skip'}} opts
 */
export function planHole(par, strokes, { hasWater = false, rng = Math.random, cause = 'answer', rarest = false } = {}) {
  const res = resultFor(par, strokes);
  const N = strokes;
  let variant, shots;

  if (cause === 'skip') {
    variant = 'pickup';
    shots = Array.from({ length: N }, (_, i) => i === N - 1 ? S('tapin', 'quick', { club: 'putter' }) : S('advance', 'quick', { step: i, steps: N - 1, club: 'iron' }));
  } else if (cause === 'incorrect') {
    variant = pick(rng, ['shank', 'top', 'sky', 'divot']);
    shots = [S('mishit', 'hero', { club: par > 3 ? 'driver' : 'iron', mishit: variant }), ...finishShots(N - 1)];
  } else {
    switch (res.code) {
      case 'hio':
        variant = pick(rng, ['roll', 'dunk', 'spin']);
        shots = [S('holeout_tee', 'hero', { club: par > 3 ? 'driver' : 'iron', land: variant, cinematic: 'rarest' })];
        break;
      case 'albatross':
        variant = pick(rng, ['roll', 'dunk', 'spin']);
        shots = [...leadShots(N - 1, par), S('holeout_long', 'hero', { club: 'wood', land: variant, cinematic: 'rarest' })];
        break;
      case 'eagle':
        variant = pick(rng, ['stick', 'spin', 'release']);
        shots = [...leadShots(N - 2, par), S('approach_close', 'hero', { club: N === 2 && par > 3 ? 'driver' : 'iron', land: variant, cinematic: 'eagle' }), S('tapin', 'quick', { club: 'putter' })];
        break;
      case 'birdie':
        variant = pick(rng, ['stick', 'spin', 'release', 'putt']);
        shots = variant === 'putt'
          ? [...leadShots(N - 2, par), S('approach_green', 'quick', { club: 'iron' }), S('long_putt', 'hero', { club: 'putter', cinematic: 'birdie' })]
          : [...leadShots(N - 2, par), S('approach_close', 'hero', { club: 'iron', land: variant, cinematic: 'birdie' }), S('tapin', 'quick', { club: 'putter' })];
        break;
      case 'par':
        variant = pick(rng, ['two-putt', 'up-and-down']);
        shots = variant === 'two-putt'
          ? [...leadShots(N - 3, par), S('approach_green', 'hero', { club: 'iron', land: 'release' }), S('lag', 'quick', { club: 'putter' }), S('tapin', 'quick', { club: 'putter' })]
          : [...leadShots(N - 3, par), S('approach_rough', 'hero', { club: 'iron' }), S('chip_close', 'quick', { club: 'chip' }), S('tapin', 'quick', { club: 'putter' })];
        break;
      case 'bogey': {
        variant = pick(rng, ['rough', 'bunker', 'three-putt']);
        const tail = variant === 'rough' ? [S('approach_rough', 'hero', { club: 'iron' }), S('chip_green', 'quick', { club: 'chip' })]
          : variant === 'bunker' ? [S('approach_bunker', 'hero', { club: 'iron' }), S('splash_green', 'quick', { club: 'sand' })]
          : [S('approach_green', 'hero', { club: 'iron', far: true }), S('lag_miss', 'quick', { club: 'putter' })];
        shots = [...leadShots(N - 4, par), ...tail, S('lag', 'quick', { club: 'putter' }), S('tapin', 'quick', { club: 'putter' })];
        if (variant === 'three-putt') shots.splice(shots.length - 2, 1, S('short_putt', 'quick', { club: 'putter' }));
        break;
      }
      case 'double':
        variant = hasWater && rng() < 0.6 ? 'water' : 'bunker';
        shots = variant === 'water'
          ? [...leadShots(N - 5, par), S('into_water', 'hero', { club: 'iron' }), S('penalty', 'quick', { penalty: true }), S('pitch_green', 'quick', { club: 'wedge' }), S('lag', 'quick', { club: 'putter' }), S('tapin', 'quick', { club: 'putter' })]
          : [...leadShots(N - 5, par), S('approach_bunker', 'hero', { club: 'iron', plugged: true }), S('splash_green', 'quick', { club: 'sand' }), S('lag_miss', 'quick', { club: 'putter' }), S('short_putt', 'quick', { club: 'putter' }), S('tapin', 'quick', { club: 'putter' })];
        break;
      default: // triple bogey or worse (e.g. after failed attacks)
        variant = 'trouble';
        shots = [S('poor_shot', 'hero', { club: par > 3 ? 'driver' : 'iron' }), ...finishShots(N - 1)];
    }
  }
  // Safety: never more strokes than the score (only possible for impossible inputs)
  while (shots.length > N) shots.splice(Math.max(0, shots.findIndex(s => s.role === 'quick')), 1);
  // Only the exclusive rarest answer can make a hole-in-one / albatross now.
  return { code: res.code, label: res.label, rel: res.rel, variant, cause, shots, rarest: cause === 'answer' && (rarest || ['hio', 'albatross'].includes(res.code)) };
}

export const countStrokes = (plan) => plan.shots.length; // every entry (shot or penalty drop) is one stroke

/** Target animation length in seconds (used by the renderer and checked in browser tests). */
export const TARGET_SECONDS = {
  hio: [8, 10], albatross: [7, 9], eagle: [5, 7], birdie: [4, 5], par: [3, 4], bogey: [3, 4], double: [3, 4.5], incorrect: [2, 3], skip: [1.5, 3], trouble: [3, 4.5],
};
