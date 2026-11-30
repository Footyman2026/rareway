// Spoiler-free share text and a scorecard image for social platforms.
import { resultFor, summarise, fmtToPar } from '../engine/scoring.js';

export const EMOJI = { hio: '🌟', albatross: '🌟', eagle: '🦅', birdie: '🟢', par: '⚪', bogey: '🟠', double: '🔴', triple: '⚫', quad: '⚫' };
export const LEGEND = [['🌟', 'Exclusive best answer'], ['🦅', 'Eagle'], ['🟢', 'Birdie'], ['⚪', 'Par'], ['🟠', 'Bogey'], ['🔴', 'Double bogey'], ['⚫', 'Triple bogey or worse']];

export function shareText(round, { courseName = 'The Coastal Open', rank = null, url = location.origin + location.pathname } = {}) {
  const s = summarise(round);
  const e = round.holes.map(h => EMOJI[resultFor(h.par, h.strokes).code]);
  const lines = [
    `RAREWAY #${String(round.number).padStart(3, '0')}`,
    courseName,
    '',
    e.slice(0, 5).join(' '),
    e.slice(5).join(' '),
    '',
    `Final score: ${fmtToPar(s.toPar)}`,
    `${s.strokes} strokes`,
  ];
  if (s.rarestFound.length) lines.splice(7, 0, `🌟 Found the exclusive best answer ×${s.rarestFound.length}`);
  if (rank) lines.push(rank);
  lines.push('', url);
  return lines.join('\n');
}

/** Render a 1080×1350 scorecard image (Instagram portrait) without answers. */
export async function scorecardImage(round, { courseName = 'The Coastal Open' } = {}) {
  const s = summarise(round);
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#123a2c'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(40, 40, W - 80, H - 80);
  const serif = '"Iowan Old Style","Palatino Linotype",Georgia,serif', sans = 'Inter,"Segoe UI",system-ui,sans-serif';
  g.fillStyle = '#f4efe3'; g.textAlign = 'center';
  g.font = `600 64px ${serif}`; g.fillText('RAREWAY', W / 2, 170);
  g.fillStyle = '#c9a24a'; g.font = `500 30px ${sans}`; g.fillText(`#${String(round.number).padStart(3, '0')} · ${courseName.toUpperCase()}`, W / 2, 225);
  // Score
  g.fillStyle = '#f4efe3'; g.font = `600 220px ${serif}`; g.fillText(fmtToPar(s.toPar), W / 2, 520);
  g.font = `400 40px ${sans}`; g.fillStyle = '#e3cf98'; g.fillText(`${s.strokes} strokes · par ${s.coursePar}`, W / 2, 590);
  // Hole grid
  const cw = 92, gx = (W - cw * 9) / 2, gy = 700;
  round.holes.forEach((h, i) => {
    const x = gx + i * cw;
    g.fillStyle = 'rgba(244,239,227,0.08)'; g.fillRect(x + 4, gy, cw - 8, 190);
    g.fillStyle = '#c9a24a'; g.font = `500 24px ${sans}`; g.fillText(String(i + 1), x + cw / 2, gy + 38);
    g.fillStyle = 'rgba(244,239,227,0.6)'; g.font = `400 20px ${sans}`; g.fillText(`Par ${h.par}`, x + cw / 2, gy + 70);
    g.font = `48px ${sans}`; g.fillText(EMOJI[resultFor(h.par, h.strokes).code], x + cw / 2, gy + 150);
  });
  g.fillStyle = 'rgba(244,239,227,0.75)'; g.font = `400 30px ${sans}`;
  g.fillText(`${s.underPar} hole${s.underPar === 1 ? '' : 's'} under par · ${s.attacksImproved}/${s.attacksUsed} mulligans landed`, W / 2, 990);
  g.fillStyle = '#c9a24a'; g.font = `italic 400 36px ${serif}`; g.fillText('The rarest answers go the furthest.', W / 2, 1180);
  return await new Promise(res => c.toBlob(res, 'image/png'));
}
