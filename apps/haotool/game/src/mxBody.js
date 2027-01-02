// US ND Club soft top down. Y up, front -Z, axle midpoint is zero.
import { withBeams, updateLamps } from './bodyLamps.js';
import { Group } from 'three';
import { part, Panels, palette, wheel, mix, smooth, clamp } from './zr1.js';
const { sin, cos, PI, abs, max, sqrt } = Math;
import { mxDatum } from './mxSpec.js';
export { mxDatum };
const { axle, r, nose, tail } = mxDatum;
// Height at hood centre, crest, max width
function form(z) {
  const a = Math.exp(-(((z + axle) / 0.45) ** 2)),
    b = Math.exp(-(((z - axle) / 0.5) ** 2));
  const w =
    0.814 +
    0.052 * a +
    0.0534 * b -
    0.156 * clamp((-z - 1.45) / 0.455) ** 2 -
    0.103 * clamp((z - 1.52) / 0.49) ** 2;
  const h = 0.602 + 0.166 * clamp((z - nose) / 1.79) + 0.143 * clamp((z - 0.22) / 1.13);
  const crest = h + 0.115 * a + 0.091 * b + 0.03 * sin(PI * clamp((z + 1.3) / 1.4));
  return { w, h, crest };
}
const wrap = (x, z) =>
  z + x * x * (0.37 * clamp((-z - 1.49) / 0.414) ** 2 - 0.255 * clamp((z - 1.54) / 0.471) ** 2);
function deck(z, t) {
  const { w, h, crest } = form(z),
    x = (w - 0.094) * t;
  return [x, h + (crest - h) * t ** 4 + 0.015 * sin(PI * t) ** 2, wrap(x, z)];
}
const cut = 0.355;
function wall(z, t) {
  const { w, crest } = form(z);
  const d = abs(abs(z) - axle);
  const low = d <= cut + 0.0001 ? r + sqrt(max(0, cut ** 2 - d * d)) : 0.174;
  const recess = 0.038 * sin(PI * clamp((z + 0.83) / 1.61)) ** 2;
  const [x, y] = smooth(
    [
      [w - 0.094, crest],
      [w - 0.038, crest - 0.02],
      [w - 0.007, crest - 0.073],
      [w, crest - 0.125],
      [w - 0.016 - recess, 0.55 * low + 0.45 * crest],
      [w - 0.014, low],
    ],
    t,
  );
  return [x, y, wrap(x, z)];
}
export function createMX() {
  const root = new Group(),
    m = withBeams(palette()),
    p = new Panels(part(root, 'Body')),
    wheels = [],
    doors = [];
  const windshield = part(root, 'Windshield'),
    glassP = new Panels(windshield);
  const proxy = part(root, 'Cockpit_LOD'),
    q = new Panels(proxy);
  const { paint: Y, trim: T, gap: K, piano: B, tail: L, glass: G, alloy: A, front: F } = m;
  Y.name = 'Soul Red';
  G.opacity = 0.27;
  Y.color.set(0xc50c20);
  Y.emissive.set(0x2a0101);
  for (const side of [-1, 1]) {
    p.side = q.side = glassP.side = side;
    const pivot = [0.834, 0.23, -0.271],
      door = part(root, 'Door_' + side, [side * pivot[0], pivot[1], pivot[2]]);
    const d = new Panels(door, side, pivot);
    doors.push(door);
    const amber = m.amber[side > 0 ? 1 : 0];
    for (const [i, front] of [true, false].entries()) {
      wheels.push(
        wheel(root, m, side, front, {
          radius: r,
          width: 0.205,
          track: mxDatum.tracks[i],
          axle,
          rim: 0.2159,
          disc: 0.14,
        }),
      );
    }
    for (const [a, b] of [
      [nose, -0.21],
      [0.96, tail],
    ])
      p.patch(Y, 30, 20, (u, v) => deck(a + (b - a) * u, v));
    const frontEdge = -0.263,
      rearEdge = 0.707;
    for (const [g, start, end] of [
      [d, -0.21, rearEdge],
      [p, rearEdge + 0.004, 0.96],
    ]) {
      g.patch(B, 18, 4, (u, v) => deck(start + (end - start) * u, 0.916 + 0.084 * v));
      g.patch(T, 18, 5, (u, v) => {
        const [x, y, z] = deck(start + (end - start) * u, 0.916);
        return [x - 0.024 * sin(v * PI), y * (1 - v) + (g === p ? 0.68 : 0.201) * v, z];
      });
    }
    for (const z of [frontEdge, rearEdge]) {
      d.patch(T, 6, 18, (u, v) =>
        mix(wall(z, v), [0.668, form(z).crest * (1 - v) + 0.201 * v, z], u),
      );
      p.patch(K, 6, 18, (u, v) =>
        mix(
          wall(z + (z < 0 ? -0.004 : 0.004), v),
          [0.662, form(z).crest * (1 - v) + 0.2 * v, z + (z < 0 ? -0.004 : 0.004)],
          u,
        ),
      );
    }
    d.rod(A, [0.635, 0.685, 0.03], [0.636, 0.692, 0.158], 0.009);
    d.rod(T, [0.646, 0.54, 0.034], [0.633, 0.547, 0.405], 0.032);
    d.rod(Y, [0.653, 0.745, 0.011], [0.652, 0.75, 0.572], 0.024);
    q.box(K, 0.31, 0.397, 0.28, 0.62, 0.13, 1.01);
    q.box(T, 0.31, 0.618, 0.852, 0.62, 0.419, 0.074);
    q.box(T, 0.35, 0.556, 0.382, 0.398, 0.117, 0.461);
    q.box(B, 0.084, 0.603, 0.392, 0.168, 0.165, 0.797);
    q.box(A, 0.072, 0.693, 0.294, 0.144, 0.008, 0.111);
    if (side < 0) {
      q.rod(K, [0, 0.69, 0.298], [0, 0.768, 0.298], 0.022);
      q.rod(A, [0, 0.76, 0.298], [0, 0.794, 0.298], 0.031, 12);
    }
    q.box(T, 0.351, 0.643, -0.158, 0.702, 0.316, 0.17);
    for (const x of [0.139, 0.553]) q.rod(A, [x, 0.75, -0.089], [x, 0.75, -0.059], 0.035, 18);
    q.box(A, 0.084, 0.893, -0.095, 0.168, 0.076, 0.011);
    q.box(B, 0.075, 0.893, -0.088, 0.15, 0.058, 0.003);
    q.box(T, 0.375, 0.799, -0.14, 0.41, 0.097, 0.175);
    const intervals = [nose, -axle - cut, -axle + cut, axle - cut, axle + cut, tail];
    for (let j = 0; j < 5; j++) {
      const z = (u) =>
        intervals[j] + (intervals[j + 1] - intervals[j]) * (j % 2 ? 0.5 - 0.5 * cos(PI * u) : u);
      if (j === 2) {
        for (const [g, start, end, n] of [
          [p, z(0), frontEdge - 0.004, 18],
          [d, frontEdge, rearEdge, 30],
          [p, rearEdge + 0.004, z(1), 8],
        ])
          g.patch(Y, n, 18, (u, v) => wall(start + u * (end - start), v));
      } else p.patch(Y, 40, 18, (u, v) => wall(z(u), v));
      if (j % 2) {
        p.patch(K, 40, 2, (u, v) => {
          let [x, y, d] = wall(z(u), 1);
          return [x - v * 0.362, y, d];
        });
        p.patch(Y, 40, 3, (u, v) => {
          let [x, y, d] = wall(z(u), 1);
          return [x - v * 0.018, y - 0.002 * v, d];
        });
        for (const t of [0, 1]) {
          const [x, y, d] = wall(z(t), 1);
          p.face(K, [x, y, d], [x - 0.329, y, d], [x - 0.329, 0.145, d], [x, 0.145, d]);
        }
      }
    }
    p.box(K, 0.235, 0.222, 0.06, 0.47, 0.15, 3.55);
    p.box(K, 0.64, 0.181, 0, 0.262, 0.064, 1.54);
    p.box(B, 0.79, 0.162, 0, 0.068, 0.041, 1.56);
    d.rod(Y, [0.813, 0.679, 0.433], [0.82, 0.691, 0.583], 0.018, 12);
    d.rod(B, [0.765, 0.749, -0.084], [0.918, 0.851, -0.089], 0.027);
    d.rod(B, [0.886, 0.877, -0.084], [0.998, 0.887, -0.095], 0.057, 12, 0.04);
    d.rod(A, [0.94, 0.878, -0.083], [0.94, 0.878, -0.029], 0.044, 16);
    d.bake();
    // Windscreen bow and A-pillars
    const glass = (u, v) => [
      u * (0.713 - 0.116 * v),
      0.769 + 0.427 * v + 0.023 * (1 - u * u),
      -0.219 + 0.493 * v - 0.093 * (1 - u * u),
    ];
    glassP.patch(G, 24, 12, glass);
    p.line(B, 0.032, ...Array.from({ length: 12 }, (_, i) => glass(i / 11, 1)));
    p.line(B, 0.038, glass(1, 0), glass(1, 1));
    p.line(T, 0.021, glass(0, 0), glass(1, 0));
    // Open cockpit, twin rollover hoops, bolsters, floor and steering
    p.box(K, 0.33, 0.853, 0.896, 0.66, 0.08, 0.225);
    q.box(T, 0.34, 0.798, -0.134, 0.68, 0.101, 0.187);
    q.box(B, 0.325, 0.826, 0.018, 0.304, 0.096, 0.12);
    p.patch(B, 24, 2, (u, v) => [
      0.35 + (0.175 - 0.03 * v) * cos(u * PI),
      0.879 + (0.217 - 0.035 * v) * sin(u * PI),
      0.83,
    ]);
    p.line(
      T,
      0.024,
      ...Array.from({ length: 16 }, (_, i) => [
        0.35 + 0.17 * cos((i * PI) / 15),
        0.87 + 0.211 * sin((i * PI) / 15),
        0.82,
      ]),
    );
    q.patch(T, 22, 12, (u, v) => [
      0.359 + (0.204 - 0.067 * v) * (2 * u - 1),
      0.574 + 0.484 * v - 0.016 * (2 * u - 1) ** 2,
      0.59 + 0.101 * v - 0.088 * (2 * u - 1) ** 2,
    ]);
    q.box(T, 0.362, 1.021, 0.684, 0.233, 0.125, 0.104);
    q.line(
      K,
      0.023,
      [0.223, 0.83, 0.49],
      [0.237, 1.02, 0.605],
      [0.46, 1.02, 0.605],
      [0.492, 0.83, 0.49],
    );
    if (side === -1)
      q.line(
        B,
        0.019,
        ...Array.from({ length: 25 }, (_, i) => [
          0.351 + 0.171 * cos((i * PI) / 12),
          0.84 + 0.158 * sin((i * PI) / 12),
          0.097 + 0.045 * sin((i * PI) / 12),
        ]),
      );
    q.box(K, 0.093, 0.896, -0.123, 0.186, 0.108, 0.042);
    // Curved aprons, swept headlight and single round LED tail
    for (const front of [true, false]) {
      const z = front ? nose : tail;
      p.patch(Y, 28, 16, (u, v) => {
        const a = u < 0.83 ? deck(z, u / 0.83) : wall(z, ((u - 0.83) / 0.17) * 0.55);
        return [
          a[0],
          a[1] * (1 - v) + 0.154 * v,
          a[2] + (front ? 1 : -1) * (0.05 * v ** 4 + 0.025 * (1 - v) ** 5),
        ];
      });
    }
    const noseZ = (x) => wrap(x, nose) - 0.002;
    p.patch(K, 22, 10, (u, v) => {
      const x = u * (0.482 + 0.063 * sin(PI * v) - 0.095 * v);
      return [x, 0.214 + 0.213 * v + 0.042 * u * u, noseZ(x) - 0.006];
    });
    for (let i = 0; i < 5; i++)
      p.line(
        T,
        0.005,
        ...Array.from({ length: 14 }, (_, j) => {
          const x = j * (0.036 - 0.001 * i);
          return [x, 0.241 + 0.038 * i + 0.092 * x * x, noseZ(x) - 0.008];
        }),
      );
    for (const front of [true, false]) {
      const z = front ? nose - 0.005 : tail + 0.009,
        h = front ? 0.526 : 0.744;
      p.line(
        A,
        0.004,
        ...Array.from({ length: 13 }, (_, i) => [
          0.05 * sin((i * PI) / 12),
          h + 0.037 * cos((i * PI) / 12),
          z,
        ]),
      );
      p.line(A, 0.003, [0, h - 0.013, z], [0.018, h + 0.007, z], [0.046, h + 0.014, z]);
    }
    p.patch(B, 24, 2, (u, v) => [
      u * 0.668,
      0.164 + 0.044 * u * u + 0.017 * v,
      noseZ(u * 0.668) + 0.03 * v,
    ]);
    const lamp = (u, v) => {
      const x = 0.393 + 0.272 * u;
      return [x, 0.491 + 0.094 * u + 0.054 * (v - 0.5) * sin(PI * u) ** 0.5 * 2, noseZ(x) - 0.014];
    };
    p.patch(B, 24, 8, lamp);
    p.line(F, 0.009, ...Array.from({ length: 15 }, (_, i) => lamp(0.12 + i * 0.059, 0.22)));
    p.rod(m.high, [0.46, 0.523, noseZ(0.46) - 0.018], [0.46, 0.523, noseZ(0.46) - 0.033], 0.02, 16);
    p.line(amber, 0.009, lamp(0.68, 0.65), lamp(0.89, 0.65));
    p.rod(
      m.low,
      [0.515, 0.542, noseZ(0.515) - 0.017],
      [0.515, 0.542, noseZ(0.515) - 0.03],
      0.031,
      18,
    );
    p.line(
      B,
      0.019,
      [0, 0.914, tail - 0.021],
      [0.47, 0.91, tail - 0.073],
      [0.64, 0.909, tail - 0.119],
    );
    p.line(m.stop, 0.012, [0, 0.926, 1.342], [0.16, 0.926, 1.342]);
    const z = wrap(0.501, tail);
    p.rod(B, [0.501, 0.729, z - 0.066], [0.501, 0.729, z + 0.029], 0.102, 32);
    p.line(
      L,
      0.016,
      ...Array.from({ length: 25 }, (_, i) => [
        0.501 + 0.076 * cos((i * PI) / 12),
        0.729 + 0.076 * sin((i * PI) / 12),
        z + 0.032,
      ]),
    );
    p.face(
      B,
      [0.487, 0.799, z + 0.017],
      [0.706, 0.789, wrap(0.706, tail) + 0.015],
      [0.661, 0.699, wrap(0.661, tail) + 0.024],
      [0.47, 0.665, z + 0.008],
    );
    p.line(L, 0.012, [0.568, 0.742, z + 0.035], [0.699, 0.761, wrap(0.699, tail) + 0.029]);
    p.line(amber, 0.012, [0.581, 0.723, z + 0.031], [0.677, 0.736, wrap(0.677, tail) + 0.039]);
    p.rod(m.reverse, [0.501, 0.729, z + 0.028], [0.501, 0.729, z + 0.036], 0.036, 20);
    p.box(B, 0.148, 0.496, tail - 0.008, 0.296, 0.143, 0.047);
    p.box(A, 0.117, 0.493, tail + 0.017, 0.234, 0.089, 0.005);
    p.patch(B, 20, 4, (u, v) => [
      u * 0.689,
      0.164 + 0.105 * v + 0.072 * u * u,
      wrap(u * 0.689, tail) + 0.002,
    ]);
    if (side === 1)
      for (const x of [0.431, 0.523]) {
        p.rod(A, [x, 0.23, tail - 0.095], [x, 0.23, tail + 0.008], 0.046, 20);
        p.rod(K, [x, 0.23, tail + 0.008], [x, 0.23, tail + 0.01], 0.038, 20);
      }
  }
  p.bake();
  q.bake();
  glassP.bake();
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
