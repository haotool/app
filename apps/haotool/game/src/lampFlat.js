// Lamp positions in each project's trimmed WebP, measured on a 180 x 125 grid.
// Rear pairs go outside to inside, then inside to outside, followed by stop
// lamp centre, reverse centre. Front pairs use the same order in screen space.
import { flashPhase } from './lighting.js';
import mxAnchors from './mxAnchors.js';
import grAnchors from './gr86Anchors.js';
import m2Anchors from './m2Anchors.js';
import emira from './emiraAnchors.js';
const maps = {
  emira,
  m2: m2Anchors,
  gr86: grAnchors,
  mx5: mxAnchors,
  revuelto: {
    rear: [3, 66, 46, 69, 134, 69, 177, 66, 90, 17, 90, 99],
    turn: [2, 62, 37, 66, 120, 71, 166, 68, 83, 17, 83, 99],
    swivel: [3, 62, 29, 66, 98, 71, 143, 71, 77, 20, 69, 98],
    chase: [1, 47, 8, 49, 39, 58, 70, 65, 30, 19, 21, 80],
    front: [9, 76, 38, 82, 142, 82, 171, 76],
    hero: [115, 72, 147, 93, 162, 91, 175, 77],
    hatch: [100, 82, 122, 104, 146, 103, 170, 85],
    side: [155, 48, 173, 45],
    open: [157, 66, 175, 65],
  },
  nine: {
    rear: [6, 66, 49, 73, 131, 73, 174, 66, 90, 45, 90, 80],
    turn: [3, 64, 42, 71, 116, 74, 169, 66, 87, 46, 81, 81],
    swivel: [2, 60, 31, 67, 91, 74, 132, 71, 77, 44, 64, 80],
    chase: [98, 59, 122, 61, 154, 58, 178, 54, 138, 38, 142, 65],
    front: [15, 56, 29, 57, 151, 57, 165, 56],
    hero: [109, 61, 120, 68, 164, 62, 170, 53],
    hatch: [121, 89, 129, 96, 169, 81, 174, 73],
    side: [169, 52, 176, 56],
    open: [134, 68, 155, 66],
  },
  zr1: {
    rear: [20, 68, 60, 73, 120, 73, 160, 68, 90, 60, 90, 79],
    turn: [21, 65, 57, 71, 111, 74, 151, 70, 85, 59, 82, 79],
    swivel: [19, 62, 45, 68, 86, 74, 122, 73, 72, 57, 61, 78],
    chase: [105, 60, 127, 57, 153, 55, 166, 51, 139, 40, 140, 62],
    front: [9, 48, 39, 68, 141, 68, 171, 48],
    hero: [98, 63, 129, 78, 159, 70, 170, 49],
    hatch: [117, 96, 139, 105, 157, 96, 173, 80],
    side: [171, 48, 174, 55],
    open: [136, 69, 153, 65],
  },
  gtb: {
    rear: [9, 63, 33, 64, 147, 64, 171, 63, 90, 63, 90, 68],
    turn: [5, 60, 26, 63, 127, 66, 153, 64, 75, 62, 72, 68],
    swivel: [2, 56, 18, 58, 98, 67, 122, 66, 63, 60, 59, 65],
    chase: [104, 53, 121, 52, 171, 44, 179, 43, 145, 47, 142, 53],
    front: [10, 54, 36, 65, 144, 65, 170, 54],
    hero: [102, 65, 123, 75, 166, 70, 173, 56],
    hatch: [117, 94, 135, 99, 164, 88, 173, 76],
    side: [174, 49, 177, 53],
    open: [140, 62, 152, 60],
  },
  nismo: {
    rear: [19, 68, 59, 70, 121, 70, 161, 68, 90, 58, 90, 77],
    turn: [13, 64, 48, 68, 103, 70, 143, 70, 75, 57, 75, 75],
    swivel: [8, 61, 30, 64, 78, 70, 112, 70, 57, 56, 54, 72],
    chase: [115, 57, 136, 55, 165, 52, 177, 51, 152, 41, 150, 62],
    front: [12, 57, 32, 67, 148, 67, 168, 57],
    hero: [111, 66, 124, 77, 173, 69, 177, 57],
    hatch: [124, 94, 137, 99, 167, 87, 177, 75],
    side: [174, 54, 177, 48],
    open: [147, 63, 158, 59],
  },
  supra: {
    rear: [8, 65, 49, 68, 131, 68, 172, 65, 90, 11, 90, 114],
    turn: [5, 62, 40, 66, 109, 69, 152, 67, 81, 12, 75, 115],
    swivel: [4, 58, 26, 63, 83, 70, 120, 70, 68, 10, 56, 111],
    chase: [108, 58, 131, 55, 168, 53, 179, 48, 150, 22, 152, 106],
    front: [13, 69, 41, 75, 139, 75, 167, 69],
    hero: [110, 72, 135, 79, 167, 74, 176, 63],
    hatch: [124, 99, 144, 101, 160, 89, 169, 79],
    side: [173, 46, 177, 50],
    open: [141, 62, 155, 58],
  },
  horse: {
    rear: [14, 69, 42, 70, 138, 70, 166, 69, 90, 11, 90, 109],
    turn: [11, 65, 36, 67, 125, 71, 152, 70, 84, 11, 80, 108],
    swivel: [8, 61, 25, 64, 92, 71, 113, 72, 70, 11, 58, 105],
    chase: [113, 58, 129, 55, 167, 52, 177, 50, 148, 19, 148, 99],
    front: [7, 56, 27, 57, 153, 57, 173, 56],
    hero: [111, 66, 124, 66, 170, 60, 176, 58],
    hatch: [125, 98, 136, 96, 167, 86, 174, 84],
    side: [172, 46, 177, 54],
    open: [148, 61, 158, 58],
  },
};
export function lampFlat(g, id, view, s, width, h, mirrored = false) {
  const a = maps[id]?.[view];
  if (!a || width < 20) return;
  const front = view === 'front' || view === 'hero' || view === 'hatch';
  const running = s.lights || s.parking || s.high,
    stop = s.stopLight ?? s.brake > 0.06;
  const phase = flashPhase(s);
  const blink = s.signal && phase < 0.5;
  if (!running && !stop && !s.reverse && !blink) return;
  g.save();
  g.translate(-width / 2, -h);
  g.scale(width / 180, h / 125);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // Local additive halo uses simple strokes rather than a full-frame blur.
  function emit(tint, r, power) {
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = tint;
    g.globalAlpha = 0.14 * power;
    g.lineWidth = r * 3.6;
    g.stroke();
    g.globalAlpha = 0.27 * power;
    g.lineWidth = r * 1.95;
    g.stroke();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = power;
    g.lineWidth = r;
    g.stroke();
  }
  function bar(x, y, X, Y, tint, r = 2, power = 1) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    emit(tint, r, power);
  }
  const red = '#ff2925',
    amber = '#ffac16',
    white = '#fffdf4';
  if (id === 'emira' || id === 'gr86' || id === 'm2') {
    // Coordinates follow each lamp's edge, in vehicle space (left is always -1).
    const trace = (coords, tint, r, power) => {
      if (!coords) return;
      g.beginPath();
      g.moveTo(coords[0], coords[1]);
      for (let i = 2; i < coords.length; i += 2) g.lineTo(coords[i], coords[i + 1]);
      emit(tint, r, power);
    };
    for (const side of [-1, 1]) {
      const marker = a[side];
      if (!marker) continue;
      if (marker.low) {
        if (running) {
          trace(marker.edge, white, 1.32, 0.51);
          trace(marker.upper, white, 1.32, 0.51);
        }
        if (s.lights) trace(marker.low, white, 4.4, 0.92);
        if (s.high) trace(marker.high, '#eafaff', 5.2, 1);
      } else if (running || stop) trace(marker.edge, red, stop ? 2.75 : 1.62, stop ? 1 : 0.57);
      if (s.reverse && marker.reverse) trace(marker.reverse, white, 2.05, 1);
      if (blink && (s.signal === 2 || s.signal === (mirrored ? -side : side))) {
        trace(marker.amber, amber, 2.52, 1);
        if (marker.mirror) trace(marker.mirror, amber, 1.9, 1);
      }
    }
    if (stop) trace(a.stop, red, 1.74, 1);
    if (s.reverse) trace(a.reverse, white, 2.34, 1);
    g.restore();
    return;
  }
  if (id === 'mx5') {
    for (const side of [-1, 1]) {
      const marker = a[side];
      if (!marker) continue;
      const on = blink && (s.signal === 2 || s.signal === (mirrored ? -side : side));
      if (marker.head) {
        const [x, y, X, Y] = marker.head;
        if (running)
          bar(
            x,
            y,
            X,
            Y,
            white,
            s.high ? 5.1 : s.lights ? 3.1 : 1.1,
            s.high ? 1 : s.lights ? 0.87 : 0.4,
          );
        if (on) bar(x + (X - x) * 0.65, y + (Y - y) * 0.65 - 2, X, Y - 2, amber, 2.7);
        continue;
      }
      const [x, y, rx, ry] = marker.ring;
      if (running || stop) {
        g.beginPath();
        g.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = red;
        g.globalAlpha = stop ? 0.49 : 0.19;
        g.lineWidth = stop ? 7 : 4;
        g.stroke();
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = stop ? 1 : 0.74;
        g.lineWidth = stop ? 3 : 2;
        g.stroke();
        bar(...marker.bar, red, stop ? 2.25 : 1.45, stop ? 1 : 0.7);
      }
      if (on) bar(...marker.bar, amber, 2.9);
      if (s.reverse && rx > 1) bar(x - rx * 0.27, y, x + rx * 0.27, y, white, 3.3);
    }
    if (stop && a.stop) bar(...a.stop, red, 1.8);
    g.restore();
    return;
  }
  if (a.length === 4) {
    // Side or open-door profile. Only the near-side rear marker is visible.
    const indicator = blink && (s.signal === 2 || s.signal === -1);
    if (indicator || stop || running)
      bar(...a, indicator ? amber : red, 1.65, indicator || stop ? 1 : 0.38);
    g.restore();
    return;
  }
  for (const d of [-1, 1]) {
    const side = d * (front ? -1 : 1) * (mirrored ? -1 : 1);
    const on = blink && (s.signal === 2 || s.signal === side);
    const i = d === -1 ? 0 : 6,
      x = a[i],
      y = a[i + 1],
      X = a[i - 2 * d],
      Y = a[i - 2 * d + 1];
    if (front) {
      if (running) {
        bar(
          x,
          y,
          X,
          Y,
          white,
          s.high ? 5.6 : s.lights ? 3.3 : 1.3,
          s.high ? 1 : s.lights ? 0.8 : 0.37,
        );
        if (id === 'revuelto' && view === 'front')
          bar(x, y - 24, x + d * 2, y + 18, white, s.high ? 2.1 : 1.5, 0.6);
      }
      if (on) bar(x, y + 2, x + (X - x) * 0.72, y + 2 + (Y - y) * 0.72, amber, 3);
      continue;
    }
    if (id === 'horse') {
      const count = on ? Math.min(3, 1 + Math.floor(phase / 0.14)) : 0;
      for (let k = 0; k < 3; k++) {
        const lit = k < count,
          px = X + ((x - X) * k) / 2,
          py = Y + ((y - Y) * k) / 2;
        const t = view === 'chase' ? 4.8 : 6.2;
        const tone = lit ? '#ff5630' : red;
        if (!lit && !running && !stop) continue;
        for (const sign of [-1, 1])
          bar(
            px - d * 0.9,
            py,
            px + d * 1.6,
            py + t * sign,
            tone,
            lit ? 4.4 : 3,
            stop || lit ? 1 : 0.32,
          );
      }
    } else {
      if (running || stop) {
        const power = stop ? 0.98 : 0.32;
        bar(x, y, X, Y, red, stop ? 2.75 : 1.7, power);
        if (id === 'revuelto') {
          const corner = x - d * Math.abs(x - X) * 0.24;
          bar(corner, y, x, y - 11, red, 1.65, power);
        }
      }
      if (on) bar(x, y + 2, x + (X - x) * 0.64, y + 2 + (Y - y) * 0.64, amber, 2.65);
    }
    if (s.reverse && id !== 'horse' && id !== 'supra') {
      const rx = id === 'revuelto' ? a[10] + d * 1.29 * Math.abs(X - a[10]) : X + (x - X) * 0.17;
      bar(rx - 4, a[11], rx + 4, a[11], white, 2.25);
    }
  }
  if (stop) bar(a[8] - 13, a[9], a[8] + 13, a[9], red, 1.8);
  if (s.reverse && (id === 'horse' || id === 'supra'))
    bar(a[10] - 8, a[11], a[10] + 8, a[11], white, 2.4);
  g.restore();
}
