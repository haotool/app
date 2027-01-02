// S58 dress parts derived from G87 photo references in M2-48.md.
// All positions in local body space. Open-only detail is created on first lift.
import { Panels, part, clamp } from './zr1.js';
import { DoubleSide, MeshStandardMaterial } from 'three';
const lip = -2.083,
  axis = -1.086,
  hy = 0.856;
const series = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const tint = (color, metalness = 0.28, roughness = 0.46) =>
  new MeshStandardMaterial({ color, metalness, roughness, side: DoubleSide });

export function m2Bonnet(root, m, form, F) {
  const hood = part(root, 'Bonnet', [0, hy, axis]),
    engine = part(root, 'S58');
  const lid = new Panels(hood, 1, hood.position.toArray());
  const { paint: Y, gap: K, rubber: rub, alloy: M } = m;
  const deck = (t, u, depth = 0) => {
    const z = lip + (axis - lip) * u;
    const [x, y, z0] = form(z, t * (0.346 + 0.034 * u));
    return [x, y - depth, z0];
  };
  const wing = (p, side) => {
    for (const [a, b] of [
      [F, lip],
      [axis, -1.06],
    ])
      p.patch(Y, 30, 3, (t, u) => form(a + (b - a) * u, t * 0.4));
    p.patch(Y, 6, 34, (t, u) => form(lip + (axis - lip) * u, 0.4 - t * (0.054 - 0.034 * u)));
    lid.side = side;
    lid.patch(Y, 28, 34, deck);
    lid.patch(Y, 14, 16, (t, u) => deck(t, u, 0.014));
    lid.patch(rub, 14, 12, (t, u) =>
      deck(t * (0.81 + 0.061 * Math.sin(u * Math.PI)), 0.092 + 0.82 * u, 0.018),
    );
    for (const u of [0, 1]) {
      lid.patch(Y, 28, 1, (t, d) => deck(t, u, d * 0.014));
      lid.line(K, 0.0026, ...series(28, (t) => deck(t, u)));
      lid.line(Y, 0.012, ...series(16, (t) => deck(t, 0.04 + 0.919 * u, 0.019)));
    }
    lid.patch(Y, 34, 1, (u, d) => deck(1, u, d * 0.014));
    lid.line(K, 0.0026, ...series(34, (u) => deck(1, u)));
    for (const t of [0.42, 0.92])
      lid.line(Y, 0.013, ...series(10, (u) => deck(t * (1 - 0.23 * u), 0.11 + 0.77 * u, 0.024)));
    for (const u of [0.21, 0.68, 0.86])
      lid.rod(K, deck(0.95, u, 0.014), deck(0.95, u, 0.03), 0.012);
    lid.line(
      M,
      0.005,
      deck(0.34, 0.045, 0.021),
      deck(0.34, 0.045, 0.046),
      deck(0.4, 0.045, 0.046),
      deck(0.4, 0.045, 0.021),
    );
  };
  const supports = [];
  function update(value) {
    const angle = clamp(value || 0) * 1.18;
    hood.rotation.x = angle;
    engine.visible = angle > 0;
    if (!angle) return;
    if (!engine.children.length) buildBay(engine, m, supports);
    for (const rod of supports) {
      const y = hy - 0.056 * Math.cos(angle) + 0.53 * Math.sin(angle) - rod.position.y;
      const z = axis - 0.056 * Math.sin(angle) - 0.53 * Math.cos(angle) - rod.position.z;
      rod.rotation.x = Math.atan2(z, y);
      rod.scale.y = Math.hypot(y, z);
    }
  }
  return { wing, finish: () => lid.bake(), hood, engine, update };
}

function buildBay(engine, m, supports) {
  const p = new Panels(engine),
    { paint: Y, trim: T, piano: B, rubber: rub, alloy: M, gap: K } = m;
  const black = tint(0x33373d, 0.22, 0.44),
    iron = tint(0x696e75, 0.58, 0.31),
    bolt = tint(0xbdbaba, 0.64, 0.29);
  const red = tint(0xc9261c),
    blue = tint(0x3ba0ee),
    indigo = tint(0x173da8),
    gold = tint(0xe8ac25);
  const cap = (mat, x, y, z, r, h = 0.009, n = 12) => p.rod(mat, [x, y, z], [x, y + h, z], r, n);
  const screw = (x, y, z) => {
    cap(M, x, y, z, 0.014, 0.004);
    cap(bolt, x, y + 0.004, z, 0.009, 0.006, 6);
  };
  const hose = (mat, r, points) => p.line(mat, r, ...points);
  // Dark undertray, bulkhead and cooling pack
  p.box(K, 0, 0.48, -1.584, 1.006, 0.092, 1.113);
  p.box(K, 0, 0.749, -1.121, 1.528, 0.144, 0.138);
  p.box(T, 0, 0.8, -1.125, 1.45, 0.028, 0.105);
  for (let i = -32; i <= 32; i++) p.box(K, i * 0.016, 0.817, -1.116, 0.007, 0.01, 0.08);
  p.box(B, 0, 0.613, -2.071, 1.24, 0.278, 0.104);
  p.box(T, 0, 0.764, -2.066, 1.275, 0.036, 0.128);
  p.box(black, 0, 0.642, -1.557, 0.36, 0.165, 0.708);
  for (const s of [-1, 1]) {
    const strut = part(engine, 'Lift support', [s * 0.641, 0.68, -1.231]),
      gas = new Panels(strut);
    gas.rod(B, [0, 0, 0], [0, 0.59, 0], 0.012, 9);
    gas.rod(bolt, [0, 0.59, 0], [0, 1, 0], 0.006, 8);
    gas.bake();
    supports.push(strut);
    p.side = s;
    p.box(K, 0.687, 0.757, -1.541, 0.056, 0.06, 0.899);
    p.box(Y, 0.637, 0.738, -1.617, 0.099, 0.044, 0.808);
    p.box(B, 0.528, 0.697, -1.575, 0.156, 0.046, 0.798);
    cap(Y, 0.52, 0.697, -1.4, 0.102, 0.049, 20);
    cap(M, 0.52, 0.745, -1.4, 0.065);
    cap(B, 0.52, 0.749, -1.4, 0.053, 0.014, 16);
    for (let i = 0; i < 6; i++)
      screw(
        0.52 + 0.081 * Math.cos((i * Math.PI) / 3),
        0.747,
        -1.4 + 0.081 * Math.sin((i * Math.PI) / 3),
      );
    // Air boxes, concertina couplers and inner pipes
    p.solid(
      black,
      [
        [0.402, 0.716, -1.518],
        [0.521, 0.736, -1.54],
        [0.6, 0.735, -1.805],
        [0.443, 0.715, -1.861],
        [0.4, 0.713, -1.781],
      ],
      [0, -0.15, 0],
      T,
    );
    for (let i = 0; i < 6; i++)
      p.line(T, 0.004, [0.444 + i * 0.022, 0.729, -1.623], [0.435 + i * 0.022, 0.725, -1.773]);
    hose(rub, 0.055, [
      [0.419, 0.658, -1.74],
      [0.322, 0.648, -1.878],
      [0.227, 0.648, -1.928],
      [0.14, 0.622, -1.917],
      [0.106, 0.58, -1.801],
    ]);
    for (let i = 0; i < 10; i++) {
      const x = 0.319 + i * 0.009,
        z = -1.88 + i * 0.012;
      p.rod(i === 9 || !i ? M : B, [x, 0.651, z], [x + 0.004, 0.651, z + 0.006], 0.06, 16);
    }
    for (let j = 0; j < 3; j++)
      hose(j === 1 ? M : T, 0.006, [
        [0.497, 0.733 - j * 0.015, -1.385],
        [0.351, 0.725 - j * 0.015, -1.3],
        [0.224, 0.702 - j * 0.015, -1.345],
      ]);
    for (let i = 0; i < 7; i++) screw(0.08 + i * 0.082, 0.783, -2.017);
    for (let i = 0; i < 2; i++) {
      const x = 0.052 + 0.24 * i;
      p.face(
        K,
        [x, 0.783, -2.031],
        [x + 0.194, 0.783, -2.031],
        [x + 0.15, 0.783, -2.112],
        [x + 0.024, 0.783, -2.112],
      );
      p.line(
        iron,
        0.005,
        [x, 0.783, -2.031],
        [x + 0.194, 0.783, -2.031],
        [x + 0.15, 0.783, -2.112],
        [x + 0.024, 0.783, -2.112],
        [x, 0.783, -2.031],
      );
    }
    // V brace from suspension towers to front latch
    p.solid(
      B,
      [
        [0.495, 0.772, -1.4],
        [0.546, 0.772, -1.4],
        [0.08, 0.782, -1.98],
        [0.024, 0.782, -1.98],
      ],
      [0, -0.02, 0],
      T,
    );
    p.line(iron, 0.0022, [0.495, 0.772, -1.4], [0.024, 0.782, -1.98]);
    screw(0.514, 0.772, -1.416);
    p.rod(B, [0.48, 0.773, -1.397], [0.271, 0.785, -1.185], 0.022, 8);
  }
  p.side = 1;
  p.box(B, 0, 0.777, -1.968, 0.192, 0.014, 0.051);
  screw(0, 0.784, -1.968);
  // Manifold ribs, wiring loom, expansion tank, red terminal, screenwash.
  for (let i = 0; i < 6; i++) {
    const z = -1.365 - i * 0.067;
    hose(T, 0.026, [
      [-0.112, 0.67, z],
      [-0.26, 0.719, z],
      [-0.322, 0.68, z],
      [-0.329, 0.588, z],
    ]);
    hose(iron, 0.003, [
      [-0.123, 0.705, z],
      [-0.266, 0.75, z],
      [-0.337, 0.71, z],
    ]);
  }
  for (let i = 0; i < 7; i++)
    hose(K, 0.004, [
      [-0.22 - i * 0.016, 0.74, -1.3],
      [-0.22 - i * 0.016, 0.746, -1.65],
      [-0.233 - i * 0.016, 0.675, -1.726],
    ]);
  cap(B, 0.33, 0.628, -1.462, 0.086, 0.107, 16);
  cap(K, 0.33, 0.735, -1.462, 0.052, 0.018);
  p.box(gold, 0.33, 0.756, -1.462, 0.048, 0.004, 0.013);
  p.box(red, 0.391, 0.743, -1.322, 0.053, 0.026, 0.044);
  cap(blue, 0.57, 0.741, -1.877, 0.036, 0.021, 16);
  cap(K, -0.324, 0.67, -1.257, 0.035, 0.075);
  p.box(black, -0.44, 0.647, -1.25, 0.124, 0.16, 0.1);
  // Sculpted S58 cover and recessed six ribs with three colour strips.
  const cover = [
    [-0.154, -1.207],
    [0.219, -1.207],
    [0.241, -1.28],
    [0.236, -1.705],
    [0.083, -1.858],
    [-0.099, -1.858],
    [-0.158, -1.814],
  ];
  const top = cover.map(([x, z]) => [x, 0.761, z]);
  const bevel = cover.map(([x, z]) => [x * 1.08, 0.733, -1.54 + (z + 1.54) * 1.052]);
  p.face(black, ...top);
  p.seam(iron, top, bevel, true);
  p.solid(T, bevel, [0, -0.092, 0]);
  p.face(
    T,
    [-0.129, 0.763, -1.313],
    [0.096, 0.763, -1.313],
    [0.105, 0.763, -1.76],
    [0.058, 0.763, -1.823],
    [-0.095, 0.763, -1.823],
    [-0.131, 0.763, -1.79],
  );
  for (const z of [-1.226, -1.291, -1.356, -1.535, -1.6, -1.665]) {
    p.face(
      K,
      [0.12, 0.763, z],
      [0.216, 0.763, z],
      [0.212, 0.763, z - 0.052],
      [0.12, 0.763, z - 0.052],
    );
    p.face(iron, [0.12, 0.768, z], [0.213, 0.767, z - 0.052], [0.12, 0.763, z - 0.052]);
    p.line(
      M,
      0.002,
      [0.12, 0.768, z],
      [0.213, 0.767, z - 0.052],
      [0.12, 0.763, z - 0.052],
      [0.12, 0.768, z],
    );
  }
  for (const [i, mat] of [blue, indigo, red].entries()) {
    const x = -0.056 + i * 0.018;
    p.face(
      mat,
      [x, 0.766, -1.755],
      [x + 0.018, 0.766, -1.755],
      [x + 0.037, 0.766, -1.8],
      [x + 0.019, 0.766, -1.8],
    );
  }
  p.box(B, -0.042, 0.768, -1.627, 0.062, 0.007, 0.231);
  for (let i = 0; i < 8; i++) p.box(black, -0.042, 0.774, -1.54 - i * 0.026, 0.041, 0.006, 0.009);
  p.solid(
    T,
    [
      [-0.482, 0.777, -1.424],
      [0.482, 0.777, -1.424],
      [0.482, 0.777, -1.463],
      [-0.482, 0.777, -1.463],
    ],
    [0, 0.017, 0],
    B,
  );
  p.line(iron, 0.003, [-0.482, 0.794, -1.424], [0.482, 0.794, -1.424]);
  p.bake();
}
