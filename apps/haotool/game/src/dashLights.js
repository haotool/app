// Instrument textures are shared between WebGL and the Canvas cockpit compositor.
import { flashPhase } from './lighting.js';

const litTurn = (s) => (s.signal && flashPhase(s) < 0.5 ? s.signal : 0);
const beam = (s) => (s.high ? 3 : s.lights ? 2 : s.parking ? 1 : 0);
export const telltales = (s) => 4 * beam(s) + litTurn(s) + 1;

// Filled paths keep the arrows legible on a small texture without relying on fonts.
export function turnArrows(c, s, left, right, y) {
  const phase = litTurn(s);
  if (!phase) return;
  for (const side of [-1, 1]) {
    if (phase !== 2 && side !== phase) continue;
    c.save();
    c.translate(side < 0 ? left : right, y);
    c.scale(side, 1);
    c.fillStyle = '#68ff8f';
    c.beginPath();
    c.moveTo(-20, -7);
    c.lineTo(-2, -7);
    c.lineTo(-2, -16);
    c.lineTo(20, 0);
    c.lineTo(-2, 16);
    c.lineTo(-2, 7);
    c.lineTo(-20, 7);
    c.closePath();
    c.fill();
    c.restore();
  }
}

export function beamIcon(c, s, x, y) {
  const mode = beam(s);
  if (!mode) return;
  c.save();
  c.translate(x, y);
  c.lineWidth = 4.6;
  c.lineCap = 'round';
  c.strokeStyle = mode === 3 ? '#4aaaff' : '#64f79d';
  c.beginPath();
  if (mode === 1) {
    // Two opposing locator lights.
    for (const d of [-1, 1]) {
      c.moveTo(12 * d, -10);
      c.bezierCurveTo(-1 * d, -10, -1 * d, 10, 12 * d, 10);
      c.closePath();
      for (const i of [-1, 0, 1]) {
        c.moveTo(18 * d, i * 6);
        c.lineTo(25 * d, i * 10);
      }
    }
  } else {
    c.moveTo(-1, -12);
    c.bezierCurveTo(29, -15, 29, 15, -1, 12);
    c.closePath();
    for (const i of [-1, 0, 1]) {
      c.moveTo(-8, i * 8 - 2);
      c.lineTo(-23, i * 8 + (mode === 3 ? -2 : 6));
    }
  }
  c.stroke();
  c.restore();
}
