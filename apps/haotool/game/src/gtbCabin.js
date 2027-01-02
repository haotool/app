import { turnArrows, beamIcon, telltales } from './dashLights.js';
// LHD 296 GTB. Y up, -Z forward, units in metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cachedCabin, surface, batch, weave, word, cabinBounce } from './nineCabin.js';
import { createGTB } from './gtb.js';
const V = THREE.Vector3,
  { PI, cos, sin } = Math;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  white = '#f8f9fd',
  blue = '#68daff',
  gold = '#ffce24',
  red = '#ff363d';
export const gtbFrames = {
  2: [[-0.372, 1.017, 0.165], [-0.372, 0.894, -0.84], 57],
  4: [[0, 1.06, 0.43], [0, 0.595, -0.52], 60],
  5: [[0.092, 0.91, -0.092], [0.368, 0.646, -0.55], 32],
  6: [[-0.372, 0.7, 0.182], [-0.372, 0.628, -0.317], 44],
  7: [[0.08, 0.853, 0.128], [0, 0.439, -0.152], 31],
};
const steeringRatio = 11.1;
export const drawGTBDash = cachedCabin(createGTBCabin, createGTB, gtbFrames, steeringRatio);
function screen(c) {
  const { width: w, height: h } = c.canvas;
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [k, color] of [
    [0, '#050407'],
    [0.62, '#101f3a'],
    [0.8, '#16376b'],
    [1, '#080912'],
  ])
    g.addColorStop(k, color);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}
function circle(c, x, y, r, col, w = 2, start = 0, end = PI * 2) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.arc(x, y, r, start, end);
  c.stroke();
}
function fill(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function emblem(c) {
  circle(c, 128, 128, 62, gold, 124);
  circle(c, 128, 128, 122, '#f79c0c', 7);
  // Hand-drawn silhouette in the wheel roundel.
  const outline = [
    [111, 48],
    [108, 32],
    [121, 46],
    [143, 51],
    [161, 74],
    [149, 63],
    [171, 95],
    [162, 92],
    [166, 117],
    [178, 149],
    [190, 138],
    [187, 112],
    [192, 88],
    [210, 79],
    [203, 94],
    [205, 136],
    [194, 157],
    [177, 162],
    [164, 176],
    [150, 181],
    [149, 204],
    [123, 226],
    [118, 219],
    [135, 197],
    [130, 179],
    [102, 190],
    [87, 185],
    [72, 207],
    [66, 201],
    [81, 175],
    [107, 171],
    [117, 151],
    [100, 128],
    [71, 130],
    [50, 109],
    [54, 101],
    [79, 117],
    [105, 107],
    [99, 97],
    [79, 95],
    [69, 85],
    [106, 84],
    [119, 96],
    [120, 71],
    [109, 67],
    [87, 80],
    [78, 73],
    [95, 54],
  ];
  c.fillStyle = '#181410';
  c.beginPath();
  for (const [x, y] of outline) c.lineTo(x, y);
  c.closePath();
  c.fill();
  fill(c, 100, 55, 6, 3, white);
}
function cluster(c, s) {
  screen(c);
  const rpm = s.rpm || 0,
    f = clamp(rpm / (s.redlineRpm || 8500)),
    x = 511,
    y = 171;
  circle(c, x, y, 83, '#091222', 166);
  circle(c, x, y, 150, '#c1d0dd', 4);
  const a = PI * 0.58,
    b = 5.08;
  circle(c, x, y, 157, '#263958', 7, a, a + b);
  // Keep the illuminated sweep aligned with the 0–9 dial needle.
  circle(c, x, y, 157, red, 7, a + (b * (s.redlineRpm || 8500)) / 9000, a + b);
  circle(c, x, y, 157, f > 0.9 ? red : gold, 7, a, a + b * clamp(rpm / 9000));
  for (let i = 0; i <= 90; i++) {
    const v = a + (b * i) / 90,
      col = i >= 80 ? red : white;
    c.save();
    c.translate(x, y);
    c.rotate(v);
    fill(c, 139, 0, i % 10 ? 6 : 10, i % 10 ? 1 : 4, col);
    c.restore();
    if (i % 10 === 0) word(c, i / 10, x + 117 * cos(v), y + 117 * sin(v), 32, col);
  }
  c.save();
  c.translate(x, y);
  c.rotate(a + (b * rpm) / 9000);
  fill(c, 64, -3, 84, 6, red);
  c.restore();
  word(c, Math.round(s.speed || 0), x, 126, 60);
  word(c, 'km/h', x, 162, 17);
  word(c, s.gear || 'P', x, 209, 61, s.upshiftCue ? red : gold);
  word(c, s.manual ? 'MANUAL' : 'AUTO', x, 270, 16);
  word(c, '296 GTB', 151, 79, 39);
  word(c, (s.mode || 'HYBRID').toUpperCase(), 151, 142, 28, blue);
  word(c, Math.round(rpm) + ' RPM', 151, 203, 25);
  const pct = clamp(s.soc ?? 0.9);
  fill(c, 43, 247, 182, 11, '#152037');
  fill(c, 43, 247, pct * 182, 11, '#75f587');
  word(c, Math.round(100 * pct) + '%', 267, 253, 22);
  for (const r of [35, 70, 104]) circle(c, 848, 149, r, '#94a8c4');
  fill(c, 742, 148, 212, 2, blue);
  fill(c, 847, 44, 2, 212, blue);
  const k = (v) => Math.max(-99, Math.min(99, (v || 0) * 6.45));
  circle(c, 848 + k(s.ay), 149 + k(s.ax), 6, gold, 10);
  word(c, ((s.ay || 0) / 9.81).toFixed(2) + ' G', 848, 285, 25);
  beamIcon(c, s, 148, 30);
  turnArrows(c, s, 313, 706, 43);
  if (s.absActive || s.tcsActive) word(c, s.absActive ? 'ABS' : 'TC', 293, 80, 24, gold);
}
function passenger(c, s) {
  screen(c);
  word(c, '296', 83, 59, 42);
  word(c, 'GTB', 173, 59, 40, red);
  word(c, 'V6  /  PHEV', 127, 103, 22);
  const f = clamp((s.rpm || 0) / (s.redlineRpm || 8500));
  for (let i = 0; i < 42; i++)
    fill(
      c,
      264 + i * 8,
      44 - 22 * sin((i * PI) / 42),
      6,
      13,
      i < f * 42 ? (i > 33 ? red : gold) : '#4a5469',
    );
  word(c, Math.round(s.speed || 0), 386, 90, 70);
  word(c, 'km/h', 481, 108, 20);
  word(c, s.gear || 'P', 550, 89, 55, gold);
  word(c, (s.mode || 'HYBRID').toUpperCase(), 694, 61, 25);
  word(c, Math.round(s.rpm || 0) + ' RPM', 694, 103, 22, blue);
}
function switches(c, s) {
  fill(c, 0, 0, 336, 76, '#07070a');
  word(c, '◇', 90, 37, 30);
  turnArrows(c, s, 39, 141, 37);
  word(
    c,
    s.high ? 'HIGH' : s.lights ? 'LOW' : s.parking ? 'POS' : 'AUTO',
    244,
    38,
    29,
    s.high ? '#4aaaff' : s.lights || s.parking ? '#6bff77' : white,
  );
}
export function createGTBCabin() {
  const root = new THREE.Group();
  root.name = 'Cockpit';
  const eye = new V(...gtbFrames[2][0]);
  const pbr = (color, roughness = 0.6, metalness = 0, map = null) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      map,
      envMapIntensity: 0.19 + metalness * 0.37,
    });
  const face = (map, alpha = false) =>
    new THREE.MeshBasicMaterial({
      map,
      toneMapped: false,
      fog: false,
      ...(alpha ? { alphaTest: 0.4 } : {}),
    });
  const black = pbr(0x08090b, 0.91),
    rubber = pbr(0x191a1d, 0.64),
    nickelM = pbr(0xd2d0ce, 0.31, 0.62),
    satin = pbr(0x74787d, 0.37, 0.48),
    button = pbr(0xbb0818, 0.28, 0.32),
    piano = pbr(0x0c0c0e, 0.18, 0.07),
    stitch = pbr(0xff262e, 0.57, 0.04),
    hide = pbr(0x313339, 0.62, 0.04, weave('leather')),
    carbon = pbr(0xffffff, 0.37, 0.29, weave('carbon')),
    badge = face(surface(256, 256, emblem).tex, true);
  for (const [mat, n, m] of [
    [hide, 6, 5],
    [carbon, 5, 1.5],
  ]) {
    if (mat.map) {
      mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
      mat.map.repeat.set(n, m);
    }
    mat.bumpMap = mat.map;
    mat.bumpScale = 0.00012;
  }
  function put(parent, obj, x, y, z, a = 0, b = 0, c = 0) {
    obj.position.set(x, y, z);
    obj.rotation.set(a, b, c);
    parent.add(obj);
    return obj;
  }
  const box = (g, m, x, y, z, w, h, d, r = 0, ...a) =>
    put(
      g,
      new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), m),
      x,
      y,
      z,
      ...a,
    );
  const plane = (g, m, x, y, z, w, h, ...a) =>
    put(g, new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, ...a);
  const joint = (parent, name, ...args) => {
    const g = put(parent, new THREE.Group(), ...args);
    g.name = name;
    return g;
  };
  const disk = (g, m, x, y, z, r, h) =>
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m), x, y, z, PI / 2);
  function panel(g, m, x, y, z, pts, d = 0.012, r = 0.002, ...rot) {
    const shape = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: 2,
      bevelEnabled: r > 0,
    });
    return put(g, new THREE.Mesh(geo, m), x, y, z, ...rot);
  }
  const tube = (g, m, pts, r, loop = false, detail = 28, edges = 7) => {
    const path = new THREE.CatmullRomCurve3(
      pts.map((a) => new V(...a)),
      loop,
    );
    const o = new THREE.Mesh(new THREE.TubeGeometry(path, detail, r, edges, loop), m);
    g.add(o);
    return o;
  };
  // One shared glyph sheet permits batching button labels on each moving assembly.
  const atlas = surface(1024, 1024),
    printed = face(atlas.tex, true);
  let label = 0;
  const text = (g, txt, x, y, z, w, h, col = white, a = 0) => {
    const tileX = label % 4,
      tileY = Math.floor(label / 4);
    const px = 256 * tileX,
      py = 96 * tileY;
    if (atlas.ctx)
      word(atlas.ctx, txt, px + 128, py + 51, Math.min(75, 340 / txt.length), col, 700);
    const o = plane(g, printed, x, y, z, w, h, a),
      uv = o.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (px + uv.getX(i) * 256) / 1024, 1 - (py + (1 - uv.getY(i)) * 96) / 1024);
    label++;
    return o;
  };
  const rosso = pbr(0xbd0b1c, 0.65, 0.02, hide.map),
    piping = pbr(0x850716, 0.65);
  const panels = [surface(1024, 342), surface(800, 148), surface(336, 76)];
  const left = -0.372;
  const trim = (g, points) => tube(g, stitch, points, 0.0011, false, 24, 4);
  const strip = (g, m, x, y, z, w, h, d, ...rot) => box(g, m, x, y, z, w, h, d, 0, ...rot);
  box(root, black, 0, 0.215, -0.21, 1.57, 0.064, 1.53, 0.018);
  box(root, black, 0, 0.439, -0.846, 1.54, 0.411, 0.148, 0.046);
  box(root, hide, 0, 0.669, -0.757, 1.554, 0.216, 0.319, 0.051);
  box(root, black, 0, 0.569, 0.577, 1.51, 0.693, 0.065, 0.02);
  box(root, black, 0, 1.156, 0.196, 1.226, 0.023, 0.606, 0.009);
  for (const d of [-1, 1]) {
    tube(
      root,
      black,
      [
        [d * 0.763, 0.738, -0.971],
        [d * 0.673, 0.975, -0.537],
        [d * 0.624, 1.133, -0.118],
        [d * 0.615, 1.143, 0.479],
      ],
      0.032,
      false,
      22,
    );
    box(root, black, d * 0.682, 0.856, 0.494, 0.126, 0.541, 0.134, 0.031, 0, 0, d * 0.16);
    for (let i = 0; i < 5; i++)
      strip(root, black, d * 0.33, 0.778, -0.861 + i * 0.011, 0.31, 0.005, 0.007);
  }
  box(root, rosso, 0, 0.559, -0.647, 1.54, 0.124, 0.211, 0.054, 0.176);
  box(root, piano, 0.4, 0.639, -0.625, 0.644, 0.078, 0.161, 0.016);
  box(root, hide, 0.379, 0.72, -0.645, 0.724, 0.101, 0.208, 0.033);
  text(root, '296 GTB', 0.518, 0.707, -0.539, 0.081, 0.025, '#ddd6d0');
  trim(root, [
    [0.13, 0.756, -0.559],
    [0.343, 0.757, -0.561],
    [0.554, 0.757, -0.56],
    [0.672, 0.744, -0.573],
  ]);
  // The two driver vents and auxiliary controls sit on the tips of the instrument binnacle.
  const pod = joint(root, '', left, 0.703, -0.523, -0.235);
  const contour = [
    [-0.389, -0.004],
    [-0.354, 0.044],
    [-0.21, 0.076],
    [-0.1, 0.099],
    [0, 0.116],
    [0.1, 0.099],
    [0.21, 0.076],
    [0.354, 0.044],
    [0.389, -0.004],
    [0.342, -0.064],
    [0.255, -0.069],
    [0.175, -0.058],
    [0, -0.079],
    [-0.175, -0.058],
    [-0.255, -0.069],
    [-0.342, -0.064],
  ];
  panel(pod, hide, 0, 0, -0.114, contour, 0.103, 0.011);
  tube(
    pod,
    piping,
    contour.map(([x, y]) => [x, y, -0.001]),
    0.005,
    true,
    58,
    7,
  );
  tube(
    pod,
    stitch,
    contour.slice(0, 9).map(([x, y]) => [x, y + 0.003, 0.004]),
    0.0012,
    false,
    38,
    5,
  );
  const vent = (g, d) => {
    const pts = [
      [0.207, 0.005],
      [0.238, 0.059],
      [0.339, 0.036],
      [0.368, -0.001],
      [0.255, -0.008],
    ].map(([x, y]) => [x * d, y]);
    panel(g, black, 0, 0, 0, pts, 0.009, 0.002);
    tube(
      g,
      nickelM,
      pts.map(([x, y]) => [x, y, 0.013]),
      0.003,
      true,
      26,
    );
    for (let i = 0; i < 2; i++)
      strip(g, rubber, d * 0.282, 0.007 + 0.014 * i, 0.013, 0.118, 0.003, 0.01, 0, 0, -0.094 * d);
    box(g, satin, d * 0.291, 0.015, 0.018, 0.022, 0.006, 0.009, 0.002);
  };
  for (const d of [-1, 1]) {
    vent(pod, d);
    box(pod, piano, d * 0.28, -0.035, 0.003, 0.141, 0.039, 0.018, 0.009);
  }
  text(pod, 'A/C     +     AUTO', 0.28, -0.031, 0.013, 0.12, 0.019);
  strip(pod, button, 0.302, -0.045, 0.013, 0.042, 0.002, 0.001);
  strip(pod, satin, 0.258, -0.045, 0.013, 0.042, 0.002, 0.001);
  const rightVent = joint(root, '', 0.39, 0.69, -0.572, -0.2, -0.11);
  vent(rightVent, 1);
  const mounts = [
    [pod, 0, 0.007, 0.009, 0.389, 0.13],
    [root, 0.367, 0.638, -0.539, 0.325, 0.057],
    [pod, -0.28, -0.035, 0.014, 0.12, 0.027],
  ];
  for (const [i, [parent, x, y, z, w, h]] of mounts.entries()) {
    const tex = panels[i].tex;
    if (tex) {
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.anisotropy = 1;
    }
    if (i === 0) box(parent, piano, x, y, z - 0.01, w + 0.013, h + 0.01, 0.018, 0.006);
    plane(parent, face(tex), x, y, z, w, h).name = 'Screen_' + ['Cluster', 'Center', 'Chrono'][i];
  }
  // Gated reverse, auto and launch paddles.
  const bridge = joint(root, '', 0, 0.383, -0.135, 0.163);
  box(bridge, black, 0, -0.064, 0, 0.233, 0.174, 0.806, 0.046);
  box(bridge, carbon, 0, 0.026, 0, 0.182, 0.053, 0.665, 0.026);
  for (const d of [-1, 1]) {
    tube(
      bridge,
      hide,
      [
        [d * 0.087, 0.014, -0.354],
        [d * 0.098, 0.036, -0.053],
        [d * 0.098, 0.054, 0.162],
        [d * 0.1, 0.067, 0.421],
      ],
      0.023,
    );
    trim(bridge, [
      [d * 0.092, 0.035, -0.346],
      [d * 0.1, 0.059, -0.053],
      [d * 0.098, 0.077, 0.162],
      [d * 0.1, 0.089, 0.421],
    ]);
  }
  box(bridge, satin, 0, 0.055, -0.039, 0.149, 0.015, 0.231, 0.007);
  box(bridge, piano, 0, 0.058, -0.036, 0.124, 0.013, 0.145, 0.006);
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.04;
    box(bridge, nickelM, x, 0.065, -0.041, 0.036, 0.006, 0.126, 0.003);
    box(bridge, black, x, 0.068, -0.041, 0.02, 0.006, 0.11, 0.003);
    box(bridge, satin, x, 0.08, -0.044, 0.032, 0.021, 0.019, 0.004);
    text(bridge, ['R', 'AUTO', 'PS'][j + 1], x, 0.064, -0.128, 0.04, 0.021, '#24242b', -PI / 2);
  }
  box(bridge, piano, 0, 0.057, -0.211, 0.115, 0.01, 0.071, 0.004);
  text(bridge, '▲', 0, 0.064, -0.21, 0.05, 0.023, red, -PI / 2);
  box(bridge, hide, 0, 0.051, 0.247, 0.194, 0.079, 0.246, 0.033);
  // Flat-bottomed wheel, column paddles and a lower-right drive selector.
  const wheel = joint(root, 'SteeringWheel', left, 0.597, -0.306, -0.236);
  box(root, black, left, 0.557, -0.466, 0.142, 0.134, 0.249, 0.036, -0.26);
  const arc = (a, b) =>
    Array.from({ length: 23 }, (_, i) => [
      0.161 * sin(a + (i * (b - a)) / 22),
      0.16 * cos(a + (i * (b - a)) / 22),
      0,
    ]);
  tube(wheel, carbon, arc(-0.69, 0.69), 0.018, false, 34, 12);
  for (const d of [-1, 1]) {
    tube(wheel, rosso, arc(0.67 * d, 2.4 * d), 0.019, false, 33, 12);
    tube(
      wheel,
      piping,
      arc(0.69 * d, 2.39 * d).map(([x, y]) => [x * 0.93, y * 0.93, 0.015]),
      0.001,
    );
    tube(
      wheel,
      carbon,
      [
        [0.11 * d, -0.114, 0],
        [0.079 * d, -0.14, 0],
        [0.033 * d, -0.144, 0],
        [0, -0.144, 0],
      ],
      0.017,
    );
    tube(
      wheel,
      carbon,
      [
        [0.011 * d, -0.144, 0],
        [0.013 * d, -0.121, 0.005],
        [0.016 * d, -0.083, 0.022],
      ],
      0.008,
    );
    panel(
      wheel,
      piano,
      0,
      0,
      -0.009,
      [
        [0.048, 0.03],
        [0.145, 0.024],
        [0.148, -0.016],
        [0.118, -0.024],
        [0.065, -0.078],
        [0.019, -0.089],
        [0, -0.086],
        [0, 0.012],
      ].map(([x, y]) => [x * d, y]),
      0.033,
      0.003,
    );
    box(wheel, black, d * 0.112, 0.003, 0.023, 0.055, 0.035, 0.009, 0.004);
    text(wheel, d < 0 ? '◀   ◇   ▶' : '−   ◉   +', d * 0.112, 0.004, 0.029, 0.062, 0.022);
    box(wheel, piano, d * 0.103, 0.032, 0.014, 0.036, 0.016, 0.009, 0.003, 0, 0, -d * 0.23);
    text(wheel, d < 0 ? '◀' : '▶', d * 0.103, 0.032, 0.019, 0.031, 0.013);
  }
  disk(wheel, hide, 0, 0, 0.008, 0.071, 0.051);
  disk(wheel, black, 0, 0, 0.035, 0.032, 0.007);
  disk(wheel, satin, 0, 0, 0.039, 0.026, 0.005);
  plane(wheel, badge, 0, 0, 0.042, 0.044, 0.044);
  text(wheel, 'START', 0, -0.078, 0.029, 0.035, 0.012, red);
  text(wheel, 'EV  H  P  Q', -0.081, -0.042, 0.028, 0.049, 0.014, blue);
  disk(wheel, satin, 0.077, -0.044, 0.029, 0.015, 0.007);
  const mode = joint(wheel, 'Manettino', 0.077, -0.044, 0.034);
  box(mode, button, 0, 0.003, 0.003, 0.011, 0.027, 0.009, 0.004);
  for (let i = 0; i < 5; i++)
    disk(
      wheel,
      i < 2 ? stitch : nickelM,
      0.056 + i * 0.004,
      -0.047 + i * 0.005,
      0.028,
      0.0017,
      0.002,
    );
  // Animate one vertex-colour strip instead of eleven separate draw calls.
  const ledGroup = joint(wheel, 'ShiftLights', 0, 0, 0);
  const ledMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  for (let i = 0; i < 11; i++) {
    disk(ledGroup, ledMat, (i - 5) * 0.009, 0.16 - 0.00026 * (i - 5) ** 2, 0.0175, 0.0027, 0.002);
  }
  batch(ledGroup);
  const ledGeo = ledGroup.children[0].geometry;
  ledMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      'diffuseColor.rgb = vColor;',
    );
  };
  ledMat.color.set(0x252127);
  const ledCount = ledGeo.attributes.position.count;
  const colors = new THREE.BufferAttribute(new Float32Array(ledCount * 3), 3);
  ledGeo.setAttribute('color', colors);
  const ledColor = new THREE.Color();
  let lit = -1;
  batch(wheel);
  const doors = [],
    paddles = [],
    pedals = [];
  for (const side of [-1, 1]) {
    const paddle = joint(
      root,
      side < 0 ? 'PaddleDown' : 'PaddleUp',
      left + side * 0.123,
      0.609,
      -0.35,
      -0.222,
    );
    box(paddle, carbon, 0, 0.022, 0, 0.029, 0.167, 0.012, 0.005, 0, 0, side * 0.11);
    text(paddle, side < 0 ? '−' : '+', 0, 0.059, 0.007, 0.023, 0.018);
    paddles.push(paddle);
    const pedal = joint(
      root,
      side < 0 ? 'Brake' : 'Throttle',
      left + side * 0.087,
      0.34,
      -0.712,
      -0.42,
    );
    const w = side < 0 ? 0.094 : 0.046;
    box(pedal, satin, 0, 0, 0, w, 0.102, 0.012, 0.005);
    for (let j = -2; j <= 2; j++) strip(pedal, black, 0, 0.016 * j, 0.007, w - 0.009, 0.007, 0.003);
    pedals.push(pedal);
    const door = joint(root, side < 0 ? 'TrimLeft' : 'TrimRight', 0.841 * side, 0.58, -0.85);
    box(door, black, -0.026 * side, -0.04, 0.696, 0.065, 0.459, 1.327, 0.029);
    box(door, hide, -0.044 * side, 0.134, 0.708, 0.069, 0.093, 1.282, 0.024, -0.044);
    box(door, rosso, -0.058 * side, 0.043, 0.773, 0.054, 0.125, 1.092, 0.023, -0.034);
    box(door, carbon, -0.068 * side, -0.011, 0.754, 0.057, 0.128, 0.733, 0.027, 0.061);
    box(door, rosso, -0.087 * side, -0.065, 0.877, 0.095, 0.058, 0.64, 0.024, -0.014);
    tube(
      door,
      nickelM,
      [
        [-0.098 * side, 0.039, 0.683],
        [-0.121 * side, 0.044, 0.501],
        [-0.124 * side, 0.028, 0.47],
        [-0.124 * side, -0.056, 0.533],
        [-0.119 * side, -0.048, 0.689],
      ],
      0.013,
    );
    trim(door, [
      [-0.079 * side, 0.116, 0.142],
      [-0.079 * side, 0.138, 0.71],
      [-0.079 * side, 0.162, 1.22],
    ]);
    batch(door);
    doors.push(door);
    box(root, black, side * 0.682, 0.278, -0.1, 0.251, 0.122, 1.334, 0.033);
    const seat = joint(root, side < 0 ? 'SportSeat_L' : 'SportSeat_R', side * 0.372, 0, 0);
    box(seat, carbon, 0, 0.674, 0.389, 0.447, 0.693, 0.098, 0.044, 0.215);
    box(seat, black, 0, 0.347, 0.035, 0.447, 0.122, 0.477, 0.042, 0.1);
    for (let j = 0; j < 7; j++) {
      box(seat, rosso, 0, 0.465 + j * 0.069, 0.262 + 0.015 * j, 0.264, 0.074, 0.089, 0.017, 0.2);
      box(seat, piping, 0, 0.445 + j * 0.069, 0.217 + 0.015 * j, 0.245, 0.012, 0.003, 0.001, 0.2);
      if (j < 5)
        box(
          seat,
          rosso,
          0,
          0.418 - 0.009 * j,
          -0.151 + 0.091 * j,
          0.265,
          0.067,
          0.096,
          0.018,
          0.101,
        );
    }
    strip(seat, rosso, 0, 0.667, 0.257, 0.03, 0.45, 0.019, 0.211);
    for (const i of [-1, 1]) {
      box(seat, rosso, 0.182 * i, 0.411, 0.026, 0.103, 0.116, 0.441, 0.044, 0.131);
      tube(
        seat,
        rosso,
        [
          [i * 0.183, 0.418, 0.181],
          [i * 0.182, 0.541, 0.219],
          [i * 0.183, 0.74, 0.239],
          [i * 0.184, 0.837, 0.277],
          [i * 0.115, 0.936, 0.349],
        ],
        0.055,
        false,
        23,
        10,
      );
      trim(seat, [
        [i * 0.162, 0.443, 0.139],
        [i * 0.163, 0.54, 0.17],
        [i * 0.16, 0.727, 0.19],
        [i * 0.16, 0.831, 0.226],
        [i * 0.103, 0.919, 0.3],
      ]);
      box(seat, black, i * 0.078, 0.892, 0.295, 0.08, 0.056, 0.03, 0.012, 0, 0, i * 0.26);
      box(seat, button, i * 0.231, 0.414, 0.123, 0.024, 0.032, 0.042, 0.004);
    }
    box(seat, rosso, 0, 0.995, 0.379, 0.248, 0.22, 0.139, 0.057, 0.163);
    box(seat, black, side * 0.228, 0.749, 0.31, 0.045, 0.716, 0.012, 0.004, 0.083, 0, 0.056 * side);
    const icon = plane(seat, badge, 0, 1.014, 0.308, 0.053, 0.053, -0.15, PI);
    icon.material.side = THREE.DoubleSide;
    batch(seat);
  }
  const mirror = joint(root, '', 0, 1.088, -0.245, -0.046, -0.34);
  box(mirror, black, 0, 0, 0, 0.228, 0.066, 0.022, 0.009);
  tube(
    mirror,
    black,
    [
      [0, 0.012, -0.01],
      [0, 0.028, -0.017],
      [0, 0.065, 0.12],
    ],
    0.01,
  );
  const innerMirror = new THREE.MeshBasicMaterial({
    color: 0x838994,
    toneMapped: false,
    fog: false,
  });
  plane(mirror, innerMirror, 0, 0, 0.012, 0.217, 0.056).name = 'Mirror_Interior';
  batch(root);
  const bounce = (shader) => cabinBounce(shader, root.matrixWorld);
  root.traverse((o) => {
    if (o.material?.isMeshStandardMaterial) {
      o.receiveShadow = true;
      o.material.onBeforeCompile = bounce;
    }
  });
  const last = [-Infinity, -Infinity, -Infinity],
    artists = [cluster, passenger, switches],
    rates = [24, 12, 6];
  let gear = '',
    shift = -5,
    pick = -1;
  let prevLights = -1;
  function update(s = {}) {
    const t = s.time || 0;
    wheel.rotation.z = -(s.steer || 0) * steeringRatio;
    const next = Math.ceil(11 * clamp(((s.rpm || 0) / (s.redlineRpm || 8500) - 0.56) / 0.44));
    if (lit !== next) {
      lit = next;
      for (let j = 0; j < 11; j++) {
        ledColor.set(j < lit ? (j > 7 ? 0x3399ff : 0xff1812) : 0x241c21);
        for (let k = (j * ledCount) / 11; k < ((j + 1) * ledCount) / 11; k++)
          colors.setXYZ(k, ledColor.r, ledColor.g, ledColor.b);
      }
      colors.needsUpdate = true;
    }
    mode.rotation.z = (1.5 - (s.modeIndex ?? 1)) * 0.6;
    const changed = gear !== s.gear;
    if (changed) {
      shift = t;
      pick = gear > 0 && s.gear > 0 ? (gear < s.gear ? 1 : 0) : -1;
      gear = s.gear;
    }
    for (let i = 0; i < 2; i++) {
      paddles[i].rotation.x = -0.222 + (i === pick ? 0.2 * sin(PI * clamp((t - shift) * 8)) : 0);
      pedals[i].rotation.x = -0.42 + 0.31 * ((i ? s.throttle : s.brake) || 0);
      // Apply the exterior hinge to the original door-card coordinate frame.
      const turn = 1.1 * clamp((i ? s.doorR : s.doorL) || 0),
        sign = i ? 1 : -1;
      doors[i].rotation.y = sign * turn;
      doors[i].position.x = sign * (0.841 + 0.092 * (1 - Math.cos(turn)));
      doors[i].position.z = -0.85 + 0.092 * Math.sin(turn);
    }
    if (!panels[0].ctx) return;
    const lamps = telltales(s),
      changedLights = lamps !== prevLights;
    prevLights = lamps;
    for (let i = 0; i < 3; i++) {
      if (
        ((i === 0 || i === 2) && changedLights) ||
        t < last[i] ||
        changed ||
        t - last[i] >= 1 / rates[i]
      ) {
        artists[i](panels[i].ctx, s);
        panels[i].tex.needsUpdate = true;
        last[i] = t;
      }
    }
  }
  update();
  return { root, eye, innerMirror, update };
}
