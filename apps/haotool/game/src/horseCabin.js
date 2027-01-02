import { turnArrows, beamIcon, telltales } from './dashLights.js';
// LHD 2026 North American Ford Mustang Dark Horse 6MT. Y up, -Z forward, units in metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cachedCabin, surface, batch, weave, word, cabinBounce } from './nineCabin.js';
import { createHorse } from './horse.js';
const V = THREE.Vector3,
  { PI, cos, sin } = Math;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  white = '#f8f9fd',
  blue = '#68daff',
  red = '#ff363d';
export const horseFrames = {
  2: [[-0.372, 1.125, 0.365], [-0.372, 0.96, -0.68], 57],
  4: [[0, 1.124, 0.586], [0, 0.7, -0.31], 62],
  5: [[-0.108, 0.994, 0.162], [0, 0.801, -0.258], 35],
  6: [[-0.372, 0.83, 0.334], [-0.372, 0.695, -0.068], 55],
  7: [[-0.072, 0.902, 0.286], [0, 0.528, 0.037], 36],
};
for (const [eye, target] of Object.values(horseFrames)) {
  eye[1] += 0.09;
  target[1] += 0.09;
}
export const horsePresets = [
  ['俯視', [5.5, 4.38, -6.42], [0, 0.58, 0.07], 22],
  ['車尾', [3.65, 1.67, 7.95], [0, 0.73, 0.46], 21],
  ['正面', [0, 0.913, -9.5], [0, 0.704, -1], 11.7],
  ['車門', [-8.76, 2.03, 6.9], [0, 0.78, 0.09], 17.8],
  ...[4, 5, 6, 7].map((i) => ['', ...horseFrames[i]]),
  ['尾翼', [0.85, 1.57, 4.55], [0, 0.91, 2.16], 34],
  ['引擎艙', [0, 2.07, -2.86], [0, 0.69, -1.39], 39],
];
const steeringRatio = 14.1;
export const drawHorseDash = cachedCabin(createHorseCabin, createHorse, horseFrames, steeringRatio);
function screen(c) {
  const { width: w, height: h } = c.canvas;
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [k, color] of [
    [0, '#050407'],
    [0.62, '#16191d'],
    [0.8, '#103658'],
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
  c.fillStyle = '#d5dded';
  c.beginPath();
  for (const [x, y] of [
    [25, 195],
    [57, 92],
    [92, 72],
    [102, 32],
    [132, 64],
    [187, 80],
    [237, 119],
    [218, 147],
    [170, 139],
    [156, 145],
    [196, 195],
    [93, 221],
    [105, 179],
    [78, 148],
  ])
    c.lineTo(x, y);
  c.fill();
  fill(c, 143, 92, 23, 10, '#101828');
}
function dial(c, x, y, r, f, limit, mark, base = 0) {
  circle(c, x, y, r * 0.5, '#0d1117', r);
  circle(c, x, y, r, '#dedde0', 2);
  const a = PI * 0.74,
    b = PI * 1.52;
  circle(c, x, y, r - 8, '#585861', 11, a, a + b);
  circle(c, x, y, r - 8, red, 14, a + (b * 7) / 8, a + b);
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
  dial(c, 201, 172, 150, rpm / 8000, 8, 1);
  dial(c, 821, 172, 150, (s.speed || 0) / 320, 8, 40);
  word(c, s.gear ?? 'N', 202, 172, 75, s.upshiftCue ? '#ffda3d' : white);
  word(c, '×1000', 201, 232, 21, blue);
  word(c, 'km/h', 821, 175, 32);
  word(c, Math.round(s.speed || 0), 512, 128, 112);
  word(c, 'DARK HORSE', 512, 240, 39, blue, 'italic 800');
  word(c, (s.mode || 'SPORT').toUpperCase(), 512, 292, 28, white, 'italic 800');
  beamIcon(c, s, 378, 120);
  if (s.absActive || s.tcsActive) word(c, s.absActive ? 'ABS' : 'TCS', 654, 120, 25, '#ffbc1c');
  for (let i = 0; i < 20; i++)
    fill(
      c,
      373 + i * 14,
      20,
      12,
      10,
      rpm / (s.redlineRpm || 7500) > 0.61 + i * 0.019 ? (i < 13 ? blue : red) : '#414655',
    );
  turnArrows(c, s, 379, 645, 65);
}
function center(c, s) {
  screen(c);
  word(c, 'Sport display', 156, 53, 34);
  word(c, '5.0   V8', 666, 53, 46, blue, 'italic 800');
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
function pattern(c) {
  circle(c, 128, 128, 60, '#09090c', 120);
  for (let i = 0; i < 4; i++) {
    word(c, ['R', '1', '3', '5'][i], 47 + 55 * i, 72, 37, i ? white : red);
    if (i) word(c, 2 * i, 47 + 55 * i, 185, 37);
    fill(c, 44 + 55 * i, 94, 6, i ? 67 : 34, white);
  }
  fill(c, 44, 125, 171, 6, white);
}
export function createHorseCabin() {
  const root = new THREE.Group();
  root.name = 'Cockpit';
  const eye = new V(...horseFrames[2][0]);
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
    stitch = pbr(0x3487e1, 0.57, 0.04),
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
  const suede = pbr(0x192944, 0.65, 0.02, hide.map);
  const panels = [
    surface(1024, 342),
    surface(800, 416),
    surface(256, 256, pattern),
    surface(256, 64, (c) => {
      screen(c);
      word(c, 'AUTO   AC', 128, 32, 32, '#ff7041');
    }),
  ];
  const left = -0.372;
  const trim = (g, points) => tube(g, stitch, points, 0.0011, false, 24, 4);
  const strip = (g, m, x, y, z, w, h, d, ...rot) => box(g, m, x, y, z, w, h, d, 0, ...rot);
  box(root, black, 0, 0.252, 0.112, 1.54, 0.052, 1.38, 0.019);
  box(root, black, 0, 0.512, -0.55, 1.54, 0.5, 0.11, 0.034);
  box(root, black, 0, 0.622, 0.814, 1.51, 0.72, 0.066, 0.02);
  box(root, black, 0, 1.222, 0.373, 1.126, 0.026, 0.578, 0.011);
  box(root, hide, 0, 0.752, -0.498, 1.51, 0.183, 0.322, 0.045);
  box(root, rubber, 0, 0.572, -0.478, 1.49, 0.185, 0.23, 0.055);
  for (const d of [-1, 1]) {
    tube(
      root,
      black,
      Array.from({ length: 17 }, (_, i) => {
        const t = i / 16;
        return [
          d * (0.726 - 0.159 * t),
          0.822 + 0.373 * t + 0.034 * sin(t * PI),
          -0.54 + 0.635 * t,
        ];
      }),
      0.031,
      false,
      18,
    );
    tube(
      root,
      black,
      [
        [d * 0.606, 1.13, -0.058],
        [d * 0.565, 1.19, 0.085],
        [d * 0.547, 1.2, 0.165],
        [d * 0.545, 1.175, 0.711],
      ],
      0.031,
      false,
      18,
    );
    box(root, black, d * 0.574, 0.946, 0.828, 0.093, 0.414, 0.088, 0.028, 0, 0, d * 0.189);
    for (let i = 0; i < 5; i++)
      strip(root, black, d * 0.33, 0.844, -0.582 + i * 0.011, 0.295, 0.005, 0.007);
  }
  // Two digital surfaces, a shared dark surround and a tilt towards the driver.
  for (const [x, w] of [
    [-0.677, 0.113],
    [-0.083, 0.142],
    [0.083, 0.142],
    [0.652, 0.152],
  ]) {
    box(root, piano, x, 0.686, -0.326, w, 0.07, 0.047, 0.011);
    for (let j = -2; j <= 2; j++)
      strip(
        root,
        j ? satin : nickelM,
        x,
        0.686 + j * 0.011,
        -0.302,
        w - 0.006,
        j ? 0.002 : 0.005,
        0.005,
      );
    box(root, black, x, 0.686, -0.293, 0.031, 0.019, 0.012, 0.003);
  }
  box(root, carbon, 0.405, 0.761, -0.336, 0.476, 0.139, 0.034, 0.012);
  text(root, 'DARK HORSE', 0.401, 0.772, -0.314, 0.194, 0.039);
  trim(root, [
    [0.19, 0.705, -0.309],
    [0.398, 0.705, -0.309],
    [0.619, 0.705, -0.309],
  ]);
  const pod = joint(root, '', left, 0.813, -0.287, -0.164);
  box(pod, satin, 0.018, 0, -0.014, 0.411, 0.178, 0.047, 0.012);
  box(pod, piano, 0.018, 0, 0.001, 0.41, 0.176, 0.033, 0.011);
  plane(pod, face(panels[0].tex), 0, 0, 0.019, 0.347, 0.119).name = 'Screen_Cluster';
  const tablet = joint(root, '', -0.001, 0.813, -0.262, -0.164, -0.143);
  box(tablet, satin, 0, 0, -0.014, 0.346, 0.178, 0.047, 0.011);
  box(tablet, piano, 0, 0, 0.001, 0.345, 0.176, 0.033, 0.011);
  plane(tablet, face(panels[1].tex), 0, 0, 0.019, 0.306, 0.156).name = 'Screen_Center';
  const stack = joint(root, '', 0, 0.571, -0.321, -0.267);
  box(stack, piano, 0, 0, -0.014, 0.333, 0.156, 0.052, 0.021);
  for (let i = -4; i <= 4; i++) {
    box(stack, rubber, i * 0.027, 0.041, 0.013, 0.026, 0.021, 0.009, 0.002);
    text(stack, i === -4 ? 'MODE' : String(i + 4), i * 0.027, 0.041, 0.019, 0.024, 0.012);
  }
  for (const d of [-1, 1]) {
    for (const [y, r] of [
      [0.04, 0.014],
      [-0.029, 0.025],
    ]) {
      disk(stack, nickelM, 0.132 * d, y, 0.014, r, 0.021);
      disk(stack, black, 0.132 * d, y, 0.025, r - 0.003, 0.008);
    }
    text(stack, 'AUTO', 0.132 * d, -0.029, 0.03, 0.035, 0.012);
    text(stack, '22.0°', 0.073 * d, -0.018, 0.015, 0.048, 0.017, '#ff7041');
    for (let i = 0; i < 5; i++)
      box(stack, satin, (0.009 + i * 0.02) * d, -0.047, 0.014, 0.018, 0.009, 0.007, 0.001);
  }
  plane(stack, face(panels[3].tex), 0, -0.018, 0.016, 0.069, 0.017).name = 'Screen_Chrono';
  disk(stack, satin, -0.19, 0.035, 0.007, 0.017, 0.019);
  disk(stack, black, -0.19, 0.035, 0.018, 0.015, 0.008);
  text(stack, 'START', -0.19, 0.035, 0.023, 0.029, 0.011);
  const tunnel = joint(root, '', 0, 0.451, 0.075);
  box(tunnel, black, 0, -0.085, 0.05, 0.28, 0.227, 0.917, 0.036);
  box(tunnel, carbon, 0, 0.027, 0, 0.252, 0.035, 0.592, 0.012);
  box(tunnel, hide, 0, 0.05, 0.454, 0.266, 0.104, 0.392, 0.037);
  trim(tunnel, [
    [-0.112, 0.096, 0.294],
    [-0.112, 0.1, 0.429],
    [-0.112, 0.099, 0.611],
  ]);
  const top = joint(tunnel, '', 0, 0.045, 0, -PI / 2);
  // Carbon console and blue metal shifter.
  box(top, piano, -0.024, 0.03, 0, 0.156, 0.149, 0.014, 0.007);
  box(top, satin, -0.024, 0.03, 0.006, 0.14, 0.134, 0.009, 0.004);
  box(top, black, -0.024, 0.03, 0.01, 0.135, 0.129, 0.009, 0.004);
  const lever = joint(top, 'Shifter', -0.024, 0.03, 0.012);
  const boot = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.063, 0.001],
      [0.044, 0.017],
      [0.038, 0.03],
      [0.026, 0.037],
      [0.023, 0.049],
      [0.017, 0.054],
      [0.013, 0.076],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    22,
  );
  put(lever, new THREE.Mesh(boot, hide), 0, 0, 0, PI / 2);
  for (const i of [-1, 1])
    trim(
      lever,
      [
        [0.063, 0.001],
        [0.044, 0.017],
        [0.038, 0.03],
        [0.026, 0.037],
        [0.023, 0.049],
        [0.017, 0.054],
        [0.013, 0.076],
      ].map(([r, z]) => [(r + 0.0014) * i * 0.5, -(r + 0.0014) * 0.866, z]),
    );
  disk(lever, nickelM, 0, 0, 0.077, 0.016, 0.012);
  put(
    lever,
    new THREE.Mesh(new THREE.SphereGeometry(0.033, 30, 18), pbr(0x1773cc, 0.18, 0.46)),
    0,
    0,
    0.101,
  ).scale.z = 1.0;
  disk(lever, stitch, 0, 0, 0.126, 0.031, 0.015);
  disk(lever, nickelM, 0, 0, 0.134, 0.026, 0.005);
  plane(lever, face(panels[2].tex, true), 0, 0, 0.137, 0.045, 0.045);
  batch(lever);
  for (const y of [-0.032, -0.151]) {
    disk(top, satin, 0.086, y, 0.004, 0.046, 0.009);
    disk(top, black, 0.086, y, 0.011, 0.042, 0.008);
  }
  tube(
    tunnel,
    hide,
    [
      [-0.116, 0.052, 0.203],
      [-0.116, 0.091, 0.067],
      [-0.116, 0.093, -0.067],
    ],
    0.017,
  );
  // Flat-bottom wheel with a centre stripe.
  const wheel = joint(root, 'SteeringWheel', left, 0.688, -0.067, -0.258);
  const arc = (m, a, b, r, n = 24) =>
    tube(
      wheel,
      m,
      Array.from({ length: n + 1 }, (_, j) => {
        const t = a + ((b - a) * j) / n;
        return [0.169 * sin(t), Math.max(-0.152, 0.169 * cos(t)), 0];
      }),
      r,
      false,
      n,
      12,
    );
  arc(hide, -PI, PI, 0.019, 62);
  arc(stitch, -0.041, 0.041, 0.02, 5);
  arc(stitch, -1.14, 1.14, 0.00076, 32).scale.set(0.887, 0.887, 1);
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
    tube(
      wheel,
      satin,
      [
        [0.073 * d, 0.029, 0.017],
        [0.114 * d, 0.038, 0.017],
        [0.15 * d, 0.046, 0.017],
      ],
      0.0025,
    );
    for (let i = -1; i <= 1; i++) {
      box(
        wheel,
        rubber,
        (0.114 + 0.021 * i) * d,
        0.005 + i * 0.005,
        0.02,
        0.019,
        0.023,
        0.008,
        0.003,
      );
      box(
        wheel,
        hide,
        (0.114 + 0.021 * i) * d,
        0.023 + i * 0.005,
        0.02,
        0.019,
        0.011,
        0.008,
        0.003,
      );
      box(wheel, satin, (0.114 + 0.021 * i) * d, 0.023 + i * 0.005, 0.025, 0.009, 0.002, 0.001);
    }
    text(wheel, d > 0 ? '−   ◇   +' : 'SET    RES', 0.114 * d, 0.008, 0.025, 0.073, 0.012);
    tube(
      wheel,
      nickelM,
      [
        [0.056 * d, -0.055, 0.007],
        [0.041 * d, -0.131, 0.01],
        [0.029 * d, -0.144, 0.01],
        [0, -0.146, 0.01],
      ],
      0.009,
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
      [-0.054, -0.048],
      [0.054, -0.048],
      [0.038, -0.15],
      [-0.038, -0.15],
    ],
    0.021,
    0.003,
  );
  disk(wheel, rubber, 0, 0, -0.04, 0.066, 0.105);
  disk(wheel, black, 0, 0, 0.01, 0.081, 0.025);
  disk(wheel, hide, 0, 0, 0.01, 0.079, 0.034);

  plane(wheel, badge, 0, 0, 0.033, 0.057, 0.057);
  text(wheel, 'SRS AIRBAG', 0, -0.052, 0.028, 0.062, 0.011, '#94969a');
  batch(wheel);
  const doors = [],
    pedals = [];
  for (const [i, name] of ['Brake', 'Throttle', 'Clutch'].entries()) {
    const pedal = joint(root, name, left + [0.002, 0.102, -0.098][i], 0.383, -0.472, -0.42);
    const w = i === 1 ? 0.046 : 0.064;
    box(pedal, satin, 0, 0, 0, w, 0.102, 0.012, 0.005);
    for (let j = -2; j <= 2; j++) strip(pedal, black, 0, 0.016 * j, 0.007, w - 0.009, 0.007, 0.003);
    pedals.push(pedal);
  }
  for (const side of [-1, 1]) {
    const hinge = joint(root, side < 0 ? 'TrimLeft' : 'TrimRight', 0.94 * side, 0.622, -0.56);
    // Keep the closed trim location while rotating around the same axis as the skin.
    const door = joint(hinge, 'Door lining', (0.83 - 0.94) * side, 0, 0);
    box(door, black, -0.086 * side, -0.04, 0.656, 0.058, 0.459, 1.327, 0.029);
    box(door, hide, -0.09 * side, 0.19, 0.668, 0.059, 0.093, 1.282, 0.024, -0.044);
    box(door, hide, -0.104 * side, 0.043, 0.733, 0.054, 0.125, 1.092, 0.023, -0.034);
    box(door, carbon, -0.11 * side, -0.011, 0.714, 0.057, 0.128, 0.733, 0.027, 0.061);
    box(door, hide, -0.138 * side, -0.065, 0.837, 0.095, 0.058, 0.64, 0.024, -0.014);
    tube(
      door,
      satin,
      [
        [-0.144 * side, 0.039, 0.683],
        [-0.16 * side, 0.044, 0.501],
        [-0.167 * side, 0.028, 0.47],
        [-0.167 * side, -0.056, 0.533],
        [-0.16 * side, -0.048, 0.689],
      ],
      0.009,
    );
    trim(door, [
      [-0.118 * side, 0.169, 0.142],
      [-0.118 * side, 0.19, 0.71],
      [-0.118 * side, 0.217, 1.22],
    ]);
    batch(door);
    doors.push(hinge);
    box(root, black, side * 0.682, 0.321, 0.112, 0.251, 0.122, 1.334, 0.033);
    const seat = joint(root, side < 0 ? 'SportSeat_L' : 'SportSeat_R', side * 0.372, 0.076, 0.256);
    box(seat, carbon, 0, 0.674, 0.389, 0.447, 0.693, 0.098, 0.044, 0.215);
    box(seat, black, 0, 0.347, 0.035, 0.447, 0.122, 0.477, 0.042, 0.1);
    for (let j = 0; j < 7; j++) {
      box(seat, suede, 0, 0.465 + j * 0.069, 0.262 + 0.015 * j, 0.264, 0.074, 0.089, 0.017, 0.2);
      box(seat, suede, 0, 0.445 + j * 0.069, 0.217 + 0.015 * j, 0.245, 0.012, 0.003, 0.001, 0.2);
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
    box(
      seat,
      stitch,
      side * 0.228,
      0.749,
      0.31,
      0.045,
      0.716,
      0.012,
      0.004,
      0.083,
      0,
      0.056 * side,
    );
    box(seat, suede, 0, 0.989, 0.311, 0.166, 0.179, 0.031, 0.015, 0.162);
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
    const logo = text(seat, 'DARK HORSE', 0, 1.01, 0.296, 0.11, 0.026, white, -0.162);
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
  const last = [-Infinity, -Infinity],
    artists = [cluster, center],
    rates = [24, 12];
  let gear = '',
    shift = -5,
    fromX = 0,
    fromY = 0;
  let prevLights = -1;
  function update(s = {}) {
    const t = s.time || 0;
    wheel.rotation.z = -(s.steer || 0) * steeringRatio;
    const changed = gear !== s.gear;
    if (changed) {
      shift = gear && t > 0 ? t : -5;
      gear = s.gear;
      fromX = lever.rotation.x;
      fromY = lever.rotation.y;
    }
    const g = gear === 'R' ? -1 : Number(gear) || 0;
    const u = clamp((t - shift) * 5);
    lever.rotation.x = fromX * clamp(1 - u * 3) + (g % 2 ? -0.18 : g ? 0.18 : 0) * clamp(u * 3 - 2);
    const col = g < 0 ? -1.7 : g ? Math.floor((g - 1) / 2) - 1 : 0;
    lever.rotation.y = fromY + (0.174 * col - fromY) * clamp(u * 3 - 1);
    pedals[2].rotation.x = -0.42 + 0.31 * sin(PI * u);
    for (let i = 0; i < 2; i++) {
      pedals[i].rotation.x = -0.42 + 0.31 * ((i ? s.throttle : s.brake) || 0);
      doors[i].rotation.y = (i ? 1 : -1) * 1.1 * clamp((i ? s.doorR : s.doorL) || 0);
    }
    if (!panels[0].ctx) return;
    const lamps = telltales(s),
      changedLights = lamps !== prevLights;
    prevLights = lamps;
    for (let i = 0; i < 2; i++) {
      if ((i === 0 && changedLights) || t < last[i] || changed || t - last[i] >= 1 / rates[i]) {
        artists[i](panels[i].ctx, s);
        panels[i].tex.needsUpdate = true;
        last[i] = t;
      }
    }
  }
  update();
  root.position.y = 0.09;
  return { root, eye, innerMirror, update };
}
