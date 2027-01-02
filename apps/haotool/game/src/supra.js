import { withBeams, updateLamps } from './bodyLamps.js';
// Toyota GR Supra MkV, US Final Edition. Axle midpoint as datum, +Z aft.
import { fixedDeck, bonnet } from './supraEngine.js';
import * as THREE from 'three';
import { Panels, part, mix, xyz, smooth, color, palette, wheel, clamp, points } from './zr1.js';
const { abs, min, max, sin, cos, PI } = Math;
// station, centerline, upper rail, hip
const profile = [
  [-2.228, 0.582, 0.677, 0.841],
  [-2.03, 0.655, 0.722, 0.888],
  [-1.76, 0.729, 0.794, 0.909],
  [-1.32, 0.78, 0.841, 0.915],
  [-1.07, 0.804, 0.848, 0.908],
  [-0.84, 0.832, 0.843, 0.881],
  [-0.56, 0.851, 0.851, 0.874],
  [0.05, 0.866, 0.854, 0.86],
  [0.62, 0.895, 0.897, 0.88],
  [0.94, 0.918, 0.956, 0.909],
  [1.266, 0.927, 0.984, 0.923],
  [1.614, 0.921, 0.941, 0.913],
  [1.91, 0.95, 0.91, 0.885],
  [2.093, 0.99, 0.878, 0.855],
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
const arc = (z) => Math.sqrt(max(0, 0.351 ** 2 - (abs(z) - 1.2345) ** 2));
const bend = (x, z) =>
  z + x * x * (0.388 * clamp((-z - 1.62) / 0.608) - 0.261 * clamp((z - 1.63) / 0.463));
function rail(z, t) {
  const [, , c, w] = row(z),
    r = arc(z),
    base = (z > 0 ? 0.3238 : 0.33055) + r;
  const [x, y] = smooth(
    [
      [w + (0.01 * r) / 0.351, base],
      [w - 0.004, base + 0.39 * (c - base)],
      [w - 0.019, c - min(0.11, (c - base) * 0.33)],
      [w - 0.053, c - 0.024],
      [0.805, c],
    ],
    t,
  );
  // Keep the belt tangent continuous at the door gap and flush with the upper deck.
  const taper = sin(PI * clamp((z + 0.85) / 1.65)) ** 2;
  const waist = 0.047 * sin(PI * t * 2) * taper;
  const line = 0.025 * Math.exp(-(((t - (0.55 + 0.11 * z)) / 0.116) ** 2)) * taper;
  return [x - waist + line, y, bend(x, z)];
}
function side(p, M, z0, z1, n = 12) {
  const z = (u) => z0 + (z1 - z0) * u;
  p.patch(M.paint, n, 16, (u, v) => rail(z(u), v));
  p.patch(M.paint, n, 8, (u, v) => {
    const [x, y] = rail(z(u), 0),
      X = x - 0.044 * v * v - 0.025 * sin(PI * clamp((z(u) + 0.85) / 1.65)) ** 2 * sin(PI * v);
    return [X, y * (1 - v) + 0.164 * v, bend(X, z(u))];
  });
  p.patch(M.trim, n, 1, (u, v) => {
    const x = row(z(u))[3] - 0.035 - v * 0.022;
    return [x, 0.166 - 0.043 * v, bend(x, z(u))];
  });
}
function fender(p, M, s) {
  const z = (u) => s * 1.2345 - 0.351 * cos(u * PI);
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
    t = clamp((z + 2.228) / 1.568);
  const ridge = 0.029 * sin(PI * t) * Math.exp(-((a - 0.47 - 0.124 * t) ** 2) / 0.016);
  return [x, h + 0.017 * (1 - a * a) * sin(PI * t) + (c - h) * a ** 3 + ridge, bend(x, z)];
}
function canopy(p, M, glass) {
  const { piano: B, glass: G, trim: T, gap: K, paint: Y } = M;
  fixedDeck(p, M, deck);
  p.patch(Y, 22, 32, (u, v) => deck(0.805 * u, 0.79 + 1.303 * v));
  const screen = (u, v) => [
    u * (0.75 - 0.159 * v),
    0.852 + 0.373 * v + (0.016 + 0.012 * v) * (1 - u * u) + 0.034 * sin(v * PI),
    -0.56 + 0.635 * v - (0.11 - 0.056 * v) * (1 - u * u),
  ];
  const roof = (u, v) => [
    u * (0.591 - 0.041 * v + 0.016 * sin(v * PI)),
    1.225 -
      0.049 * v +
      0.043 * sin(v * PI) +
      0.028 * (1 - u * u) +
      0.037 * sin(PI * v) * sin(PI * u) ** 2,
    0.075 + 0.775 * v - 0.054 * (1 - u * u),
  ];
  const rear = (u, v) => [
    u * (0.55 + 0.046 * v),
    1.176 - 0.242 * v + 0.028 * (1 - u * u) + 0.031 * sin(v * PI),
    0.85 + 0.956 * v - 0.054 * (1 - u * u),
  ];
  glass.patch(G, 18, 15, screen);
  p.patch(Y, 22, 18, roof);
  p.patch(G, 16, 16, rear);
  p.patch(B, 14, 1, (u, v) => mix(screen(u, 0), deck(0.805 * u, -0.56), v));
  p.patch(B, 14, 1, (u, v) => mix(rear(u, 1), deck(0.805 * u, 1.81), v));
  const high = (t) => (t < 0.5 ? screen(1, t * 2) : roof(1, 2 * t - 1));
  const low = (t) => rail(-0.56 + t * 1.35, 1);
  const rim = (t) => mix(high(t), low(t), 0.109 + 0.88 * clamp((t - 0.79) / 0.21) ** 1.7);
  p.patch(Y, 40, 4, (u, v) => mix(high(u), rim(u), v));
  p.patch(Y, 26, 7, (u, v) => mix(rear(1, u), rail(0.79 + 1.016 * u, 1), v));
  p.patch(Y, 20, 1, (u, v) => mix(rail(0.79 + 1.016 * u, 1), deck(0.584, 0.79 + 1.016 * u), v));
  p.line(B, 0.012, ...points(24, (t) => screen(1, t)));
  p.line(B, 0.009, ...points(32, rim));
  p.line(T, 0.008, ...points(16, (t) => rear(1, t)));
  p.line(B, 0.008, ...points(16, (t) => rear(t, 1)));
  p.line(M.stop, 0.011, ...points(8, (t) => xyz(rear(0.384 * t, 0.021), [0, 0.003, 0.005])));
  p.line(K, 0.003, ...points(28, (t) => rail(-1.83 + 1.27 * t, 0.57)));
  p.line(
    B,
    0.014,
    ...points(8, (t) => xyz(rail(-0.987 + 0.25 * t, 0.974 - 0.36 * t), [0.003, 0.003, 0])),
  );
  return { low, rim };
}
function doorPanel(p, M, root, s, { low, rim }) {
  const o = [0.886, 0.82, -0.56],
    door = part(root, s < 0 ? 'Left door' : 'Right door', [s * o[0], o[1], o[2]]);
  const d = new Panels(door, s, o);
  side(d, M, -0.558, 0.788, 24);
  d.patch(M.piano, 16, 1, (u, v) => xyz(rail(-0.56 + 1.35 * u, 1), [-0.047 * v, -0.024 * v, 0]));
  d.patch(M.glass, 40, 5, (u, v) => mix(low(u), rim(u), v * 0.989));
  d.line(M.trim, 0.011, ...points(16, low));
  for (const z of [-0.56, 0.79]) {
    const [x] = rail(z, 0);
    d.line(M.gap, 0.003, [x - 0.044, 0.164, z], ...points(16, (t) => rail(z, t)));
    d.patch(M.piano, 16, 1, (u, v) => xyz(rail(z, u), [-0.075 * v, 0, 0]));
  }
  d.line(M.trim, 0.021, ...points(9, (t) => xyz(rail(0.46 + 0.171 * t, 0.62), [0.009, 0, 0])));
  d.line(M.paint, 0.016, ...points(9, (t) => xyz(rail(0.46 + 0.171 * t, 0.62), [0.022, 0.002, 0])));
  d.patch(M.trim, 22, 1, (u, v) =>
    xyz(
      rail(0.17 + 0.565 * u ** 0.78 + 0.038 * v * sin(PI * u), 0.008 + 0.748 * u ** 1.23),
      [0.003, 0, 0],
    ),
  );
  d.line(
    M.paint,
    0.007,
    ...points(22, (u) =>
      xyz(rail(0.17 + 0.565 * u ** 0.78, 0.008 + 0.748 * u ** 1.23), [0.008, 0, 0]),
    ),
  );
  d.rod(M.piano, [0.794, 0.832, -0.426], [0.96, 0.908, -0.484], 0.026, 8, 0.037);
  const mirror = (u, v) => [
    0.97 + 0.104 * cos(u * PI * 2) * sin((v * PI) / 2),
    0.92 + 0.054 * sin(u * PI * 2) * sin((v * PI) / 2),
    -0.56 + 0.111 * v + 0.041 * cos(u * PI * 2) * v,
  ];
  d.patch(M.piano, 24, 8, mirror);
  // Upper lacquer and black base meet at the turn repeater.
  d.patch(M.red, 24, 8, (u, v) => xyz(mirror(u * 0.5, v * 0.945), [0, 0.0016, -0.001]));
  d.face(M.mirror, ...points(18, (t) => mirror(t, 1)).slice(1));
  d.line(M.trim, 0.008, ...points(10, (t) => mirror(0.5 * t + 0.5, 0.86)));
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
function fascia(p, M, side, front) {
  const { paint: Y, piano: B, gap: K, trim: T } = M;
  const z = front ? -2.228 : 2.093,
    dir = front ? -1 : 1;
  const edge = (u) => (u < 0.78 ? deck((0.805 * u) / 0.78, z) : rail(z, 1 - (u - 0.78) / 0.22));
  // A rolled trailing lip above the recessed plate panel, a swept-back nose.
  const at = (x, y, d = 0) => {
    const h = front
      ? -0.071 * clamp((x - 0.175) / 0.14) * clamp((0.758 - x) / 0.314) * clamp((0.515 - y) * 10)
      : -0.061 * clamp((y - 0.434) / 0.257) * clamp((0.83 - y) / 0.08) * clamp((0.83 - x) / 0.33);
    return [x, y, bend(x, z) + dir * (d * (front ? 0.68 : 0.998) + h)];
  };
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
  p.patch(Y, 48, 21, (u, v) => {
    const [x, y] = edge(u),
      xx = x - 0.044 * v * v * clamp((u - 0.78) / 0.22);
    return at(xx, y * (1 - v) + 0.164 * v, 0.014 * sin(v * PI) * (1 - u));
  });
  const R = M.red,
    A = M.amber[side > 0 ? 1 : 0];
  if (front) {
    const intake = [
      [0, 0.413],
      [0.166, 0.412],
      [0.21, 0.389],
      [0.251, 0.181],
      [0, 0.181],
    ];
    const duct = [
      [0.312, 0.427],
      [0.616, 0.442],
      [0.71, 0.393],
      [0.774, 0.205],
      [0.437, 0.231],
      [0.374, 0.266],
    ];
    for (const hole of [intake, duct]) {
      panel(K, 0.033, hole);
      band(B, 0.046, 0.012, [...hole, hole[0]]);
    }
    for (let i = 0; i < 6; i++) {
      const h = 0.208 + i * 0.033;
      band(
        T,
        0.049,
        0.004,
        points(6, (u) => [u * (0.225 - i * 0.007), h]),
      );
      band(
        T,
        0.051,
        0.004,
        points(8, (u) => [0.398 - i * 0.01 + u * (0.353 - 0.004 * i), h + 0.044 - 0.007 * i]),
      );
    }
    panel(B, 0.055, [
      [0, 0.193],
      [0.256, 0.196],
      [0.261, 0.146],
      [0.344, 0.143],
      [0.334, 0.181],
      [0.764, 0.205],
      [0.829, 0.328],
      [0.828, 0.119],
      [0, 0.116],
    ]);
    p.solid(
      B,
      [
        at(0.825, 0.119, 0.057),
        [0.889, 0.119, -1.605],
        [0.727, 0.119, -1.605],
        at(0.642, 0.119, 0.038),
      ],
      [0, 0.045, 0],
    );
    p.face(
      B,
      at(0.825, 0.119, 0.057),
      at(0.825, 0.311, 0.057),
      [0.89, 0.164, -1.69],
      [0.889, 0.119, -1.605],
    );
    const lamp = [
      [0.276, 0.502],
      [0.394, 0.552],
      [0.51, 0.63],
      [0.636, 0.657],
      [0.727, 0.651],
      [0.786, 0.609],
      [0.796, 0.545],
      [0.748, 0.498],
      [0.661, 0.491],
      [0.471, 0.506],
    ];
    panel(M.tint, 0.041, lamp);
    band(B, 0.045, 0.007, [...lamp, lamp[0]]);
    band(M.front, 0.059, 0.01, [
      [0.32, 0.51],
      [0.446, 0.526],
      [0.588, 0.515],
      [0.674, 0.507],
      [0.737, 0.519],
      [0.766, 0.546],
      [0.779, 0.584],
    ]);
    for (let i = 0; i < 6; i++) {
      const x = 0.474 + i * 0.049,
        y = 0.557 + 0.044 * sin(0.51 * i);
      p.rod(M.alloy, at(x, y, 0.04), at(x, y, 0.066), 0.022, 10, 0.017);
      p.rod(i < 3 ? M.high : M.low, at(x, y, 0.067), at(x, y, 0.068), 0.015, 10);
    }
    band(A, 0.061, 0.008, [
      [0.495, 0.605],
      [0.591, 0.637],
      [0.682, 0.639],
      [0.732, 0.623],
    ]);
    panel(K, 0.041, [
      [0.799, 0.589],
      [0.824, 0.535],
      [0.782, 0.396],
      [0.753, 0.375],
      [0.773, 0.469],
    ]);
    p.line(A, 0.009, [0.872, 0.574, -1.879], [0.895, 0.482, -1.767]);
  } else {
    p.patch(Y, 34, 4, (u, v) =>
      at(u * 0.759, 0.686 + 0.048 * v - 0.023 * u * u, -0.003 + 0.04 * sin(PI * v) * (1 - u ** 4)),
    );
    const shape = [
      [0.321, 0.77],
      [0.423, 0.824],
      [0.587, 0.844],
      [0.74, 0.844],
      [0.812, 0.814],
      [0.83, 0.772],
      [0.81, 0.716],
      [0.71, 0.725],
      [0.512, 0.754],
    ];
    panel(K, 0.026, shape);
    band(T, 0.029, 0.007, [...shape, shape[0]]);
    band(M.tail, 0.047, 0.012, [
      [0.353, 0.774],
      [0.456, 0.806],
      [0.584, 0.82],
      [0.718, 0.819],
      [0.775, 0.8],
      [0.79, 0.777],
      [0.764, 0.749],
      [0.712, 0.744],
      [0.668, 0.759],
      [0.625, 0.785],
      [0.56, 0.786],
      [0.472, 0.777],
    ]);
    band(M.stop, 0.046, 0.013, [
      [0.581, 0.805],
      [0.666, 0.798],
      [0.718, 0.766],
      [0.75, 0.773],
    ]);
    band(A, 0.046, 0.008, [
      [0.46, 0.771],
      [0.61, 0.772],
    ]);
    panel(B, 0.029, [
      [0.821, 0.803],
      [0.836, 0.73],
      [0.831, 0.456],
      [0.803, 0.721],
    ]);
    panel(K, 0.029, [
      [0, 0.425],
      [0.576, 0.433],
      [0.693, 0.418],
      [0.778, 0.37],
      [0.804, 0.158],
      [0.362, 0.176],
      [0, 0.137],
    ]);
    panel(T, 0.037, [
      [0, 0.381],
      [0.291, 0.381],
      [0.394, 0.179],
      [0.214, 0.181],
      [0.127, 0.128],
      [0, 0.128],
    ]);
    band(R, 0.05, 0.012, [
      [0.452, 0.394],
      [0.59, 0.398],
      [0.68, 0.386],
    ]);
    for (const x of [0.202, 0.329, 0.723]) {
      const zz = bend(x, z);
      p.solid(
        B,
        [
          [x, 0.121, zz + 0.063],
          [x, 0.326, zz + 0.045],
          [x, 0.127, zz - 0.242],
        ],
        [-0.014, 0, 0],
      );
    }
    p.solid(
      B,
      [
        at(0.799, 0.126, 0.037),
        [0.89, 0.127, 1.615],
        [0.699, 0.127, 1.615],
        at(0.615, 0.123, 0.037),
      ],
      [0, 0.05, 0],
    );
    p.face(
      B,
      [0.897, 0.124, 1.631],
      [0.895, 0.314, 1.661],
      [0.874, 0.224, 1.746],
      [0.864, 0.125, 1.807],
    );
    const tip = (t, r, d) => [0.56 + r * sin(t * 2 * PI), 0.252 + r * cos(t * 2 * PI), d];
    p.patch(M.alloy, 32, 1, (u, v) => tip(u, 0.069, 2.03 + 0.099 * v));
    p.patch(M.silver, 32, 1, (u, v) => tip(u, 0.069 - 0.008 * v, 2.129));
    p.rod(K, [0.56, 0.252, 2.074], [0.56, 0.252, 2.12], 0.061, 28);
    panel(K, 0.045, [
      [0, 0.31],
      [0.163, 0.31],
      [0.109, 0.153],
      [0, 0.153],
    ]);
    for (let i = 0; i < 4; i++)
      band(i === 0 ? M.reverse : R, 0.056, 0.008, [
        [0, 0.282 - i * 0.031],
        [0.118 - 0.01 * i, 0.282 - i * 0.031],
      ]);
  }
}
function spokes(p, M, pt, lip) {
  for (let i = 0; i < 10; i++) {
    const a = (2 * PI * i) / 10;
    const arm = [
      pt(lip - 0.036, 0.045, a),
      pt(lip - 0.036, 0.071, a - 0.194),
      pt(lip - 0.007, 0.195, a - 0.022),
      pt(lip - 0.003, 0.239, a - 0.021),
      pt(lip - 0.004, 0.239, a + 0.092),
      pt(lip - 0.013, 0.135, a + 0.113),
    ];
    p.solid(M.carbon, arm, [-0.022, 0, 0], M.piano);
  }
}
function badges(bp, M) {
  for (const [y, z] of [
    [0.532, -2.258],
    [0.827, 2.12],
  ]) {
    const oval = (x, r, h, d) =>
      bp.line(
        M.silver,
        0.0035,
        ...points(24, (t) => [r * sin(t * PI * 2), x + h * cos(t * PI * 2), z + d * Math.sign(z)]),
      );
    bp.rod(M.tint, [0, y, z - 0.004], [0, y, z + 0.004], 0.029, 20);
    oval(y, 0.056, 0.036, 0.006);
    oval(y, 0.013, 0.033, 0.008);
    oval(y + 0.016, 0.045, 0.015, 0.008);
  }
  const letters = ['400002424404', '00044440', '0400404202', '04004042022244', '04004044 0242'];
  letters.forEach((glyph, i) => {
    for (const stroke of glyph.split(' ')) {
      const chain = [];
      for (let j = 0; j < stroke.length; j += 2)
        chain.push([
          -0.134 + 0.055 * i + Number(stroke[j]) * 0.009 + 0.003 * (4 - Number(stroke[j + 1])),
          0.595 - 0.013 * Number(stroke[j + 1]),
          2.11,
        ]);
      bp.line(M.silver, 0.0042, ...chain);
    }
  });
  bp.box(M.red, 0.345, 0.575, 2.053, 0.05, 0.045, 0.008);
  bp.box(M.piano, 0.295, 0.575, 2.053, 0.05, 0.045, 0.008);
  bp.line(
    M.silver,
    0.003,
    [0.308, 0.586, 2.059],
    [0.283, 0.586, 2.059],
    [0.283, 0.562, 2.059],
    [0.307, 0.562, 2.059],
    [0.307, 0.574, 2.059],
    [0.299, 0.574, 2.059],
  );
  bp.line(
    M.silver,
    0.003,
    [0.332, 0.561, 2.059],
    [0.332, 0.586, 2.059],
    [0.355, 0.586, 2.059],
    [0.355, 0.575, 2.059],
    [0.341, 0.575, 2.059],
    [0.357, 0.561, 2.059],
  );
}

export function createSupra() {
  const root = new THREE.Group();
  root.name = 'Toyota GR Supra MkV Final Edition';
  const M = withBeams(palette()),
    shell = part(root, 'Body'),
    p = new Panels(shell),
    wheels = [],
    doors = [];
  M.paint.color.setHex(0xe6e9ed);
  M.paint.emissive.setHex(0x212326);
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
  // A narrower spine under each axle keeps the floor outside the tyre sweep.
  p.box(M.gap, 0, 0.155, 0, 1.0, 0.042, 3.97);
  p.box(M.gap, 0, 0.158, 0, 1.67, 0.042, 1.649);
  p.box(M.gap, 0, 0.468, 1.389, 1.203, 0.523, 1.03);
  p.box(M.trim, 0, 0.568, 2.089, 0.365, 0.166, 0.014);
  p.box(M.gap, 0, 0.568, 2.099, 0.339, 0.144, 0.008);
  for (const s of [-1, 1]) {
    wp.side = p.side = glass.side = s;
    for (const [a, b] of [
      [-2.228, -1.5855],
      [-0.8835, -0.56],
      [0.79, 0.8835],
      [1.5855, 2.093],
    ])
      side(p, M, a, b);
    fender(p, M, 1);
    fender(p, M, -1);
    const glassEdges = canopy(p, M, glass);
    fascia(p, M, s, true);
    fascia(p, M, s, false);
    const lip = (u, v) => [
      0.733 * u,
      0.923 + 0.125 * v - 0.089 * u ** 3,
      1.952 + 0.141 * v - 0.138 * u ** 3,
    ];
    wp.patch(M.carbon, 26, 5, lip);
    wp.patch(M.piano, 26, 2, (u, v) => xyz(lip(u, 1), [0, -0.072 * v, -0.013 * v]));
    wp.patch(M.trim, 26, 1, (u, v) => xyz(lip(u, v), [0, -0.021, 0]));
    wp.face(M.carbon, lip(1, 0), lip(1, 1), xyz(lip(1, 1), [0, -0.072, -0.013]));
    doors.push(doorPanel(p, M, root, s, glassEdges));
    for (const f of [true, false])
      wheels.push(
        wheel(root, { ...M, paint: M.red }, s, f, {
          axle: 1.2345,
          track: f ? 1.585 : 1.59,
          rim: 0.2413,
          width: f ? 0.255 : 0.275,
          radius: f ? 0.33055 : 0.3238,
          disc: f ? 0.1867 : 0.1727,
          spokes,
        }),
      );
  }
  // Round over the corners. Fold the shoulder line into the tapered lower valance.
  for (const batch of [p, wp, bp])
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

  // Fit the finished splitter-to-diffuser envelope, keeping wheel stations fixed.
  for (const batch of [p, wp, bp])
    for (const b of batch.map.values())
      for (let i = 2; i < b.p.length; i += 3) {
        const z = b.p[i];
        b.p[i] -= 0.03728 * Math.sign(z) * max(0, abs(z) - 1.596);
      }
  p.bake();
  glass.bake();
  wp.bake();
  bp.bake();
  M.paint.name = 'Absolute Zero';
  // Moving pieces must undergo the same nose correction before pivoting.
  const lid = bonnet(root, M, (x, z) => {
    let [a, h, d] = deck(x, z);
    const k = clamp((-d - 1.645) / 0.37),
      t = clamp((x - 0.56) / 0.318);
    d += t * t * k * (0.038 + 0.069 * clamp((0.78 - h) / 0.49));
    return [a, h, d + 0.03728 * max(0, -d - 1.596)];
  });
  const update = (state = {}) => {
    lid.update(state.hood || 0);
    const { steer = 0, spin = 0 } = state;

    const rearSteer = 0;
    for (const w of wheels) {
      const contact = state.wheels?.[w.index];
      w.knuckle.rotation.y = -(w.front
        ? steer * (1 + ((contact?.x || 0) * steer) / 2.469)
        : rearSteer);
      w.spin.rotation.x = -(contact?.spin ?? spin * (w.front ? 1 : 1.02085));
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
