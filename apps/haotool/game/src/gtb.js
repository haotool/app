import { withBeams, updateLamps } from './bodyLamps.js';
// 296 GTB. Metres, rearward +z. Sampled sections follow the fender
// and the waist independently, with a shared edge at hood and buttresses.
import * as THREE from 'three';
import { Panels, part, mix, xyz, smooth, color, palette, wheel, clamp, points } from './zr1.js';
const { abs, min, max, sin, cos, PI } = Math;
const profile = [
  [-2.425, 0.423, 0.485, 0.814],
  [-2.34, 0.479, 0.534, 0.867],
  [-2.18, 0.536, 0.61, 0.918],
  [-1.94, 0.604, 0.71, 0.947],
  [-1.72, 0.66, 0.762, 0.956],
  [-1.3, 0.719, 0.809, 0.966],
  [-0.99, 0.76, 0.788, 0.945],
  [-0.85, 0.762, 0.777, 0.925],
  [-0.35, 0.766, 0.759, 0.901],
  [0.05, 0.78, 0.78, 0.909],
  [0.34, 0.804, 0.833, 0.933],
  [0.57, 0.833, 0.876, 0.948],
  [0.905, 0.87, 0.925, 0.963],
  [1.3, 0.872, 0.946, 0.975],
  [1.68, 0.842, 0.906, 0.966],
  [1.98, 0.859, 0.864, 0.925],
  [2.052, 0.861, 0.831, 0.885],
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
const arc = (z) => Math.sqrt(max(0, (z > 0 ? 0.387 : 0.367) ** 2 - (abs(z) - 1.3) ** 2));
const bend = (x, z) =>
  z + x * x * (0.298 * clamp((-z - 1.69) / 0.735) - 0.202 * clamp((z - 1.74) / 0.312));

function rail(z, t) {
  const [, h, c, w] = row(z),
    r = arc(z),
    base = (z > 0 ? 0.36075 : 0.33975) + r;
  const outer = min(0.979, w + (0.0048 * r) / 0.386);
  const f = clamp((-z - 0.99) / 0.4);
  const [x, y] = smooth(
    [
      [outer, base],
      [w - 0.004, base + 0.39 * (c - base)],
      [w - 0.021, c - min(0.061, (c - base) * 0.28)],
      [w - 0.072, c - 0.011],
      [0.75, h + (c - h) * 0.934 * f],
    ],
    t,
  );
  // Undercut the shoulder at the rear of the door; the highlight turns upward into the scoop.
  const depth = sin(PI * clamp((z + 0.92) / 1.84)) ** 2;
  const groove = 0.44 + 0.11 * clamp((z + 0.85) / 1.42);
  const recess =
    depth *
    (0.037 * sin(PI * t * 1.82) +
      0.011 * Math.exp(-(((t - groove) * 8) ** 2)) -
      0.008 * sin(PI * t * 3));
  return [x - recess * cos((t * PI) / 2) ** 0.3, y, bend(x, z)];
}
function side(p, M, z0, z1, n = 12) {
  const [start, end] = [z0, z1];
  const z = (u) => start + (end - start) * u;
  p.patch(M.paint, n, 16, (u, v) => rail(z(u), v));
  p.patch(M.paint, n, 6, (u, v) => {
    const [x, y] = rail(z(u), 0),
      X = x - 0.044 * v * v;
    return [X, y * (1 - v) + 0.164 * v, bend(X, z(u))];
  });
  p.patch(M.trim, n, 1, (u, v) => {
    const x = row(z(u))[3] - 0.035 - v * 0.022;
    return [x, 0.166 - 0.043 * v, bend(x, z(u))];
  });
}
function fender(p, M, s) {
  const z = (u) => s * 1.3 - (s > 0 ? 0.387 : 0.367) * cos(u * PI);
  p.patch(M.paint, 36, 12, (u, v) => rail(z(u), v));
  p.patch(M.paint, 36, 1, (u, v) => xyz(rail(z(u), 0), [-0.019 * v, -0.004 * v, 0]));
  p.patch(M.gap, 36, 1, (u, v) => xyz(rail(z(u), 0), [-0.019 - 0.339 * v, 0, 0]));
  for (const i of [0, 1]) {
    const [x, y, d] = rail(z(i), 0);
    p.face(M.gap, [x, y, d], [x - 0.329, y, d], [x - 0.329, 0.133, d], [x - 0.044, 0.133, d]);
  }
}
function deck(x, z) {
  const [, h, c] = row(z),
    a = x / 0.75;
  return [
    x,
    h + 0.008 * (1 - a * a) + (c - h) * 0.934 * clamp((-z - 0.99) / 0.4) * a ** 4,
    bend(x, z),
  ];
}

function spokes(p, M, pt, lip, dx, rim) {
  for (let j = 0; j < 5; j++) {
    const at = (r, b, x = 0) => pt(lip - x, r, (j * 2 * PI) / 5 + b);
    for (const h of [1, -1]) {
      const edge = [
        at(0.046, 0, 0.025),
        at(0.057, h * 0.346, 0.018),
        at(0.155, h * 0.112, 0.004),
        at(rim, h * 0.214),
        at(rim, h * 0.082),
        at(0.141, 0, 0.004),
      ];
      p.solid(M.alloy, edge, [-0.024, 0, 0], M.piano);
      p.line(M.silver, 0.003, ...edge.slice(1, 4));
    }
    p.rod(M.piano, at(0.044, 0.628, 0.021), at(0.044, 0.628, 0.008), 0.013, 10);
    p.rod(M.alloy, at(0.044, 0.628, 0.014), at(0.044, 0.628, 0.006), 0.009, 6);
  }
  p.rod(M.carbon, [dx, 0, 0], [lip - 0.017, 0, 0], 0.064, 24);
  p.rod(M.yellow, [lip - 0.016, 0, 0], [lip - 0.008, 0, 0], 0.029, 20);
  p.rod(M.piano, [lip - 0.008, 0, 0], [lip - 0.007, 0, 0], 0.013, 5);
}
function greenhouse(p, M, g) {
  const { paint: Y, piano: B, gap: K } = M;
  const roof = (u, z) => [
    0.605 * u,
    1.187 - 0.017 * u * u - 0.012 * u ** 6 - 0.112 * (z - 0.126) ** 2,
    z + 0.224 * (z - 0.126) * (1 - u * u),
  ];
  for (const [a, b] of [
    [-2.425, -0.99],
    [1.905, 2.052],
  ])
    p.patch(Y, 20, 30, (u, v) => deck(0.75 * u, a + (b - a) * v));
  p.patch(Y, 20, 16, (u, v) => roof(u, -0.15 + 0.69 * v));
  const pane = (u, v) => {
    const [x, y, z] = mix(deck(0.75 * u, -0.99), roof(u, -0.15), v);
    return [
      x,
      y + (0.106 + 0.055 * (1 - u * u)) * v * (1 - v),
      z - 0.343 * v * (1 - v) * (1 - u * u),
    ];
  };
  g.side = p.side;
  g.patch(M.glass, 16, 12, (u, v) => pane(0.934 * u, 0.051 + 0.91 * v));
  p.patch(B, 3, 12, (u, v) => pane(0.934 + 0.066 * u, v));
  for (const a of [0, 0.96]) p.patch(B, 14, 1, (u, v) => pane(0.934 * u, a + 0.052 * v));
  p.patch(B, 5, 11, (u, v) => mix(pane(1, v), mix([0.812, 0.762, -0.85], roof(1, -0.15), v), u));
  p.face(Y, rail(-0.99, 1), rail(-0.85, 1), [0.812, 0.762, -0.85], rail(-0.85, 0.76));
  p.line(B, 0.009, ...points(8, (u) => roof(1, -0.15 + 0.69 * u)));
  p.line(K, 0.003, ...points(20, (u) => deck(0.406 + 0.213 * u, -2.285 + 1.293 * u)));
  p.line(K, 0.003, ...points(12, (u) => deck(0.406 * u, -2.285)));
  p.line(B, 0.008, ...points(12, (u) => pane(u, 0)));
  p.patch(B, 16, 4, (u, v) =>
    mix(roof(u, 0.54), [0.592 * u, 0.825, 0.663 + 0.053 * (1 - u * u)], v),
  );
  p.patch(M.glass, 14, 4, (u, v) =>
    mix(
      [0.529 * u, 1.098, 0.568 + 0.071 * (1 - u * u)],
      [0.534 * u, 0.861, 0.66 + 0.048 * (1 - u * u)],
      v,
    ),
  );
  // Horizontal glass V6 cover with a recessed bank and parallel intake plenums.
  const bed = (u, v) => [0.75 * u, 0.829 + 0.029 * v + 0.028 * sin(PI * v), 0.66 + 1.245 * v];
  p.patch(B, 12, 10, bed);
  p.patch(M.tint, 10, 8, (u, v) => xyz(bed(u * 0.641, 0.09 + 0.762 * v), [0, 0.005, 0]));
  p.solid(
    Y,
    [
      [0.084, 0.878, 0.831],
      [0.311, 0.864, 0.926],
      [0.303, 0.885, 1.488],
      [0.085, 0.901, 1.552],
    ],
    [0, 0.025, 0],
  );
  for (let i = 0; i < 3; i++) {
    p.box(M.carbon, 0.209, 0.927, 1.029 + i * 0.147, 0.193, 0.011, 0.034);
    p.line(M.silver, 0.005, [0.119, 0.933, 1.021 + i * 0.147], [0.302, 0.933, 1.021 + i * 0.147]);
  }
  p.patch(M.glass, 15, 14, (u, v) =>
    xyz(bed(0.667 * u, 0.064 + 0.82 * v), [0, 0.057 * sin(v * PI) ** 0.48 + 0.018, 0]),
  );
  p.line(B, 0.018, ...points(12, (u) => bed(0.67, u)));
  for (let i = 0; i < 8; i++)
    p.line(M.trim, 0.012, bed(0.689, 0.153 + i * 0.075), bed(0.867, 0.17 + i * 0.075));
  const bridge = (u, v) => mix(roof(0.868 + 0.132 * u, 0.54), bed(0.674 + 0.326 * u, 1), v);
  p.patch(Y, 6, 16, bridge);
  p.patch(B, 9, 16, (u, v) => mix(bridge(0, v), bed(0.674, v), u));
  p.patch(Y, 9, 24, (u, v) => mix(bridge(1, v), rail(0.57 + 1.335 * v, 0.765), u));
  p.patch(B, 6, 12, (u, v) => mix(bed(1, v), rail(0.66 + 1.245 * v, 1), u));
  p.face(B, roof(1, 0.54), [0.812, 0.833, 0.57], rail(0.57, 1), rail(0.57, 0.765));
}
function doorPanel(p, M, root, s) {
  const { paint: Y, piano: B, gap: K } = M;
  // Sweep the leading edge away from the fixed fender as the door opens.
  const A = [0.933, 0.58, -0.85],
    door = part(root, s < 0 ? 'Door_L' : 'Door_R', [s * A[0], A[1], A[2]]),
    d = new Panels(door, s, A);
  side(d, M, -0.85, 0.57, 26);
  for (const z of [-0.85, 0.57]) {
    const r = rail(z, 0);
    d.line(K, 0.003, [r[0] - 0.044, 0.164, z], r, ...points(12, (u) => rail(z, u)));
    d.patch(B, 12, 1, (u, v) => xyz(rail(z, u), [-0.114 * v, 0, 0]));
    d.box(B, r[0] - 0.071, 0.25, z, 0.094, 0.17, 0.016);
  }
  const lower = (u) => [0.812, 0.762 + 0.071 * u ** 2, -0.85 + 1.42 * u];
  const upper = (u) => [0.606, 1.153 - 0.112 * (-0.276 + 0.69 * u) ** 2, -0.15 + 0.69 * u];
  d.patch(M.glass, 18, 10, (u, v) => mix(lower(u), upper(u), v));
  d.patch(B, 4, 20, (u, v) => mix(lower(v), rail(-0.85 + 1.42 * v, 1), u));
  d.line(B, 0.014, ...points(14, lower), ...points(14, (u) => upper(1 - u)), lower(0));
  d.line(B, 0.019, [0.86, 0.726, -0.624], [1.01, 0.864, -0.546]);
  const mir = (u, v) => [
    1.0505 + 0.098 * cos(PI * u * 2) * v,
    0.898 + 0.049 * sin(2 * PI * u) * v,
    -0.655 + 0.134 * v * v,
  ];
  d.patch(Y, 24, 9, mir);
  d.patch(M.mirror, 20, 4, (u, v) => mix([1.0505, 0.898, -0.522], mir(u, 1), v));
  d.line(B, 0.009, ...points(20, (u) => mir(u, 1)));
  d.line(B, 0.009, [0.924, 0.713, 0.21], [0.936, 0.72, 0.331]);
  const lip = [
    [0.945, 0.682, 0.485],
    [0.956, 0.793, 0.365],
    [0.962, 0.844, 0.601],
    [0.97, 0.857, 0.806],
    [0.975, 0.804, 0.825],
    [0.968, 0.672, 0.668],
  ];
  // Split the sculpted intake lip at the door shut line.
  const cut = (a, b) => mix(a, b, (0.57 - a[2]) / (b[2] - a[2]));
  const hi = cut(lip[1], lip[2]),
    lo = cut(lip[0], lip[5]);
  for (const [part, pts] of [
    [p, [hi, ...lip.slice(2), lo]],
    [d, [lo, lip[0], lip[1], hi]],
  ]) {
    part.solid(K, pts, [-0.027, 0, 0]);
    part.line(B, 0.006, ...pts);
    part.line(Y, 0.008, ...pts.slice(1, 4));
  }
  d.line(Y, 0.009, hi, lip[1], [0.952, 0.79, 0.285], [0.939, 0.775, 0.171], [0.924, 0.765, 0.025]);
  p.line(Y, 0.009, hi, lip[2], lip[3], lip[4]);
  for (let i = 0; i < 4; i++)
    p.line(M.trim, 0.003, [0.966, 0.742 + i * 0.022, 0.57], [0.976, 0.742 + i * 0.022, 0.687]);
  p.solid(
    M.trim,
    [
      [0.8, 0.137, -0.936],
      [0.908, 0.137, -0.936],
      [0.942, 0.137, 0.907],
      [0.811, 0.137, 0.907],
    ],
    [0, 0.039, 0],
  );
  // Keep the trailing glass and the scoop rim within the door cut.
  for (const batch of d.map.values())
    for (let i = 0; i < batch.p.length; i += 3) {
      const t = clamp((batch.p[i + 2] + A[2] - 0.45) / 0.12);
      batch.p[i + 2] -= 0.013 * t;
    }
  d.bake();
  return door;
}
function fascia(p, M, side, front) {
  const { paint: Y, piano: B, gap: K, trim: T } = M;
  const z = front ? -2.425 : 2.052,
    dir = front ? -1 : 1;
  const edge = (u) => (u < 0.78 ? deck((0.75 * u) / 0.78, z) : rail(z, 1 - (u - 0.78) / 0.22));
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
      p.patch(m, 6, 6, (u, v) => at(...mix(mix(A, C, u), D, v), d));
    }
  };
  p.patch(Y, 48, 6, (u, v) => {
    const [x, y] = edge(u),
      xx = x - 0.044 * v * v * clamp((u - 0.78) / 0.22);
    return at(xx, y * (1 - v) + 0.164 * v, 0.014 * sin(v * PI) * (1 - u));
  });
  if (front) {
    const hole = [
      [0, 0.292],
      [0.267, 0.302],
      [0.355, 0.375],
      [0.748, 0.383],
      [0.792, 0.319],
      [0.764, 0.221],
      [0.611, 0.203],
      [0.238, 0.211],
      [0, 0.222],
    ];
    panel(K, 0.022, hole);
    band(B, 0.026, 0.009, hole);
    for (let i = 0; i < 21; i++) {
      const x = 0.337 + i * 0.019;
      p.line(T, 0.002, at(x, 0.224, 0.026), at(x + 0.046, 0.362, 0.026));
      p.line(T, 0.002, at(x, 0.362, 0.026), at(x + 0.046, 0.224, 0.026));
    }
    panel(B, 0.023, [
      [0, 0.207],
      [0.251, 0.201],
      [0.19, 0.145],
      [0, 0.144],
    ]);
    band(Y, 0.023, 0.013, [
      [0.264, 0.301],
      [0.337, 0.351],
      [0.43, 0.364],
    ]);
    band(M.trim, 0.022, 0.018, [
      [0, 0.122],
      [0.264, 0.122],
      [0.695, 0.126],
      [0.811, 0.147],
    ]);
    p.solid(
      M.trim,
      [
        [0, 0.13, -2.45],
        [0.81, 0.13, -2.24],
        [0.94, 0.13, -1.92],
        [0, 0.13, -1.825],
      ],
      [0, -0.024, 0],
    );
    const lens = [
      [0.522, 0.527, -2.231],
      [0.696, 0.558, -2.163],
      [0.855, 0.608, -2.046],
      [0.858, 0.671, -1.909],
      [0.704, 0.638, -2.032],
      [0.532, 0.583, -2.132],
    ];
    p.solid(M.tint, lens, [0, -0.041, 0.078]);
    p.line(B, 0.008, ...lens, lens[0]);
    p.line(M.front, 0.009, lens[5], lens[4], lens[3]);
    // The outer lens edge is seen nearly end-on. Run the lamp across the inset.
    p.line(
      M.amber[side > 0 ? 1 : 0],
      0.009,
      xyz(lens[0], [0.012, 0.009, -0.016]),
      xyz(lens[1], [-0.009, 0.009, -0.016]),
    );
    p.line(M.trim, 0.011, lens[1], lens[4]);
    for (const u of [0.19, 0.56, 0.77]) {
      const a = xyz(
        mix(mix(lens[1], lens[2], u), mix(lens[4], lens[3], u), 0.42),
        [0, 0.003, -0.014],
      );
      const f = [0, 0.009, -0.015];
      p.rod(M.silver, a, xyz(a, f), 0.024, 10);
      p.rod(u > 0.2 ? M.low : M.high, xyz(a, f), xyz(a, [0, 0.011, -0.018]), 0.021, 10);
    }
  } else {
    const strip = [
      [0, 0.84],
      [0.652, 0.844],
      [0.87, 0.816],
      [0.86, 0.732],
      [0.556, 0.719],
      [0.469, 0.776],
      [0, 0.78],
    ];
    panel(B, 0.021, strip);
    for (const j of [0, 1]) {
      const x = 0.536 + j * 0.165,
        y = 0.785 - j * 0.006;
      const lamp = [
        [x, y + 0.015],
        [x + 0.136, y + 0.014],
        [x + 0.127, y - 0.019],
        [x + 0.026, y - 0.023],
        [x, y + 0.015],
      ];
      band(M.tail, 0.032, 0.007, lamp);
      band(M.stop, 0.034, 0.009, [
        [x + 0.026, y],
        [x + 0.113, y],
      ]);
      band(j ? M.amber[side > 0 ? 1 : 0] : M.reverse, 0.036, 0.006, [
        [x + 0.034, y - 0.037],
        [x + 0.117, y - 0.037],
      ]);
    }
    const aperture = [
      [0, 0.635],
      [0.19, 0.622],
      [0.472, 0.586],
      [0.844, 0.616],
      [0.793, 0.517],
      [0.407, 0.462],
      [0, 0.484],
    ];
    panel(K, 0.028, aperture);
    band(B, 0.032, 0.011, aperture);
    for (let i = 0; i < 22; i++) {
      const x = 0.205 + i * 0.025;
      p.line(T, 0.002, at(x, 0.505, 0.034), at(x + 0.041, 0.569, 0.034));
      p.line(T, 0.002, at(x, 0.569, 0.034), at(x + 0.041, 0.505, 0.034));
    }
    const pipe = [
      [0, 0.634],
      [0.146, 0.634],
      [0.16, 0.62],
      [0.114, 0.511],
      [0.098, 0.502],
      [0, 0.502],
    ];
    panel(M.alloy, 0.049, pipe);
    panel(
      K,
      0.055,
      pipe.map(([x, y]) => [x * 0.89, 0.568 + (y - 0.568) * 0.794]),
    );
    band(M.silver, 0.057, 0.005, pipe);
    panel(B, 0.029, [
      [0, 0.401],
      [0.243, 0.391],
      [0.41, 0.453],
      [0.816, 0.463],
      [0.866, 0.351],
      [0.758, 0.14],
      [0, 0.14],
    ]);
    panel(K, 0.043, [
      [0, 0.249],
      [0.361, 0.249],
      [0.447, 0.396],
      [0.774, 0.408],
      [0.801, 0.304],
      [0.74, 0.136],
      [0, 0.132],
    ]);
    band(M.tail, 0.05, 0.005, [
      [0.459, 0.355],
      [0.739, 0.359],
    ]);
    band(M.trim, 0.051, 0.012, [
      [0.364, 0.138],
      [0.439, 0.292],
      [0.745, 0.302],
      [0.782, 0.229],
    ]);
    for (const x of [0.337, 0.472, 0.604, 0.718]) {
      const zz = bend(x, z);
      p.solid(
        B,
        [
          [x, 0.091, zz + 0.067],
          [x, 0.284, zz + 0.05],
          [x, 0.131, zz - (x > 0.7 ? 0.287 : 0.331)],
        ],
        [-0.017, 0, 0],
      );
    }
    band(M.stop, 0.027, 0.007, [
      [0, 0.815],
      [0.276, 0.815],
    ]);
    band(M.trim, 0.023, 0.003, [
      [0, 0.841],
      [0.4, 0.841],
      [0.649, 0.845],
      [0.83, 0.826],
    ]);
  }
}
export function createGTB() {
  const root = new THREE.Group();
  root.name = 'Ferrari 296 GTB';
  const M = withBeams(palette()),
    shell = part(root, 'Body'),
    p = new Panels(shell),
    wheels = [],
    doors = [];
  M.paint.name = 'Rosso';
  M.paint.color.setHex(0xe60910);
  M.paint.emissive.setHex(0x720305);
  M.silver = color('Machined alloy', 0xd5d8df, 0.68, 0.19);
  M.yellow = color('Enamel', 0xffcc10, 0.19, 0.32);
  const windshield = part(root, 'Windshield'),
    glass = new Panels(windshield);
  const wing = part(root, 'Rear spoiler'),
    wp = new Panels(wing),
    badges = part(root, 'Badges'),
    bp = new Panels(badges);
  bp.solid(
    M.yellow,
    [
      [-0.019, 0.493, -2.338],
      [0.019, 0.493, -2.338],
      [0.019, 0.461, -2.399],
      [-0.019, 0.461, -2.399],
    ],
    [0, -0.005, 0],
  );
  bp.line(
    M.silver,
    0.005,
    [-0.036, 0.675, 2.084],
    [-0.011, 0.68, 2.084],
    [0.009, 0.719, 2.084],
    [0.027, 0.738, 2.084],
    [0.041, 0.727, 2.084],
  );
  bp.line(M.silver, 0.004, [0, 0.707, 2.084], [0.032, 0.701, 2.084], [0.036, 0.689, 2.084]);
  bp.line(M.silver, 0.004, [-0.006, 0.692, 2.084], [-0.026, 0.706, 2.084], [-0.038, 0.718, 2.084]);
  bp.solid(
    M.silver,
    [
      [-0.02, 0.692, 2.085],
      [-0.007, 0.699, 2.085],
      [0.003, 0.722, 2.085],
      [0.019, 0.734, 2.085],
      [0.018, 0.717, 2.085],
      [0.008, 0.698, 2.085],
      [-0.009, 0.681, 2.085],
    ],
    [0, 0, 0.004],
  );
  bp.line(M.silver, 0.003, [0.011, 0.715, 2.084], [0.028, 0.716, 2.084], [0.033, 0.707, 2.084]);
  bp.line(M.silver, 0.003, [-0.008, 0.688, 2.084], [0.007, 0.669, 2.084], [0.004, 0.661, 2.084]);
  const chars = [
    '004042020444',
    '4440000242',
    '400004444202',
    '',
    '400004444222',
    '0040 2024',
    '0004444000 0242',
  ];
  chars.forEach((c, i) => {
    for (const stroke of c.split(' ')) {
      const pts = [];
      for (let j = 0; j < stroke.length; j += 2)
        pts.push([
          -0.179 + i * 0.053 + Number(stroke[j]) * 0.009,
          0.355 - 0.017 * Number(stroke[j + 1]),
          2.106,
        ]);
      bp.line(M.silver, 0.004, ...pts);
    }
  });
  bp.bake();
  // Preserve the flat floor between the axles without filling the wheel wells.
  p.box(M.gap, 0, 0.154, -0.144, 1, 0.044, 4.121);
  for (const s of [-1, 1]) p.box(M.gap, s * 0.64, 0.154, 0, 0.28, 0.044, 1.75);
  p.box(M.gap, 0, 0.311, -1.604, 1.012, 0.251, 1.142);
  p.box(M.gap, 0, 0.423, 1.288, 1.202, 0.51, 1.303);
  p.box(M.trim, 0, 0.321, 2.089, 0.446, 0.129, 0.018);
  p.box(M.gap, 0, 0.321, 2.099, 0.423, 0.114, 0.006);
  for (const s of [-1, 1]) {
    wp.side = p.side = s;
    for (const [a, b] of [
      [-2.425, -1.667],
      [-0.933, -0.85],
      [0.57, 0.913],
      [1.687, 2.052],
    ])
      side(p, M, a, b);
    fender(p, M, 1);
    fender(p, M, -1);
    greenhouse(p, M, glass);
    fascia(p, M, s, true);
    fascia(p, M, s, false);
    wp.patch(M.trim, 16, 4, (u, v) => [
      0.544 * u,
      0.86 + 0.014 * v - 0.009 * u * u + 0.003 * u * u * (1 - v),
      1.928 + 0.152 * v - 0.055 * u * u,
    ]);
    wp.patch(M.trim, 16, 3, (u, v) => [
      0.535 * u,
      0.873 - 0.009 * u * u - 0.118 * v,
      2.063 - 0.055 * u * u,
    ]);
    wp.patch(M.paint, 16, 3, (u, v) => [
      0.544 * u,
      0.874 - 0.009 * u * u - 0.033 * v,
      2.08 - 0.055 * u * u,
    ]);
    doors.push(doorPanel(p, M, root, s));
    for (const f of [true, false])
      wheels.push(
        wheel(root, M, s, f, {
          axle: 1.3,
          track: f ? 1.665 : 1.632,
          rim: 0.254,
          width: f ? 0.245 : 0.305,
          radius: f ? 0.33975 : 0.36075,
          disc: f ? 0.199 : 0.18,
          spokes,
        }),
      );
  }
  // Rounded lower bumper returns and the scallop below the shoulder.
  for (const batch of [p, wp])
    for (const b of batch.map.values())
      for (let i = 0; i < b.p.length; i += 3) {
        const x = abs(b.p[i]),
          y = b.p[i + 1],
          z = b.p[i + 2];
        const t = clamp((x - 0.545) / 0.316);
        b.p[i + 2] -=
          Math.sign(z) *
          t *
          t *
          clamp((abs(z) - 1.711) / 0.25) *
          (0.017 + 0.082 * clamp((0.66 - y) / 0.52));
      }
  p.bake();
  glass.bake();
  wp.bake();
  const update = (state = {}) => {
    const { steer = 0, spin = 0 } = state;

    const rearSteer = 0;
    for (const w of wheels) {
      const contact = state.wheels?.[w.index];
      w.knuckle.rotation.y = -(w.front
        ? steer * (1 + ((contact?.x || 0) * steer) / 2.6)
        : rearSteer);
      w.spin.rotation.x = -(contact?.spin ?? spin * (w.front ? 1 : 0.9418));
    }
    for (let i = 0; i < 2; i++) {
      const d = clamp(i ? state.doorR || 0 : state.doorL || 0);
      doors[i].rotation.y = (i ? 1 : -1) * d * 1.1;
    }

    updateLamps(M, state);
    wing.position.y = 0.011 + clamp(state.wing || 0) * 0.063;
    windshield.visible = !state.cockpit;
    badges.visible = state.badges !== false;
  };
  update();
  return { root, update, windshield, doors, wheels, wing, badges, paint: M.paint };
}
