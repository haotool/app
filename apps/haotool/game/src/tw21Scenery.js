import * as T from 'three';
import { TW21_START, TW21_END, TW21_SEGMENT, TW21_SPACING } from './tw21.js';

import {
  bridges,
  kilometrePosts,
  bendMirror,
  floweringVerge,
  forestJunction,
  templeJunction,
  overlook,
  station,
  tw21Bridge,
  village,
  sideRoad,
  clearVerge,
  vergeGrade,
  canal,
} from './tw21Streets.js';
import { streetAtlas, streetScene, areca } from './tw21Art.js';

export const tw21Gates = new Set([
  TW21_START,
  TW21_START + TW21_SEGMENT,
  TW21_START + 2 * TW21_SEGMENT,
  TW21_END,
]);

// One sign design for both the native WebGL road and the Canvas fallback.
export const bridgeExit = bridges[0].end;
export const tw21Signs = new Map([
  [
    bridgeExit,
    [
      ['國 姓', 'Guoxing', 21],
      ['草 屯', 'Caotun', 42],
      ['埔 里', 'Puli', 46],
    ],
  ],
  [station(1610), ['自強橋', 'Ziqiang Bridge', '上坡']],
  [station(10480), ['連續彎道', 'Hairpin Bends', '減速']],
  [station(12245), ['二櫃橋', 'Ergui Bridge', '慢行']],
  [station(17365), ['長福橋', 'Changfu Bridge', '慢行']],
]);

const signClearance = new Set();
for (const index of tw21Signs.keys()) {
  if (index === bridgeExit) continue;
  for (let i = index - 6; i <= index + 3; i++) signClearance.add(i);
}

function shield(c, x, y, r) {
  c.fillStyle = '#f4f7eb';
  c.beginPath();
  c.roundRect(x - r, y - r, 2 * r, 2 * r, [r * 0.37, r * 0.37, r, r]);
  c.fill();
  c.fillStyle = '#1459aa';
  c.beginPath();
  c.roundRect(x - r * 0.92, y - r * 0.92, 1.84 * r, 1.84 * r, [
    r * 0.32,
    r * 0.32,
    r * 0.92,
    r * 0.92,
  ]);
  c.fill();
  c.fillStyle = '#fff';
  c.font = 'bold ' + r * 1.21 + 'px Arial';
  c.fillText('21', x, y + r * 0.045);
}
export function tw21Panel(c, row) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#075e48';
  c.fillRect(0, 0, 1024, 288);
  c.strokeStyle = '#e7f4eb';
  c.lineWidth = 8;
  c.strokeRect(11, 11, 1002, 266);
  if (row === tw21Signs.get(bridgeExit)) {
    // Compress the square cantilever board into the same rectangular slot.
    c.scale(3, 1);
    for (const [j, [name, en, km]] of row.entries()) {
      const y = 53 + 91 * j;
      if (j !== 1) shield(c, 52, y, 31);
      c.fillStyle = '#fff';
      c.font = 'bold 48px "Noto Sans CJK TC", sans-serif';
      c.fillText(name, 166, y - 12);
      c.font = 'bold 21px Arial';
      c.fillText(en, 166, y + 23);
      c.font = 'bold 56px Arial';
      c.fillText(km, 283, y);
      if (j < 2) c.fillRect(10, y + 44, 321, 2);
    }
    return;
  }
  const [name, en, detail] = row;
  shield(c, 138, 144, 92);
  c.font = 'bold 100px "Noto Sans CJK TC", sans-serif';
  c.fillText(name, 465, 102, 436);
  c.font = 'bold 54px sans-serif';
  c.fillText(en, 465, 206, 436);
  c.fillRect(717, 38, 5, 212);
  c.font = 'bold 72px "Noto Sans CJK TC", sans-serif';
  c.fillText(detail, 861, 148, 242);
}

function signAtlas(c) {
  let slot = 0;
  for (const row of tw21Signs.values()) {
    c.save();
    c.translate((slot % 2) * 512, Math.floor(slot / 2) * 144);
    c.scale(0.5, 0.5);
    tw21Panel(c, row);
    c.restore();
    slot++;
  }
  // The two remaining 128px tiles beside the 21K post.
  c.save();
  c.translate(768, 832);
  mirrorFace(c);
  c.translate(128, 0);
  flowerBed(c);
  c.restore();
  for (const { km } of kilometrePosts.values()) {
    c.save();
    c.translate((km % 8) * 128, 576 + Math.floor(km / 8) * 128);
    kilometreFace(c, km);
    c.restore();
  }
}

export function mirrorFace(c) {
  const glass = c.createRadialGradient(53, 43, 3, 64, 64, 61);
  glass.addColorStop(0, '#f9fffc');
  glass.addColorStop(0.52, '#b1d6f1');
  glass.addColorStop(0.55, '#749166');
  glass.addColorStop(1, '#283f40');
  c.fillStyle = glass;
  c.beginPath();
  c.arc(64, 64, 56, 0, 2 * Math.PI);
  c.fill();
  c.strokeStyle = '#f1661e';
  c.lineWidth = 11;
  c.stroke();
}

export function flowerBed(c) {
  for (let j = 0; j < 42; j++) {
    const x = 7 + ((j * 41) % 114);
    const y = 7 + ((j * 47) % 76);
    c.strokeStyle = j % 3 ? '#597a33' : '#7d9949';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(x, 128);
    c.lineTo(x + 4, y);
    c.stroke();
    c.fillStyle = ['#fff5c8', '#e5abd7', '#f9b934'][j % 3];
    c.beginPath();
    c.arc(x + 4, y, 4, 0, Math.PI * 2);
    c.fill();
  }
}

export function kilometreFace(c, km) {
  c.fillStyle = '#f7f6eb';
  c.fillRect(0, 0, 128, 128);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.save();
  c.scale(1.32, 1);
  shield(c, 48, 33, 31);
  c.restore();
  c.fillStyle = '#09634c';
  c.fillRect(4, 66, 120, 58);
  c.fillStyle = '#fff';
  c.font = 'bold 51px Arial';
  c.fillText(km, 64, 98);
}

function signage(w, lo, hi, signs, post) {
  const panel = (i, x, y, width, height, u, v, s, t) => {
    const corner = (a, b) =>
      signs.put(
        w.at(i - 0.08, x + (a - 0.5) * width, y + b * height),
        0xffffff,
        (u + 1 + a * (s - 2)) / 1024,
        1 - (v + 1 + (1 - b) * (t - 2)) / 1024,
      );
    signs.faces(corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1));
  };
  let slot = 0;
  for (const i of tw21Signs.keys()) {
    if (i >= lo && i < hi) {
      const exit = i === bridgeExit;
      if (exit) {
        post(i, -6.05, -0.25, 0.25, 8.04, 0.24, 0x767b7c);
        for (const h of [5.64, 6.92]) post(i, -4.33, h, 3.5, 0.15, 0.14, 0x636666);
        post(i, 6.1, -0.25, 0.15, 7.33, 0.15, 0xa4adb0);
        post(i, 5.27, 6.95, 1.67, 0.13, 0.15, 0xa4adb0);
        post(i, 4.43, 6.83, 0.79, 0.21, 0.45, 0xf2eddd);
      } else {
        for (const offset of [-1.44, 1.44]) post(i, 7.85 + offset, -0.25, 0.13, 3, 0.13, 0x767b7c);
      }
      // Opaque metal backing keeps lettering out of rear-facing views.
      const x = exit ? -2.48 : 7.85,
        y = exit ? 5 : 1.86;
      const width = exit ? 3.1 : 4.52,
        height = exit ? 2.7 : 1.32;
      post(i, x, y, width, height, 0.08, 0x777f80);
      panel(i, x, y, width, height, (slot % 2) * 512, Math.floor(slot / 2) * 144, 512, 144);
    }
    slot++;
  }
  if (lo <= bendMirror && bendMirror < hi) {
    post(bendMirror, 6.23, -0.1, 0.13, 3.03, 0.13, 0xff7021);
    panel(bendMirror, 6.23, 2.29, 1.2, 1.2, 768, 832, 128, 128);
  }
  for (let i = lo; i < hi; i++) {
    if (floweringVerge(i))
      panel(i, -8.8 - (i % 3), -0.15, 2.3, 1.1 + (i % 5) * 0.08, 896, 832, 128, 128);
  }
  for (const [i, { km, x }] of kilometrePosts) {
    if (i < lo || i >= hi) continue;
    post(i, x, -0.1, 0.1, 1.55, 0.1, 0x919584);
    panel(i, x, 1.23, 0.87, 1.05, (km % 8) * 128, 576 + Math.floor(km / 8) * 128, 128, 128);
  }
}

// Build the river and forested abutments across the opening valley. Keep
// scenery anchored to the two shores instead of following camera movement.
function riverValley(w, land, trees, treeCards, rand) {
  const { start, end } = bridges[0];
  const p = (i, x, h) => w.at(i, x, h);

  land.quad(p(start, -240, -16), p(start, 240, -16), p(end, 240, -16), p(end, -240, -16), 0x3b8586);
  for (const i of [start, end]) {
    const s = i === start ? -1 : 1;
    for (const side of [-1, 1]) {
      let prev;
      for (let j = 0; j <= 32; j++) {
        const x = (8 + j * 7) * side;
        const hill = side > 0 ? 0.57 : 0.84;
        const h =
          Math.min(1, Math.max(0, j - 1) / 10) * (24 + 7 * Math.sin(j * 0.46) + rand() * 4) * hill;
        const row = [
          p(i - s * (4 + rand()), x, -16),
          p(i - s * 3, x, -14),
          p(i, x, h),
          p(i + s * 2, x, h - 6),
        ];
        if (prev)
          for (let k = 0; k < 3; k++)
            land.quad(prev[k], prev[k + 1], row[k + 1], row[k], [0x978c71, 0x5b673c, 0x475934][k]);
        if (j > 1) {
          const canopy = Math.min(1, j / 9) * 0.46 + (side > 0 ? 0.31 : 0.45);
          treeCards(
            trees,
            row[2].clone().lerp(row[1], 0.28),
            j % 4,
            (17 + rand() * 10) * canopy,
            16 + rand() * 9,
            rand() * Math.PI,
            0.85,
          );
          treeCards(
            trees,
            row[1].clone().lerp(row[2], 0.52),
            j % 3,
            (17 + rand() * 10) * canopy,
            25 + rand() * 6,
            rand() * 3,
            0.72,
          );
          treeCards(
            trees,
            row[1].clone().lerp(row[2], 0.2),
            j % 4,
            (13 + rand() * 7) * canopy,
            17,
            rand() * 3,
            0.77,
          );
        }
        prev = row;
      }
    }
  }
}
// The red 福興 pedestrian suspension bridge is separate from the road.
// Its cables follow a straight chord above the river, not the road bends.
function footbridge(w, steel, post) {
  const { start, end } = bridges[0];
  const left = -11.35,
    right = -9.85;
  const point = (x, t, y) => w.at(start, x, y).lerp(w.at(end, x, y), t);
  const red = 0xc53824;
  steel.quad(
    point(left, 0, -0.8),
    point(right, 0, -0.8),
    point(right, 1, -0.8),
    point(left, 1, -0.8),
    0xb68549,
  );
  for (const i of [start, end]) {
    for (const x of [left, right]) post(i, x, -3, 0.47, 13, 0.58, 0xc4baa2);
    for (const h of [4.2, 6.62, 8.94]) post(i, (left + right) / 2, h, 2.04, 0.52, 0.55, 0xd5c6ac);
  }
  const cable = (t) => 1.08 + 34 * (t - 0.5) ** 2;
  for (const x of [left, right]) {
    for (const y of [-0.93, 0.48])
      steel.quad(
        point(x, 0, y),
        point(x, 1, y),
        point(x, 1, y + 0.15),
        point(x, 0, y + 0.15),
        0xb26b31,
      );
    for (let j = 0; j < 40; j++) {
      const a = j / 40,
        b = (j + 1) / 40;
      steel.quad(
        point(x, a, cable(a)),
        point(x, b, cable(b)),
        point(x, b, cable(b) + 0.18),
        point(x, a, cable(a) + 0.18),
        red,
      );
      steel.quad(
        point(x, a, -0.8),
        point(x, a + 0.00075, -0.8),
        point(x, a + 0.00075, cable(a)),
        point(x, a, cable(a)),
        red,
      );
    }
  }
}

function crossing(w, span, lo, hi, steel, markers, post, strip) {
  const a = Math.max(lo, span.start),
    b = Math.min(hi, span.end);
  if (a >= b) return;
  if (span !== bridges[0]) strip(w, steel, -24, 24, -16, -16, 0x3b8586, 1, a, b);
  else if (a === span.start) footbridge(w, steel, post);
  for (const side of [-1, 1]) {
    const x = side * w.barrier;
    strip(w, steel, x, x, -1.4, 0.68, 0xd7d5c8, 1, a, b);
    strip(w, steel, x, x + side * 0.42, 0.68, 0.68, 0xf1eedf, 1, a, b);
    for (const y of [0.8, 1.12]) {
      strip(w, steel, x, x, y, y + 0.135, 0xabb6bd, 1, a, b);
      strip(w, steel, x, x + side * 0.18, y + 0.135, y + 0.135, 0xe0e3df, 1, a, b);
    }
    for (let i = a; i < b; i++) {
      if (i % 2) continue;
      post(i, x + 0.1 * side, 0.62, 0.18, 0.64, 0.19, 0x899597);
      const p = (u, h) => w.at(i - 0.07, x + side * u, h);
      markers.quad(
        p(-0.08, 0.76),
        p(0.12, 0.76),
        p(0.12, 0.98),
        p(-0.08, 0.98),
        side < 0 ? 0xf6503e : 0xffb230,
      );
    }
  }
}

// Use the local road normal to place both faces of each retaining wall.
// Vary the uphill side gradually, tapering both banks into the abutments.
export const hillside = (i, side) =>
  side *
  vergeGrade(i, side) *
  (1 - village(i)) *
  (0.46 + 0.7 * Math.sin(i * 0.008) + 0.34 * Math.sin(i * 0.021));
// Upper switchbacks can stand hundreds of metres above a nearby road.
// Continue each bank below the lowest viewpoint in its visibility radius.
// This changes only the bottom edge of the existing triangles.
function bankFloor(points, centre, reach) {
  let low = centre.y;
  for (let j = 0; j < points.length; j += 40) {
    const point = points[j];
    if (point.distanceToSquared(centre) <= reach * reach) low = Math.min(low, point.y);
  }
  return low - 45;
}
function banks(w, lo, hi, side, land, wall, trees, treeCards, rand, street, floor) {
  let prev;
  for (let i = lo; i <= hi; i++) {
    const crossing = tw21Bridge(i);
    const fade = bridges.reduce((f, b) => Math.min(f, Math.max(0, b.start - i, i - b.end) / 9), 1);
    const settled = village(i) > 0.4;
    const slope = hillside(i, side) * fade;
    const height = Math.max(0, slope) * 4.7;
    // Hold the frontage level to the bridge abutment. A sloped bank here
    // would leave houses and street trees hanging above the river.
    const top = settled ? -0.12 : height * 2.8 + Math.min(0, slope) * 10 - 16 * (1 - fade);
    const p = (x, y) => w.at(i, side * x, y);
    const base = p(6.55, -0.12),
      lip = p(7.6, height - 0.12),
      crest = p(21, top);
    const tint = new T.Color(0x435438).multiplyScalar(
      0.97 + 0.2 * Math.sin(i * 0.14) + 0.08 * Math.cos(i * 0.43),
    );
    const row = [
      land.put(p(5.95, -0.035), 0x92917c),
      land.put(base, 0x696956),
      wall.put(base, settled ? 0xb3b2a5 : 0x86877b, 0, i / 3),
      wall.put(lip, 0xb7b7a3, height / 4, i / 3),
      land.put(lip, settled ? 0xb3b2a5 : tint),
      land.put(crest, settled ? 0x8f8678 : tint),
      land.put(p(22, Math.min(-45, floor - w.points[i].y)), 0x354e39),
    ];
    if (prev && !tw21Bridge(i - 1)) {
      for (const j of [0, 2, 4, 5]) {
        const batch = j === 2 ? wall : land;
        batch.faces(prev[j], row[j], row[j + 1], prev[j + 1]);
      }
    }
    prev = row;
    // Screen the end of the short scenic branch with a forest backdrop.
    const junction = side < 0 ? forestJunction : templeJunction;
    if (i !== hi && Math.abs(i - junction) <= 5)
      treeCards(trees, p(side < 0 ? 26 : 33, -1.4), i % 3, 13 + (i % 5), 11, 1.1 * i, 0.81);
    if (side < 0 && i !== hi && i % 2 === 0 && Math.abs(i - overlook) <= 16)
      treeCards(trees, p(18, -1.2), i % 3, 7 + (i % 7), 10, 0.91 * i, 0.84);
    if (
      crossing ||
      i === hi ||
      fade < 0.5 ||
      (side > 0 && signClearance.has(i)) ||
      clearVerge(i, side) ||
      Math.abs(i - canal) < 3
    )
      continue;
    if (settled) {
      if (i % 4 === 0) {
        treeCards(trees, p(20.9, -1.2), i % 3, 11 + rand() * 10, 12, rand() * 3, 0.8);
        treeCards(trees, p(20.6, -1.1), 3, 5.6, 8.6, rand() * 3, 0.75);
      }
      continue;
    }
    // Keep the planted verge on the underlying bank as the grade changes.
    const planted = (u) => lip.clone().lerp(crest, u);
    if (i % 4 === 0 && i > station(2000) && i < station(16000) && (side < 0 || i > station(8000))) {
      const base = planted(0.2 + rand() * 0.32);
      base.y -= 0.65;
      areca(street, base, 11 + rand() * 9);
    }
    const plant = (u, h, width) => {
      const root = planted(u);
      root.y -= 0.36;
      treeCards(
        trees,
        root,
        Math.floor(rand() * 8),
        h,
        width,
        rand() * Math.PI,
        0.78 + rand() * 0.38,
      );
    };
    if (i % 2 === 0 && (slope > -0.34 || rand() < 0.31))
      plant(0.21 + rand() * 0.15, 7 + rand() * 9, 7 + rand() * 4);
    if (i % 3 === 0) plant(0.75 + rand() * 0.24, 10 + rand() * 12, 11 + rand() * 6);
    if (rand() < 0.6) plant(rand() * 0.08, 1.2 + rand() * 2.7, 2.2 + rand() * 2);
  }
}

function furniture(w, lo, hi, side, steel, markers, strip) {
  const x = side * w.barrier;
  strip(w, steel, side * (w.width / 2 - 0.01), side * 6, -0.015, -0.035, 0x807f77, 1, lo, hi);
  // Replace the normal crash barrier with bridge rails or village kerbs.
  // Keep runs continuous across chunk boundaries.
  const type = (i) =>
    tw21Bridge(i) || sideRoad(i, side) ? 'open' : village(i) > 0.5 ? 'kerb' : 'rail';
  for (let a = lo; a < hi; ) {
    const kind = type(a);
    let b = a + 1;
    while (b < hi && type(b) === kind) b++;
    if (kind === 'rail') {
      strip(w, steel, x, x, 0.38, 0.71, 0x777e7e, 1, a, b);
      strip(w, steel, x, x - side * 0.1, 0.71, 0.81, 0xd2d3cb, 1, a, b);
      strip(w, steel, x, x - side * 0.08, 0.38, 0.47, 0xbec2be, 1, a, b);
    } else if (kind === 'kerb') {
      strip(w, steel, x, x, -0.08, 0.11, 0xb1afa5, 1, a, b);
      strip(w, steel, x, side * 7.6, 0.11, 0.095, 0xc5c2b8, 1, a, b);
    }
    a = b;
  }
  for (let i = lo; i < hi; i += 2) {
    if (type(i) !== 'rail') continue;
    const p = (u, h, z = 0) => w.at(i - z, x + side * u, h);
    steel.quad(p(0.01, -0.12), p(0.19, -0.12), p(0.19, 0.88), p(0.01, 0.88), 0x565e5a);
    if (i % 4 === 0)
      markers.quad(
        p(-0.08, 0.76),
        p(0.16, 0.76),
        p(0.16, 0.94),
        p(-0.08, 0.94),
        side > 0 ? 0xff6d36 : 0xffedac,
      );
    if (
      i % 6 !== 0 ||
      i === bendMirror ||
      kilometrePosts.has(i) ||
      (side < 0 && Math.abs(i - forestJunction) <= 4)
    )
      continue;
    const a = w.right[i],
      b = w.right[w.wrap(i + 7)];
    if ((b.z * a.x - b.x * a.z) * side > -0.132) continue;
    steel.quad(p(0.38, 0), p(0.5, 0), p(0.5, 1.6), p(0.38, 1.6), 0x676e65);
    markers.quad(p(-0.19, 1.16), p(1.07, 1.16), p(1.07, 2.68), p(-0.19, 2.68), 0xffc337);
    for (const h of [1.22, 2.62])
      markers.quad(
        p(0.98, h, 0.03),
        p(0.46, h, 0.03),
        p(-0.11, 1.92, 0.03),
        p(0.41, 1.92, 0.03),
        0x16191b,
      );
  }
}

const GATE_HALF = 1.65;
const GATE_TOP = 3.45;
function bonusGate(w, markers, { index, offset }) {
  const p = (x, y) => w.at(index, offset + x, y);
  for (const x of [-GATE_HALF, GATE_HALF]) {
    markers.quad(
      p(x - 0.05, 0),
      p(x + 0.05, 0),
      p(x + 0.05, GATE_TOP),
      p(x - 0.05, GATE_TOP),
      0x43eec6,
    );
    for (const h of [0.15, 0.49, 0.83])
      markers.quad(
        p(x - 0.11, h),
        p(x + 0.11, h),
        p(x + 0.11, h + 0.17),
        p(x - 0.11, h + 0.17),
        0xe1ffda,
      );
  }
  markers.quad(
    p(-GATE_HALF, GATE_TOP),
    p(GATE_HALF, GATE_TOP),
    p(GATE_HALF, GATE_TOP + 0.11),
    p(-GATE_HALF, GATE_TOP + 0.11),
    0x43eec6,
  );
}
export function flatBonusGate(c, P, A, { offset }) {
  if (A.d < 1) return;
  const [x, y, z] = P(A, offset);
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  c.fillStyle = '#43eec6';
  c.fillRect(-GATE_HALF, -GATE_TOP - 0.11, 2 * GATE_HALF, 0.11);
  for (const side of [-GATE_HALF, GATE_HALF]) {
    c.fillStyle = '#43eec6';
    c.fillRect(side - 0.05, -GATE_TOP, 0.1, GATE_TOP);
    c.fillStyle = '#e1ffda';
    for (const h of [0.15, 0.49, 0.83]) c.fillRect(side - 0.11, -h - 0.17, 0.22, 0.17);
  }
  c.restore();
}

export function tw21Scenery(
  w,
  updates,
  { buildRoad, Batch, strip, box, paintTexture, forestAtlas, treeCards, randomSequence },
  stage,
) {
  w.group.name = '台 21 · 天冷 — 長流';
  const rand = randomSequence(21511);
  const options = { side: T.DoubleSide, vertexColors: true };
  const stone = paintTexture(256, 512, (c) => {
    c.fillStyle = '#666';
    c.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 32)
      for (let y = -64; y < 512; y += 128) {
        const top = y + (x % 64 ? 64 : 0);
        c.fillStyle = 'hsl(56,5%,' + (66 + rand() * 24) + '%)';
        c.fillRect(x + 1, top + 1, 30, 126);
        c.fillStyle = '#262a27';
        c.fillRect(x + 6, top + 54, 5, 5);
      }
  });
  const solid = new T.MeshLambertMaterial(options);
  const wallMaterial = new T.MeshLambertMaterial({ ...options, map: stone });
  const leafMaterial = new T.MeshBasicMaterial({ ...options, map: forestAtlas(), alphaTest: 0.47 });
  const signsMaterial = new T.MeshBasicMaterial({
    ...options,
    map: paintTexture(1024, 1024, signAtlas),
    alphaTest: 0.45,
    toneMapped: false,
  });
  const streetMaterial = new T.MeshBasicMaterial({
    ...options,
    map: paintTexture(1024, 1536, streetAtlas),
    alphaTest: 0.45,
  });
  const reflector = new T.MeshBasicMaterial({ ...options, toneMapped: false });
  const shade = (i) =>
    new T.Color(0xffffff).multiplyScalar(
      tw21Bridge(i) ? 1 : 0.84 + 0.12 * Math.sin(i * 0.053) + 0.06 * Math.cos(i * 0.73),
    );
  // The road, shoulders and paint meet on the very same sample at each
  // boundary. Cull by distance in world space so switchbacks stay visible.
  const gates = new Set([...tw21Gates, ...(stage?.gates || [])]);
  const chunks = [];
  const span = 160;
  const radius = (span * TW21_SPACING) / 2;
  const cutoff = 1300 + radius;
  for (let lo = 0; lo < w.points.length - 1; lo += span) {
    const hi = Math.min(lo + span, w.points.length - 1);
    const group = new T.Group();
    const centre = w.points[(lo + hi) >> 1];
    const floor = bankFloor(w.points, centre, cutoff + 50);
    w.group.add(group);
    buildRoad(group, lo, hi, gates, shade);
    const steel = new Batch(),
      land = new Batch(),
      markers = new Batch(),
      wall = new Batch(true),
      trees = new Batch(true),
      signs = new Batch(true),
      street = new Batch(true);
    const post = (...args) => box(w, steel, ...args);
    if (lo === 0) riverValley(w, land, trees, treeCards, randomSequence(210));
    for (const side of [-1, 1]) {
      furniture(w, lo, hi, side, steel, markers, strip);
      banks(w, lo, hi, side, land, wall, trees, treeCards, rand, street, floor);
    }
    for (const bridge of bridges) crossing(w, bridge, lo, hi, steel, markers, post, strip);
    streetScene(w, lo, hi, post, steel, street);
    signage(w, lo, hi, signs, post);
    for (const gate of stage?.targets || [])
      if (gate.index >= lo && gate.index < hi) bonusGate(w, markers, gate);
    const detail = street.add(group, '台 21 沿線聚落與標誌', streetMaterial);
    chunks.push({ group, centre, detail });
    land.add(group, '溪谷與山坡', solid);
    steel.add(group, '橋梁與護欄', solid);
    wall.add(group, '擋土牆', wallMaterial);
    trees.add(group, '闊葉林與灌木', leafMaterial);
    signs.add(group, '台 21 線路牌', signsMaterial);
    markers.add(group, '反光標記', reflector);
  }
  // With the shared exponential fog, objects beyond 1.3 km are almost
  // fully obscured. Cull secondary details sooner to limit mobile fill.
  const detailCutoff = 850 + radius;
  updates.push(({ position, night = 0 }) => {
    streetMaterial.color.setScalar(0.92 - night * 0.68);
    leafMaterial.color.setScalar(1 - night * 0.76);
    signsMaterial.color.setScalar(0.94 - night * 0.22);
    if (position)
      for (const { group, centre, detail } of chunks) {
        const distance2 = centre.distanceToSquared(position);
        group.visible = distance2 < cutoff * cutoff;
        if (detail) detail.visible = distance2 < detailCutoff * detailCutoff;
      }
  });
}
