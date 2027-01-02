// VR30 shape study from RZ34 open-bonnet photographs. +z aft.
// Keep the panel boundary and the fender aperture sampled on the same grid.
import { Panels, part, color, xyz, points, clamp, smooth } from './zr1.js';
const { sin, cos, PI } = Math;
const front = -2.064,
  back = -0.744;
const width = (z) => 0.49 + (0.23 * (z + 2.205)) / 1.6;
const along = (t) => front + t * (back - front);
export function fixedDeck(p, M, deck) {
  const bridge = (l, r, n) => p.patch(M.paint, 24, n, (u, v) => deck(0.805 * u, l + v * (r - l)));
  bridge(-2.205, front, 4);
  bridge(back, -0.6, 4);
  p.patch(M.paint, 8, 30, (u, v) => {
    const z = along(v),
      w = width(z);
    return deck(w + (0.805 - w) * u, z);
  });
  p.line(M.gap, 0.003, ...points(30, (t) => deck(width(along(t)), along(t))));
  for (const z of [front, back]) p.line(M.gap, 0.0028, ...points(24, (t) => deck(width(z) * t, z)));
}
function skin(hinge, M, deck) {
  const p = new Panels(hinge, 1, hinge.position.toArray());
  for (const s of [-1, 1]) {
    p.side = s;
    const at = (u, v) => deck(width(along(v)) * u, along(v));
    p.patch(M.paint, 24, 30, at);
    const under = (u, v, d = 0.016) => xyz(at(u, v), [0, -d, 0]);
    p.patch(M.paint, 30, 1, (u, v) => under(1, u, 0.016 * v));
    for (const t of [0, 1]) p.patch(M.paint, 24, 1, (u, v) => under(u, t, 0.016 * v));
    p.patch(M.paint, 14, 18, (u, v) => under(u, v));
    p.patch(M.rubber, 12, 12, (u, v) =>
      under(u * (0.819 - 0.22 * Math.max(0, v - 0.8)), 0.125 + 0.737 * v, 0.025),
    );
    for (const f of [0.083, 0.89])
      p.line(M.carbon, 0.014, ...points(10, (t) => under(t * 0.92, f, 0.021)));
    p.line(M.carbon, 0.014, ...points(10, (t) => under(0.879, 0.086 + 0.803 * t, 0.018)));
    for (const t of [0.22, 0.51, 0.8])
      p.line(
        M.trim,
        0.011,
        under(0.798, t - 0.065, 0.03),
        under(0.845, t, 0.03),
        under(0.797, t + 0.075, 0.03),
      );
    p.line(
      M.steel,
      0.007,
      under(0.032, 0.058, 0.02),
      under(0.032, 0.058, 0.057),
      under(0, 0.058, 0.057),
    );
  }
  p.bake();
}
function drivetrain(parent, M, deck) {
  const p = new Panels(parent);
  const black = M.gap,
    steel = M.silver,
    al = M.alloy,
    rubber = M.rubber,
    trim = M.trim;
  const cap = color('Service caps', 0xffc526, 0.05, 0.43);
  const coolant = color('Reservoir', 0xd9ded0, 0.05, 0.34);
  const cover = color('Graphite composite', 0x3c4049, 0.15, 0.52);
  const tube = (mat, r, ...path) =>
    p.line(mat, r, ...points(path.length * 2, (t) => smooth(path, t)));
  const disk = (m, x, y, z, r, h, n = 14) => p.rod(m, [x, y - h, z], [x, y, z], r, n);
  const bolt = (x, y, z) => {
    disk(black, x, y, z, 0.015, 0.006);
    disk(steel, x, y + 0.005, z, 0.009, 0.007, 6);
  };
  const center = (m, w, h, z, l, y) => p.box(m, 0, y, z, w, h, l);
  center(black, 0.97, 0.26, -1.378, 1.318, 0.336);
  center(trim, 0.493, 0.131, -1.331, 0.75, 0.505);
  center(black, 0.448, 0.08, -1.357, 0.706, 0.602);
  center(trim, 0.825, 0.09, -1.978, 0.129, 0.596);
  center(rubber, 0.303, 0.06, -2.026, 0.084, 0.637);
  center(black, 0.092, 0.008, -2.026, 0.045, 0.668);
  center(al, 0.014, 0.015, -2.033, 0.032, 0.673);
  center(trim, 1.313, 0.099, -0.826, 0.16, 0.723);
  for (let i = -14; i <= 14; i++) p.box(black, i * 0.019, 0.775, -0.807, 0.008, 0.006, 0.085);
  // Curved cross member. Its profile and highlight clear both cover and bonnet.
  for (const side of [-1, 1]) {
    p.side = side;
    const inner = (t, d = 0) => xyz(deck(width(along(t)), along(t)), [0, -d, 0]);
    p.patch(M.paint, 30, 1, (u, v) => inner(u, 0.14 * v));
    p.patch(black, 30, 1, (u, v) => xyz(inner(u, 0.13), [-0.16 * v, -0.118 * v, 0]));
    for (const t of [0, 1])
      p.patch(black, 24, 1, (u, v) => xyz(deck(width(along(t)) * u, along(t)), [0, -v * 0.32, 0]));
    p.box(M.paint, 0.45, 0.553, -1.315, 0.079, 0.174, 0.762);
    p.box(black, 0.459, 0.573, -1.355, 0.07, 0.123, 0.766);
    p.solid(
      trim,
      [
        [0.289, 0.728, -0.784],
        [0.592, 0.749, -0.784],
        [0.602, 0.706, -1.049],
        [0.441, 0.697, -1.034],
        [0.329, 0.707, -0.982],
      ],
      [0, 0.034, 0],
    );
    p.line(rubber, 0.013, [0.32, 0.741, -0.98], [0.449, 0.725, -1.044], [0.6, 0.735, -1.068]);
    disk(M.paint, 0.486, 0.712, -1.27, 0.107, 0.089, 20);
    disk(black, 0.486, 0.722, -1.27, 0.076, 0.012);
    disk(trim, 0.486, 0.735, -1.27, 0.056, 0.019);
    for (const t of [0, 2.094, 4.188]) bolt(0.486 + 0.064 * sin(t), 0.735, -1.27 + 0.064 * cos(t));
    const bar = (t, d, y) => [0.47 * t, 0.762 - 0.018 * t * t + y, -1.4 + 0.125 * t ** 4 + d];
    p.patch(M.piano, 18, 1, (u, v) => bar(u, v * 0.038 - 0.019, 0));
    for (const d of [-0.019, 0.019]) p.patch(trim, 18, 1, (u, v) => bar(u, d, -0.028 * v));
    p.line(al, 0.002, ...points(14, (t) => bar(t, -0.019, 0)));
    // Sculpted V-bank shroud with centre notch.
    const skin = [
      [0, 0.659, -1.526],
      [0.089, 0.659, -1.526],
      [0.127, 0.652, -1.674],
      [0.252, 0.648, -1.674],
      [0.309, 0.68, -1.46],
      [0.288, 0.721, -1.11],
      [0.189, 0.742, -0.947],
      [0, 0.742, -0.947],
    ];
    p.solid(cover, skin, [0, -0.076, 0], trim);
    p.line(al, 0.004, skin[1], skin[2], skin[3], skin[4], skin[5], skin[6]);
    p.solid(
      trim,
      [
        [0.123, 0.668, -1.597],
        [0.193, 0.666, -1.606],
        [0.197, 0.724, -1.113],
        [0.12, 0.742, -0.973],
      ],
      [0, -0.017, 0],
    );
    disk(black, 0.157, 0.687, -1.498, 0.018, 0.011);
    disk(al, 0.157, 0.689, -1.498, 0.009, 0.015, 8);
    disk(black, 0.156, 0.736, -1.086, 0.018, 0.016);
    disk(al, 0.156, 0.738, -1.086, 0.009, 0.023, 8);
    for (let i = 0; i < 3; i++) {
      const z = -1.49 + i * 0.131;
      p.box(al, 0.292, 0.531, z, 0.072, 0.109, 0.088);
      tube(
        steel,
        0.014,
        [0.265, 0.572, z],
        [0.32, 0.626, z],
        [0.353, 0.592, z + 0.045],
        [0.365, 0.469, z + 0.053],
      );
      tube(rubber, 0.019, [0.291, 0.594, z], [0.355, 0.606, z - 0.024], [0.393, 0.543, z - 0.085]);
    }
    // Twin air filter boxes, intake runners, and bolted support flanges.
    p.solid(
      trim,
      [
        [0.253, 0.604, -1.888],
        [0.492, 0.601, -1.886],
        [0.461, 0.633, -1.657],
        [0.325, 0.637, -1.688],
      ],
      [0, -0.104, 0],
    );
    for (let i = 0; i < 5; i++) {
      const x = 0.313 + 0.034 * i;
      p.line(rubber, 0.01, [x, 0.616, -1.864], [x, 0.647, -1.728]);
    }
    for (const x of [0.281, 0.466]) bolt(x, 0.616, -1.866);
    tube(
      rubber,
      0.038,
      [0.392, 0.586, -1.725],
      [0.409, 0.632, -1.563],
      [0.405, 0.634, -1.43],
      [0.333, 0.487, -1.359],
    );
    for (const z of [-1.562, -1.472])
      p.rod(al, [0.407, 0.634, z], [0.407, 0.634, z + 0.014], 0.041, 12);
    tube(
      steel,
      0.011,
      [0.366, 0.603, -1.116],
      [0.394, 0.685, -1.249],
      [0.389, 0.701, -1.356],
      [0.324, 0.682, -1.416],
      [0.264, 0.64, -1.474],
    );
    tube(
      rubber,
      0.022,
      [0.331, 0.56, -1.534],
      [0.241, 0.566, -1.704],
      [0.214, 0.521, -1.831],
      [0.206, 0.475, -1.971],
    );
    tube(
      rubber,
      0.029,
      [0.055, 0.549, -1.546],
      [0.093, 0.591, -1.697],
      [0.147, 0.574, -1.789],
      [0.153, 0.532, -1.898],
    );
    for (const x of [0.094, 0.343]) bolt(x, 0.646, -1.997);
    p.box(rubber, 0.492, 0.638, -1.512, 0.061, 0.097, 0.147);
    for (let i = 0; i < 4; i++) p.box(trim, 0.491, 0.689, -1.56 + i * 0.031, 0.048, 0.007, 0.01);
    tube(
      steel,
      0.011,
      [0.438, 0.546, -1.11],
      [0.464, 0.651, -1.146],
      [0.422, 0.655, -1.248],
      [0.441, 0.641, -1.415],
      [0.467, 0.646, -1.475],
      [0.46, 0.605, -1.671],
    );
    tube(
      rubber,
      0.012,
      [0.108, 0.506, -1.636],
      [0.175, 0.534, -1.724],
      [0.253, 0.548, -1.853],
      [0.327, 0.563, -1.827],
    );
    disk(steel, 0.105, 0.601, -1.729, 0.046, 0.088);
    disk(trim, 0.105, 0.605, -1.729, 0.035, 0.008);
    disk(al, 0.105, 0.612, -1.729, 0.022, 0.011);
    tube(
      steel,
      0.023,
      [0.082, 0.59, -1.73],
      [0.052, 0.604, -1.702],
      [0.015, 0.642, -1.619],
      [0.017, 0.636, -1.538],
    );
    for (let i = 0; i < 3; i++)
      p.rod(al, [0.015, 0.633, -1.589 + i * 0.021], [0.015, 0.639, -1.579 + i * 0.021], 0.026, 12);
  }
  p.side = 1;
  // Front reservoirs, filler caps, oil dipstick and branding.
  p.box(coolant, -0.035, 0.552, -1.841, 0.193, 0.114, 0.12);
  for (const x of [-0.098, 0.127]) {
    disk(coolant, x, 0.601, -1.849, 0.064, 0.142, 16);
    disk(trim, x, 0.618, -1.849, 0.039, 0.023);
    disk(steel, x, 0.626, -1.849, 0.032, 0.012, 12);
    disk(cap, x, 0.629, -1.849, 0.022, 0.005);
    p.box(black, x, 0.632, -1.849, 0.019, 0.004, 0.005);
  }
  disk(black, -0.223, 0.682, -1.468, 0.04, 0.04);
  p.box(trim, -0.223, 0.685, -1.468, 0.059, 0.014, 0.015);
  tube(al, 0.009, [0.066, 0.501, -1.625], [0.087, 0.554, -1.663], [0.086, 0.643, -1.671]);
  p.line(
    cap,
    0.006,
    ...points(14, (t) => [
      0.086 + 0.022 * cos(2 * PI * t),
      0.664 + 0.022 * sin(2 * PI * t),
      -1.671,
    ]),
  );
  // Front camera faces +Z, so glyphs read from +X to -X.
  const glyph = (x, z, y, d, ...pts) =>
    p.line(steel, d, ...pts.map(([u, v]) => [x - u, y - v * 0.116, z - v]));
  glyph(0.068, -1.205, 0.73, 0.006, [0, 0], [0.026, 0.061], [0.052, 0]);
  glyph(
    -0.052,
    -1.205,
    0.73,
    0.006,
    [0, 0],
    [-0.022, 0],
    [-0.039, 0.025],
    [-0.039, 0.061],
    [0, 0.061],
    [0, 0.031],
    [-0.039, 0.031],
  );
  for (let i = 0; i < 9; i++) p.box(al, 0.081 - 0.02 * i, 0.72, -1.294, 0.013, 0.009, 0.012);
  p.line(
    steel,
    0.003,
    ...points(26, (t) => [
      0.036 * cos(2 * PI * t),
      0.677 + 0.005 * sin(2 * PI * t),
      -1.463 + 0.036 * sin(2 * PI * t),
    ]),
  );
  p.box(al, 0, 0.685, -1.463, 0.088, 0.006, 0.017);
  p.bake();
}
export function bonnet(root, M, deck) {
  const hood = part(root, 'Bonnet', [0, 0.84, back]),
    engine = part(root, 'VR30DDTT');
  skin(hood, M, deck);
  function update(value) {
    const t = clamp(value);
    hood.rotation.x = t * 1.08;
    engine.visible = t > 0;
    if (t && !engine.children.length) drivetrain(engine, M, deck);
  }
  return { hood, engine, update };
}
