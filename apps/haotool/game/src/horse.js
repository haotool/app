import { withBeams, updateLamps } from './bodyLamps.js';
// S650 Dark Horse, US standard 6MT. Shared panel tooling, datum at axle midpoint.
import * as THREE from 'three';
import { Panels, part, mix, xyz, smooth, color, palette, wheel, clamp, points } from './zr1.js';
const { abs, min, max, sin, cos, PI } = Math;
// station, centerline, upper rail, hip
const profile = [
  [-2.274, 0.781, 0.809, 0.891],
  [-2.017, 0.837, 0.861, 0.922],
  [-1.66, 0.87, 0.899, 0.935],
  [-1.35, 0.898, 0.918, 0.942],
  [-1, 0.916, 0.93, 0.936],
  [-0.56, 0.94, 0.941, 0.927],
  [0.1, 0.937, 0.935, 0.919],
  [0.58, 0.926, 0.944, 0.917],
  [0.94, 0.967, 0.982, 0.934],
  [1.35, 1, 1.015, 0.951],
  [1.7, 1.021, 1.026, 0.947],
  [2.12, 1.027, 1.039, 0.94],
  [2.54438, 1.037, 1.033, 0.918],
];
const row = (z) => {
  let i = 0;
  while (i < profile.length - 2 && profile[i + 1][0] < z) i++;
  const A = profile[i],
    B = profile[i + 1],
    a = profile[max(0, i - 1)],
    b = profile[min(i + 2, profile.length - 1)];
  const h = B[0] - A[0],
    t = clamp((z - A[0]) / h);
  return A.map((x, k) => {
    const y = B[k],
      l = (h * (y - a[k])) / (B[0] - a[0]),
      r = (h * (b[k] - x)) / (b[0] - A[0]);
    return x + t * (l + t * (3 * (y - x) - 2 * l - r + t * (2 * (x - y) + l + r)));
  });
};
const arc = (z) => Math.sqrt(max(0, 0.38 ** 2 - (abs(z) - 1.3589) ** 2));
// Include splitter thickness in 189.7 in overall length. Blend from the
// forward edge of the arch so that fixed deck, hood and rail still mate.
const bend = (x, z) =>
  z +
  0.031035 * clamp((-z - 1.739) / 0.535) +
  x * x * (0.192 * clamp((-z - 1.8) / 0.474) - 0.143 * clamp((z - 2.07) / 0.474));
function rail(z, t) {
  const [, , c, w] = row(z),
    r = arc(z),
    base = (z > 0 ? 0.3513 : 0.3433) + r;
  const [x, y] = smooth(
    [
      [w + (0.009 * r) / 0.38, base],
      [w - 0.004, base + 0.39 * (c - base)],
      [w - 0.019, c - min(0.11, (c - base) * 0.33)],
      [w - 0.053, c - 0.024],
      [0.805, c],
    ],
    t,
  );
  // Keep the belt tangent continuous at the door gap and flush with the upper deck.
  const taper = sin(PI * clamp((z + 0.85) / 1.65)) ** 2;
  const waist = 0.027 * sin(PI * t * 2) * taper;
  const line = 0.018 * Math.exp(-(((t - (0.55 + 0.11 * z)) / 0.116) ** 2)) * taper;
  return [x - waist + line, y, bend(x, z)];
}
function side(p, M, z0, z1, n = 12) {
  const z = (u) => z0 + (z1 - z0) * u;
  p.patch(M.paint, n, 16, (u, v) => rail(z(u), v));
  p.patch(M.paint, n, 8, (u, v) => {
    const [x, y] = rail(z(u), 0),
      X = x - 0.044 * v * v - 0.014 * sin(PI * clamp((z(u) + 0.85) / 1.65)) ** 2 * sin(PI * v);
    return [X, y * (1 - v) + 0.164 * v, bend(X, z(u))];
  });
  p.patch(M.trim, n, 1, (u, v) => {
    const x = row(z(u))[3] - 0.035 - v * 0.022;
    return [x, 0.166 - 0.043 * v, bend(x, z(u))];
  });
}
function fender(p, M, s) {
  const z = (u) => s * 1.3589 - 0.38 * cos(u * PI);
  p.patch(M.paint, 44, 16, (u, v) => rail(z(u), v));
  p.patch(M.paint, 44, 1, (u, v) => xyz(rail(z(u), 0), [-0.019 * v, -0.004 * v, 0]));
  p.patch(M.gap, 44, 1, (u, v) => xyz(rail(z(u), 0), [-0.019 - 0.414 * v, -0.004 + 0.009 * v, 0]));
  for (const i of [0, 1]) {
    const [x, y, d] = rail(z(i), 0);
    p.face(M.gap, [x, y, d], [x - 0.433, y, d], [x - 0.433, 0.133, d], [x - 0.044, 0.133, d]);
  }
}
function deck(x, z) {
  const [, h, c] = row(z),
    a = x / 0.805,
    t = clamp((z + 2.274) / 1.714);
  const ridge = 0.022 * sin(PI * t) * Math.exp(-((a - 0.47 - 0.124 * t) ** 2) / 0.006);
  return [x, h + 0.017 * (1 - a * a) * sin(PI * t) + (c - h) * a ** 3 + ridge, bend(x, z)];
}
function canopy(p, M, glass) {
  const { piano: B, glass: G, trim: T, gap: K, paint: Y } = M;
  fixedDeck(p, M, deck);
  p.patch(Y, 22, 32, (u, v) => deck(0.805 * u, 0.79 + 1.75438 * v));
  const screen = (u, v) => [
    u * (0.763 - 0.145 * v),
    0.94 + 0.393 * v + (0.016 + 0.021 * v) * (1 - u * u) + 0.034 * sin(v * PI),
    -0.56 + 0.721 * v - (0.11 - 0.056 * v) * (1 - u * u),
  ];
  const roof = (u, v) => [
    u * (0.618 - 0.019 * v + 0.016 * sin(v * PI)),
    1.333 - 0.064 * v + 0.062 * sin(v * PI) + 0.037 * (1 - u * u),
    0.161 + 0.791 * v - 0.054 * (1 - u * u),
  ];
  const rear = (u, v) => [
    u * (0.599 + 0.038 * v),
    1.269 - 0.24 * v + (0.037 - 0.037 * v) * (1 - u * u) + 0.031 * sin(v * PI),
    0.952 + 1.145 * v - 0.054 * (1 - u * u),
  ];
  glass.patch(G, 18, 15, screen);
  p.patch(Y, 22, 18, roof);
  p.patch(G, 16, 16, rear);
  p.patch(B, 14, 1, (u, v) => mix(screen(u, 0), deck(0.805 * u, -0.56), v));
  p.patch(B, 14, 1, (u, v) => mix(rear(u, 1), deck(0.805 * u, 2.097), v));
  const high = (t) => (t < 0.5 ? screen(1, t * 2) : roof(1, 2 * t - 1));
  const low = (t) => rail(-0.56 + t * 1.35, 1);
  const rim = (t) => mix(high(t), low(t), 0.097 + 0.074 * clamp((t - 0.82) / 0.18) ** 1.7);
  p.patch(Y, 40, 4, (u, v) => mix(high(u), rim(u), v));
  p.patch(Y, 26, 7, (u, v) => mix(rear(1, u), rail(0.79 + 1.307 * u, 1), v));
  p.patch(Y, 20, 1, (u, v) => mix(rail(0.79 + 1.307 * u, 1), deck(0.584, 0.79 + 1.307 * u), v));
  const windowPt = (u, v) => mix(rear(1, u), rail(0.79 + 1.307 * u, 1), v);
  const pane = (u, v) =>
    xyz(windowPt(0.039 + 0.329 * u, 0.207 + 0.34 * u + (0.752 - 0.608 * u) * v), [0.007, 0.007, 0]);
  p.patch(G, 12, 8, pane);
  for (const i of [0, 1]) p.line(B, 0.012, ...points(12, (t) => pane(t, i)));
  p.line(B, 0.013, rim(1), low(1));
  p.line(T, 0.011, pane(1, 0), pane(1, 1));
  p.line(T, 0.014, pane(0, 0), pane(0, 1));
  p.face(T, rim(1), low(1), high(1));
  p.line(B, 0.012, ...points(24, (t) => screen(1, t)));
  p.line(B, 0.009, ...points(32, rim));
  p.line(T, 0.008, ...points(16, (t) => rear(1, t)));
  p.line(B, 0.008, ...points(16, (t) => rear(t, 1)));
  p.line(M.stop, 0.011, ...points(8, (t) => xyz(rear(0.384 * t, 0.021), [0, 0.003, 0.005])));
  p.line(K, 0.003, ...points(28, (t) => rail(-1.83 + 1.27 * t, 0.57)));
  return { low, rim };
}
function doorPanel(p, M, root, s, { low, rim }) {
  const o = [0.94, 0.91, -0.56],
    door = part(root, s < 0 ? 'Left door' : 'Right door', [s * o[0], o[1], o[2]]);
  const d = new Panels(door, s, o);
  side(d, M, -0.558, 0.788, 24);
  d.patch(M.piano, 16, 1, (u, v) => xyz(rail(-0.56 + 1.35 * u, 1), [-0.047 * v, -0.024 * v, 0]));
  d.patch(M.glass, 40, 5, (u, v) => mix(low(u * 0.977), rim(u * 0.977), v * 0.989));
  d.line(M.trim, 0.011, ...points(16, low));
  for (const z of [-0.56, 0.79]) {
    const [x] = rail(z, 0);
    d.line(M.gap, 0.003, [x - 0.044, 0.164, z], ...points(16, (t) => rail(z, t)));
    d.patch(M.piano, 16, 1, (u, v) => xyz(rail(z, u), [-0.075 * v, 0, 0]));
  }
  d.line(M.trim, 0.021, ...points(9, (t) => xyz(rail(0.46 + 0.171 * t, 0.62), [0.009, 0, 0])));
  d.line(M.paint, 0.016, ...points(9, (t) => xyz(rail(0.46 + 0.171 * t, 0.62), [0.022, 0.002, 0])));
  d.rod(M.piano, [0.794, 0.924, -0.426], [0.94, 1.004, -0.484], 0.026, 8, 0.037);
  const mirror = (u, v) => [
    0.947 + 0.093 * cos(u * PI * 2) * sin((v * PI) / 2),
    1.012 + 0.054 * sin(u * PI * 2) * sin((v * PI) / 2),
    -0.56 + 0.111 * v + 0.041 * cos(u * PI * 2) * v,
  ];
  d.patch(M.piano, 18, 7, mirror);
  d.face(M.mirror, ...points(18, (t) => mirror(t, 1)).slice(1));
  d.line(M.trim, 0.008, ...points(10, (t) => mirror(0.5 * t + 0.5, 0.86)));
  d.line(
    M.amber[s > 0 ? 1 : 0],
    0.006,
    [0.95, 1.008, -0.553],
    [1.006, 1.009, -0.48],
    [1.03, 1.009, -0.427],
  );
  d.bake();
  p.solid(
    M.trim,
    [
      [0.79, 0.122, -0.873],
      [0.897, 0.122, -0.873],
      [0.918, 0.122, 0.873],
      [0.79, 0.122, 0.873],
    ],
    [0, 0.061, 0],
  );
  p.face(
    M.piano,
    [0.896, 0.17, -0.875],
    [0.922, 0.17, 0.77],
    [0.926, 0.25, 0.86],
    [0.919, 0.121, 0.886],
    [0.896, 0.121, -0.876],
  );
  return door;
}
const nose = -2.191,
  cowl = -0.732;
const z = (v) => nose + (cowl - nose) * v;
const width = (v) => 0.721 + 0.074 * sin(PI * v * 0.82);
function skin(deck, u, v, d = 0) {
  return xyz(deck(u * width(v), z(v)), [0, -d, 0]);
}
export function fixedDeck(p, M, deck) {
  for (const [a, b] of [
    [-2.274, nose],
    [cowl, -0.56],
  ]) {
    p.patch(M.paint, 24, 5, (u, v) => deck(0.805 * u, a + (b - a) * v));
  }
  p.patch(M.paint, 5, 32, (u, v) => deck(width(v) + u * (0.805 - width(v)), z(v)));
  p.line(M.gap, 0.0028, ...points(32, (v) => skin(deck, 1, v)));
  for (const v of [0, 1]) p.line(M.gap, 0.0028, ...points(24, (u) => skin(deck, u, v)));
}
export function bonnet(root, M, deck) {
  const hood = part(root, 'Bonnet', [0, 0.942, cowl]),
    engine = part(root, 'Coyote V8');
  const p = new Panels(hood, 1, hood.position.toArray());
  for (const side of [-1, 1]) {
    p.side = side;
    const at = (u, v, d = 0) => skin(deck, u, v, d);
    p.patch(M.paint, 24, 32, (u, v) => at(u, v));
    p.patch(M.trim, 9, 16, (u, v) => at((0.379 + 0.063 * v) * u, v, -0.003));
    p.patch(M.gap, 7, 8, (u, v) => at(0.366 * u, 0.355 + 0.194 * v, -0.007));
    for (let i = 0; i < 5; i++)
      p.line(M.steel, 0.005, ...points(5, (t) => at(0.36 * t, 0.371 + i * 0.041, -0.012)));
    p.line(M.piano, 0.011, ...points(18, (v) => at(0.423 + 0.066 * v, v, -0.002)));
    for (const v of [0, 1]) p.patch(M.paint, 24, 1, (u, t) => at(u, v, t * 0.02));
    p.patch(M.paint, 32, 1, (v, t) => at(1, v, t * 0.02));
    p.patch(M.paint, 16, 18, (u, v) => at(u, v, 0.02));
    p.patch(M.rubber, 12, 14, (u, v) =>
      at(u * (0.825 - 0.11 * cos(2 * PI * v)), 0.134 + 0.716 * v, 0.031),
    );
    for (const f of [0.07, 0.89])
      p.line(M.paint, 0.015, ...points(14, (t) => at(0.9 * t, f, 0.03)));
    for (const x of [0.28, 0.74])
      p.line(M.trim, 0.012, ...points(8, (v) => at(x * (1 - 0.15 * v), 0.22 + 0.57 * v, 0.037)));
    for (const t of [0.19, 0.42, 0.67, 0.84])
      p.rod(M.tint, at(0.83, t, 0.026), at(0.83, t, 0.04), 0.012);
    p.line(
      M.alloy,
      0.006,
      at(0.4, 0.04, 0.02),
      at(0.4, 0.04, 0.057),
      at(0.46, 0.04, 0.057),
      at(0.46, 0.04, 0.02),
    );
  }
  p.bake();
  const update = (value) => {
    const t = clamp(value);
    hood.rotation.x = t * 1.17;
    engine.visible = t > 0;
    if (t && !engine.children.length) build(engine, M, deck);
    if (engine.visible)
      for (const strut of engine.children.filter((x) => x.isGroup)) {
        const y = 0.942 - 0.063 * cos(1.17 * t) + 0.59 * sin(1.17 * t) - strut.position.y;
        const z = cowl - 0.063 * sin(1.17 * t) - 0.59 * cos(1.17 * t) - strut.position.z;
        strut.rotation.x = Math.atan2(z, y);
        strut.scale.y = Math.hypot(y, z);
      }
  };
  return { engine, hood, update };
}
function build(engine, M, deck) {
  const p = new Panels(engine);
  p.box(M.gap, 0, 0.35, -1.461, 0.972, 0.21, 1.48);
  p.box(M.steel, 0, 0.591, -1.41, 0.51, 0.354, 0.64);
  p.box(M.trim, 0, 0.799, -1.41, 0.44, 0.096, 0.572);
  for (const s of [-1, 1]) {
    p.side = s;
    p.patch(M.trim, 24, 6, (u, v) =>
      xyz(deck(width(u), z(u)), [-0.023 - 0.337 * clamp((v - 0.316) / 0.295), -0.532 * v, 0]),
    );
    for (const v of [0, 1]) p.box(M.piano, 0.371, 0.612, z(v), 0.742, 0.39, 0.026);
    p.box(M.piano, 0.322, 0.726, -1.397, 0.185, 0.127, 0.611);
    for (let i = 0; i < 4; i++) {
      const z = -1.569 + i * 0.111;
      p.line(M.rubber, 0.043, [0.012, 0.828, z], [0.167, 0.821, z], [0.238, 0.755, z]);
    }
    p.rod(M.alloy, [0.611, 0.713, -1.324], [0.611, 0.827, -1.324], 0.119, 14);
    p.rod(M.trim, [0.611, 0.827, -1.324], [0.611, 0.842, -1.324], 0.074, 14);
    p.line(M.alloy, 0.022, [0, 0.861, -1.088], [0.361, 0.863, -1.088], [0.624, 0.842, -1.338]);
    p.line(M.rubber, 0.057, [0.123, 0.762, -1.57], [0.151, 0.711, -1.844], [0.488, 0.712, -1.915]);
    for (let i = 0; i < 6; i++)
      p.rod(
        M.trim,
        [0.269 + i * 0.03, 0.711, -1.872 - i * 0.006],
        [0.283 + i * 0.03, 0.711, -1.875 - i * 0.006],
        0.061,
        12,
      );
    p.box(M.trim, 0.521, 0.631, -1.916, 0.283, 0.219, 0.305);
    p.box(M.blue, 0.324, 0.795, -1.4, 0.047, 0.013, 0.564);
    p.line(
      M.rubber,
      0.011,
      [0.407, 0.737, -1.191],
      [0.469, 0.732, -1.207],
      [0.503, 0.714, -1.505],
      [0.641, 0.705, -1.681],
      [0.635, 0.696, -1.814],
    );
    p.line(
      M.alloy,
      0.007,
      [0.431, 0.695, -1.53],
      [0.474, 0.732, -1.588],
      [0.529, 0.737, -1.61],
      [0.541, 0.734, -1.76],
    );
    for (const x of [0.168, 0.205])
      p.rod(M.alloy, [x, 0.721, -1.837], [x + 0.011, 0.721, -1.839], 0.063, 12);
    for (const i of [-1, 0, 1])
      p.rod(
        M.steel,
        [0.611 + 0.091 * cos((i * 2 * PI) / 3), 0.826, -1.324 + 0.091 * sin((i * 2 * PI) / 3)],
        [0.611 + 0.091 * cos((i * 2 * PI) / 3), 0.846, -1.324 + 0.091 * sin((i * 2 * PI) / 3)],
        0.011,
        6,
      );
    for (let i = 0; i < 5; i++)
      p.box(M.piano, 0.528, 0.743, -2.033 + i * 0.046, 0.23, 0.008, 0.014);
  }
  p.rod(M.trim, [0.622, 0.732, -1.596], [0.622, 0.777, -1.596], 0.052, 16);
  p.rod(M.blue, [0.622, 0.777, -1.596], [0.622, 0.785, -1.596], 0.048, 16);
  p.bake();
}
function spokes(p, M, pt, L, D, R) {
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5;
    for (const d of [-1, 1]) {
      const q = (x, r, t) => pt(L + x, r, a + d * t);
      p.solid(
        M.steel,
        [
          q(-0.012, 0.041, 0),
          q(-0.01, 0.126, 0.04),
          q(0, R, 0.194),
          q(0.001, R, 0.298),
          q(-0.004, 0.114, 0.279),
          q(-0.012, 0.041, 0.63),
        ],
        [-0.017, 0, 0],
        M.trim,
      );
      p.line(M.piano, 0.007, q(-0.009, 0.068, 0.356), q(0.001, 0.153, 0.196), q(0.002, R, 0.251));
    }
    p.rod(M.alloy, pt(L - 0.012, 0.041, a), pt(L, 0.041, a), 0.008, 6);
  }
  p.rod(M.trim, [D, 0, 0], [L - 0.004, 0, 0], 0.055, 20);
  p.rod(M.steel, [L - 0.004, 0, 0], [L, 0, 0], 0.028, 20);
}
function fascia(p, M, s, front) {
  const { piano: B, trim: T, paint: Y, gap: K } = M,
    z = front ? -2.274 : 2.54438,
    dir = front ? -1 : 1;
  const [, , , w] = row(z);
  const pt = (x, y, d = 0.006) => [x, y, bend(x, z) + dir * d];
  const face = (mat, d, ...a) => {
    for (let i = 2; i < a.length; i++)
      p.patch(mat, 5, 5, (u, v) => pt(...mix(a[0], mix(a[i - 1], a[i], u), v), d));
  };
  const edge = (u) =>
    u < 0.88 ? deck((0.805 * u) / 0.88, z) : rail(z, 1 - ((u - 0.88) / 0.12) * 0.22);
  p.patch(Y, 32, 18, (u, v) => {
    const [x, y, h] = edge(u);
    return [x, y + (0.132 - y) * v, h];
  });
  p.patch(Y, 8, 1, (u, v) => {
    const [x, y, h] = rail(z, u * 0.78);
    return mix([x, y, h], [rail(z, 0.78)[0], y, bend(rail(z, 0.78)[0], z)], v);
  });
  p.patch(Y, 8, 1, (u, v) => {
    const [x, y] = rail(z, 0);
    return mix(
      [x - 0.044 * u, y + (0.164 - y) * u, bend(x - 0.044 * u, z)],
      [rail(z, 0.78)[0], y + (0.132 - y) * u, bend(rail(z, 0.78)[0], z)],
      v,
    );
  });
  p.patch(T, 18, 1, (u, v) => pt(w * u, 0.117 + v * 0.056, 0.032 - 0.017 * v));
  if (front) p.patch(Y, 20, 1, (u, v) => pt((w - 0.044) * u, 0.177 + 0.026 * v, 0.036));
  p.patch(T, 18, 1, (u, v) => pt(w * u, 0.117, 0.032 - v * 0.25));
  const lamp = M.amber[s < 0 ? 0 : 1];
  if (front) {
    face(B, 0.012, [0, 0.77], [0.53, 0.775], [0.629, 0.582], [0.556, 0.486], [0, 0.494]);
    face(K, 0.023, [0, 0.74], [0.505, 0.752], [0.587, 0.582], [0.539, 0.514], [0, 0.518]);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 13; j++) {
        const x = (j + 0.5) * 0.038 + (i % 2) * 0.019,
          y = 0.541 + i * 0.038;
        p.line(
          T,
          0.0026,
          ...points(6, (k) =>
            pt(x + 0.021 * sin((k * PI) / 3), y + 0.023 * cos((k * PI) / 3), 0.029),
          ),
        );
      }
    p.line(T, 0.017, pt(0.404, 0.749, 0.034), pt(0.404, 0.519, 0.034), pt(0.54, 0.519, 0.034));
    face(T, 0.024, [0.562, 0.771], [0.875, 0.797], [0.861, 0.568], [0.594, 0.481], [0.643, 0.58]);
    face(K, 0.033, [0.56, 0.769], [0.875, 0.792], [0.853, 0.662], [0.622, 0.651]);
    for (let i = 0; i < 3; i++) {
      const x = 0.609 + i * 0.08;
      p.line(M.front, 0.008, pt(x, 0.758, 0.045), pt(x + 0.066, 0.761, 0.045));
      p.line(T, 0.004, pt(x, 0.691, 0.042), pt(x + 0.07, 0.693, 0.042));
      p.rod(
        i ? M.low : M.high,
        pt(x + 0.035, 0.714, 0.041),
        pt(x + 0.035, 0.714, 0.044),
        0.021,
        12,
      );
    }
    p.line(lamp, 0.008, pt(0.852, 0.769, 0.044), pt(0.848, 0.694, 0.044));
    face(K, 0.026, [0, 0.387], [0.429, 0.389], [0.545, 0.218], [0, 0.205]);
    for (let i = 0; i < 3; i++)
      p.line(
        T,
        0.005,
        pt(0, 0.237 + i * 0.052, 0.034),
        pt(0.458 - i * 0.042, 0.237 + i * 0.052, 0.034),
      );
    p.line(B, 0.014, pt(0.413, 0.41, 0.039), pt(0.566, 0.211, 0.039), pt(0.798, 0.202, 0.039));
    face(K, 0.033, [0.489, 0.377], [0.763, 0.522], [0.831, 0.48], [0.823, 0.188], [0.621, 0.181]);
    for (let j = 0; j < 3; j++)
      p.line(T, 0.009, pt(0.614, 0.316 + j * 0.041, 0.047), pt(0.817, 0.299 + j * 0.048, 0.047));
    p.line(B, 0.018, pt(0.859, 0.188, 0.043), pt(0.866, 0.438, 0.043), pt(0.825, 0.525, 0.043));
  } else {
    face(B, 0.019, [0.437, 0.977], [0.893, 0.989], [0.877, 0.696], [0.432, 0.736], [0.406, 0.822]);
    for (let i = 0; i < 3; i++) {
      const x = 0.456 + i * 0.139;
      face(
        T,
        0.032,
        [x, 0.96],
        [x + 0.12, 0.965],
        [x + 0.105, 0.829],
        [x + 0.102, 0.742],
        [x, 0.742],
        [x - 0.04, 0.829],
      );
      for (const [dx, w, m, d] of [
        [0.04, 0.029, M.blades[s < 0 ? 0 : 1][i], 0.044],
        [0.05, 0.009, M.stop, 0.063],
      ]) {
        p.line(m, w, pt(x + dx, 0.929, d), pt(x + dx - 0.034, 0.831, d), pt(x + dx, 0.762, d));
      }
    }
    p.line(T, 0.004, pt(0, 0.678, 0.002), pt(0.36, 0.699, 0.003), pt(0.435, 0.728, 0.003));
    face(
      T,
      0.023,
      [0, 0.394],
      [0.376, 0.411],
      [0.509, 0.488],
      [0.876, 0.482],
      [0.873, 0.127],
      [0, 0.131],
    );
    face(K, 0.032, [0, 0.363], [0.417, 0.397], [0.86, 0.383], [0.865, 0.138], [0, 0.132]);
    p.line(M.stop, 0.012, pt(0.608, 0.397, 0.044), pt(0.839, 0.389, 0.044));
    p.line(M.reverse, 0.016, pt(0, 0.313, 0.053), pt(0.109, 0.313, 0.053));
    for (const x of [0.149, 0.32, 0.452])
      p.solid(
        T,
        [pt(x, 0.343, 0.027), pt(x, 0.208, 0.044), pt(x, 0.097, 0.026), pt(x, 0.097, -0.383)],
        [0.011, 0, 0],
      );
    for (const x of [0.602, 0.747]) {
      p.rod(M.alloy, pt(x, 0.255, -0.075), pt(x, 0.255, 0.048), 0.071, 20);
      p.rod(K, pt(x, 0.255, 0.048), pt(x, 0.255, 0.05), 0.061, 20);
    }
  }
}
export function createHorse() {
  const root = new THREE.Group();
  root.name = 'Ford Mustang Dark Horse 6MT';
  const M = withBeams(palette(), true),
    p = new Panels(part(root, 'Fastback')),
    wheels = [],
    doors = [];
  M.paint.color.setHex(0x3567a2);
  M.paint.emissive.setHex(0x071329);
  M.blue = color('Blue caliper', 0x2465cd, 0.24, 0.3);
  const windshield = part(root, 'Windshield'),
    glass = new Panels(windshield);
  const wing = part(root, 'Deck spoiler'),
    wp = new Panels(wing),
    marks = part(root, 'Badges'),
    bp = new Panels(marks);
  // A narrower spine under each axle keeps the floor outside the tyre sweep.
  p.box(M.gap, 0, 0.155, 0, 1.0, 0.042, 3.97);
  p.box(M.gap, 0, 0.158, 0, 1.67, 0.042, 1.8978);
  p.box(M.gap, 0, 0.581, 1.569, 1.211, 0.657, 1.763);
  // Dark satin relief in front of the grille.
  const crest = [
    [0, 0.015],
    [0.059, 0.024],
    [0.091, 0.015],
    [0.15, 0.027],
    [0.095, 0.001],
    [0.062, 0.002],
    [0.09, -0.016],
    [0.062, -0.052],
    [0.076, -0.02],
    [0.03, -0.016],
    [-0.017, -0.025],
    [-0.036, -0.018],
    [-0.089, -0.055],
    [-0.057, -0.016],
    [-0.069, 0.015],
    [-0.111, 0.008],
    [-0.083, 0.042],
    [-0.077, 0.062],
    [-0.062, 0.046],
    [-0.038, 0.043],
  ];
  bp.solid(
    M.steel,
    crest.map(([x, y]) => [-x, y + 0.634, -2.274]),
    [0, 0, 0.007],
    M.piano,
  );
  bp.face(
    M.piano,
    [0, 1, 2.561],
    [0.089, 0.949, 2.561],
    [0.071, 0.817, 2.561],
    [0, 0.773, 2.561],
    [-0.071, 0.817, 2.561],
    [-0.089, 0.949, 2.561],
  );
  for (const s of [-1, 1]) {
    bp.side = wp.side = p.side = glass.side = s;
    // Forward fender shield and a flush fuel door on driver's side.
    bp.face(
      M.piano,
      [0.93, 0.757, -0.813],
      [0.93, 0.757, -0.742],
      [0.931, 0.699, -0.751],
      [0.931, 0.676, -0.775],
      [0.933, 0.7, -0.803],
    );
    if (s < 0)
      p.line(
        M.trim,
        0.0025,
        ...points(28, (t) => {
          const z = 1.818 + 0.087 * cos(t * PI * 2),
            y = 0.812 + 0.087 * sin(t * PI * 2);
          let a = 0,
            b = 1;
          for (let q = 0; q < 12; q++) {
            const u = (a + b) / 2;
            if (rail(z, u)[1] < y) a = u;
            else b = u;
          }
          return xyz(rail(z, a), [0.001, 0, 0]);
        }),
      );
    bp.line(M.steel, 0.009, [0.061, 0.94, 2.571], [0.023, 0.904, 2.571], [0.014, 0.825, 2.571]);
    for (const [a, b] of [
      [-2.274, -1.7389],
      [-0.9789, -0.56],
      [0.79, 0.9789],
      [1.7389, 2.54438],
    ])
      side(p, M, a, b);
    fender(p, M, 1);
    fender(p, M, -1);
    const edges = canopy(p, M, glass);
    fascia(p, M, s, true);
    fascia(p, M, s, false);
    wp.solid(
      M.trim,
      [
        [0.43, 1.016, 2.232],
        [0.43, 1.133, 2.352],
        [0.43, 1.141, 2.482],
        [0.43, 1.017, 2.447],
      ],
      [0.044, 0, 0],
    );
    const blade = (u, v) => [
      0.842 * u,
      1.13 + 0.043 * v + 0.014 * u ** 3,
      2.313 + 0.213 * v - 0.107 * u * u,
    ];
    wp.patch(M.piano, 20, 2, blade);
    wp.patch(M.trim, 20, 2, (u, v) => xyz(blade(u, v), [0, -0.021, 0]));
    for (const v of [0, 1]) wp.patch(M.trim, 20, 1, (u, t) => xyz(blade(u, v), [0, -0.021 * t, 0]));
    wp.solid(
      M.trim,
      [
        blade(1, 0),
        blade(1, 1),
        xyz(blade(1, 1), [0, -0.063, 0]),
        xyz(blade(1, 0), [0, -0.021, 0]),
      ],
      [0.008, 0, 0],
    );
    doors.push(doorPanel(p, M, root, s, edges));
    for (const f of [true, false])
      wheels.push(
        wheel(root, { ...M, paint: M.blue }, s, f, {
          radius: f ? 0.3433 : 0.3513,
          width: f ? 0.255 : 0.275,
          rim: 0.2413,
          axle: 1.3589,
          track: f ? 1.57988 : 1.62306,
          disc: f ? 0.195 : 0.1775,
          spokes,
        }),
      );
  }
  // Tuck the undertray into the valance, and scallop the boot along the lamp crease.
  for (const batch of [p, bp])
    for (const b of batch.map.values())
      for (let i = 0; i < b.p.length; i += 3) {
        const x = abs(b.p[i]),
          y = b.p[i + 1],
          z = b.p[i + 2];
        if (z > 1.88) {
          const k = clamp((z - 1.88) / 0.46);
          const low = clamp((0.537 - y) / 0.421);
          b.p[i] *= 1 - k * (0.067 * low + 0.023 * clamp((y - 0.752) / 0.292));
          const pocket =
            0.041 *
            clamp((0.28 - x) / 0.101) *
            clamp((0.68 - y) / 0.038) *
            clamp((y - 0.407) / 0.061);
          b.p[i + 2] -=
            k *
            (0.006 +
              0.153 * low +
              0.057 * clamp(1 - abs(y - 0.858) / 0.182) +
              0.026 * clamp((y - 0.71) / 0.29) +
              (z < 2.552 && y < 0.68 ? pocket : 0));
        } else if (z < -1.78 && y < 0.775) {
          const k = clamp((-z - 1.78) / 0.332) * clamp((0.775 - y) / 0.29);
          b.p[i] *= 1 - 0.025 * k;
          b.p[i + 2] +=
            k * (0.034 * clamp((0.432 - y) / 0.303) + 0.018 * clamp((x - 0.647) / 0.244));
        }
      }
  // The plate sits inside a stamped recess, never ahead of the bumper.
  const plate = bp;
  plate.side = 1;
  plate.box(M.trim, 0, 0.552, 2.516, 0.337, 0.17, 0.016);
  plate.box(M.steel, 0, 0.552, 2.526, 0.312, 0.148, 0.004);
  plate.box(M.piano, 0, 0.552, 2.529, 0.303, 0.14, 0.002);
  // Fictional track ID. Geometry avoids an extra texture fetch in the chase camera.
  const glyphs = [
    [
      [0, 1],
      [0, 0],
      [0.8, 0],
      [1, 0.17],
      [1, 0.4],
      [0.75, 0.51],
      [0, 0.51],
      [0.5, 0.51],
      [1, 1],
    ],
    [
      [0, 1],
      [0, 0],
      [0.65, 0],
      [1, 0.24],
      [1, 0.76],
      [0.65, 1],
      [0, 1],
    ],
    [
      [0, 0.5],
      [0.9, 0.5],
    ],
    [
      [1, 0],
      [0, 0],
      [0, 0.45],
      [0.87, 0.45],
      [1, 0.59],
      [1, 0.87],
      [0.84, 1],
      [0, 1],
    ],
  ];
  const zero = [
    [0.18, 0],
    [0.82, 0],
    [1, 0.15],
    [1, 0.85],
    [0.82, 1],
    [0.18, 1],
    [0, 0.85],
    [0, 0.15],
    [0.18, 0],
  ];
  [...glyphs, zero, zero].forEach((glyph, i) =>
    plate.line(
      M.alloy,
      0.0047,
      ...glyph.map(([x, y]) => [(i - 2.5) * 0.045 + (x - 0.5) * 0.027, 0.58 - y * 0.065, 2.53968]),
    ),
  );
  for (const x of [-0.124, 0.124])
    plate.rod(M.alloy, [x, 0.607, 2.529], [x, 0.607, 2.535], 0.006, 6);
  p.bake();
  glass.bake();
  wp.bake();
  bp.bake();
  M.paint.name = 'Midnight metallic';
  const lid = bonnet(root, M, deck);
  const update = (state = {}) => {
    lid.update(state.hood || 0);
    const { steer = 0, spin = 0 } = state;

    const rearSteer = 0;
    for (const w of wheels) {
      const contact = state.wheels?.[w.index];
      w.knuckle.rotation.y = -(w.front
        ? steer * (1 + ((contact?.x || 0) * steer) / 2.7178)
        : rearSteer);
      w.spin.rotation.x = -(contact?.spin ?? spin * (w.front ? 1 : 0.9772));
    }
    for (let i = 0; i < 2; i++) {
      const d = clamp(i ? state.doorR || 0 : state.doorL || 0);
      doors[i].rotation.y = (i ? 1 : -1) * d * 1.1;
    }

    updateLamps(M, state);
    windshield.visible = !state.cockpit;
    marks.visible = state.badges !== false;
  };
  update();
  return {
    root,
    update,
    hood: lid.hood,
    engine: lid.engine,
    windshield,
    doors,
    wheels,
    wing,
    badges: marks,
    paint: M.paint,
  };
}
