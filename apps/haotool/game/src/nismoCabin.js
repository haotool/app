import { turnArrows, beamIcon, telltales } from './dashLights.js';
// LHD Nissan Z NISMO. Y up, -Z forward, units in metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cachedCabin, surface, batch, weave, word, cabinBounce } from './nineCabin.js';
import { createNismo } from './nismo.js';
const V = THREE.Vector3,
  { PI, cos, sin } = Math;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  white = '#f8f9fd',
  blue = '#68daff',
  red = '#ff363d';
export const nismoFrames = {
  2: [[-0.372, 1.125, 0.365], [-0.372, 0.96, -0.68], 57],
  4: [[0, 1.124, 0.586], [0, 0.7, -0.31], 62],
  5: [[-0.105, 1.001, 0.029], [0, 0.883, -0.417], 30],
  6: [[-0.372, 0.815, 0.311], [-0.372, 0.695, -0.068], 55],
  7: [[-0.032, 0.948, 0.328], [0, 0.493, 0.05], 38],
};
const steeringRatio = 12.4;
export const drawNismoDash = cachedCabin(createNismoCabin, createNismo, nismoFrames, steeringRatio);
function screen(c) {
  const { width: w, height: h } = c.canvas;
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [k, color] of [
    [0, '#050407'],
    [0.62, '#16191d'],
    [0.8, '#371922'],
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
  circle(c, 128, 128, 119, '#aaaeb8', 8);
  circle(c, 128, 128, 110, '#111319', 10);
  c.fillStyle = '#dfe3e5';
  c.beginPath();
  for (const [x, y] of [
    [49, 74],
    [214, 74],
    [157, 118],
    [201, 118],
    [191, 132],
    [139, 132],
    [89, 171],
    [210, 171],
    [198, 184],
    [42, 184],
    [107, 132],
    [61, 132],
    [76, 118],
    [125, 118],
    [166, 86],
    [43, 86],
  ])
    c.lineTo(x, y);
  c.fill();
}
function dial(c, x, y, r, f, limit, mark, base = 0) {
  circle(c, x, y, r * 0.5, '#0d1117', r);
  circle(c, x, y, r, '#dedde0', 2);
  const a = PI * 0.74,
    b = PI * 1.52;
  circle(c, x, y, r - 8, '#77323a', 10, a, a + b);
  circle(c, x, y, r - 8, red, 10, a, a + b * clamp(f));
  circle(c, x, y, r - 3, red, 5, a + (b * 6800) / 8000, a + b);
  for (let i = 0; i <= limit * 4; i++) {
    const t = a + (b * i) / (limit * 4);
    circle(c, x, y, r - 12, white, i % 4 === 0 ? 17 : 6, t - 0.006, t + 0.006);
    if (i % 4 === 0)
      word(c, base + (i * mark) / 4, x + cos(t) * r * 0.7, y + sin(t) * r * 0.7, r * 0.16);
  }
  c.save();
  c.translate(x, y);
  c.rotate(a + b * clamp(f));
  fill(c, r * 0.38, -3, r * 0.59, 6, '#ff4444');
  c.restore();
}
function cluster(c, s) {
  screen(c);
  const rpm = s.rpm || 0;
  dial(c, 512, 170, 158, rpm / 8000, 8, 1);
  word(c, s.gear ?? 'P', 512, 164, 97, s.upshiftCue ? '#ffda3d' : white);
  word(c, '×1000 rpm', 512, 225, 17);
  word(c, 'nismo', 512, 291, 31, red, 'italic 800');
  word(c, Math.round(s.speed || 0), 221, 168, 110);
  word(c, 'km/h', 219, 242, 24);
  word(
    c,
    s.gear === 'P' || s.gear === 'R' || s.gear === 'N' ? s.gear : s.manual ? 'M' : 'D',
    773,
    125,
    56,
  );
  word(c, (s.mode || 'SPORT').toUpperCase(), 773, 189, 34, white, 'italic 800');
  word(c, Math.round(rpm) + ' RPM', 773, 242, 24);
  for (let i = 0; i < 20; i++)
    fill(
      c,
      373 + i * 14,
      1,
      12,
      10,
      rpm / (s.redlineRpm || 6800) > 0.61 + i * 0.019 ? (i < 13 ? white : red) : '#414655',
    );
  beamIcon(c, s, 215, 52);
  if (s.absActive || s.tcsActive) word(c, s.absActive ? 'ABS' : 'TCS', 773, 52, 26, '#ffbc1c');
  turnArrows(c, s, 320, 704, 75);
}
function center(c, s) {
  screen(c);
  word(c, 'Performance', 156, 53, 34);
  word(c, 'nismo', 666, 53, 46, red, 'italic 800');
  fill(c, 32, 93, 736, 2, '#69646d');
  for (const r of [38, 75, 115]) circle(c, 212, 245, r, '#72777f');
  fill(c, 96, 244, 232, 2, '#828287');
  fill(c, 211, 130, 2, 230, '#828287');
  circle(c, 212 + (s.ay || 0) * 7, 245 + (s.ax || 0) * 7, 9, red, 17);
  word(c, 'G', 212, 380, 22);
  for (const [label, y, v, col] of [
    ['Throttle', 157, s.throttle, blue],
    ['Brake', 278, s.brake, red],
  ]) {
    word(c, label, 465, y, 28);
    word(c, Math.round((v || 0) * 100) + '%', 690, y, 34);
    for (let i = 0; i < 32; i++)
      fill(c, 403 + 11 * i, y + 35, 9, 32, i < (v || 0) * 32 ? col : '#50525a');
  }
}
// Inferred gauge signals only. The simulation does not solve turbine thermodynamics.
function meters(c, s) {
  const load = clamp((s.rpm || 0) / 6800),
    boost = clamp((s.throttle || 0) * load * 1.65);
  c.clearRect(0, 0, 768, 256);
  const dials = [
    ['BOOST', boost * 0.85 + 0.11, 5, 5, -5, 'PSI'],
    ['TURBO', 0.6 * load + 0.4 * boost, 5, 5, 0, '×10000'],
    ['VOLT', s.ready ? 0.692 : 0.54, 4, 2, 8, 'V'],
  ];
  dials.forEach(([name, v, n, step, min, unit], i) => {
    const x = 128 + 256 * i;
    dial(c, x, 128, 111, v, n, step, min);
    word(c, name, x, 126, 18);
    word(c, unit, x, 192, 15);
  });
}
export function createNismoCabin() {
  const root = new THREE.Group();
  root.name = 'Cockpit';
  const eye = new V(...nismoFrames[2][0]);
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
  const crimson = pbr(0xbd0b1c, 0.65, 0.02, hide.map);
  const panels = [surface(1024, 342), surface(800, 416), surface(768, 256)];
  const left = -0.372;
  const trim = (g, points) => tube(g, stitch, points, 0.0011, false, 24, 4);
  const strip = (g, m, x, y, z, w, h, d, ...rot) => box(g, m, x, y, z, w, h, d, 0, ...rot);
  box(root, black, 0, 0.252, 0.112, 1.54, 0.052, 1.38, 0.019);
  box(root, black, 0, 0.512, -0.55, 1.54, 0.5, 0.11, 0.034);
  box(root, black, 0, 0.622, 0.814, 1.51, 0.72, 0.066, 0.02);
  box(root, black, 0, 1.257, 0.363, 1.206, 0.026, 0.55, 0.011);
  box(root, hide, 0, 0.736, -0.485, 1.51, 0.195, 0.295, 0.052);
  box(root, rubber, 0, 0.572, -0.464, 1.49, 0.185, 0.216, 0.055);
  box(root, piano, 0.435, 0.68, -0.34, 0.566, 0.015, 0.014, 0.006);
  for (const d of [-1, 1]) {
    tube(
      root,
      black,
      [
        [d * 0.743, 0.819, -0.637],
        [d * 0.669, 1.098, -0.248],
        [d * 0.603, 1.245, 0.07],
        [d * 0.588, 1.237, 0.554],
      ],
      0.024,
      false,
      19,
    );
    box(root, black, d * 0.663, 0.965, 0.723, 0.133, 0.548, 0.121, 0.028, 0, 0, d * 0.189);
    for (let i = 0; i < 5; i++)
      strip(root, black, d * 0.33, 0.834, -0.582 + i * 0.011, 0.295, 0.005, 0.007);
    const vent = joint(root, '', d * 0.676, 0.735, -0.345, -0.21, -d * 0.26);
    disk(vent, satin, 0, 0, 0, 0.056, 0.041);
    disk(vent, black, 0, 0, 0.02, 0.052, 0.005);
    for (let i = -2; i <= 2; i++)
      strip(vent, rubber, 0, i * 0.018, 0.026, 0.098 - 0.007 * i * i, 0.006, 0.008);
    strip(vent, nickelM, 0, 0, 0.03, 0.039, 0.006, 0.007);
  }
  // Red dash seam sweeps past the separate auxiliary gauge pods.
  trim(root, [
    [0.195, 0.833, -0.42],
    [0.31, 0.834, -0.399],
    [0.53, 0.834, -0.401],
    [0.698, 0.83, -0.449],
  ]);
  // Red display, separate instrument binnacle and overhang.
  const pod = joint(root, '', left, 0.791, -0.318, -0.246);
  const contour = [
    [-0.213, -0.067],
    [-0.212, 0.016],
    [-0.166, 0.074],
    [-0.109, 0.089],
    [0.11, 0.089],
    [0.17, 0.074],
    [0.211, 0.013],
    [0.212, -0.067],
  ];
  panel(pod, hide, 0, 0, -0.129, contour, 0.13, 0.006);
  tube(
    pod,
    satin,
    contour.map(([x, y]) => [x, y, 0.009]),
    0.003,
    true,
    48,
  );
  box(pod, black, 0, 0, 0.01, 0.375, 0.138, 0.022, 0.01);
  plane(pod, face(panels[0].tex), 0, 0, 0.022, 0.353, 0.119).name = 'Screen_Cluster';
  const pods = joint(root, '', 0, 0.877, -0.426, -0.279, -0.263);
  for (let i = -1; i <= 1; i++) {
    disk(pods, rubber, 0.099 * i, 0, -0.041, 0.049, 0.089);
    disk(pods, nickelM, 0.099 * i, 0, 0.004, 0.046, 0.008);
    disk(pods, piano, 0.099 * i, 0, 0.009, 0.044, 0.005);
  }
  plane(pods, face(panels[2].tex, true), 0, 0, 0.012, 0.297, 0.099).name = 'Screen_Chrono';
  const stack = joint(root, '', 0, 0.667, -0.305, -0.3);
  box(stack, piano, 0, 0, -0.031, 0.342, 0.331, 0.091, 0.024);
  for (const d of [-1, 1]) {
    box(stack, black, d * 0.079, 0.114, 0.017, 0.139, 0.061, 0.015, 0.006);
    for (let j = -2; j <= 2; j++)
      strip(stack, hide, d * 0.079, 0.114 + j * 0.011, 0.026, 0.127, 0.004, 0.008);
    strip(stack, satin, d * 0.079, 0.114, 0.031, 0.048, 0.005, 0.007);
    disk(stack, satin, d * 0.139, -0.055, 0.028, 0.014, 0.015);
    disk(stack, black, d * 0.139, -0.055, 0.036, 0.012, 0.005);
    for (let j = 0; j < 3; j++)
      box(stack, rubber, d * 0.139, 0.048 - 0.026 * j, 0.021, 0.032, 0.017, 0.011, 0.003);
  }
  plane(stack, face(panels[1].tex), 0, -0.004, 0.016, 0.228, 0.12).name = 'Screen_Center';
  box(stack, button, 0, 0.073, 0.018, 0.034, 0.009, 0.009, 0.003);
  for (let i = -1; i <= 1; i++) {
    disk(stack, satin, i * 0.092, -0.117, 0.026, 0.032, 0.024);
    disk(stack, black, i * 0.092, -0.117, 0.04, 0.028, 0.008);
    text(stack, ['22°', 'AUTO', '22°'][i + 1], i * 0.092, -0.117, 0.045, 0.046, 0.019);
  }
  const tunnel = joint(root, '', 0, 0.451, 0.075);
  box(tunnel, black, 0, -0.085, 0.05, 0.28, 0.227, 0.917, 0.036);
  box(tunnel, carbon, 0, 0.027, 0, 0.252, 0.035, 0.592, 0.012);
  box(tunnel, hide, 0, 0.05, 0.454, 0.266, 0.104, 0.392, 0.037);
  trim(tunnel, [
    [-0.112, 0.096, 0.294],
    [-0.112, 0.1, 0.429],
    [-0.112, 0.099, 0.611],
  ]);
  const top = joint(tunnel, '', 0.012, 0.045, -0.053, -PI / 2);
  box(top, piano, 0, 0, 0, 0.101, 0.183, 0.019, 0.009);
  box(top, satin, 0, 0, 0.011, 0.076, 0.126, 0.008, 0.003);
  box(top, black, 0, 0, 0.018, 0.068, 0.115, 0.01, 0.005);
  box(top, black, 0, 0, 0.047, 0.046, 0.059, 0.072, 0.016);
  box(top, nickelM, 0, 0.004, 0.082, 0.06, 0.092, 0.032, 0.015);
  box(top, piano, 0, 0.005, 0.091, 0.057, 0.088, 0.027, 0.013);
  text(top, 'P', 0, 0.026, 0.106, 0.035, 0.016);
  text(top, 'R N D', 0, -0.008, 0.106, 0.054, 0.013);
  disk(top, nickelM, -0.081, 0.083, 0, 0.023, 0.011);
  disk(top, button, -0.081, 0.083, 0.009, 0.02, 0.009);
  text(top, 'START', -0.081, 0.083, 0.014, 0.039, 0.012);
  box(top, black, 0.075, -0.011, 0.008, 0.039, 0.072, 0.016, 0.006);
  text(top, 'MODE', 0.075, -0.011, 0.018, 0.04, 0.012);
  disk(top, satin, 0.025, -0.219, 0.001, 0.049, 0.005);
  disk(top, black, 0.025, -0.219, 0.004, 0.045, 0.005);
  tube(
    top,
    rubber,
    [
      [-0.084, -0.262, 0],
      [-0.085, -0.132, 0.054],
      [-0.085, -0.026, 0.087],
    ],
    0.018,
  );
  tube(
    top,
    nickelM,
    [
      [-0.085, -0.023, 0.087],
      [-0.085, -0.01, 0.089],
    ],
    0.009,
  );
  // Round wheel with contrasting 12 o'clock stripe, dual switch banks and lower spoke.
  const wheel = joint(root, 'SteeringWheel', left, 0.688, -0.067, -0.258);
  const arc = (m, a, b, r, n = 24) =>
    tube(
      wheel,
      m,
      Array.from({ length: n + 1 }, (_, j) => {
        const t = a + ((b - a) * j) / n;
        return [0.169 * sin(t), 0.169 * cos(t), 0];
      }),
      r,
      false,
      n,
      12,
    );
  arc(hide, -PI, PI, 0.019, 62);
  arc(button, -0.071, 0.071, 0.0198, 5);
  for (const d of [-1, 1]) {
    arc(rubber, 0.862 * d, 2.22 * d, 0.0196);
    tube(
      wheel,
      rubber,
      [
        [0.058 * d, 0.009, -0.008],
        [0.12 * d, 0.021, -0.01],
        [0.151 * d, 0.041, 0],
      ],
      0.022,
    );
    box(wheel, piano, 0.112 * d, 0.006, 0.004, 0.085, 0.064, 0.027, 0.013, 0, 0, 0.236 * d);
    for (let i = -1; i <= 1; i++)
      box(
        wheel,
        rubber,
        (0.118 + 0.018 * i) * d,
        0.005 + i * 0.005,
        0.02,
        0.016,
        0.023,
        0.008,
        0.003,
      );
    text(wheel, d < 0 ? '−   ◇   +' : 'SET    RES', 0.114 * d, 0.008, 0.025, 0.073, 0.012);
    tube(
      wheel,
      satin,
      [
        [0.048 * d, -0.053, -0.01],
        [0.023 * d, -0.152, 0.002],
        [0, -0.155, 0.002],
      ],
      0.006,
    );
    trim(wheel, [
      [d * 0.144, 0.05, 0.008],
      [d * 0.154, -0.006, 0.008],
      [d * 0.113, -0.103, 0.008],
      [d * 0.022, -0.151, 0.008],
    ]);
  }
  panel(
    wheel,
    black,
    0,
    0,
    -0.018,
    [
      [-0.048, -0.048],
      [0.048, -0.048],
      [0.021, -0.15],
      [-0.021, -0.15],
    ],
    0.021,
    0.003,
  );
  disk(wheel, rubber, 0, 0, -0.04, 0.066, 0.105);
  disk(wheel, hide, 0, 0, 0.01, 0.076, 0.034);
  disk(wheel, black, 0, 0, 0.029, 0.033, 0.005);
  plane(wheel, badge, 0, 0, 0.033, 0.061, 0.061);
  text(wheel, 'SRS AIRBAG', 0, -0.052, 0.028, 0.062, 0.011, '#94969a');
  batch(wheel);
  const doors = [],
    paddles = [],
    pedals = [];
  for (const side of [-1, 1]) {
    const paddle = joint(
      root,
      side < 0 ? 'PaddleDown' : 'PaddleUp',
      left + side * 0.123,
      0.688,
      -0.11,
      -0.222,
    );
    box(paddle, carbon, 0, 0.022, 0, 0.029, 0.167, 0.012, 0.005, 0, 0, side * 0.11);
    text(paddle, side < 0 ? '−' : '+', 0, 0.059, 0.007, 0.023, 0.018);
    paddles.push(paddle);
    const pedal = joint(
      root,
      side < 0 ? 'Brake' : 'Throttle',
      left + side * 0.087,
      0.383,
      -0.472,
      -0.42,
    );
    const w = side < 0 ? 0.094 : 0.046;
    box(pedal, satin, 0, 0, 0, w, 0.102, 0.012, 0.005);
    for (let j = -2; j <= 2; j++) strip(pedal, black, 0, 0.016 * j, 0.007, w - 0.009, 0.007, 0.003);
    pedals.push(pedal);
    const hinge = joint(root, side < 0 ? 'TrimLeft' : 'TrimRight', 0.893 * side, 0.622, -0.6);
    // Keep the closed trim location while rotating around the same axis as the skin.
    const door = joint(hinge, 'Door lining', (0.826 - 0.893) * side, 0, 0);
    box(door, black, -0.026 * side, -0.04, 0.696, 0.065, 0.459, 1.327, 0.029);
    box(door, hide, -0.044 * side, 0.19, 0.708, 0.069, 0.093, 1.282, 0.024, -0.044);
    box(door, hide, -0.058 * side, 0.043, 0.773, 0.054, 0.125, 1.092, 0.023, -0.034);
    box(door, carbon, -0.068 * side, -0.011, 0.754, 0.057, 0.128, 0.733, 0.027, 0.061);
    box(door, hide, -0.087 * side, -0.065, 0.877, 0.095, 0.058, 0.64, 0.024, -0.014);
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
      [-0.079 * side, 0.169, 0.142],
      [-0.079 * side, 0.19, 0.71],
      [-0.079 * side, 0.217, 1.22],
    ]);
    batch(door);
    doors.push(hinge);
    box(root, black, side * 0.682, 0.321, 0.112, 0.251, 0.122, 1.334, 0.033);
    const seat = joint(root, side < 0 ? 'SportSeat_L' : 'SportSeat_R', side * 0.372, 0.076, 0.256);
    box(seat, carbon, 0, 0.674, 0.389, 0.447, 0.693, 0.098, 0.044, 0.215);
    box(seat, black, 0, 0.347, 0.035, 0.447, 0.122, 0.477, 0.042, 0.1);
    for (let j = 0; j < 7; j++) {
      box(seat, crimson, 0, 0.465 + j * 0.069, 0.262 + 0.015 * j, 0.264, 0.074, 0.089, 0.017, 0.2);
      box(seat, crimson, 0, 0.445 + j * 0.069, 0.217 + 0.015 * j, 0.245, 0.012, 0.003, 0.001, 0.2);
      if (j < 5)
        box(
          seat,
          hide,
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
    for (const i of [-1, 1]) {
      box(seat, hide, 0.182 * i, 0.411, 0.026, 0.103, 0.116, 0.441, 0.044, 0.131);
      tube(
        seat,
        hide,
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
    box(seat, hide, 0, 0.995, 0.379, 0.248, 0.22, 0.139, 0.057, 0.163);
    box(seat, black, side * 0.228, 0.749, 0.31, 0.045, 0.716, 0.012, 0.004, 0.083, 0, 0.056 * side);
    box(seat, crimson, 0, 0.989, 0.311, 0.166, 0.179, 0.031, 0.015, 0.162);
    for (let i = 0; i < 3; i++)
      strip(
        seat,
        black,
        0,
        0.843 - i * 0.02,
        0.285 - 0.004 * i,
        0.126 - 0.017 * i,
        0.006,
        0.012,
        0.21,
      );
    const logo = text(seat, 'nismo', 0, 1.01, 0.296, 0.11, 0.026, white, -0.162);
    logo.rotation.y = PI;
    batch(seat);
  }
  const mirror = joint(root, '', 0, 1.177, -0.032, -0.046, -0.34);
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
    artists = [cluster, center, meters],
    rates = [24, 12, 15];
  let gear = '',
    shift = -5,
    pick = -1;
  let prevLights = -1;
  function update(s = {}) {
    const t = s.time || 0;
    wheel.rotation.z = -(s.steer || 0) * steeringRatio;
    const changed = gear !== s.gear;
    if (changed) {
      shift = t;
      pick = gear > 0 && s.gear > 0 ? (gear < s.gear ? 1 : 0) : -1;
      gear = s.gear;
    }
    for (let i = 0; i < 2; i++) {
      paddles[i].rotation.x = -0.222 + (i === pick ? 0.2 * sin(PI * clamp((t - shift) * 8)) : 0);
      pedals[i].rotation.x = -0.42 + 0.31 * ((i ? s.throttle : s.brake) || 0);
      doors[i].rotation.y = (i ? 1 : -1) * 1.1 * clamp((i ? s.doorR : s.doorL) || 0);
    }
    if (!panels[0].ctx) return;
    const lamps = telltales(s),
      changedLights = lamps !== prevLights;
    prevLights = lamps;
    for (let i = 0; i < 3; i++) {
      if ((i === 0 && changedLights) || t < last[i] || changed || t - last[i] >= 1 / rates[i]) {
        artists[i](panels[i].ctx, s);
        panels[i].tex.needsUpdate = true;
        last[i] = t;
      }
    }
  }
  update();
  return { root, eye, innerMirror, update };
}
