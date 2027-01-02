import { m2Bonnet } from './m2Bay.js';
// G87 6MT coupe. Metres, negative Z forward.
import { withBeams, updateLamps } from './bodyLamps.js';
import { Group } from 'three';
import { Panels, part, palette, wheel, smooth, mix, clamp } from './zr1.js';
const { sin, cos, PI, abs, exp } = Math;
const A = 1.373,
  F = -2.187,
  R = 2.352;
const at = (x, y, z) => [
  x,
  y,
  z + x * x * (0.24 * clamp((-z - 1.84) / 0.37) ** 2 - 0.21 * clamp((z - 1.95) / 0.41) ** 2),
];
function form(z, t) {
  const d = abs(abs(z) - A),
    w = 0.899 + 0.045 * exp(-((d / 0.53) ** 2)) - 0.05 * clamp((abs(z) - 1.92) / 0.32) ** 2;
  const h = 0.836 + 0.106 * clamp((z + 1.3) / 2.9) - 0.059 * clamp((-z - 1.55) / 0.66);
  const y = d < 0.38 ? 0.345 + Math.sqrt(0.38 ** 2 - d * d) : 0.156;
  const x = w - 0.102;
  const [u, v] = smooth(
    [
      [0, h + 0.024],
      [x * 0.48, h + 0.012],
      [x * 0.65, h + 0.018],
      [x * 0.695, h + 0.004],
      [x, h],
      [w - 0.014, h - 0.03],
      [w, h - 0.068],
      [w - 0.004, h - 0.101],
      [w - 0.019, h * 0.68 + y * 0.32],
      [w - 0.027, y + 0.077],
      [w - 0.008, y],
    ],
    t,
  );
  return at(u, v, z);
}
function spokes(p, m, pt, x, d, r) {
  for (let i = 0; i < 10; i++)
    for (const side of [-1, 1]) {
      const a = i * 0.2 * PI;
      p.solid(
        m.trim,
        [
          pt(x - 0.015, 0.055, a),
          pt(x - 0.015, 0.057, a + side * 0.13),
          pt(x - 0.004, r, a + side * 0.14),
          pt(x - 0.004, r, a + side * 0.066),
        ],
        [0.009, 0, 0],
        m.carbon,
      );
    }
}
export function createM2() {
  const root = new Group(),
    m = withBeams(palette()),
    p = new Panels(part(root, 'G87')),
    q = new Panels(part(root, 'Interior')),
    wheels = [],
    doors = [];
  const windshield = part(root, 'Windshield'),
    glass = new Panels(windshield),
    proxy = part(root, 'WheelProxy'),
    r = new Panels(proxy);
  const {
    paint: Y,
    glass: G,
    piano: B,
    gap: K,
    alloy: M,
    trim: T,
    front: L,
    tail: D,
    carbon: C,
  } = m;
  Y.name = 'Zandvoort';
  Y.color.set(0x81b3df);
  Y.emissive.set(0x071531);
  G.opacity = 0.64;
  const bonnet = m2Bonnet(root, m, form, F);
  const edge = (z) => form(z, 0.4);
  const roof = (z, t) => [0.633 * t, 1.402 - 0.042 * t * t - 0.042 * ((z - 0.28) / 0.73) ** 2, z];
  for (const s of [-1, 1]) {
    p.side = glass.side = s;
    bonnet.wing(p, s);
    const hinge = part(root, s < 0 ? 'Door_L' : 'Door_R', [0.85 * s, 0.6, -0.93]);
    const d = new Panels(hinge, s, [0.85, 0.6, -0.93]),
      amber = m.amber[s > 0 ? 1 : 0];
    doors.push(hinge);
    for (const f of [true, false])
      wheels.push(
        wheel(root, m, s, f, {
          axle: A,
          radius: f ? 0.33755 : 0.3395,
          width: f ? 0.275 : 0.285,
          rim: f ? 0.2413 : 0.254,
          track: f ? 1.617 : 1.605,
          disc: f ? 0.19 : 0.185,
          spokes,
        }),
      );
    const ends = [F, -A - 0.38, -A + 0.38, A - 0.38, A + 0.38, R];
    for (let j = 1; j < ends.length; j++) {
      const arch = j % 2 === 0,
        a = ends[j - 1],
        b = ends[j];
      const point = (t, u) =>
        form(arch ? (j === 2 ? -A : A) - 0.379999 * cos(u * PI) : a + (b - a) * u, t);
      for (const [lo, hi] of [[Math.max(a, 1.74), b]])
        if (lo < hi) p.patch(Y, 16, 17, (t, u) => form(lo + (hi - lo) * u, t * 0.4));
      if (j === 3) {
        for (const [panel, z1, z2] of [
          [p, a, -0.93],
          [d, -0.93, 0.6],
          [p, 0.6, b],
        ])
          panel.patch(Y, 20, 18, (t, u) => form(z1 + (z2 - z1) * u, 0.4 + t * 0.6));
      } else p.patch(Y, 20, arch ? 32 : 18, (t, u) => point(0.4 + t * 0.6, u));
      if (arch) {
        const inner = j === 2 ? 0.461 : 0.61;
        p.patch(K, 1, 34, (t, u) => {
          const [x, y, z] = point(1, u);
          return [x + (inner - x) * t, y, z];
        });
        p.face(
          K,
          ...Array.from({ length: 29 }, (_, i) => {
            const [, y, z] = point(1, i / 28);
            return [inner, y, z];
          }),
        );
      }
    }
    p.patch(B, 10, 18, (t, u) => roof(-0.35 + 1.32 * u, t));
    for (const [a, b] of [
      [-0.35, -1.06],
      [0.97, 1.74],
    ]) {
      (a < 0 ? glass : p).patch(G, 16, 10, (t, u) => mix(roof(a, t), form(b, 0.4 * t), u));
      p.line(Y, 0.029, roof(a, 1), edge(b));
    }
    const corner = mix(edge(-1.06), roof(-0.35, 1), 0.13 / 0.71);
    p.face(B, edge(-1.06), corner, edge(-0.93));
    for (const [piece, poly] of [
      [d, [edge(-0.93), corner, roof(-0.35, 1), roof(0.28, 1), roof(0.56, 1), edge(0.6)]],
      [
        p,
        [
          edge(0.6),
          roof(0.56, 1),
          roof(0.97, 1),
          [0.727, 1.13, 1.266],
          [0.776, 1.006, 1.135],
          edge(0.82),
        ],
      ],
    ]) {
      const rim = poly.map((v) => mix(v, [0.793, 1.104, piece === d ? 0.03 : 0.95], 0.058));
      piece.seam(B, poly, rim, true);
      piece.face(G, ...rim);
      piece.line(B, 0.011, ...rim, rim[0]);
    }
    p.line(B, 0.025, roof(0.56, 1), edge(0.6));
    p.face(Y, roof(0.97, 1), [0.727, 1.13, 1.266], [0.776, 1.006, 1.135], edge(0.82), edge(1.74));
    p.line(Y, 0.019, roof(-0.35, 1), roof(0.28, 1), roof(0.97, 1));
    for (const z of [-0.93, 0.6]) {
      d.line(
        K,
        0.0021,
        ...Array.from({ length: 21 }, (_, i) => {
          const [x, y] = form(z, 0.4 + i * 0.03);
          return [x + 0.0017, y, z];
        }),
      );
      d.patch(T, 17, 1, (u, v) => mix(form(z, 0.4 + u * 0.6), [0.815, 0.839 - 0.58 * u, z], v));
    }
    p.box(B, 0.88, 0.166, 0, 0.086, 0.071, 1.97);
    d.box(Y, 0.884, 0.747, 0.392, 0.044, 0.038, 0.163);
    d.line(B, 0.028, [0.793, 0.909, -0.75], [0.953, 0.976, -0.66]);
    d.loft(
      B,
      [
        [
          [0.865, 0.962, -0.696],
          [0.985, 0.933, -0.708],
          [1.033, 0.976, -0.74],
        ],
        [
          [0.878, 1.024, -0.735],
          [0.994, 1.032, -0.764],
          [1.033, 0.982, -0.745],
        ],
        [
          [0.874, 1.016, -0.647],
          [0.985, 1.017, -0.638],
          [1.031, 0.982, -0.649],
        ],
      ],
      7,
      6,
    );
    d.line(amber, 0.004, [0.913, 0.98, -0.724], [1.014, 0.991, -0.763]);
    d.face(
      M,
      [0.885, 0.965, -0.643],
      [0.89, 1.008, -0.641],
      [0.98, 1.012, -0.635],
      [1.023, 0.982, -0.642],
      [0.971, 0.95, -0.641],
    );
    for (const z of [F, R]) {
      p.patch(Y, 18, 5, (t, u) => {
        let [x, y] = form(z, t * 0.6);
        return at(x, y * (1 - u) + 0.155 * u, z);
      });
      const panel = (mat, x1, x2, y1, y2, d = 0.005) =>
        p.patch(mat, 8, 1, (u, v) =>
          at(x1 + (x2 - x1) * u, y1 + (y2 - y1) * v, z + Math.sign(z) * d),
        );
      panel(B, 0, 0.835, 0.133, 0.183);
      if (z === F) {
        p.patch(B, 24, 12, (t, u) =>
          at(
            0.012 + 0.413 * t,
            0.524 + 0.218 * u,
            F - 0.009 + 0.038 * (2 * t - 1) ** 8 * (2 * u - 1) ** 8,
          ),
        );
        panel(K, 0.022, 0.409, 0.536, 0.726, 0.012);
        for (let i = 0; i < 5; i++)
          panel(T, 0.026, 0.406, 0.552 + i * 0.034, 0.563 + i * 0.034, 0.018);
        panel(K, 0.568, 0.806, 0.192, 0.467);
        panel(K, 0, 0.492, 0.175, 0.41);
        for (let i = 0; i < 6; i++) panel(T, 0.068 * i, 0.068 * i + 0.009, 0.18, 0.408, 0.009);
        p.patch(B, 22, 10, (t, u) =>
          at(
            0.465 + 0.365 * t + 0.048 * (1 - u) * (1 - t),
            0.541 + 0.025 * t + 0.161 * u,
            F - 0.01,
          ),
        );
        p.line(amber, 0.008, at(0.54, 0.689, F - 0.017), at(0.709, 0.69, F - 0.017));
        p.rod(m.low, at(0.675, 0.642, F - 0.022), at(0.675, 0.642, F - 0.024), 0.027, 16);
        p.rod(m.high, at(0.562, 0.642, F - 0.014), at(0.562, 0.642, F - 0.021), 0.018, 14);
        p.line(
          B,
          0.013,
          at(0.562, 0.468, F - 0.019),
          at(0.81, 0.468, F - 0.019),
          at(0.811, 0.194, F - 0.019),
        );
        p.line(B, 0.009, at(0.49, 0.409, F - 0.014), at(0.527, 0.19, F - 0.014));
        for (let j = 0; j < 5; j++)
          panel(C, 0.57, 0.803, 0.209 + j * 0.053, 0.215 + j * 0.053, 0.013);
        p.line(
          L,
          0.011,
          at(0.513, 0.624, F - 0.015),
          at(0.576, 0.579, F - 0.015),
          at(0.697, 0.579, F - 0.015),
          at(0.77, 0.665, F - 0.015),
        );
        p.rod(M, at(0.675, 0.642, F - 0.009), at(0.675, 0.642, F - 0.022), 0.039, 16);
      } else {
        panel(B, 0, 0.431, 0.145, 0.307);
        panel(K, 0.698, 0.749, 0.296, 0.551);
        p.patch(B, 18, 9, (t, u) =>
          at(
            0.392 + 0.438 * t + 0.033 * (1 - u) * (1 - t),
            0.65 + 0.032 * t + 0.169 * u,
            R + 0.008,
          ),
        );
        p.line(m.reverse, 0.007, at(0.455, 0.69, R + 0.017), at(0.535, 0.688, R + 0.017));
        p.line(amber, 0.008, at(0.474, 0.782, R + 0.017), at(0.616, 0.783, R + 0.017));
        p.line(m.stop, 0.006, at(0, 0.974, R + 0.017), at(0.128, 0.974, R + 0.017));
        panel(C, 0.699, 0.748, 0.31, 0.54, 0.012);
        panel(D, 0.711, 0.724, 0.321, 0.514, 0.017);
        panel(T, 0.022, 0.193, 0.145, 0.27, 0.015);
        p.line(
          B,
          0.013,
          at(0.397, 0.315, R + 0.015),
          at(0.602, 0.201, R + 0.015),
          at(0.78, 0.2, R + 0.015),
        );
        p.line(
          D,
          0.016,
          at(0.427, 0.749, R + 0.011),
          at(0.526, 0.708, R + 0.011),
          at(0.77, 0.715, R + 0.011),
          at(0.79, 0.776, R + 0.011),
          at(0.67, 0.789, R + 0.011),
        );
        panel(K, 0, 0.266, 0.422, 0.543);
        for (const x of [0.25, 0.369]) {
          p.rod(M, [x, 0.215, R - 0.105], [x, 0.215, R + 0.004], 0.052, 18);
          p.rod(K, [x, 0.215, R + 0.004], [x, 0.215, R + 0.006], 0.045, 18);
        }
        p.line(
          B,
          0.018,
          at(0, 0.981, R - 0.036),
          at(0.393, 0.973, R - 0.04),
          at(0.742, 0.94, R - 0.046),
        );
      }
    }
    p.face(T, [0, 0.846, 1.38], [0.879, 0.858, 1.38], [0.82, 0.907, 1.742], [0, 0.916, 1.742]);
    d.box(T, 0.819, 0.55, -0.165, 0.072, 0.59, 1.53);
    d.line(M, 0.006, [0.776, 0.734, -0.87], [0.776, 0.745, 0.4]);
    d.line(T, 0.052, [0.756, 0.534, -0.496], [0.756, 0.494, 0.393]);
    d.line(M, 0.011, [0.775, 0.701, -0.322], [0.775, 0.694, -0.159]);
    d.bake();
    p.box(T, 0.819, 0.58, 0.786, 0.072, 0.578, 0.37);
    p.box(T, 0.396, 0.34, 0.53, 0.452, 0.172, 0.49);
    p.box(K, 0.396, 0.67, 0.758, 0.473, 0.676, 0.146);
    p.box(T, 0.396, 1.048, 0.772, 0.268, 0.195, 0.126);
  }
  bonnet.finish();
  p.bake();
  q.box(T, 0, 0.635, -0.612, 1.575, 0.376, 0.431);
  q.box(B, -0.168, 0.858, -0.427, 0.872, 0.155, 0.025);
  q.box(K, -0.168, 0.858, -0.408, 0.856, 0.141, 0.015);
  for (const x of [-0.48, -0.281, 0.05, 0.186])
    for (let i = 0; i < 12; i++)
      r.box(i > 9 ? D : M, x, 0.82 + 0.007 * i, -0.396, 0.078 - 0.004 * i, 0.003, 0.004);
  for (const x of [-0.485, -0.278]) {
    const gauge = (a) => [x + 0.047 * cos(a), 0.86 + 0.051 * sin(a), -0.39];
    for (let j = 0; j < 16; j++)
      r.line(j < 6 ? D : L, 0.0018, gauge(PI * (j * 0.09 - 0.2)), gauge(PI * (j * 0.09 - 0.12)));
  }
  for (let k = 0; k < 4; k++)
    r.line(
      k === 3 ? D : L,
      0.0014,
      [-0.13, 0.835 + k * 0.016, -0.393],
      [-0.042, 0.835 + k * 0.016, -0.393],
    );
  q.box(T, 0, 0.366, 0.123, 0.269, 0.273, 1.014);
  q.box(B, 0, 0.507, 0.036, 0.233, 0.016, 0.415);
  r.rod(C, [0, 0.514, -0.042], [0, 0.644, -0.042], 0.016, 12, 0.043);
  r.rod(K, [0, 0.644, -0.042], [0, 0.661, -0.042], 0.043, 12, 0.034);
  q.rod(M, [0.063, 0.514, 0.131], [0.063, 0.535, 0.131], 0.037, 18);
  for (let i = 0; i < 4; i++) q.box(K, 0, 0.672 + i * 0.013, -0.391, 0.315, 0.009, 0.025);
  for (const y of [0.656, 0.73]) q.box(M, 0, y, -0.385, 0.323, 0.007, 0.013);
  const hub = [-0.373, 0.67, -0.135],
    pt = (a) => [
      -0.373 + 0.18 * sin(a),
      0.67 + Math.max(-0.16, 0.18 * cos(a)),
      -0.135 - 0.048 * cos(a),
    ];
  for (let i = 0; i < 48; i++)
    r.rod(i === 0 ? D : K, pt((i * PI) / 24), pt(((i + 1) * PI) / 24), 0.018, 8);
  for (const a of [PI / 2, PI, 1.5 * PI]) r.rod(C, hub, pt(a), 0.034, 6, 0.018);
  r.rod(T, hub, [-0.373, 0.67, -0.088], 0.076, 24);
  r.rod(M, [-0.373, 0.67, -0.088], [-0.373, 0.67, -0.086], 0.021, 24);
  for (const a of [-1, 1]) {
    r.line(M, 0.007, [hub[0] + 0.065 * a, 0.651, -0.108], [hub[0] + 0.148 * a, 0.651, -0.125]);
    r.box(D, hub[0] + 0.102 * a, 0.7, -0.123, 0.032, 0.019, 0.016);
    r.line(M, 0.006, [hub[0] + 0.018 * a, 0.61, -0.115], [hub[0] + 0.011 * a, 0.527, -0.072]);
  }
  q.box(K, 0, 0.195, 0, 1.635, 0.077, 1.95);
  q.bake();
  r.bake();
  glass.bake();
  function update(s = {}) {
    for (const w of wheels) {
      const contact = s.wheels?.[w.index],
        steer = s.steer || 0;
      w.spin.rotation.x = -(contact?.spin ?? s.spin ?? 0);
      if (w.front) w.knuckle.rotation.y = -steer * (1 + ((contact?.x || 0) * steer) / (2 * A));
    }
    doors[0].rotation.y = -1.04 * clamp(s.doorL || 0);
    doors[1].rotation.y = 1.04 * clamp(s.doorR || 0);
    proxy.visible = !s.cockpit && !s.detailedCabin;
    windshield.visible = !s.cockpit;
    bonnet.update(s.hood);
    updateLamps(m, s);
  }
  update();
  return {
    root,
    hood: bonnet.hood,
    engine: bonnet.engine,
    paint: Y,
    wheels,
    doors,
    windshield,
    update,
  };
}
