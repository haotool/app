import { EAST_START, EAST_END } from './stage.js';
// One northbound time trial on the continuous island course. Indices are
// measured along taiwanTrack's arc-length resampling, at 2.5 m per interval.
import * as T from 'three';
export { EAST_START, EAST_END };
export const galleries = [
  [3064, 3097],
  [3171, 3204],
];
export const ports = [2323, 2557, 2973];
export const eastBoards = new Map([
  [EAST_START + 14, 0],
  [EAST_END, 1],
]);
for (const m of [2500, 2000, 1500, 1000, 500, 250, 100])
  eastBoards.set(EAST_END - m / 2.5, eastBoards.size);

// The two renderers use the same sign faces, both painted at load time.
export function paintEast(c, i) {
  const row = eastBoards.get(i),
    gate = row < 2,
    w = gate ? 1024 : 256,
    h = 144;
  const gradient = c.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, '#072841');
  gradient.addColorStop(0.63, '#065ba3');
  gradient.addColorStop(1, '#00a9c7');
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#23e8e7';
  c.fillRect(0, h - 7, w, 7);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  function text(label, x, y, size, max, italic = false) {
    c.font =
      (italic ? 'italic ' : '') +
      '900 ' +
      size +
      'px "Noto Sans CJK TC","PingFang TC",Arial,sans-serif';
    c.fillText(label, x, y, max);
  }
  if (gate) {
    c.save();
    c.transform(1, 0, -0.32, 1, 0, 0);
    for (let x = 0; x < 3; x++) {
      c.fillStyle = x < 2 ? '#30e6e6' : '#fff';
      c.fillRect(51 + x * 25, 0, 14, h);
      c.fillRect(933 + x * 25, 0, 14, h);
    }
    c.fillStyle = '#fff';
    text('東 岸 衝 刺', 318, 66, 75, 326);
    c.fillStyle = '#5ef8e9';
    c.fillRect(525, 27, 5, 82);
    text(row ? 'FINISH' : 'EAST  3 KM', 727, 67, 76, 331);
    c.restore();
  } else {
    c.fillStyle = '#68f5ee';
    text('EAST   /   剩餘', 128, 30, 32, 202, true);
    c.fillStyle = '#fff';
    text((EAST_END - i) * 2.5 + ' M', 123, 91, 67, 217, true);
  }
}

function gates(w, kit, body, light) {
  const { box, strip, paintTexture, Batch } = kit,
    labels = new Batch(true);
  const map = paintTexture(1024, 576, (c) => {
    for (const [i, r] of eastBoards) {
      c.save();
      c.translate(
        r < 2 ? 0 : ((r - 2) % 4) * 256,
        r < 2 ? r * 144 : 288 + Math.floor((r - 2) / 4) * 144,
      );
      paintEast(c, i);
      c.restore();
    }
  });
  for (const [i, r] of eastBoards) {
    const gate = r < 2;
    const x = gate ? 0 : 9.78,
      h = gate ? 5.56 : 1.85,
      s = gate ? 8.1 : 1.96,
      b = h + (gate ? 2.28 : 2.2);
    const a = gate ? 0 : ((r - 2) % 4) / 4,
      y = 1 - (gate ? r : 2 + Math.floor((r - 2) / 4)) / 4;
    const p = (x, y, u, v) => labels.put(w.at(i, x, y), 0xffffff, u, v);
    const l = a + 0.002,
      t = a + (gate ? 1 : 0.25) - 0.002;
    labels.faces(
      p(x - s, h, l, y - 0.245),
      p(x + s, h, t, y - 0.245),
      p(x + s, b, t, y - 0.006),
      p(x - s, b, l, y - 0.006),
    );
    for (const sign of [-1, 1]) {
      const j = x + sign * (gate ? 7.84 : 1.29);
      box(w, body, i + 0.17, j, -1.4, gate ? 0.58 : 0.15, b + 1.36, 0.48, 0x192c45);
      if (gate) {
        box(w, light, i + 0.05, j, 0.28, 0.26, h - 0.22, 0.045, 0x24dce6);
        for (let k = 0; k < 4; k++) {
          const f = i + (r ? -1 : 1) * (k * 3 + 2);
          box(w, body, f, sign * 8.03, -1.5, 0.1, 5.8, 0.1, 0x234653);
          box(w, light, f, sign * 8.32, 1.1, 0.57, 3.2, 0.08, 0x0875ad);
          box(w, light, f - 0.034, sign * 8.32, 1.22 + k * 0.57, 0.57, 0.47, 0.04, 0x40fddd);
        }
      }
    }
    box(w, body, i + 0.18, x, h - 0.06, s * 2 + 0.04, b - h + 0.13, 0.72, 0x1d3647);
  }
  labels.add(
    w.group,
    '東岸衝刺 · 計時門與距離牌',
    new T.MeshBasicMaterial({ map, side: T.DoubleSide, toneMapped: false }),
  );
  for (const i of [EAST_START, EAST_END]) {
    strip(w, light, -6.5, 6.5, 0.024, 0.024, 0x18cae2, 1, i - 0.375, i - 0.1875, 0.1875);
    for (let j = 0; j < 26; j++)
      for (let k = 0; k < 2; k++) {
        const x = -6.5 + j * 0.5,
          y = i - 0.17 + k * 0.2;
        body.quad(
          w.at(y, x, 0.025),
          w.at(y, x + 0.5, 0.025),
          w.at(y + 0.2, x + 0.5, 0.025),
          w.at(y + 0.2, x, 0.025),
          (j + k) % 2 ? 0x15354b : 0xf5f7ef,
        );
      }
  }
}

function galleries3D(w, kit, body, light) {
  const { box, strip, Batch } = kit,
    shade = new Batch();
  for (const [start, end] of galleries) {
    const band = (a, b, y, h, col) => strip(w, body, a, b, y, h, col, 1, start, end);
    band(-8.4, -8.4, -1, 6.25, 0x99978f);
    band(-8.39, -8.39, 1, 1.3, 0xe9b13d);
    band(-9.2, 9.2, 6.27, 6.27, 0x54585b);
    band(-9.2, 9.2, 7.58, 7.58, 0x7e847b);
    band(9.2, 9.2, 6.27, 7.58, 0x949b98);
    band(-9.2, -9.2, 6.27, 7.58, 0x949b98);
    band(-8.4, -6.87, 5.11, 6.27, 0x656a69);
    band(7.68, 7.68, 5.57, 6.27, 0x85908c);
    strip(w, shade, -7.16, 7.16, 0.023, 0.023, 0x000000, 1, start, end);
    for (let j = start; j <= end; j += 3) {
      box(w, body, j, 8.23, -2, 1.09, 8.32, 1.25, 0xb9bbae);
      box(w, body, j, 8.23, 5.33, 2.04, 1, 1.38, 0x999c95);
      box(w, body, j, -8.16, -0.5, 0.53, 6.5, 0.64, 0x7a8385);
      for (const side of [-1, 1]) {
        box(w, light, j - 0.27, side * 4.62, 6.13, 0.36, 0.17, 1.95, 0xffedbd);
        box(w, body, j - 0.28, side * 7.8, 0.75, 0.17, 1.25, 0.95, 0x282b31);
        for (let k = 0; k < 3; k++)
          box(w, light, j - 0.32, side * 7.76, 0.89 + k * 0.38, 0.21, 0.18, 0.98, 0xffb32a);
      }
      box(w, body, j, 0, 5.85, 15.6, 0.42, 0.29, 0x676a68);
    }
    for (const i of [start, end]) {
      box(w, body, i, 0, 5.72, 18.6, 2.06, 0.66, 0xaeb6b4);
      box(w, body, i, 0, 5.74, 18.67, 0.33, 0.71, 0x354045);
      for (let j = -8; j <= 8; j++) box(w, body, i, j, 5.75, 0.46, 0.31, 0.76, 0xf6bf35);
    }
  }
  shade.add(
    w.group,
    '明隧道 · 路面遮蔭',
    new T.MeshBasicMaterial({
      color: 0x102133,
      transparent: true,
      opacity: 0.58,
      side: T.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -1,
    }),
  );
}

// Local shore coordinates. Marine structures stand in the water plane,
// independent of the road's height and the angle at successive samples.
function port(w, i, b, lights, rnd) {
  const anchor = w.at(i, 85),
    n = w.right[i];
  const pos = (x, y, z) =>
    new T.Vector3(anchor.x + n.x * x + n.z * z, y - 16, anchor.z + n.z * x - n.x * z);
  const ring = (x, y, z, sx, sz, count = 4, tilt = 0) =>
    Array.from({ length: count }, (_, j) => {
      const angle = ((j + 0.5) * 2 * Math.PI) / count;
      return pos(x + sx * Math.cos(angle) + tilt, y, z + sz * Math.sin(angle));
    });
  const wrap = (a, c, tone, batch = b) => {
    for (let j = 0; j < a.length; j++) {
      const k = (j + 1) % a.length;
      batch.quad(a[j], a[k], c[k], c[j], tone);
    }
  };
  const block = (x, y, z, sx, sy, sz, color) => {
    const face = (h) => [
      pos(x - sx * 0.5, h, z - sz * 0.5),
      pos(x + sx * 0.5, h, z - sz * 0.5),
      pos(x + sx * 0.5, h, z + sz * 0.5),
      pos(x - sx * 0.5, h, z + sz * 0.5),
    ];
    const top = face(y + sy);
    wrap(face(y), top, color);
    b.quad(...top, color);
  };
  const white = 0xebe7d5,
    red = i === ports[1] ? 0x0d6758 : 0xc13f2b;
  block(0, -4, 28, 67, 9, 8, 0x888f8c);
  block(28, -4, 2, 8, 9, 48, 0x7c8580);
  for (let j = 0; j < 24; j++) {
    const x = 31 + rnd() * 3,
      z = -25 + j * 2.2;
    const cap = ring(x, 3 + 3 * rnd(), z, 0.75, 0.8, 5, -2);
    wrap(ring(x, -1, z, 4, 4, 5), cap, 0x838d8f);
    b.quad(cap[0], cap[1], cap[2], cap[3], 0x838d8f);
    b.quad(cap[0], cap[3], cap[4], cap[4], 0x838d8f);
  }
  // The larger northern dock is set apart by its portal cranes and hoists.
  if (i === ports[2])
    for (const j of [-19, 7]) {
      const yellow = 0xd88028;
      for (const d of [-4, 4]) block(j + d, 4.99, 28, 1.29, 26, 1.86, yellow);
      block(j, 30.9, 28, 12, 2.64, 5, 0xa75429);
      block(j, 33.54, 27, 2.22, 6.46, 2.28, yellow);
      block(j, 29, 23, 4, 4, 4.5, 0x204463);
      block(j, 31.8, 17, 2.1, 1.57, 47, yellow);
      block(j, 30.5, 39, 4.5, 4.3, 5, 0x697279);
      block(j, 22.1, -4, 0.32, 9.7, 0.32, 0x333646);
      block(j, 20.4, -4, 1.5, 1.7, 1.5, 0xbf6127);
      for (const z of [40, -6]) {
        b.quad(
          pos(j - 0.25, 40, 27),
          pos(j + 0.25, 40, 27),
          pos(j + 0.25, 33, z),
          pos(j - 0.25, 33, z),
          0x273134,
        );
        b.quad(pos(j, 40, 27), pos(j, 40.37, 27), pos(j, 33.37, z), pos(j, 33, z), 0x273134);
      }
    }
  // A beacon on the seaward breakwater and a group of moored fishing vessels.
  const x = 28,
    z = -21;
  for (let j = 0; j < 5; j++) {
    const r = 4.5 - j * 0.37;
    wrap(
      ring(x, 5 + j * 5, z, r, r, 10),
      ring(x, 10 + j * 5, z, r - 0.37, r - 0.37, 10),
      j % 2 && i !== ports[1] ? red : white,
    );
  }
  const balcony = ring(x, 31, z, 4.6, 4.6, 10);
  wrap(ring(x, 30, z, 4.6, 4.6, 10), balcony, 0x22343a);
  wrap(balcony, ring(x, 31, z, 2.4, 2.4, 10), 0x626561);
  for (const p of balcony)
    lights.quad(
      p,
      p.clone().add(new T.Vector3(0.15, 0, 0.15)),
      p.clone().add(new T.Vector3(0.15, 1.24, 0.15)),
      p.clone().add(new T.Vector3(0, 1.24, 0)),
      0xfff2ca,
    );
  wrap(ring(x, 32, z, 4.59, 4.59, 10), ring(x, 32.22, z, 4.59, 4.59, 10), 0x34353c);
  wrap(ring(x, 31, z, 2.52, 2.52, 10), ring(x, 34, z, 2.52, 2.52, 10), 0xffda72, lights);
  wrap(ring(x, 34, z, 3.4, 3.4, 10), ring(x, 36, z, 0.15, 0.15, 10), red);
  for (let j = 0; j < 4; j++) {
    const d = -20 + j * 11,
      s = j % 2 ? -6 : 7;
    const hull = (h, w, l) =>
      [
        [0, l],
        [w, l * 0.59],
        [w, -l],
        [-w, -l],
        [-w, l * 0.59],
      ].map(([u, v]) => pos(d + u, h, s + v));
    wrap(hull(-1, 1.5, 11), hull(1.6, 3, 13), red);
    const deck = hull(3.9, 3.3, 13.4);
    wrap(hull(1.6, 3, 13), deck, j % 2 ? 0x177ab4 : white);
    b.quad(deck[0], deck[1], deck[2], deck[3], 0x9f8973);
    b.quad(deck[0], deck[3], deck[4], deck[4], 0x9f8973);
    block(d, 3.9, s - 2, 5.8, 3.6, 16, white);
    block(d, 7.5, s + 1, 5.72, 1.92, 6, 0x25405a);
    block(d, 9.42, s + 1, 6, 0.7, 6.7, white);
    block(d, 10, s, 0.42, 11, 0.42, 0x506367);
    block(d, 18, s, 6, 0.31, 0.39, 0x557086);
    block(d, 20, s, 0.56, 1.35, 0.57, red);
    const top = pos(d, 19, s);
    for (const sign of [-1, 1])
      b.quad(
        pos(d, 6, s + sign * 9),
        pos(d + 0.16, 6, s + sign * 9),
        top,
        pos(d - 0.15, 19, s),
        0x343d41,
      );
  }
}

// Sanxiantai's succession of eight wave-like footbridge spans. The offshore
// island is enlarged for visibility and never forms part of the driveable mesh.
export const bridgeIndex = 2621;
function arches(w, body, light, rnd) {
  const o = w.at(bridgeIndex, 34).setY(-16),
    n = w.right[bridgeIndex];
  const at = (x, y, z) => new T.Vector3(o.x + n.x * x + n.z * z, y - 16, o.z + n.z * x - n.x * z);
  const hue = 0xc45638;
  const pillar = (x, y, z, r, h, tone) => {
    const a = at(x - r, y, z - r),
      b = at(x + r, y, z - r),
      c = at(x + r, y, z + r),
      d = at(x - r, y, z + r);
    const A = a.clone().setY(h - 16),
      B = b.clone().setY(h - 16),
      C = c.clone().setY(h - 16),
      D = d.clone().setY(h - 16);
    body.quad(a, b, B, A, tone);
    body.quad(c, d, D, C, tone);
    body.quad(b, c, C, B, tone);
    body.quad(d, a, A, D, tone);
    body.quad(A, B, C, D, tone);
  };
  const span = 26;
  for (let j = 0; j < 8; j++) {
    const x = j * span;
    pillar(x, -4, 0, 1.84, 10.58, 0xb8bcb7);
    pillar(x, 10.57, 0, 2.34, 12.36, 0x9b9f98);
    const peak = j === 0 ? 18 : j === 7 ? 17 : 11;
    const path = (t, side, y) => at(x + span * t, 12 + peak * t * (1 - t) * 3.65 + y, side * 2.32);
    for (let k = 0; k < 10; k++) {
      const a = k * 0.1,
        b = (k + 1) * 0.1;
      body.quad(path(a, -1, 0), path(b, -1, 0), path(b, 1, 0), path(a, 1, 0), hue);
      for (const side of [-1, 1]) {
        const deck = (h, d, tone) =>
          body.quad(path(a, side, h), path(b, side, h), path(b, side, d), path(a, side, d), tone);
        deck(0, -1.56, 0x9caeb0);
        deck(0.94, 0.11, hue);
        deck(1.34, 0.94, 0xeee8d5);
        if (k % 2 === 0)
          body.quad(
            path(a, side, 0.08),
            path(a + 0.02, side, 0.08),
            path(a + 0.02, side, 1.65),
            path(a, side, 1.65),
            0xeee8d5,
          );
      }
    }
  }
  for (const [x, z, h, r] of [
    [-1, 0.5, 17, 11],
    [244, 11, 27, 61],
    [237, 0, 56, 27],
    [263, 4, 44, 29],
    [285, -6, 62, 25],
    [228, -36, 23, 17],
    [202, 15, 13, 21],
  ]) {
    const ring = (y, s, t) =>
      Array.from({ length: 11 }, (_, k) => {
        const a = k * 0.5712,
          u = r * s * (0.86 + rnd() * 0.33);
        return at(x + Math.cos(a) * u + t, y + h * 0.11 * rnd(), z + Math.sin(a) * u);
      });
    let prev = ring(-7, 1, 0);
    for (const [f, s, off] of [
      [0.36, 0.83, 1],
      [0.56, 0.76, 2],
      [0.78, 0.52, 4],
      [0.98, 0.25, 6],
      [1, 0, 6],
    ]) {
      const next = ring(h * f, s, off);
      if (!s) next.fill(at(x + off, h * 1.05, z));
      for (let k = 0; k < 11; k++) {
        const l = (k + 1) % 11,
          v = f > 0.63 ? 0x657846 : 0x706d62;
        body.quad(
          prev[k],
          prev[l],
          next[l],
          next[k],
          new T.Color(v).multiplyScalar(0.75 + rnd() * 0.47),
        );
      }
      prev = next;
    }
  }
  pillar(243, 51, 0, 1.15, 67, 0xf5efe1);
  pillar(243, 67, 0, 1.73, 68, 0x3d4f56);
  pillar(243, 70, 0, 1.62, 71, 0x454c4d);
  light.quad(
    at(241.9, 68, -0.6),
    at(244.1, 68, -0.6),
    at(244.1, 70, -0.6),
    at(241.9, 70, -0.6),
    0xffe58e,
  );
}

export function eastCoast(w, kit) {
  const { Batch, randomSequence } = kit,
    body = new Batch(),
    light = new Batch(),
    rnd = randomSequence(11313);
  gates(w, kit, body, light);
  galleries3D(w, kit, body, light);
  arches(w, body, light, rnd);
  for (const i of ports) port(w, i, body, light, rnd);
  // Fractured rock along the mountain face and coastal terraces on the Pacific.
  for (let i = EAST_START; i < EAST_END; i += 4) {
    if (i < 3016 && i % 16 && !(i >= 2650 && i <= 2840)) continue;
    if (ports.some((j) => Math.abs(i - j) < 30) || Math.abs(i - bridgeIndex) < 28) continue;
    const cliff = i > 3016,
      side = cliff ? -1 : 1;
    const p = w.at(i, side * (cliff ? 23 + rnd() * 6 : 14 + rnd() * 15), -4.5);
    const h = cliff ? 21 + rnd() * 33 : 4 + rnd() * 5,
      r = cliff ? 11 : 3 + rnd() * 2.5,
      twist = rnd() * 2;
    const layer = (u, scale, shift) =>
      Array.from({ length: 6 }, (_, j) => {
        const a = (Math.PI * j) / 3 + twist + 0.25 * rnd();
        const size = r * scale * (0.82 + 0.19 * rnd());
        return p
          .clone()
          .addScaledVector(w.right[i], side * shift)
          .add(
            new T.Vector3(size * Math.cos(a), h * u * (0.71 + 0.31 * rnd()), size * Math.sin(a)),
          );
      });
    const a = layer(0, 1, 0),
      b = layer(0.64, 0.86, cliff ? 4 : -0.7),
      c = layer(1, 0.31, cliff ? 9 : 1.4);
    for (let j = 0; j < 6; j++) {
      const k = (j + 1) % 6;
      body.quad(a[j], a[k], b[k], b[j], j % 2 ? 0x686965 : 0x89887f);
      body.quad(b[j], b[k], c[k], c[j], cliff ? 0x566243 : 0x858275);
    }
    body.quad(c[0], c[1], c[2], c[3], cliff ? 0x748552 : 0x928c7d);
    body.quad(c[3], c[4], c[5], c[0], cliff ? 0x738555 : 0x83857b);
  }
  body.add(w.group, '東岸漁港 · 明隧道與海蝕岩');
  light.add(
    w.group,
    '漁港燈塔 · 明隧道導光',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
}
