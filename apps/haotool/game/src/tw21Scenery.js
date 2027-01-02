import * as T from 'three';
import { TW21_START, TW21_END, TW21_SEGMENT, TW21_SPACING } from './tw21.js';

const station = (metres) => TW21_START + Math.round(metres / TW21_SPACING);
export const tw21Gates = new Set([
  TW21_START,
  TW21_START + TW21_SEGMENT,
  TW21_START + 2 * TW21_SEGMENT,
  TW21_END,
]);

// Distances along the stage, rounded to the engine's road samples. Only long
// spans get steelwork. Small stream crossings keep a low concrete parapet.
const bridges = [
  [0, 130],
  [1670, 1685],
  [12288, 12345],
  [14830, 14842],
  [15130, 15144],
  [16505, 16515],
  [17010, 17026],
  [17405, 17500],
  [17845, 17890],
  [17934, 17960],
  [18743, 18763],
  [19219, 19245],
  [19670, 19760],
  [20310, 20385],
].map(([a, b]) => ({ start: station(a), end: station(b) }));
export const tw21Bridge = (i) => bridges.find(({ start, end }) => start <= i && i < end);
export const archHeight = (i, { start, end }) => {
  const u = (i - start) / (end - start);
  return end - start >= 20 ? 1 + 36 * u * (1 - u) : 1;
};

// One sign design for both the native WebGL road and the Canvas fallback.
export const tw21Signs = new Map([
  [station(45), ['天冷', 'Tianleng', '天福大橋']],
  [station(1610), ['自強橋', 'Ziqiang Bridge', '上坡']],
  [station(7000), ['天冷山道', 'Mountain Pass', '7 km']],
  [station(10480), ['連續彎道', 'Hairpin Bends', '減速']],
  [station(12245), ['二櫃橋', 'Ergui Bridge', '慢行']],
  [station(14000), ['長流溪谷', 'Valley Road', '14 km']],
  [station(17365), ['長福橋', 'Changfu Bridge', '慢行']],
  [TW21_END, ['長流', 'Changliu', '21 km']],
]);

function shield(c, x, y, r) {
  c.fillStyle = '#f4f7eb';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#1459aa';
  c.beginPath();
  c.arc(x, y, r * 0.92, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff';
  c.font = 'bold ' + r * 1.21 + 'px Arial';
  c.fillText('21', x, y + r * 0.045);
}
export function tw21Panel(c, [name, en, detail]) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#075e48';
  c.fillRect(0, 0, 1024, 288);
  c.strokeStyle = '#e7f4eb';
  c.lineWidth = 8;
  c.strokeRect(11, 11, 1002, 266);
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
  for (let km = 0; km <= 21; km++) {
    c.save();
    c.translate((km % 8) * 128, 576 + Math.floor(km / 8) * 128);
    c.fillStyle = '#f7f6eb';
    c.fillRect(0, 0, 128, 128);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    shield(c, 64, 33, 31);
    c.fillStyle = '#09634c';
    c.fillRect(4, 66, 120, 58);
    c.fillStyle = '#fff';
    c.font = 'bold 51px Arial';
    c.fillText(km, 64, 98);
    c.restore();
  }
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
      for (const side of [-1, 1]) {
        post(i, side * 6.36, -0.2, 0.32, 8.7, 0.29, 0x566067);
        for (let j = 0; j < 4; j++)
          post(i, side * 6.36, 0.28 + j * 0.39, 0.35, 0.19, 0.34, 0xf8ba32);
      }
      for (const y of [5.44, 8.3]) post(i, 0, y, 13.1, 0.2, 0.24, 0x88928e);
      panel(i, 0, 5.5, 10.5, 2.95, (slot % 2) * 512, Math.floor(slot / 2) * 144, 512, 144);
    }
    slot++;
  }
  for (let km = 0; km <= 21; km++) {
    const i = station(km * 1000);
    if (i < lo || i >= hi) continue;
    post(i, 6.05, -0.1, 0.1, 1.55, 0.1, 0x919584);
    panel(i, 6.05, 1.23, 0.87, 1.05, (km % 8) * 128, 576 + Math.floor(km / 8) * 128, 128, 128);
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
        const h = Math.min(1, j / 8) * (18 + 9 * Math.sin(j * 0.46) + rand() * 4);
        const row = [
          p(i - s * (4 + rand()), x, -16),
          p(i - s * 3, x, -14),
          p(i, x, h),
          p(i + s * 3, x, h + 6),
        ];
        if (prev)
          for (let k = 0; k < 3; k++)
            land.quad(prev[k], prev[k + 1], row[k + 1], row[k], [0x978c71, 0x5b673c, 0x475934][k]);
        if (j > 0) {
          treeCards(
            trees,
            row[2],
            j % 8,
            15 + rand() * 10,
            12 + rand() * 7,
            rand() * Math.PI,
            0.85,
          );
          treeCards(
            trees,
            row[1].clone().lerp(row[2], 0.41),
            j % 4,
            8 + rand() * 7,
            12,
            rand() * 3,
            0.77,
          );
        }
        prev = row;
      }
    }
  }
}
function crossing(w, span, lo, hi, steel, post, strip) {
  const a = Math.max(lo, span.start),
    b = Math.min(hi, span.end);
  if (a >= b) return;
  if (span !== bridges[0]) strip(w, steel, -24, 24, -16, -16, 0x3b8586, 1, a, b);
  for (const side of [-1, 1]) {
    const x = side * 6;
    strip(w, steel, x, x, -1.4, 0.26, 0x9b9a8f, 1, a, b);
    strip(w, steel, x, x, 0.86, 1.04, 0xc24f32, 1, a, b);
    for (let i = a; i < b; i++) {
      const y = archHeight(i, span),
        z = archHeight(i + 1, span);
      if (y <= 1 && z <= 1) continue;
      const base = (d, h) => w.at(i + d, x, h);
      steel.quad(base(0, y), base(1, z), base(1, z + 0.57), base(0, y + 0.57), 0xc85232);
      steel.quad(
        base(0, y),
        base(1, z),
        w.at(i + 1, x + side * 0.44, z),
        w.at(i, x + side * 0.44, y),
        0x8e3729,
      );
      if ((i - span.start) % 2 === 0) post(i, x, 0.9, 0.11, y - 0.85, 0.11, 0xd4d8ca);
      if (side > 0 && (i - span.start) % 6 === 0 && y > 7)
        post(i, 0, y, 12.4, 0.27, 0.24, 0xaf4229);
    }
  }
}

// Use the local road normal to place both faces of each retaining wall.
// Vary the uphill side gradually, tapering both banks into the abutments.
export const hillside = (i, side) => side * (Math.sin(i * 0.008) + 0.41 * Math.sin(i * 0.021));
function banks(w, lo, hi, side, land, wall, trees, treeCards, rand) {
  let prev;
  for (let i = lo; i <= hi; i++) {
    const crossing = tw21Bridge(i);
    const fade = bridges.reduce((f, b) => Math.min(f, Math.max(0, b.start - i, i - b.end) / 9), 1);
    const slope = hillside(i, side) * fade;
    const height = Math.max(0, slope) * 4.7;
    const top = height * 2.8 + Math.min(0, slope) * 10 - 16 * (1 - fade);
    const p = (x, y) => w.at(i, side * x, y);
    const base = p(6.55, -0.12),
      lip = p(7.6, height - 0.12),
      crest = p(21, top);
    const tint = new T.Color(0x52643b).multiplyScalar(
      0.97 + 0.2 * Math.sin(i * 0.14) + 0.08 * Math.cos(i * 0.43),
    );
    const row = [
      land.put(p(5.95, -0.035), 0x92917c),
      land.put(base, 0x696956),
      wall.put(base, 0x969587, 0, i / 3),
      wall.put(lip, 0xb7b7a3, height / 4, i / 3),
      land.put(lip, tint),
      land.put(crest, tint),
      land.put(p(22, -45), 0x354e39),
    ];
    if (prev && !tw21Bridge(i - 1)) {
      for (const j of [0, 2, 4, 5]) {
        const batch = j === 2 ? wall : land;
        batch.faces(prev[j], row[j], row[j + 1], prev[j + 1]);
      }
    }
    prev = row;
    if (crossing || i === hi || fade < 0.5) continue;
    const plant = (u, h, width) => {
      const root = lip.clone().lerp(crest, u);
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
    if (i % 2 === 0 && (slope > -0.34 || rand() < 0.22))
      plant(0.21 + rand() * 0.15, 7 + rand() * 9, 7 + rand() * 4);
    if (i % 3 === 0) plant(0.75 + rand() * 0.24, 10 + rand() * 12, 11 + rand() * 6);
    if (rand() < 0.6) plant(rand() * 0.08, 1.2 + rand() * 2.7, 2.2 + rand() * 2);
  }
}

function furniture(w, lo, hi, side, steel, markers, strip) {
  const x = side * w.barrier;
  strip(w, steel, side * (w.width / 2 - 0.01), side * 6, -0.015, -0.035, 0x807f77, 1, lo, hi);
  strip(w, steel, x, x, 0.38, 0.71, 0x777e7e, 1, lo, hi);
  strip(w, steel, x, x - side * 0.1, 0.71, 0.81, 0xd2d3cb, 1, lo, hi);
  strip(w, steel, x, x - side * 0.08, 0.38, 0.47, 0xbec2be, 1, lo, hi);
  for (let i = lo; i < hi; i += 2) {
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
    if (i % 6 !== 0) continue;
    const a = w.right[i],
      b = w.right[w.wrap(i + 7)];
    if ((b.z * a.x - b.x * a.z) * side > -0.132) continue;
    steel.quad(p(0.38, 0), p(0.5, 0), p(0.5, 1.6), p(0.38, 1.6), 0x676e65);
    steel.quad(p(-0.19, 1.16), p(1.07, 1.16), p(1.07, 2.68), p(-0.19, 2.68), 0x1a2128);
    for (const h of [1.22, 2.62])
      markers.quad(
        p(0.98, h, 0.03),
        p(0.46, h, 0.03),
        p(-0.11, 1.92, 0.03),
        p(0.41, 1.92, 0.03),
        0xffc337,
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
    toneMapped: false,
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
  for (let lo = 0; lo < w.points.length - 1; lo += span) {
    const hi = Math.min(lo + span, w.points.length - 1);
    const group = new T.Group();
    chunks.push({ group, centre: w.points[(lo + hi) >> 1] });
    w.group.add(group);
    buildRoad(group, lo, hi, gates, shade);
    const steel = new Batch(),
      land = new Batch(),
      markers = new Batch(),
      wall = new Batch(true),
      trees = new Batch(true),
      signs = new Batch(true);
    const post = (...args) => box(w, steel, ...args);
    if (lo === 0) riverValley(w, land, trees, treeCards, randomSequence(210));
    for (const side of [-1, 1]) {
      furniture(w, lo, hi, side, steel, markers, strip);
      banks(w, lo, hi, side, land, wall, trees, treeCards, rand);
    }
    for (const bridge of bridges) crossing(w, bridge, lo, hi, steel, post, strip);
    signage(w, lo, hi, signs, post);
    for (const gate of stage?.targets || [])
      if (gate.index >= lo && gate.index < hi) bonusGate(w, markers, gate);
    land.add(group, '溪谷與山坡', solid);
    steel.add(group, '橋梁與護欄', solid);
    wall.add(group, '擋土牆', wallMaterial);
    trees.add(group, '闊葉林與灌木', leafMaterial);
    signs.add(group, '台 21 線路牌', signsMaterial);
    markers.add(group, '反光標記', reflector);
  }
  const cutoff = 1450 + (span * TW21_SPACING) / 2;
  updates.push(({ position, night = 0 }) => {
    leafMaterial.color.setScalar(1 - night * 0.76);
    signsMaterial.color.setScalar(0.94 - night * 0.22);
    if (position)
      for (const { group, centre } of chunks)
        group.visible = centre.distanceToSquared(position) < cutoff * cutoff;
  });
}
