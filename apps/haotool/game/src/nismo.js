import { withBeams, updateLamps } from './bodyLamps.js';
// Z NISMO RZ34, metres, +Z rear. Fit separate bonnet, sill & shoulder curves.
// Shared profile interpolation and batching from the garage tools.
import { fixedDeck, bonnet } from './nismoEngine.js';
import * as THREE from 'three';
import { Panels, part, mix, xyz, smooth, color, palette, wheel, clamp, points } from './zr1.js';
const { abs, min, max, sin, cos, PI } = Math;
const profile = [
  [-2.205, 0.676, 0.687, 0.812],
  [-2.065, 0.7, 0.743, 0.879],
  [-1.815, 0.732, 0.79, 0.899],
  [-1.38, 0.77, 0.837, 0.914],
  [-1.12, 0.79, 0.841, 0.91],
  [-0.85, 0.81, 0.84, 0.889],
  [-0.637, 0.837, 0.846, 0.882],
  [-0.6, 0.84, 0.846, 0.882],
  [0.03, 0.86, 0.87, 0.875],
  [0.77, 0.9, 0.912, 0.904],
  [1.22, 0.936, 0.977, 0.93],
  [1.56, 0.932, 0.97, 0.922],
  [1.91, 0.93, 0.946, 0.903],
  [2.08, 0.931, 0.923, 0.827],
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
const arc = (z) => Math.sqrt(max(0, 0.366 ** 2 - (abs(z) - 1.275) ** 2));
const bend = (x, z) =>
  z + x * x * (0.227 * clamp((-z - 1.69) / 0.515) - 0.21 * clamp((z - 1.74) / 0.34));
function rail(z, t) {
  const [, , c, w] = row(z),
    r = arc(z),
    base = (z > 0 ? 0.34105 : 0.3433) + r;
  const [x, y] = smooth(
    [
      [w + (0.009 * r) / 0.366, base],
      [w - 0.006, base + 0.42 * (c - base)],
      [w - 0.019, c - min(0.083, (c - base) * 0.33)],
      [w - 0.047, c - 0.018],
      [0.805, c],
    ],
    t,
  );
  // Keep the belt tangent continuous at the door gap and flush with the upper deck.
  const taper = sin(PI * clamp((z + 0.85) / 1.65)) ** 2;
  const waist = 0.028 * sin(PI * t * 2) * taper;
  const line = 0.019 * Math.exp(-(((t - (0.55 + 0.11 * z)) / 0.116) ** 2)) * taper;
  return [x - waist + line, y, bend(x, z)];
}
function side(p, M, z0, z1, n = 12) {
  const z = (u) => z0 + (z1 - z0) * u;
  p.patch(M.paint, n, 16, (u, v) => rail(z(u), v));
  p.patch(M.paint, n, 8, (u, v) => {
    const [x, y] = rail(z(u), 0),
      X = x - 0.044 * v * v - 0.016 * sin(PI * clamp((z(u) + 0.85) / 1.65)) ** 2 * sin(PI * v);
    return [X, y * (1 - v) + 0.164 * v, bend(X, z(u))];
  });
  p.patch(M.trim, n, 1, (u, v) => {
    const x = row(z(u))[3] - 0.035 - v * 0.022;
    return [x, 0.166 - 0.043 * v, bend(x, z(u))];
  });
}
function fender(p, M, s) {
  const z = (u) => s * 1.275 - 0.366 * cos(u * PI);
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
    t = clamp((z + 2.205) / 1.605);
  const dome = 0.048 * sin(PI * t) ** 1.28 * Math.exp(-((a / (0.21 + 0.16 * t)) ** 6));
  return [x, h + 0.008 * (1 - a * a) + (c - h) * a ** 4 + dome, bend(x, z)];
}
function canopy(p, M, glass) {
  const { piano: B, glass: G, trim: T, gap: K } = M;
  fixedDeck(p, M, deck);
  p.patch(M.paint, 16, 30, (u, v) => deck(0.805 * u, 0.77 + 1.31 * v));

  const screen = (u, v) => [
    u * (0.757 - 0.147 * v),
    0.849 + 0.421 * v + (0.017 + 0.016 * v) * (1 - u * u) + 0.032 * sin(v * PI),
    -0.637 + 0.707 * v - 0.055 * (1 - u * u),
  ];
  const roof = (u, v) => [
    u * (0.61 + 0.012 * sin(v * PI)),
    1.27 - 0.015 * v + 0.019 * sin(v * PI) + 0.033 * (1 - u * u),
    0.07 + 0.61 * v - 0.055 * (1 - u * u),
  ];
  const rear = (u, v) => [
    u * (0.61 + 0.085 * v),
    1.255 - 0.325 * v + 0.033 * (1 - u * u) + 0.039 * sin(v * PI),
    0.68 + 1.17 * v - 0.055 * (1 - u * u),
  ];
  glass.patch(G, 12, 14, screen);
  p.patch(B, 12, 14, roof);
  p.patch(G, 12, 18, rear);
  p.patch(B, 14, 1, (u, v) => mix(screen(u, 0), deck(0.805 * u, -0.6), v));
  p.patch(B, 14, 1, (u, v) => mix(screen(u, 1), roof(u, 0), v));
  p.patch(B, 14, 1, (u, v) => mix(rear(u, 1), deck(0.805 * u, 1.86), v));
  const high = (t) => (t < 0.5 ? screen(1, t * 2) : roof(1, 2 * t - 1));
  const low = (t) => rail(-0.6 + t * 1.37, 1);
  const rim = (t) => mix(high(t), low(t), 0.098);
  p.patch(B, 28, 2, (u, v) => mix(high(u), rim(u), v));
  p.patch(B, 22, 1, (u, v) => mix(rear(1, u), rail(0.77 + 1.08 * u, 1), v));
  p.patch(B, 16, 1, (u, v) => mix(rail(0.77 + 1.08 * u, 1), deck(0.65, 0.77 + 1.08 * u), v));
  p.line(T, 0.009, ...points(28, high), ...points(12, (t) => rear(1, t)));
  // The polished cant rail tapers down the rear pillar.
  p.patch(M.silver, 34, 2, (u, v) => xyz(mix(high(u), rim(u), 0.24 + 0.39 * v), [0.006, 0.005, 0]));
  p.patch(M.silver, 26, 2, (u, v) =>
    xyz(
      mix(rear(1, u), rail(0.77 + 1.08 * u, 1), (0.024 + 0.042 * v) * (1 - u)),
      [0.006, 0.005, 0],
    ),
  );
  p.line(K, 0.019, high(1), low(1));
  p.face(M.tint, [0.642, 1.19, 0.734], [0.79, 0.947, 0.804], [0.735, 1.018, 1.235]);
  p.rod(M.silver, [0.69, 1.06, 1.11], [0.737, 1.06, 1.11], 0.045, 18);
  p.rod(B, [0.736, 1.06, 1.11], [0.74, 1.06, 1.11], 0.039, 18);
  p.line(
    M.silver,
    0.004,
    [0.742, 1.08, 1.132],
    [0.742, 1.08, 1.089],
    [0.742, 1.04, 1.132],
    [0.742, 1.04, 1.089],
  );
  return { low, rim };
}
function doorPanel(p, M, root, s, { low, rim }) {
  const o = [0.893, 0.622, -0.6],
    door = part(root, s < 0 ? 'Left door' : 'Right door', [s * o[0], o[1], o[2]]);
  const d = new Panels(door, s, o);
  side(d, M, -0.598, 0.768, 24);
  d.patch(M.glass, 28, 5, (u, v) => mix(low(u), rim(u), v));
  d.line(M.trim, 0.011, ...points(16, low));
  for (const z of [-0.6, 0.77]) {
    const [x] = rail(z, 0);
    d.line(M.gap, 0.003, [x - 0.044, 0.164, z], ...points(16, (t) => rail(z, t)));
    d.patch(M.piano, 16, 1, (u, v) => xyz(rail(z, u), [-0.075 * v, 0, 0]));
  }
  d.box(M.piano, 0.835, 0.69, 0.633, 0.078, 0.154, 0.048);
  d.rod(M.alloy, [0.878, 0.63, 0.638], [0.878, 0.77, 0.663], 0.016, 8);
  d.rod(M.piano, [0.794, 0.832, -0.426], [0.96, 0.908, -0.484], 0.026, 8, 0.037);
  const mirror = (u, v) => [
    0.97 + 0.104 * cos(u * PI * 2) * sin((v * PI) / 2),
    0.92 + 0.054 * sin(u * PI * 2) * sin((v * PI) / 2),
    -0.56 + 0.111 * v + 0.041 * cos(u * PI * 2) * v,
  ];
  d.patch(M.piano, 18, 7, mirror);
  d.face(M.mirror, ...points(18, (t) => mirror(t, 1)).slice(1));
  d.line(M.red, 0.008, ...points(10, (t) => mirror(0.5 * t + 0.5, 0.86)));
  d.line(
    M.amber[s > 0 ? 1 : 0],
    0.006,
    [0.976, 0.916, -0.553],
    [1.046, 0.917, -0.48],
    [1.064, 0.917, -0.427],
  );
  d.bake();
  p.solid(
    M.trim,
    [
      [0.79, 0.122, -0.904],
      [0.897, 0.122, -0.904],
      [0.918, 0.122, 0.903],
      [0.79, 0.122, 0.903],
    ],
    [0, 0.061, 0],
  );
  p.line(M.red, 0.014, [0.894, 0.166, -0.896], [0.91, 0.158, 0.665], [0.918, 0.206, 0.889]);
  return door;
}
function fascia(p, M, side, front) {
  const { paint: Y, piano: B, gap: K, trim: T } = M;
  const z = front ? -2.205 : 2.08,
    dir = front ? -1 : 1;
  const edge = (u) => (u < 0.78 ? deck((0.805 * u) / 0.78, z) : rail(z, 1 - (u - 0.78) / 0.22));
  const at = (x, y, d = 0) => [x, y, bend(x, z) + d * dir * (front ? 0.68 : 0.998)];
  const on = (d, a) => a.map(([x, y]) => at(x, y, d));
  const band = (m, d, r, a) => p.line(m, r, ...on(d, a));
  const panel = (m, d, a) => {
    // Work in XY and tessellate before wrapping around the bumper corners.
    for (const f of THREE.ShapeUtils.triangulateShape(
      a.map((v) => new THREE.Vector2(...v)),
      [],
    )) {
      const [A, C, D] = f.map((i) => a[i]);
      p.patch(m, 4, 4, (u, v) => at(...mix(mix(A, C, u), D, v), d));
    }
  };
  p.patch(Y, 48, 6, (u, v) => {
    const [x, y] = edge(u),
      xx = x - 0.044 * v * v * clamp((u - 0.78) / 0.22);
    return at(xx, y * (1 - v) + 0.164 * v, 0.014 * sin(v * PI) * (1 - u));
  });
  const R = M.red,
    A = M.amber[side > 0 ? 1 : 0];
  if (front) {
    const hole = [
      [0, 0.49],
      [0.457, 0.49],
      [0.569, 0.48],
      [0.608, 0.442],
      [0.672, 0.245],
      [0.397, 0.215],
      [0, 0.223],
    ];
    panel(K, 0.025, hole);
    band(B, 0.032, 0.012, hole);
    for (let i = 0; i < 20; i++) {
      const x = 0.029 * i;
      band(T, 0.029, 0.0027, [
        [x, 0.237],
        [x + 0.02, 0.451],
      ]);
    }
    for (let i = 0; i < 7; i++) {
      const y = 0.243 + i * 0.033;
      band(
        T,
        0.032,
        0.004,
        points(8, (u) => [u * (0.654 - 0.01 * i), y]),
      );
    }
    panel(B, 0.043, [
      [0, 0.233],
      [0.408, 0.233],
      [0.581, 0.214],
      [0.78, 0.258],
      [0.819, 0.35],
      [0.817, 0.128],
      [0, 0.127],
    ]);
    band(R, 0.059, 0.015, [
      [0, 0.21],
      [0.355, 0.21],
      [0.438, 0.19],
      [0.525, 0.18],
      [0.663, 0.18],
      [0.75, 0.18],
      [0.796, 0.18],
    ]);
    band(T, 0.045, 0.024, [
      [0, 0.161],
      [0.37, 0.16],
      [0.543, 0.144],
      [0.793, 0.144],
    ]);
    p.solid(
      B,
      [
        at(0.788, 0.119, 0.06),
        [0.873, 0.119, -1.666],
        [0.758, 0.119, -1.667],
        at(0.61, 0.119, 0.034),
      ],
      [0, 0.06, 0],
    );
    p.line(R, 0.013, at(0.794, 0.179, 0.059), [0.88, 0.179, -1.876], [0.896, 0.176, -1.659]);
    p.face(
      B,
      at(0.813, 0.128, 0.037),
      [0.896, 0.125, -1.659],
      [0.896, 0.178, -1.659],
      at(0.815, 0.183, 0.037),
    );
    // Projector recesses and clipped LED arcs continue back into the fenders.
    const lamp = (u, v, d = 0) => {
      const a = 2 * PI * u,
        x = 0.639 + v * (0.149 * cos(a) + 0.027 * sin(a)),
        y = 0.651 + v * (0.033 * cos(a) + 0.091 * sin(a));
      const t = clamp((y - 0.686) / 0.086);
      return [x, y + 0.004 * t, bend(x, z) - 0.03 - d + 0.16 * t * t];
    };
    p.patch(M.tint, 36, 10, lamp);
    p.line(T, 0.009, ...points(36, (t) => lamp(t, 1)));
    p.line(M.front, 0.009, ...points(14, (t) => lamp(0.015 + t * 0.397, 0.79, 0.008)));
    p.line(M.front, 0.01, ...points(16, (t) => lamp(0.539 + t * 0.463, 0.824, 0.007)));
    p.line(A, 0.006, ...points(6, (t) => lamp(0.946 + 0.12 * t, 0.937, 0.008)));
    p.line(M.mirror, 0.007, [0.557, 0.658, -2.169], [0.636, 0.678, -2.149], [0.715, 0.695, -2.121]);
    p.rod(M.alloy, [0.635, 0.642, -2.128], [0.635, 0.65, -2.162], 0.046, 12, 0.032);
    p.rod(M.low, [0.635, 0.649, -2.161], [0.635, 0.65, -2.164], 0.024, 12);
    p.rod(M.high, [0.563, 0.627, -2.178], [0.563, 0.63, -2.19], 0.018, 12);
    p.line(M.amber[side > 0 ? 1 : 0], 0.009, [0.855, 0.438, -1.965], [0.887, 0.438, -1.85]);
  } else {
    const frame = [
      [0, 0.898],
      [0.657, 0.898],
      [0.769, 0.874],
      [0.793, 0.81],
      [0.781, 0.706],
      [0.704, 0.686],
      [0, 0.672],
    ];
    panel(B, 0.021, frame);
    band(T, 0.026, 0.008, frame);
    const capsule = (x, y, r, h, t) => [x + (cos(t) < 0 ? -h : h) + r * cos(t), y + r * sin(t)];
    for (const y of [0.823, 0.752]) {
      const pts = points(26, (t) => capsule(0.487, y, 0.024, 0.188, t * 2 * PI));
      pts.push(pts[0]);
      band(M.tail, 0.035, 0.007, pts);
      band(
        M.stop,
        0.035,
        0.011,
        points(12, (t) => [0.3 + 0.372 * t, y]),
      );
    }
    band(A, 0.036, 0.012, [
      [0.548, 0.703],
      [0.692, 0.712],
    ]);
    band(M.reverse, 0.036, 0.009, [
      [0.307, 0.704],
      [0.435, 0.704],
    ]);
    panel(K, 0.024, [
      [0, 0.529],
      [0.402, 0.532],
      [0.723, 0.54],
      [0.786, 0.281],
      [0.786, 0.122],
      [0, 0.122],
    ]);
    panel(T, 0.029, [
      [0, 0.276],
      [0.342, 0.303],
      [0.444, 0.374],
      [0.66, 0.383],
      [0.749, 0.279],
      [0.778, 0.16],
      [0.315, 0.153],
      [0, 0.126],
    ]);
    band(M.red, 0.04, 0.013, [
      [0, 0.302],
      [0.331, 0.333],
      [0.429, 0.39],
      [0.693, 0.39],
      [0.789, 0.228],
    ]);
    band(B, 0.041, 0.026, [
      [0.75, 0.573],
      [0.772, 0.465],
      [0.786, 0.364],
      [0.798, 0.193],
    ]);
    band(R, 0.041, 0.009, [
      [0.438, 0.49],
      [0.687, 0.502],
    ]);
    p.solid(
      B,
      [at(0.785, 0.135, 0.035), [0.886, 0.13, 1.662], [0.779, 0.13, 1.662], at(0.6, 0.135, 0.01)],
      [0, 0.059, 0],
    );
    p.line(R, 0.013, at(0.789, 0.228, 0.04), [0.896, 0.186, 1.82], [0.905, 0.179, 1.662]);
    p.face(
      B,
      at(0.796, 0.217, 0.039),
      [0.896, 0.176, 1.82],
      [0.902, 0.176, 1.656],
      [0.902, 0.126, 1.656],
      [0.896, 0.126, 1.82],
      at(0.796, 0.127, 0.039),
    );
    p.line(R, 0.01, [0.828, 0.725, 1.929], [0.881, 0.727, 1.817]);
    for (const x of [0.091, 0.261, 0.366]) {
      const zz = bend(x, z);
      p.solid(
        B,
        [
          [x, 0.127, zz + 0.044],
          [x, 0.269, zz + 0.042],
          [x, 0.136, zz - 0.297],
        ],
        [-0.021, 0, 0],
      );
    }
    const tip = (t, r, z) => [0.558 + r * sin(t * 2 * PI), 0.267 + r * cos(t * 2 * PI), z];
    p.patch(M.alloy, 28, 1, (u, v) => tip(u, 0.085, 1.984 + 0.107 * v));
    p.patch(M.silver, 28, 1, (u, v) => tip(u, 0.085 - 0.011 * v, 2.091));
    p.rod(K, [0.558, 0.267, 2.013], [0.558, 0.267, 2.086], 0.074, 24);
    band(M.stop, 0.044, 0.009, [
      [0, 0.925],
      [0.245, 0.922],
    ]);
  }
}
function spokes(p, M, pt, lip) {
  for (let i = 0; i < 9; i++) {
    const a = (2 * PI * i) / 9;
    for (const s of [-1, 1]) {
      const arm = [
        pt(lip - 0.029, 0.057, a),
        pt(lip - 0.03, 0.079, a + s * 0.156),
        pt(lip - 0.002, 0.237, a + s * 0.161),
        pt(lip - 0.002, 0.237, a + s * 0.083),
        pt(lip - 0.009, 0.167, a + s * 0.041),
      ];
      p.solid(M.carbon, arm, [-0.019, 0, 0], M.piano);
      p.line(M.alloy, 0.0018, arm[1], arm[2]);
    }
  }
}
function badges(bp, M) {
  const { silver: S, piano: B } = M;
  for (const [y, z] of [
    [0.599, -2.228],
    [0.789, 2.109],
  ]) {
    const at = (t) => [0.047 * sin(2 * t * PI), y + 0.047 * cos(2 * t * PI), z];
    bp.line(S, 0.004, ...points(24, at));
    bp.box(B, 0, y, z, 0.118, 0.024, 0.003);
    const strokes = [
      '04004440',
      '2024',
      '400002424404',
      '400002424404',
      '04004044 0242',
      '04004440',
    ];
    strokes.forEach((c, i) => {
      for (const row of c.split(' ')) {
        const path = [];
        for (let j = 0; j < row.length; j += 2)
          path.push([
            Math.sign(z) * (-0.047 + i * 0.0166 + Number(row[j]) * 0.0027),
            y + 0.006 - 0.003 * Number(row[j + 1]),
            z + Math.sign(z) * 0.003,
          ]);
        bp.line(S, 0.0014, ...path);
      }
    });
  }
  // Abstract Z plate and five-stroke lettering on the tail.
  bp.line(
    S,
    0.006,
    [-0.047, 0.487, 2.134],
    [0.047, 0.487, 2.134],
    [-0.047, 0.414, 2.134],
    [0.047, 0.414, 2.134],
  );
  const chars = ['04004440', '2024', '400002424404', '0400224044', '0004444000'];
  function mark(x, y, z, dir) {
    chars.forEach((c, i) => {
      const pts = [];
      for (let j = 0; j < c.length; j += 2) {
        const X = x + dir * (i * 0.026 + Number(c[j]) * 0.0045);
        pts.push([X, y - 0.005 * Number(c[j + 1]), bend(X, z) + dir * 0.042]);
      }
      bp.line(i === 4 ? M.red : S, 0.003, ...pts);
    });
  }
  mark(0.389, 0.601, 2.08, 1);
  mark(-0.444, 0.461, -2.205, -1);
}
export function createNismo() {
  const root = new THREE.Group();
  root.name = 'Nissan Z NISMO';
  const M = withBeams(palette()),
    shell = part(root, 'Body'),
    p = new Panels(shell),
    wheels = [],
    doors = [];
  M.paint.color.setHex(0x1078ed);
  M.paint.emissive.setHex(0x04256e);
  M.silver = color('Machined alloy', 0xd5d8df, 0.68, 0.19);
  M.red = color('Scarlet accent', 0xf00315, 0.25, 0.29, {
    emissive: 0x710006,
    emissiveIntensity: 0.52,
  });
  const windshield = part(root, 'Windshield'),
    glass = new Panels(windshield);
  const wing = part(root, 'Ducktail'),
    wp = new Panels(wing),
    marks = part(root, 'Badges'),
    bp = new Panels(marks);
  badges(bp, M);
  bp.bake();
  // A narrower spine under each axle keeps the floor outside the tyre sweep.
  p.box(M.gap, 0, 0.155, 0, 1.0, 0.042, 3.97);
  p.box(M.gap, 0, 0.158, 0, 1.67, 0.042, 1.73);
  const lid = bonnet(root, M, deck);
  p.box(M.gap, 0, 0.468, 1.419, 1.203, 0.523, 1.146);
  p.box(M.trim, 0, 0.451, 2.112, 0.36, 0.148, 0.022);
  p.box(M.gap, 0, 0.451, 2.125, 0.337, 0.131, 0.007);
  for (const s of [-1, 1]) {
    wp.side = p.side = glass.side = s;
    for (const [a, b] of [
      [-2.205, -1.641],
      [-0.909, -0.6],
      [0.77, 0.909],
      [1.641, 2.08],
    ])
      side(p, M, a, b);
    fender(p, M, 1);
    fender(p, M, -1);
    const glassEdges = canopy(p, M, glass);
    fascia(p, M, s, true);
    fascia(p, M, s, false);
    wp.patch(M.paint, 26, 6, (u, v) => [
      0.831 * u,
      0.919 + 0.074 * v - 0.042 * u ** 6,
      1.867 + 0.253 * v - 0.184 * u ** 3,
    ]);
    wp.patch(M.paint, 26, 3, (u, v) => [
      0.831 * u,
      0.993 - 0.042 * u ** 6 - 0.075 * v,
      2.12 - 0.184 * u ** 3 - 0.026 * v,
    ]);
    wp.patch(M.piano, 26, 3, (u, v) => [
      0.831 * u,
      0.994 - 0.042 * u ** 6 - 0.014 * v,
      2.122 - 0.184 * u ** 3,
    ]);
    const gap = 0.88;
    wp.line(
      M.trim,
      0.0025,
      [0.831 * gap, 0.92 - 0.042 * gap ** 6, 1.867 - 0.184 * gap ** 3],
      [0.831 * gap, 0.994 - 0.042 * gap ** 6, 2.12 - 0.184 * gap ** 3],
      [0.831 * gap, 0.92 - 0.042 * gap ** 6, 2.096 - 0.184 * gap ** 3],
    );
    wp.face(M.paint, [0.831, 0.877, 1.683], [0.831, 0.951, 1.936], [0.831, 0.876, 1.91]);
    doors.push(doorPanel(p, M, root, s, glassEdges));
    for (const f of [true, false])
      wheels.push(
        wheel(root, { ...M, paint: M.red }, s, f, {
          axle: 1.275,
          track: f ? 1.57 : 1.58,
          rim: 0.2413,
          width: f ? 0.255 : 0.285,
          radius: f ? 0.3433 : 0.34105,
          disc: f ? 0.1905 : 0.175,
          spokes,
        }),
      );
  }
  // Round over the corners. Fold the shoulder line into the tapered lower valance.
  for (const batch of [p, wp])
    for (const b of batch.map.values())
      for (let i = 0; i < b.p.length; i += 3) {
        const x = abs(b.p[i]),
          y = b.p[i + 1],
          z = b.p[i + 2],
          front = z < 0;
        const k = clamp((abs(z) - 1.645) / (front ? 0.37 : 0.28)),
          t = clamp((x - 0.56) / 0.318);
        b.p[i + 2] -= Math.sign(z) * t * t * k * (0.038 + 0.069 * clamp((0.78 - y) / 0.49));
        b.p[i] *= 1 - 0.05 * k * t * clamp((0.47 - y) / 0.34);
      }

  p.bake();
  glass.bake();
  wp.bake();
  M.paint.name = 'Azure';
  const update = (state = {}) => {
    const { steer = 0, spin = 0 } = state;

    lid.update(state.hood || 0);
    const rearSteer = 0;
    for (const w of wheels) {
      const contact = state.wheels?.[w.index];
      w.knuckle.rotation.y = -(w.front
        ? steer * (1 + ((contact?.x || 0) * steer) / 2.55)
        : rearSteer);
      w.spin.rotation.x = -(contact?.spin ?? spin * (w.front ? 1 : 1.0066));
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
