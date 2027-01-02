// MY26 V6 SE. Playable, hinged body, metres, -Z forward.
import { Group } from 'three';
import { Panels, part, mix, smooth, palette, wheel, clamp } from './zr1.js';
import { withBeams, updateLamps } from './bodyLamps.js';
const { PI, cos, sin, abs, exp, sqrt } = Math;
const A = 1.285,
  F = -2.24,
  R = 2.11227;
const bump = (z, c, w) => exp(-(((z - c) / w) ** 2));
const row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const at = (x, y, z) => [
  x,
  y,
  z + x * x * (0.29 * clamp((-z - 1.8) / 0.46) ** 2 - 0.167 * clamp((z - 1.77) / 0.382) ** 2),
];
function skin(z, t) {
  const d = abs(abs(z) - A),
    front = bump(z, -A, 0.53),
    rear = bump(z, A, 0.65);
  const w = 0.87 + 0.074 * front + 0.0774 * rear - 0.044 * clamp((-z - 1.76) / 0.5) ** 2;
  const h =
    0.737 +
    0.133 * clamp((z + 0.74) / 2.8) -
    0.303 * clamp((-z - 1) / 1.26) ** 2 +
    0.027 * bump(z, 2.16, 0.16);
  const crest = h + 0.08 * front + 0.106 * rear + 0.028;
  const edge =
    d < 0.382 ? 0.341 + sqrt(0.382 ** 2 - d * d) : 0.165 + 0.103 * clamp((z - 1.675) / 0.42);
  // Rise of the outboard rear valance and tuck of both bumper corners.
  const tuck = 0.093 * clamp((z - 1.675) / 0.427) ** 2 + 0.035 * clamp((-z - 1.7) / 0.54) ** 2;
  const v = crest - edge;
  const side = bump(z, 0.16, 0.69);
  const [x, y] = smooth(
    [
      [0, h],
      [0.255, h - 0.001],
      [0.433, h - 0.015 * front],
      [0.58, h + 0.014],
      [w - 0.152, crest],
      [w - 0.065, crest - 0.013 * v],
      [w - 0.01, crest - 0.106 * v],
      [w, crest - 0.23 * v],
      [w - 0.006 - 0.065 * side, crest - 0.38 * v],
      [w - 0.015 - 0.088 * side, crest - 0.64 * v],
      [w - 0.011 - 0.041 * side, edge + 0.18 * v],
      [w - 0.004, edge + 0.14 * v],
      [w - 0.007, edge],
    ],
    t / 12,
  );
  return at(x - tuck * clamp((t - 5) / 7), y, z);
}
function prism(p, m, pt, x, d, r) {
  for (let i = 0; i < 5; i++) {
    const a = i * 0.4 * PI,
      f = (u, v, h = 0) => pt(x - h, u, v + a);
    for (const s of [-1, 1]) {
      const rim = [
        f(0.055, s * 0.22, 0.035),
        f(0.06, s * 0.03, 0.032),
        f(0.166, s * 0.034, 0.008),
        f(r, s * 0.306),
        f(r, s * 0.408),
        f(0.15, s * 0.165, 0.004),
      ];
      p.solid(m.carbon, rim, [-0.014, 0, 0], m.piano);
      p.line(m.alloy, 0.002, rim[0], rim[5], rim[4]);
    }
    p.rod(m.alloy, f(0.04, 0.58, 0.04), f(0.04, 0.58, 0.024), 0.009, 6);
  }
  p.rod(m.trim, [d, 0, 0], [x - 0.024, 0, 0], 0.061, 24);
  p.rod(m.piano, [x - 0.024, 0, 0], [x - 0.016, 0, 0], 0.031, 24);
}
export function createEmira() {
  const root = new Group(),
    p = new Panels(part(root, 'Type 131')),
    m = withBeams(palette()),
    wheels = [];
  const windshield = part(root, 'Windshield'),
    frontGlass = new Panels(windshield),
    proxy = part(root, 'WheelProxy'),
    q = new Panels(proxy),
    doors = [];
  const { paint: Y, gap: K, piano: B, glass: G, trim: T, alloy: M, front: L, tail: D } = m;
  Y.color.setHex(0x71c945);
  Y.emissive.setHex(0x163902);
  G.opacity = 0.765;
  const roof = (z, t) => [0.585 * t, 1.226 - 0.046 * t * t - 0.099 * (z - 0.251) ** 2, z];
  const edge = (z) => skin(z, 4);
  for (const s of [-1, 1]) {
    p.side = s;
    frontGlass.side = q.side = s;
    const hinge = part(root, s < 0 ? 'Door_L' : 'Door_R', [0.809 * s, 0.66, -0.835]);
    const d = new Panels(hinge, s, [0.809, 0.66, -0.835]),
      amber = m.amber[s < 0 ? 0 : 1];
    doors.push(hinge);
    const caliper = m.paint.clone();
    caliper.color.setHex(0xf4bc17);
    for (const front of [true, false])
      wheels.push(
        wheel(root, { ...m, paint: caliper }, s, front, {
          axle: A,
          radius: front ? 0.33975 : 0.3425,
          width: front ? 0.245 : 0.295,
          rim: 0.254,
          track: front ? 1.626 : 1.608,
          disc: front ? 0.185 : 0.175,
          spokes: prism,
        }),
      );
    const ends = [F, -A - 0.382, -A + 0.382, A - 0.382, A + 0.382, R];
    for (let i = 0; i < 5; i++) {
      const axle = i === 1 ? -A : A;
      const form = (t, u) =>
        skin(
          i % 2 ? axle - 0.381999999 * cos(u * PI) : ends[i] + (ends[i + 1] - ends[i]) * u,
          t * 12,
        );
      // Cut the cockpit opening and two separate doors out of the single shell.
      const lo = ends[i],
        hi = ends[i + 1];
      for (const [a, b] of [
        [lo, Math.min(-1.046, hi)],
        [Math.max(0.616, lo), hi],
      ])
        if (b > a) p.patch(Y, 10, 20, (t, u) => skin(a + (b - a) * u, 4 * t));
      if (i === 2) {
        for (const [piece, z1, z2] of [
          [p, lo, -0.835],
          [d, -0.835, 0.544],
          [p, 0.544, hi],
        ])
          piece.patch(Y, 20, 24, (t, u) => skin(z1 + (z2 - z1) * u, 4 + 8 * t));
      } else p.patch(Y, 20, 36, (t, u) => form((1 + t * 2) / 3, u));
      if (!(i % 2))
        for (const u of [0, 1]) {
          if ((u === 0 && i === 0) || (u === 1 && i === 4)) continue;
          const z = ends[i + u];
          // Close the lower, nearly vertical returns of the arch.
          const lip = skin(z, 12);
          p.face(K, lip, [0.51, lip[1], z], [0.51, 0.352, z], [lip[0], 0.352, z]);
        }
      if (i % 2) {
        p.patch(K, 1, 38, (t, u) => mix(form(1, u), [0.51, form(1, u)[1], form(1, u)[2]], t));
        p.face(K, ...row(36, (u) => [0.51, ...form(1, u).slice(1)]));
        p.line(Y, 0.008, ...row(34, (u) => form(1, u)));
      }
    }
    // Compound curved screens, side lights and roof rails.
    p.patch(B, 14, 23, (t, u) => roof(-0.24 + 0.955 * u, t));
    for (const [a, b] of [
      [-0.24, -1.046],
      [0.715, 1.81],
    ]) {
      const glass = (t, u) => {
        const v = mix(roof(a, t), skin(b, t * 4), u);
        v[1] += 0.051 * sin(u * PI);
        return v;
      };
      if (a < 0) frontGlass.patch(G, 16, 13, glass);
      else p.patch(G, 16, 13, glass);
      p.line(B, 0.018, ...row(25, (t) => glass(t, 1)));
      p.line(Y, a < 0 ? 0.018 : 0.025, ...row(21, (u) => glass(1, u)));
    }
    const post = roof(-0.24, 1),
      base = edge(-1.046);
    const postAt = (u) => {
      const v = mix(post, base, u);
      v[1] += 0.051 * sin(u * PI);
      return v;
    };
    const corner = postAt(0.738);
    p.face(B, base, postAt(0.87), corner, edge(-0.835));
    for (const [piece, window] of [
      [
        d,
        [
          edge(-0.835),
          corner,
          postAt(0.52),
          postAt(0.26),
          post,
          roof(0.1, 1),
          roof(0.36, 1),
          roof(0.515, 1),
          edge(0.544),
          edge(0.11),
          edge(-0.573),
        ],
      ],
      [p, [roof(0.515, 1), roof(0.6, 1), [0.65, 1.134, 0.852], edge(0.59), edge(0.544)]],
    ]) {
      const rim = window.map((v) => mix(v, [0.673, 0.98, piece === d ? 0.02 : 0.62], 0.065));
      piece.seam(B, window, rim, true);
      piece.face(G, ...rim);
      piece.line(B, 0.009, ...rim, rim[0]);
    }
    p.line(B, 0.019, roof(0.515, 1), edge(0.544));
    p.line(Y, 0.017, ...row(21, (u) => roof(-0.24 + 0.955 * u, 1)));
    p.face(B, roof(0.715, 1), [0.633, 1.14, 0.783], [0.69, 1.06, 0.96], [0.658, 1.077, 0.828]);
    p.loft(
      Y,
      [
        [roof(0.6, 1), [0.65, 1.134, 0.852], edge(0.59)],
        [[0.676, 1.074, 1.148], [0.74, 1.049, 1.162], edge(1.12)],
        [edge(1.81), edge(1.55), edge(1.39)],
      ],
      16,
      15,
    );
    d.rod(B, [0.77, 0.798, -0.646], [0.928, 0.9, -0.579], 0.018);
    d.loft(
      Y,
      [
        [
          [0.874, 0.901, -0.61],
          [0.957, 0.865, -0.61],
          [1.046, 0.907, -0.59],
        ],
        [
          [0.874, 0.944, -0.65],
          [0.988, 0.972, -0.664],
          [1.054, 0.93, -0.603],
        ],
        [
          [0.88, 0.937, -0.537],
          [0.985, 0.954, -0.531],
          [1.051, 0.914, -0.531],
        ],
      ],
      10,
      8,
    );
    d.face(
      M,
      [0.882, 0.937, -0.534],
      [0.983, 0.952, -0.529],
      [1.053, 0.915, -0.529],
      [0.99, 0.886, -0.532],
      [0.902, 0.892, -0.532],
    );
    d.line(amber, 0.005, [0.943, 0.914, -0.657], [0.987, 0.923, -0.656], [1.022, 0.92, -0.628]);
    d.box(K, 0.737, 0.467, -0.142, 0.048, 0.475, 1.363);
    d.line(T, 0.033, [0.709, 0.468, 0.394], [0.704, 0.471, -0.324], [0.706, 0.584, -0.587]);
    d.line(M, 0.008, [0.701, 0.563, -0.417], [0.7, 0.627, -0.543], [0.702, 0.631, -0.659]);
    d.line(Y, 0.003, [0.711, 0.665, 0.482], [0.708, 0.611, -0.399]);
    d.line(B, 0.006, ...row(13, (u) => edge(-0.835 + 1.379 * u)));
    d.patch(T, 22, 1, (t, u) =>
      mix(edge(-0.835 + 1.379 * t), [0.717, 0.696, -0.835 + 1.379 * t], u),
    );
    for (const z of [-0.835, 0.544])
      d.patch(B, 18, 1, (t, u) => mix(skin(z, 4 + 8 * t), [0.747, 0.694 - 0.47 * t, z], u));
    d.patch(B, 16, 1, (t, u) =>
      mix(skin(-0.835 + 1.379 * t, 12), [0.755, 0.218, -0.835 + 1.379 * t], u),
    );
    // Low-cost cabin for exterior race views.
    p.box(K, 0.39, 0.197, -0.004, 0.78, 0.058, 1.744);
    p.box(B, 0.385, 0.773, 0.438, 0.77, 0.251, 0.127);
    const seat = (t, u) => {
      const a = t * PI * 2,
        [w, y, z] = smooth(
          [
            [0.2, 0.56, 0.123],
            [0.237, 0.78, 0.197],
            [0.201, 0.846, 0.234],
            [0.144, 0.927, 0.272],
            [0.13, 1.043, 0.289],
            [0.01, 1.084, 0.306],
          ],
          u,
        );
      return [0.383 + sin(a) * w, y, z + 0.063 * cos(a)];
    };
    p.patch(T, 19, 13, seat);
    p.line(K, 0.014, ...row(14, (u) => seat(0.5, u)));
    p.box(K, 0.36, 0.65, -0.701, 0.72, 0.204, 0.4);
    p.box(K, 0.365, 0.699, -0.966, 0.73, 0.105, 0.151);
    p.box(K, 0.35, 0.389, -0.789, 0.7, 0.332, 0.066);
    if (s < 0) {
      const rim = row(38, (t) => [
        0.383 + 0.173 * sin(t * 2 * PI),
        0.772 + 0.161 * cos(t * 2 * PI),
        -0.432 - 0.042 * cos(t * 2 * PI),
      ]);
      q.line(B, 0.016, ...rim);
      q.rod(B, [0.383, 0.771, -0.411], [0.383, 0.771, -0.59], 0.057);
      for (const i of [9, 19, 29]) q.line(T, 0.017, [0.383, 0.771, -0.441], rim[i]);
      q.line(M, 0.009, [0.383, 0.933, -0.478], [0.383, 0.941, -0.479]);
    }
    // Shade the space below the glazed tailgate.
    p.patch(K, 12, 8, (t, u) => [0.649 * t, 0.967 - 0.087 * u, 0.718 + u * 1.003]);
    p.line(B, 0.014, [0.702, 0.719, 0.634], [0.702, 0.969, 0.634], [0.585, 1.132, 0.626]);
    p.face(B, [0, 0.94, 0.641], [0.645, 0.94, 0.641], [0.645, 0.69, 0.641], [0, 0.69, 0.641]);
    for (let j = 0; j < 6; j++)
      p.box(T, 0.3, 0.973 - 0.01 * j, 0.767 + 0.119 * j, 0.56, 0.016, 0.056);
    for (const z of [-0.835, 0.544]) {
      d.line(
        K,
        0.0028,
        ...row(32, (u) => {
          const [x, y, a] = skin(z - 0.005 * sin(u * PI), 4 + u * 7);
          return [x + 0.002, y, a];
        }),
      );
    }
    d.line(K, 0.002, ...row(33, (u) => skin(-0.835 + 1.379 * u, 11)));
    p.line(B, 0.024, ...row(33, (u) => skin(-0.91 + 1.82 * u, 12)));
    // Door recess tapers under the rear shoulder.
    const scoop = (t, u) => {
      const v = skin(
        0.549 + 0.353 * t + 0.081 * u ** 2 * (1 - t) - 0.13 * t * u ** 3,
        6.775 + u * (1.715 - 0.296 * t) - 0.99 * t,
      );
      v[0] += 0.008;
      return v;
    };
    p.patch(K, 18, 12, scoop);
    p.line(T, 0.009, ...row(17, (t) => scoop(t, 0)), ...row(9, (u) => scoop(1, u)));
    p.line(Y, 0.009, ...row(17, (t) => scoop(t, 1)));
    p.line(B, 0.004, ...row(10, (u) => scoop(0, u)));
    d.line(
      Y,
      0.012,
      ...row(16, (u) => {
        const [x, y, z] = skin(0.545 - 0.637 * u, 6.775 - 0.52 * u);
        return [x - 0.006, y, z];
      }),
    );
    for (let i = 1; i < 4; i++) p.line(B, 0.004, ...row(12, (t) => scoop(t, i * 0.217)));
    d.line(T, 0.012, ...row(10, (t) => skin(0.315 + 0.136 * t, 6.81)));
    d.bake();
    // Recessed bonnet vents and dual DRLs conform to the fender.
    const lens = (t, u, bias = 0.003) => {
      const v = skin(-2.13 + u * 0.572, 3.058 + 1.13 * u + (0.186 + 1.51 * sin(u * PI) ** 0.5) * t);
      v[1] += bias;
      return v;
    };
    p.patch(B, 12, 32, lens);
    for (const u of [0.218, 0.687])
      p.line(L, 0.008, ...row(10, (t) => lens(0.151 + 0.734 * t, u + 0.132 * t, 0.01)));
    p.line(amber, 0.006, ...row(10, (t) => lens(0.18 + 0.717 * t, 0.806 + 0.106 * t, 0.013)));
    for (const u of [0.446, 0.6]) {
      p.rod(M, lens(0.54, u, 0.002), lens(0.54, u, 0.008), 0.027, 18);
      p.rod(u < 0.5 ? m.low : m.high, lens(0.54, u, 0.008), lens(0.54, u, 0.012), 0.018, 15);
    }
    const vent = (t, u) => {
      const v = skin(-1.955 + 0.78 * u, 2.91 - 0.98 * u + 1.16 * t * u ** 3);
      v[1] += 0.006;
      return v;
    };
    p.patch(B, 9, 20, vent);
    for (let i = 1; i < 4; i++) p.line(T, 0.005, ...row(10, (t) => vent(t, 0.66 + 0.069 * i)));
    p.line(
      K,
      0.0021,
      ...row(36, (t) => {
        const [x, y, z] = skin(-1.984, t * 2.9);
        return [x, y + 0.0018, z];
      }),
    );
    // Nose, integrated ducktail, diffuser.
    for (const z of [F, R]) {
      const front = z === F;
      const face = (x, y, d = 0.01) => at(x, y, z + (front ? -d : d));
      p.patch(Y, 28, 12, (t, u) => {
        const v = skin(z, t * 7);
        return mix(v, face(v[0] * (1 - (front ? 0.04 : 0.073)), front ? 0.165 : 0.308, 0), u);
      });
      p.patch(Y, 14, 2, (t, u) => {
        const v = skin(z, 7 + t * 5),
          w = skin(z, 7);
        return mix(
          v,
          face(
            w[0] * (1 - (front ? 0.04 : 0.073) * t),
            w[1] * (1 - t) + (front ? 0.165 : 0.308) * t,
            0,
          ),
          u,
        );
      });
      function aperture(mat, pts, d = 0.008) {
        const center = pts.reduce(
          ([x, y], [u, v]) => [x + u / pts.length, y + v / pts.length],
          [0, 0],
        );
        pts.forEach((a, i) =>
          p.patch(mat, 6, 4, (t, u) =>
            face(...mix(center, mix(a, pts[(i + 1) % pts.length], t), u), d),
          ),
        );
      }
      if (front) {
        aperture(B, [
          [0, 0.179],
          [0.354, 0.179],
          [0.451, 0.224],
          [0.5, 0.368],
          [0.45, 0.397],
          [0, 0.393],
        ]);
        aperture(K, [
          [0.483, 0.194],
          [0.525, 0.322],
          [0.6, 0.386],
          [0.725, 0.395],
          [0.822, 0.221],
          [0.8, 0.191],
        ]);
        aperture(
          T,
          [
            [0.579, 0.215],
            [0.729, 0.369],
            [0.786, 0.214],
          ],
          0.013,
        );
        p.line(M, 0.006, face(0.52, 0.216, 0.022), face(0.79, 0.217, 0.021));
        for (let i = 0; i < 6; i++)
          p.line(T, 0.003, ...row(10, (t) => face(t * 0.371, 0.202 + 0.032 * i, 0.014)));
        p.patch(B, 18, 2, (t, u) => face(0.826 * t, 0.138 + u * 0.029, 0.02));
        if (s < 0) p.rod(M, [0, 0.46, -2.159], [0, 0.483, -2.174], 0.029, 20);
        p.line(
          T,
          0.015,
          face(0.486, 0.2, 0.028),
          face(0.544, 0.309, 0.026),
          face(0.617, 0.373, 0.027),
        );
        p.patch(B, 6, 6, (t, u) =>
          mix(face(0.566, 0.227, 0.017), face(0.746, 0.349 - u * 0.123, 0.023), t),
        );
        p.line(M, 0.003, ...row(6, (t) => face(0.533 + 0.225 * t, 0.218 - 0.006 * t, 0.029)));
      } else {
        aperture(B, [
          [0, 0.153],
          [0.66, 0.163],
          [0.728, 0.319],
          [0.55, 0.383],
          [0.312, 0.421],
          [0, 0.426],
        ]);
        aperture(K, [
          [0.671, 0.534],
          [0.706, 0.644],
          [0.776, 0.693],
          [0.817, 0.629],
          [0.799, 0.4],
          [0.789, 0.407],
        ]);
        for (let i = 0; i < 6; i++)
          p.line(
            T,
            0.005,
            face(0.704, 0.502 + 0.024 * i, 0.015),
            face(0.819, 0.473 + 0.024 * i, 0.015),
          );
        p.rod(M, face(0.453, 0.291, 0.001), face(0.453, 0.291, 0.072), 0.088, 27);
        p.rod(K, face(0.453, 0.291, 0.07), face(0.453, 0.291, 0.074), 0.081, 27);
        for (let i = 0; i < 3; i++) {
          const x = 0.222 + 0.211 * i,
            z2 = face(x, 0.25)[2];
          p.solid(
            T,
            [
              [x, 0.154, z2 - 0.13],
              [x, 0.193, z2 + 0.016],
              [x, 0.293, z2 + 0.012],
              [x, 0.292, z2 - 0.12],
            ],
            [0.014, 0, 0],
          );
        }
        p.patch(T, 24, 4, (t, u) => face(t * 0.737, 0.17 + 0.038 * t - 0.022 * u, 0.021));
        p.patch(K, 15, 3, (t, u) =>
          mix(face(0.671 * t, 0.153, 0.009), [0.76 * t, 0.159, 1.705], u),
        );
        aperture(B, [
          [0, 0.828],
          [0.437, 0.832],
          [0.832, 0.86],
          [0.765, 0.781],
          [0.5, 0.78],
          [0.407, 0.809],
          [0, 0.804],
        ]);
        p.line(amber, 0.006, ...row(12, (t) => face(0.534 + 0.177 * t, 0.814 + 0.008 * t, 0.026)));
        p.line(m.reverse, 0.007, face(0.451, 0.784, 0.025), face(0.524, 0.783, 0.025));
        p.line(m.stop, 0.006, ...row(12, (t) => face(t * 0.174, 0.855, 0.025)));
        p.line(
          D,
          0.011,
          ...row(19, (t) => face(0.438 + t * 0.365, 0.824 + 0.022 * t, 0.022)),
          face(0.735, 0.798, 0.022),
          face(0.588, 0.793, 0.022),
        );
        p.line(B, 0.012, ...row(23, (t) => skin(R, 5 * t)));
        p.patch(T, 16, 2, (t, u) => face(0.783 * t, 0.766 + 0.014 * u, 0.014));
        p.box(B, 0.144, 0.281, R + 0.011, 0.286, 0.121, 0.025);
        p.box(T, 0.144, 0.282, R + 0.025, 0.286, 0.104, 0.003);
        p.patch(Y, 24, 5, (t, u) => {
          const [x, y, z] = skin(R, 5 * t);
          return [x, y + u * 0.035, z + u * 0.024];
        });
        p.line(T, 0.009, ...row(33, (t) => face(t * 0.726, 0.455 - 0.149 * t ** 3, 0.017)));
        p.patch(B, 27, 3, (t, u) => {
          const x = t * 0.74,
            y = 0.455 - 0.149 * t ** 3;
          return mix(face(x, y, 0.011), [x, 0.161 + 0.036 * t, R - 0.178 * x * x], u);
        });
        p.patch(K, 12, 6, (t, u) =>
          mix(face(0.731, 0.307 - 0.111 * u, 0), [0.721, 0.3 - 0.1 * u, 1.691], t),
        );
        for (let i = 0; i < 3; i++)
          p.line(B, 0.007, ...row(10, (t) => face(0.327 * t, 0.216 + 0.071 * i, 0.016)));
      }
    }
  }
  p.side = 1;
  p.box(K, 0, 0.167, 0, 1.016, 0.057, 3.323);
  p.bake();
  q.bake();
  frontGlass.bake();
  Y.name = 'Eos Green';
  function update(s = {}) {
    for (const w of wheels) {
      const contact = s.wheels?.[w.index],
        steer = s.steer || 0;
      w.spin.rotation.x = -(contact?.spin ?? s.spin ?? 0);
      if (w.front) w.knuckle.rotation.y = -steer * (1 + ((contact?.x || 0) * steer) / (2 * A));
    }
    doors[0].rotation.y = -1.06 * clamp(s.doorL || 0);
    doors[1].rotation.y = 1.06 * clamp(s.doorR || 0);
    proxy.visible = !s.cockpit && !s.detailedCabin;
    windshield.visible = !s.cockpit;
    updateLamps(m, s);
  }
  update();
  return { root, wheels, doors, windshield, paint: Y, update };
}
export function createEmiraStudy() {
  const car = createEmira();
  car.update({ lights: true });
  return car;
}
export { skin as emiraSkin, at as emiraSurface };
