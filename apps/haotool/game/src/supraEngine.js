// US A90 3.0. Shape study of the stock twin-brace layout, dimensions estimated.
// Deck positions are shared by the fixed perimeter, bonnet skin and bay walls.
import { part, Panels, points, smooth, clamp, xyz, color } from './zr1.js';
const { PI, sin, cos } = Math;
const nose = -2.068,
  cowl = -0.732;
const z = (v) => nose + (cowl - nose) * v;
const width = (v) => 0.721 + 0.074 * sin(PI * v * 0.82);
function skin(deck, u, v, d = 0) {
  return xyz(deck(u * width(v), z(v)), [0, -d, 0]);
}
export function fixedDeck(p, M, deck) {
  for (const [a, b] of [
    [-2.228, nose],
    [cowl, -0.56],
  ]) {
    p.patch(M.paint, 24, 5, (u, v) => deck(0.805 * u, a + (b - a) * v));
  }
  p.patch(M.paint, 5, 32, (u, v) => deck(width(v) + u * (0.805 - width(v)), z(v)));
  p.line(M.gap, 0.0028, ...points(32, (v) => skin(deck, 1, v)));
  for (const v of [0, 1]) p.line(M.gap, 0.0028, ...points(24, (u) => skin(deck, u, v)));
}
export function bonnet(root, M, deck) {
  const hood = part(root, 'Clamshell', [0, 0.85, cowl]),
    engine = part(root, 'B58 straight six');
  const p = new Panels(hood, 1, hood.position.toArray());
  for (const side of [-1, 1]) {
    p.side = side;
    const at = (u, v, d = 0) => skin(deck, u, v, d);
    p.patch(M.paint, 24, 32, (u, v) => at(u, v));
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
        const y = 0.85 - 0.063 * cos(1.17 * t) + 0.59 * sin(1.17 * t) - strut.position.y;
        const z = cowl - 0.063 * sin(1.17 * t) - 0.59 * cos(1.17 * t) - strut.position.z;
        strut.rotation.x = Math.atan2(z, y);
        strut.scale.y = Math.hypot(y, z);
      }
  };
  return { engine, hood, update };
}
function build(engine, M, deck) {
  const p = new Panels(engine);
  const K = M.gap,
    S = M.silver,
    A = M.alloy,
    R = M.rubber,
    T = M.trim,
    B = M.piano;
  const graphite = color('Satin engine cover', 0x42434a, 0.22, 0.49);
  const rib = color('Vane', 0x636469, 0.28, 0.47);
  const amber = color('Coolant warning', 0xffc828, 0.11, 0.39);
  const cap = (m, x, y, z, r, h, n = 16) => p.rod(m, [x, y - h, z], [x, y, z], r, n);
  const bolt = (x, y, z) => {
    cap(K, x, y, z, 0.019, 0.012, 10);
    cap(S, x, y + 0.009, z, 0.011, 0.011, 6);
  };
  const hose = (m, r, ...path) => p.line(m, r, ...points(path.length * 2, (t) => smooth(path, t)));
  p.box(K, 0, 0.377, -1.353, 0.95, 0.21, 1.369);
  p.box(T, 0, 0.541, -1.281, 0.562, 0.19, 0.752);
  p.box(R, 0, 0.695, -0.849, 1.41, 0.137, 0.212);
  p.box(T, 0, 0.583, -1.887, 1.275, 0.075, 0.184);
  p.box(K, 0, 0.628, -1.938, 0.107, 0.02, 0.056);
  p.box(A, 0, 0.639, -1.943, 0.031, 0.012, 0.035);
  for (const side of [-1, 1]) {
    p.side = side;
    const at = (u, v, d) => skin(deck, u, v, d);
    p.patch(T, 32, 1, (u, v) => at(1 - 0.425 * v, u, 0.29 * v));
    p.patch(T, 8, 14, (u, v) => at(0.83 + u * 0.17, v, 0.069));
    for (const t of [0, 1]) p.patch(K, 24, 1, (u, v) => at(u, t, 0.36 * v));
    p.patch(T, 16, 6, (u, v) => at(u, v * (0.071 + 0.172 * u ** 3), 0.024));
    p.patch(R, 16, 4, (u, v) => at(u, 0.92 + 0.08 * v, 0.047));
    p.patch(M.paint, 16, 1, (u, v) => at(0.973 + u * 0.027, v, 0.015));
    p.line(R, 0.012, ...points(15, (u) => at(0.954, u, 0.024)));
    p.line(B, 0.009, ...points(9, (u) => at(u, 0.069 + 0.172 * u ** 3, 0.023)));
    for (let i = 0; i < 16; i++) p.box(K, 0.019 + i * 0.034, 0.799, -0.804, 0.017, 0.006, 0.055);
    for (let i = 0; i < 2; i++) bolt(0.134 + i * 0.118, 0.636, -1.888);
    for (let i = 0; i < 3; i++)
      p.line(R, 0.005, at(0.176 + i * 0.07, 0.01, 0.025), at(0.135 + i * 0.07, 0.074, 0.022));
    // Domed tower, triangulation link, and molded transverse firewall brace.
    cap(M.paint, 0.56, 0.706, -1.267, 0.133, 0.036);
    cap(M.paint, 0.728, 0.701, -1.253, 0.093, 0.018);
    cap(B, 0.56, 0.718, -1.267, 0.082, 0.035);
    cap(T, 0.56, 0.729, -1.267, 0.058, 0.029);
    cap(K, 0.56, 0.733, -1.267, 0.019, 0.01);
    for (const a of [0, 2.094, 4.189]) bolt(0.56 + 0.089 * cos(a), 0.72, -1.267 + 0.089 * sin(a));
    hose(
      R,
      0.052,
      [0, 0.753, -0.904],
      [0.276, 0.752, -0.915],
      [0.4, 0.742, -0.96],
      [0.557, 0.724, -1.112],
      [0.706, 0.715, -1.154],
    );
    hose(
      T,
      0.011,
      [0, 0.802, -0.904],
      [0.276, 0.801, -0.915],
      [0.4, 0.791, -0.96],
      [0.557, 0.773, -1.112],
      [0.706, 0.764, -1.154],
    );
    p.rod(S, [0.569, 0.739, -1.328], [0.334, 0.649, -1.874], 0.024, 12);
    for (const [x, y, d] of [
      [0.569, 0.739, -1.328],
      [0.334, 0.649, -1.874],
    ]) {
      p.box(S, x, y, d, 0.07, 0.023, 0.063);
      bolt(x, y + 0.014, d);
    }
    const ram = new Panels(part(engine, 'Gas spring', [side * 0.73, 0.702, -1.595]));
    ram.rod(B, [0, 0, 0], [0, 0.48, 0], 0.014);
    ram.rod(S, [0, 0.48, 0], [0, 1, 0], 0.007);
    ram.bake();
    // Cylinder head flanges. Hoses vanish under the taper of the cover.
    p.box(A, 0.292, 0.584, -1.361, 0.115, 0.113, 0.491);
    for (let i = 0; i < 6; i++) {
      p.box(T, 0.351, 0.588, -1.504 + 0.058 * i, 0.05, 0.091, 0.027);
      bolt(0.328, 0.641, -1.511 + i * 0.061);
    }
    hose(
      R,
      0.036,
      [0.403, 0.553, -1.089],
      [0.388, 0.613, -1.49],
      [0.321, 0.598, -1.689],
      [0.174, 0.542, -1.747],
      [0.063, 0.494, -1.628],
    );
    for (let j = 0; j < 9; j++)
      p.rod(
        j === 0 || j === 8 ? A : B,
        [0.34 - j * 0.008, 0.59, -1.66 - 0.008 * j],
        [0.334 - j * 0.008, 0.588, -1.666 - 0.008 * j],
        0.046,
        12,
      );
    hose(
      B,
      0.018,
      [0.242, 0.558, -1.812],
      [0.37, 0.57, -1.816],
      [0.526, 0.564, -1.762],
      [0.61, 0.559, -1.592],
    );
  }
  p.side = 1;
  // Airbox, coolant expansion chamber, charge ducts and positive terminal.
  p.solid(
    graphite,
    [
      [0.438, 0.646, -1.72],
      [0.622, 0.66, -1.75],
      [0.699, 0.65, -1.633],
      [0.62, 0.671, -1.401],
      [0.409, 0.67, -1.432],
    ],
    [0, -0.077, 0],
    B,
  );
  p.box(T, 0.488, 0.67, -1.535, 0.108, 0.037, 0.188);
  for (let i = 0; i < 6; i++) p.box(B, 0.488, 0.69, -1.59 + i * 0.022, 0.09, 0.007, 0.011);
  hose(
    A,
    0.013,
    [-0.503, 0.603, -1.523],
    [-0.488, 0.662, -1.49],
    [-0.4, 0.669, -1.41],
    [-0.394, 0.666, -1.276],
  );
  hose(
    T,
    0.022,
    [0.383, 0.57, -1.392],
    [0.383, 0.657, -1.351],
    [0.38, 0.66, -1.191],
    [0.392, 0.624, -1.079],
  );
  for (let i = 0; i < 9; i++)
    p.rod(B, [0.38, 0.659, -1.327 + i * 0.012], [0.38, 0.659, -1.32 + i * 0.012], 0.025, 10);
  p.box(M.red, 0.46, 0.712, -1.091, 0.063, 0.04, 0.079);
  p.box(R, -0.467, 0.631, -1.078, 0.166, 0.15, 0.257);
  hose(
    T,
    0.051,
    [-0.364, 0.611, -1.036],
    [-0.397, 0.684, -1.111],
    [-0.409, 0.663, -1.314],
    [-0.449, 0.585, -1.556],
  );
  for (const [x, d, r] of [
    [-0.513, -1.641, 0.107],
    [-0.411, -1.754, 0.056],
    [0.278, -1.744, 0.061],
  ]) {
    cap(T, x, 0.612, d, r, 0.118);
    cap(K, x, 0.63, d, r * 0.71, 0.039, 12);
    cap(R, x, 0.64, d, r * 0.63, 0.018, 12);
    p.box(T, x, 0.644, d, 0.98 * r, 0.012, 0.019);
    if (x < 0)
      for (const dx of [-0.018, 0, 0.018])
        p.box(amber, x + dx, 0.644, d - 0.022, 0.009, 0.005, 0.01);
  }
  // Longitudinal cover. Radius rolls down into the intake, taper at nose.
  const top = (a, v, h = 0) => {
    const w = 0.319 - 0.121 * (1 - v) ** 5 - 0.039 * v ** 4;
    return [
      w * a,
      0.642 +
        0.108 * v +
        0.019 * sin(PI * v) -
        0.056 * a ** 6 -
        0.014 * Math.min(1, Math.max(0, (a - 0.39) * 17)) +
        h,
      -1.714 + 0.779 * v,
    ];
  };
  for (const side of [-1, 1]) {
    p.side = side;
    p.patch(graphite, 22, 22, top);
    p.patch(T, 22, 1, (u, v) => top(1, u, -v * 0.132));
    for (const t of [0, 1]) p.patch(T, 22, 1, (u, v) => top(u, t, -v * 0.106));
    for (const [a, b] of side > 0
      ? [
          [0.289, 0.59],
          [0.724, 1],
        ]
      : [[0.289, 1]]) {
      p.patch(M.red, 1, 12, (u, v) =>
        top(
          0.135 + (0.042 * u - 0.021) * clamp((v * (b - a) + a - 0.289) * 19),
          a + (b - a) * v,
          0.005,
        ),
      );
    }
    p.line(rib, 0.004, ...points(10, (t) => top(0.44 + 0.426 * t, 0.318 + 0.11 * t, 0.004)));
  }
  p.side = -1;
  for (let i = 0; i < 7; i++) {
    const t = 0.408 + 0.071 * i;
    p.patch(rib, 7, 2, (u, v) =>
      top(0.48 + 0.358 * u, t + u * 0.079 + v * 0.046, 0.004 + 0.008 * v),
    );
    p.line(T, 0.005, ...points(6, (u) => top(0.48 + 0.358 * u, t + u * 0.079 + 0.046, 0.012)));
  }
  p.side = 1;
  cap(K, 0.046, 0.747, -1.202, 0.054, 0.04, 22);
  cap(T, 0.046, 0.751, -1.202, 0.038, 0.015);
  p.box(R, 0.046, 0.758, -1.202, 0.049, 0.012, 0.013);
  const oval = (rx, rz, h) =>
    p.line(
      S,
      0.0035,
      ...points(26, (t) => [
        rx * sin(2 * PI * t),
        0.675 + 0.144 * (rz * cos(2 * PI * t) + h),
        -1.556 + rz * cos(2 * PI * t) + h,
      ]),
    );
  oval(0.055, 0.04, 0);
  oval(0.017, 0.036, 0);
  oval(0.045, 0.016, 0.015);
  p.bake();
}
