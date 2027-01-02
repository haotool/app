// Premium MT datum, metres, front = negative Z
import { withBeams, updateLamps } from './bodyLamps.js';
import { Group } from 'three';
import { Panels, part, palette, wheel, smooth, mix, clamp } from './zr1.js';
export const datum = {
  front: -2.151,
  back: 2.105,
  axle: 1.2875,
  r: 0.3146,
  width: 1.775,
  height: 1.31,
};
const { front, back, axle, r } = datum,
  { cos, sin, PI, abs, exp } = Math;
function spokes(p, m, pt, x, dx, R) {
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5;
    p.solid(
      m.trim,
      [
        pt(x - 0.025, 0.047, a - 0.215),
        pt(x - 0.025, 0.047, a + 0.215),
        pt(x, R, a + 0.085),
        pt(x, R, a - 0.014),
      ],
      [0.009, 0, 0],
    );
  }
}
function form(z) {
  const a = exp(-(((z + axle) / 0.54) ** 2)),
    b = exp(-(((z - axle) / 0.62) ** 2));
  const w =
    0.848 +
    0.026 * a +
    0.0395 * b -
    0.086 * clamp((-z - 1.71) / 0.45) ** 2 -
    0.083 * clamp((z - 1.65) / 0.455) ** 2;
  const h = 0.65 + 0.194 * clamp((z - front) / 1.55) + 0.109 * clamp((z + 0.5) / 2.14);
  const c = h + 0.108 * a + 0.036 * b + 0.062 * clamp((-z - 1.46) / 0.68);
  return { w, h, c };
}
const wrap = (x, z) =>
  z + x * x * (0.34 * clamp((-z - 1.59) / 0.57) ** 2 - 0.23 * clamp((z - 1.56) / 0.545) ** 2);
function top(z, t) {
  const { w, h, c } = form(z),
    x = (w - 0.053) * t;
  return [x, h + (c - h) * t ** 4 + 0.015 * sin(PI * t) ** 2, wrap(x, z)];
}
function flank(z, t) {
  const { w, c } = form(z),
    d = abs(abs(z) - axle);
  const low = d < 0.3571 ? r + Math.sqrt(Math.max(0, 0.357 ** 2 - d * d)) : 0.155;
  const [x, y] = smooth(
    [
      [w - 0.053, c],
      [w - 0.01, c - 0.024],
      [w, c - 0.074],
      [w - 0.009, c * 0.62 + low * 0.38],
      [w - 0.027, c * 0.27 + low * 0.73],
      [w - 0.016, low],
    ],
    t,
  );
  return [x, y, wrap(x, z)];
}
export function createGR86() {
  const root = new Group(),
    m = withBeams(palette()),
    p = new Panels(part(root, 'Coupe')),
    q = new Panels(part(root, 'Interior')),
    wheels = [],
    doors = [];
  const windshield = part(root, 'Windshield'),
    glass = new Panels(windshield),
    proxy = part(root, 'WheelProxy'),
    rimP = new Panels(proxy);
  const { paint: Y, trim: T, alloy: A, piano: B, glass: G, gap: K, tail: L, front: F } = m;
  Y.color.set(0x173f91);
  Y.emissive.set(0x011442);
  Y.name = 'Blue';
  G.opacity = 0.57;
  for (const s of [-1, 1]) {
    p.side = q.side = glass.side = s;
    const hinge = part(root, s < 0 ? 'Door_L' : 'Door_R', [0.814 * s, 0.6, -0.63]);
    const d = new Panels(hinge, s, [0.814, 0.6, -0.63]),
      amber = m.amber[s > 0 ? 1 : 0];
    doors.push(hinge);
    for (const f of [true, false])
      wheels.push(
        wheel(root, m, s, f, {
          axle,
          radius: r,
          width: 0.215,
          rim: 0.2286,
          track: f ? 1.519 : 1.55,
          disc: f ? 0.1475 : 0.145,
          spokes,
        }),
      );
    for (const [a, b] of [
      [front, -0.63],
      [1.56, back],
    ])
      p.patch(Y, 27, 20, (u, v) => top(a + (b - a) * u, v));

    for (const [a, b] of [
      [front, -axle - 0.357],
      [-axle - 0.357, -axle + 0.357],
      [-axle + 0.357, -0.63],
      [-0.63, 0.698],
      [0.698, axle - 0.357],
      [axle - 0.357, axle + 0.357],
      [axle + 0.357, back],
    ]) {
      const piece = a === -0.63 ? d : p;
      if (b > -0.63 && a < 1.56)
        piece.patch(Y, 28, 5, (u, v) => top(a + u * (Math.min(1.56, b) - a), 0.9 + 0.1 * v));
      piece.patch(Y, 48, 15, (u, v) => flank(a + (b - a) * u, v));
      const inner = b <= -axle + 0.357 ? 0.476 : 0.61;
      p.patch(K, 48, 1, (u, v) => {
        const [x, y, z] = flank(a + (b - a) * u, 1);
        return [x + (inner - x) * v, y, z];
      });
    }
    p.box(B, 0.811, 0.153, 0, 0.06, 0.046, 1.86);
    p.loft(
      Y,
      [
        [
          [0.808, 0.313, -0.915],
          [0.831, 0.19, -0.66],
          [0.833, 0.19, 0.14],
          [0.838, 0.283, 0.83],
          [0.844, 0.392, 0.919],
        ],
        [
          [0.862, 0.166, -0.915],
          [0.869, 0.159, -0.66],
          [0.863, 0.163, 0.14],
          [0.87, 0.164, 0.83],
          [0.876, 0.164, 0.919],
        ],
        [
          [0.811, 0.139, -0.915],
          [0.824, 0.139, -0.66],
          [0.828, 0.139, 0.14],
          [0.827, 0.139, 0.83],
          [0.828, 0.139, 0.919],
        ],
      ],
      28,
      7,
    );
    // Undertray follows the wheel housings. The steering axle needs an
    // additional 140 mm per side for the inside shoulder at full lock.
    p.box(K, 0.32, 0.18, 0.506, 0.64, 0.03, 2.878);
    p.box(K, 0.238, 0.18, -1.439, 0.476, 0.03, 1.012);
    p.box(K, 0.72, 0.18, -0.003, 0.16, 0.03, 1.847);
    for (const end of [front, back]) {
      const dir = Math.sign(end),
        { w, c } = form(end);
      const face = (x, y, o = 0) => [x, y, wrap(x, end) + o * dir];
      p.patch(Y, 25, 5, (u, v) => mix(top(end, u), face((w - 0.053) * u, 0.15), v));
      p.patch(Y, 15, 6, (u, v) => mix(flank(end, u), face(w - 0.053, c * (1 - u) + 0.15 * u), v));
      p.patch(B, 24, 2, (u, v) => face(0.73 * u, 0.146 + 0.04 * v, 0.001 + 0.003 * u));
      const line = (m, t, ...a) =>
        p.line(
          m,
          t,
          ...a.map(([x, y]) => face(x, y, Math.min(0.014, dir > 0 ? 0.199 * x * x : 0.014))),
        );
      // Curved badges sit clear of the paint on the nose and the gloss lamp bridge.
      const y = dir < 0 ? 0.566 : 0.843,
        z = dir < 0 ? -2.157 : 2.104;
      if (s < 0) {
        for (const [w, h, d] of [
          [0.057, 0.036, 0],
          [0.021, 0.035, 0],
          [0.048, 0.013, 0.013],
        ])
          p.line(
            A,
            0.003,
            ...Array.from({ length: 29 }, (_, i) => [
              w * cos((i * PI) / 14),
              y + d + h * sin((i * PI) / 14),
              z,
            ]),
          );
      }
      if (dir < 0) {
        p.patch(K, 25, 12, (u, v) =>
          face(u * (0.526 - 0.031 * v - 0.04 * (2 * v - 1) ** 8), 0.204 + v * 0.278, 0.005),
        );
        for (let i = 0; i < 19; i++)
          p.patch(T, 1, 8, (u, v) => face(0.013 + i * 0.025 + u * 0.004, 0.211 + v * 0.258, 0.008));
        for (let i = 0; i < 3; i++)
          line(T, 0.008, [0.605, 0.33 + 0.026 * i], [0.686, 0.344 + 0.026 * i]);
        line(B, 0.012, [0.562, 0.251], [0.632, 0.451], [0.733, 0.46]);
        line(Y, 0.01, [0.57, 0.29], [0.664, 0.306], [0.715, 0.339]);
        p.line(
          T,
          0.002,
          ...Array.from({ length: 19 }, (_, i) => top(-1.99 + i * 0.074, 0.583 + i * 0.011)),
        );
        p.line(B, 0.003, ...Array.from({ length: 21 }, (_, i) => top(-1.993, i * 0.029)));
        p.rod(amber, [0.848, 0.421, -1.68], [0.83, 0.438, -1.772], 0.008);
        for (let i = 0; i < 7; i++)
          p.patch(T, 16, 1, (u, v) =>
            face(u * (0.535 - 0.01 * i), 0.22 + i * 0.038 + v * 0.006, 0.009),
          );
        p.patch(B, 10, 2, (u, v) =>
          face(0.571 + 0.099 * u + 0.059 * v, 0.263 + 0.179 * v + 0.019 * u, 0.006),
        );
        p.patch(B, 15, 5, (u, v) =>
          face(
            0.374 + 0.332 * u + 0.063 * v * (1 - u),
            0.501 + 0.055 * u + (0.072 + 0.084 * u) * v,
            0.008,
          ),
        );
        line(F, 0.009, [0.39, 0.509], [0.54, 0.53], [0.65, 0.551], [0.688, 0.605]);
        p.rod(A, face(0.61, 0.587, 0.009), face(0.61, 0.587, 0.024), 0.036, 14);
        p.rod(m.low, face(0.61, 0.587, 0.023), face(0.61, 0.587, 0.025), 0.023, 14);
        p.rod(m.high, face(0.518, 0.563, 0.01), face(0.518, 0.563, 0.023), 0.019, 14);
        line(amber, 0.008, [0.55, 0.601], [0.67, 0.636]);
      } else {
        p.patch(B, 28, 4, (u, v) =>
          face(0.767 * u, 0.785 - 0.083 * u ** 4 + 0.132 * v, 0.0005 + 0.005 * u),
        );
        line(
          L,
          0.016,
          [0.405, 0.856],
          [0.51, 0.846],
          [0.7, 0.814],
          [0.731, 0.778],
          [0.711, 0.747],
          [0.58, 0.759],
        );
        line(amber, 0.008, [0.495, 0.79], [0.665, 0.781]);
        p.box(m.reverse, 0.04, 0.25, 2.105, 0.08, 0.018, 0.003);
        p.box(m.stop, 0.06, 0.996, 2.104, 0.12, 0.012, 0.003);
        p.patch(T, 25, 5, (u, v) =>
          face(0.766 * u, 0.155 + v * (0.251 - 0.059 * u), 0.001 + 0.005 * u),
        );
        p.rod(A, face(0.572, 0.253, -0.09), face(0.572, 0.253, 0.058), 0.072, 24);
        p.rod(K, face(0.572, 0.253, 0.058), face(0.572, 0.253, 0.059), 0.063, 24);
        p.patch(Y, 26, 8, (u, v) =>
          face(0.718 * u, 0.935 + 0.104 * v - 0.055 * u ** 4, -0.232 + 0.229 * v),
        );
        p.patch(Y, 26, 1, (u, v) => face(0.718 * u, 0.91 + v * (0.129 - 0.055 * u ** 4), -0.003));
        p.box(K, 0.125, 0.584, 2.096, 0.25, 0.143, 0.014);
        p.box(T, 0.118, 0.584, 2.104, 0.236, 0.126, 0.003);
        p.rod(A, [0.09, 0.625, 2.104], [0.09, 0.625, 2.107], 0.006);
        line(A, 0.004, [0.586, 0.774], [0.686, 0.783]);
        line(L, 0.011, [0.719, 0.753], [0.731, 0.778], [0.706, 0.804]);
        p.line(L, 0.01, face(0.712, 0.816, 0.014), [0.787, 0.821, 1.936], [0.825, 0.848, 1.832]);
        p.line(B, 0.016, face(0.712, 0.826, 0.012), [0.787, 0.832, 1.933], [0.825, 0.859, 1.832]);
        line(A, 0.004, [0.269, 0.66], [0.306, 0.699], [0.329, 0.731]);
        line(B, 0.013, [0.385, 0.182], [0.457, 0.358], [0.676, 0.333], [0.72, 0.211]);
        p.patch(L, 8, 1, (u, v) => face(0.555 + u * 0.135, 0.442 + v * 0.022, 0.012));
        line(B, 0.009, [0.38, 0.917], [0.45, 0.915], [0.52, 0.91], [0.71, 0.889]);
      }
    }
    // Greenhouse seams follow shared edge curves.
    const roof = (u, v) => [
      0.567 * v,
      1.310751 -
        0.044 * v * v -
        0.011 * exp(-((v / 0.27) ** 2)) +
        0.0065 * exp(-(((v - 0.34) / 0.26) ** 2)) -
        0.062 * (2 * u - 1) ** 2,
      -0.01 + 0.821 * u,
    ];
    p.patch(Y, 24, 16, roof);
    for (const [i, z] of [
      [0, -0.63],
      [1, 1.56],
    ]) {
      const pane = (u, v) => mix(top(z, 0.9 * v), roof(i, v), u);
      const paneP = i ? p : glass;
      paneP.patch(G, 12, 24, pane);
      p.rod(Y, pane(0, 1), pane(1, 1), 0.03);
      p.line(B, 0.009, ...Array.from({ length: 21 }, (_, i) => pane(0, i / 20)));
    }
    const win = (u, v) => mix(top(-0.63 + 2.19 * u, 0.9), roof(u, 1), v);
    const edge = 1.328 / 2.19;
    d.patch(G, 19, 12, (u, v) => win(edge * u, v));
    p.patch(G, 8, 12, (u, v) => win(edge + (0.77 - edge) * u, v));
    p.patch(Y, 16, 10, (u, v) => win(0.77 + 0.23 * u, v));
    p.patch(B, 2, 7, (u, v) => win(0.611 + 0.043 * u, v).map((x, i) => x + (i === 0 ? 0.005 : 0)));

    d.line(B, 0.014, ...Array.from({ length: 17 }, (_, i) => win((edge * i) / 16, 0)));
    p.line(B, 0.014, ...Array.from({ length: 13 }, (_, i) => win(edge + ((1 - edge) * i) / 12, 0)));
    d.rod(T, [0.73, 0.84, -0.42], [0.931, 0.917, -0.36], 0.024);
    d.rod(B, [0.84, 0.932, -0.397], [0.986, 0.932, -0.396], 0.064, 12, 0.046);
    d.line(
      K,
      0.003,
      ...[-0.63, 0.698].flatMap((z, i) =>
        Array.from({ length: 16 }, (_, j) => flank(z, abs(i - j / 15))),
      ),
    );
    d.rod(T, [0.867, 0.786, 0.463], [0.869, 0.786, 0.615], 0.016);
    p.face(
      K,
      [0.864, 0.694, -0.902],
      [0.864, 0.7, -0.766],
      [0.856, 0.467, -0.802],
      [0.856, 0.313, -0.914],
    );
    for (const z of [axle, -axle]) {
      const inner = z < 0 ? 0.476 : 0.61;
      p.patch(K, 30, 1, (u, v) => [
        inner,
        0.16 + (0.154 + 0.357 * sin(PI * u)) * v,
        z + 0.357 * cos(PI * u),
      ]);
      for (const edge of [z - 0.357, z + 0.357])
        p.face(K, [inner, 0.16, edge], [inner, r, edge], [0.854, r, edge], [0.854, 0.16, edge]);
    }
    q.box(B, 0.37, 0.65, -0.449, 0.74, 0.297, 0.4);
    q.box(T, 0.37, 0.631, 0.594, 0.41, 0.618, 0.132);
    q.box(B, 0.37, 0.886, 0.628, 0.263, 0.336, 0.126);
    q.box(T, 0.37, 0.387, 0.304, 0.408, 0.105, 0.535);
    q.box(B, 0.32, 0.691, 1.307, 0.64, 0.423, 0.311);
    // Rear quarter trim is raised above the wheel arch.
    q.box(T, 0.747, 0.552, 0.809, 0.085, 0.515, 0.221);
    q.box(T, 0.747, 0.741, 1.203, 0.085, 0.137, 0.568);
    d.box(T, 0.747, 0.52, 0.034, 0.088, 0.547, 1.324);
    d.box(B, 0.722, 0.616, 0.057, 0.086, 0.096, 0.822);
    for (const z of [-0.63, 0.698])
      d.patch(T, 16, 1, (u, v) => mix(flank(z, u), [0.77, 0.776 - 0.565 * u, z], v));
    q.box(T, 0.063, 0.441, 0.245, 0.126, 0.19, 0.84);
    q.box(K, 0.104, 0.686, -0.235, 0.208, 0.174, 0.037);
    q.box(T, 0.097, 0.686, -0.215, 0.194, 0.148, 0.003);
    q.box(B, 0.097, 0.793, -0.249, 0.194, 0.046, 0.091);
    q.box(A, 0.095, 0.793, -0.201, 0.186, 0.003, 0.004);
    q.box(B, 0.072, 0.686, -0.212, 0.143, 0.108, 0.003);
    for (let i = 0; i < 4; i++) q.box(A, 0.164, 0.647 + i * 0.027, -0.211, 0.018, 0.009, 0.003);
    q.rod(A, [0.617, 0.728, -0.239], [0.617, 0.728, -0.209], 0.055, 20);
    q.rod(B, [0.617, 0.728, -0.207], [0.617, 0.728, -0.205], 0.047, 20);
    for (let i = 0; i < 4; i++) q.box(T, 0.617, 0.707 + i * 0.014, -0.201, 0.075, 0.005, 0.007);
    d.rod(T, [0.701, 0.62, -0.141], [0.701, 0.62, 0.117], 0.03);
    d.rod(A, [0.698, 0.722, -0.02], [0.698, 0.722, 0.134], 0.014);
    if (s < 0) {
      for (const x of [-0.109, 0, 0.109]) {
        q.rod(A, [x, 0.553, -0.225], [x, 0.553, -0.166], 0.042, 20);
        q.rod(B, [x, 0.553, -0.166], [x, 0.553, -0.159], 0.037, 20);
        q.box(F, x, 0.58, -0.156, 0.004, 0.012, 0.005);
      }
      for (let i = 0; i < 7; i++) q.box(A, -0.123 + i * 0.041, 0.498, -0.174, 0.028, 0.024, 0.039);
      rimP.rod(T, [0, 0.536, 0.104], [0, 0.619, 0.104], 0.078, 14, 0.019);
      rimP.rod(B, [0, 0.53, 0.104], [0, 0.658, 0.104], 0.016);
      q.rod(B, [0.087, 0.546, 0.321], [0.087, 0.654, 0.165], 0.015);
      q.rod(A, [0.087, 0.654, 0.165], [0.087, 0.66, 0.156], 0.01);
      rimP.rod(A, [0, 0.648, 0.104], [0, 0.688, 0.104], 0.034, 14);
      q.rod(K, [0.364, 0.761, -0.328], [0.364, 0.761, -0.223], 0.135, 32);
      q.rod(A, [0.364, 0.761, -0.223], [0.364, 0.761, -0.222], 0.106, 32);
      q.rod(K, [0.364, 0.761, -0.222], [0.364, 0.761, -0.221], 0.101, 32);
      rimP.side = s;
      const rim = (a) => [0.364 + 0.17 * cos(a), 0.716 + 0.17 * sin(a), -0.01 - 0.054 * sin(a)];
      rimP.line(B, 0.017, ...Array.from({ length: 49 }, (_, i) => rim((i * PI) / 24)));
      for (const a of [0, PI, 1.5 * PI]) rimP.rod(T, [0.364, 0.716, -0.01], rim(a), 0.022);
      rimP.rod(B, [0.364, 0.716, -0.09], [0.364, 0.716, 0.016], 0.077, 24);
      for (let i = 0; i < 27; i++) {
        const a = i * 0.18 - 0.79,
          at = (r) => [0.364 + r * cos(a), 0.761 + r * sin(a), -0.22];
        rimP.rod(i < 4 ? L : F, at(0.094), at(i % 3 === 0 ? 0.076 : 0.086), 0.0016);
      }
      rimP.rod(T, [0.364, 0.716, 0.016], [0.364, 0.716, 0.026], 0.062, 24);
      rimP.box(A, 0.364, 0.615, 0.014, 0.036, 0.044, 0.005);
      rimP.box(L, 0.356, 0.615, 0.018, 0.019, 0.017, 0.003);
      rimP.line(L, 0.004, [0.364, 0.761, -0.218], [0.421, 0.707, -0.218]);
    }
    d.bake();
  }
  p.bake();
  q.bake();
  glass.bake();
  rimP.bake();
  function update(s = {}) {
    for (const w of wheels) {
      const contact = s.wheels?.[w.index],
        steer = s.steer || 0;
      w.spin.rotation.x = -(contact?.spin ?? s.spin ?? 0);
      if (w.front) w.knuckle.rotation.y = -steer * (1 + ((contact?.x || 0) * steer) / (2 * axle));
    }
    doors[0].rotation.y = -1.08 * clamp(s.doorL || 0);
    doors[1].rotation.y = 1.08 * clamp(s.doorR || 0);
    proxy.visible = !s.cockpit && !s.detailedCabin;
    windshield.visible = !s.cockpit;
    updateLamps(m, s);
  }
  update();
  return { root, paint: Y, wheels, doors, windshield, update };
}
