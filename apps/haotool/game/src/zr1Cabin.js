import { turnArrows, beamIcon, telltales } from './dashLights.js';
// C8 MY26 left-hand drive • X right, Y up, Z rear
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cachedCabin, surface, batch, weave, word, cabinBounce } from './nineCabin.js';
import { createZR1 } from './zr1.js';
const V = THREE.Vector3,
  { PI, sin } = Math;
const clamp = (x) => Math.max(0, Math.min(1, x)),
  white = '#f8f9fd',
  blue = '#68daff',
  gold = '#ffce24',
  red = '#ff363d';
export const zr1Frames = {
  2: [[-0.37, 1.027, 0.16], [-0.37, 0.893, -0.84], 57],
  4: [[0, 1.03, 0.425], [0, 0.6, -0.54], 61],
  5: [[-0.21, 0.916, 0.173], [-0.004, 0.589, -0.411], 33],
  6: [[-0.37, 0.731, 0.18], [-0.37, 0.62, -0.32], 43],
  7: [[-0.37, 0.753, -0.42], [-0.37, 0.72, -0.567], 70],
};
const steeringRatio = 12.4;
export const drawZR1Dash = cachedCabin(createZR1Cabin, createZR1, zr1Frames, steeringRatio);
function screen(c) {
  const { width: w, height: h } = c.canvas;
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [k, color] of [
    [0, '#08090c'],
    [0.54, '#101926'],
    [0.91, '#063f6e'],
    [1, '#07121b'],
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
function crest(c) {
  for (const side of [-1, 1]) {
    c.save();
    c.translate(128, 0);
    c.scale(side, 1);
    c.beginPath();
    c.moveTo(-5, 207);
    c.lineTo(110, 38);
    c.lineTo(106, 115);
    c.lineTo(-3, 225);
    c.closePath();
    c.strokeStyle = white;
    c.lineWidth = 11;
    c.stroke();
    c.clip();
    fill(c, 0, 0, 128, 256, side > 0 ? '#de2735' : '#11141a');
    if (side < 0) {
      c.transform(1, -1.35, 0, 1, 0, 190);
      for (let i = 0; i < 9; i++)
        for (let j = -1; j < 4; j++) if ((i + j) % 2) fill(c, i * 14, j * 23, 14, 23, white);
    } else word(c, '✦', 75, 124, 40, gold);
    c.restore();
  }
}
function cluster(c, s) {
  screen(c);
  const rpm = s.rpm || 0,
    f = clamp(rpm / (s.redlineRpm || 8000)),
    km = Math.round(s.speed || 0);
  for (let i = 0; i < 64; i++) {
    const x = 54 + 13.32 * i,
      y = 104 - 50 * Math.min(i / 15, 1) + 20 * Math.max(0, (i - 54) / 9);
    if (!(i % 8)) word(c, i / 8, x, y - 20, 21, i >= 56 ? red : white);
    fill(
      c,
      x,
      y,
      10,
      30,
      i < 64 * f ? (i >= 57 ? red : i > 45 ? gold : blue) : i >= 57 ? '#552335' : '#263e58',
    );
  }
  turnArrows(c, s, 236, 678, 131);
  word(c, 'x1000 RPM', 844, 121, 17);
  word(c, km, 420, 161, 103);
  word(c, 'km/h', 420, 225, 24);
  word(c, s.gear || 'P', 588, 162, 87, s.upshiftCue ? gold : white, 650);
  word(c, s.manual ? 'MANUAL' : 'DCT', 588, 225, 18, blue);
  word(c, 'ZR1', 92, 191, 36, gold, 850);
  word(c, (s.mode || 'TOUR').toUpperCase(), 105, 234, 19);
  word(c, 'ENGINE', 794, 178, 19, blue);
  word(c, Math.round(rpm) + ' RPM', 794, 214, 24);
  beamIcon(c, s, 227, 207);
  if (s.tcsActive || s.absActive) word(c, s.absActive ? 'ABS' : 'TCS', 697, 216, 20, gold);
}
function telemetry(c, s) {
  screen(c);
  word(c, 'PERFORMANCE    /    ZR1', 173, 34, 23);
  const brake = clamp(s.brake || 0),
    g = clamp(s.throttle || 0);
  for (const [x, n, v, t] of [
    [89, 'GAS', g, blue],
    [204, 'BRAKE', brake, red],
    [317, 'RPM', clamp((s.rpm || 0) / (s.redlineRpm || 8000)), gold],
  ]) {
    fill(c, x - 9, 89, 18, 160, '#283d52');
    fill(c, x - 9, 249 - v * 160, 18, v * 160, t);
    word(c, n, x, 277, 19);
    word(c, Math.round(v * 100) + '%', x, 65, 20);
  }
  word(c, 'G-FORCE', 555, 67, 20);
  for (const k of [34, 70, 107]) circle(c, 555, 189, k, '#65879b');
  fill(c, 448, 188, 214, 2, blue);
  fill(c, 554, 83, 2, 214, blue);
  const x = Math.max(-1, Math.min(1, (s.ay || 0) / 15)),
    y = Math.max(-1, Math.min(1, (s.ax || 0) / 15));
  circle(c, 555 + 100 * x, 189 + 100 * y, 5, gold, 10);
  word(c, 'LATERAL', 782, 106, 20, blue);
  word(c, ((s.ay || 0) / 9.81).toFixed(2) + ' g', 782, 145, 30);
  word(c, 'LONGITUDINAL', 782, 214, 20, blue);
  word(c, ((s.ax || 0) / 9.81).toFixed(2) + ' g', 782, 253, 30);
  fill(c, 42, 316, 816, 2, blue);
  word(
    c,
    'LT7     /     5.5L   V8         •         TWIN TURBO         •         8 SPEED DCT',
    450,
    342,
    21,
  );
}
function auxiliary(c, s) {
  screen(c);
  word(c, 'ENGINE', 177, 41, 24);
  const start = 2.55,
    span = 4.32,
    value = Math.round(s.rpm || 0);
  circle(c, 177, 166, 95, '#1d4868', 11, start, start + span);
  circle(c, 177, 166, 95, blue, 11, start, start + span * clamp(value / 8000));
  word(c, value, 177, 155, 51);
  word(c, 'RPM', 177, 197, 22);
  word(c, 'ZR1    LT7', 177, 246, 19, gold);
}
export function createZR1Cabin() {
  const root = new THREE.Group();
  root.name = 'Cockpit';
  const eye = new V(...zr1Frames[2][0]);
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
    stitch = pbr(0xffcf16, 0.57, 0.04),
    hide = pbr(0x313339, 0.62, 0.04, weave('leather')),
    carbon = pbr(0xffffff, 0.37, 0.29, weave('carbon')),
    badge = face(surface(256, 256, crest).tex, true);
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
  const panels = [surface(960, 280), surface(900, 370), surface(350, 270)];
  const left = -0.37;
  const trim = (g, points) => tube(g, stitch, points, 0.0011, false, 24, 4);
  const strip = (g, m, x, y, z, w, h, d, ...rot) => box(g, m, x, y, z, w, h, d, 0, ...rot);
  // Wraparound dashboard. Screens are set in independent bezels at three angles.
  box(root, black, 0, 0.23, -0.23, 1.55, 0.06, 1.42, 0.018);
  box(root, black, 0, 0.456, -0.847, 1.54, 0.43, 0.13, 0.046);
  box(root, hide, 0, 0.633, -0.758, 1.533, 0.268, 0.321, 0.05);
  box(root, hide, 0, 0.754, -0.798, 1.524, 0.077, 0.36, 0.035);
  box(root, black, 0, 0.615, 0.515, 1.51, 0.74, 0.046, 0.02);
  box(root, rubber, 0, 0.816, 0.488, 1.5, 0.087, 0.092, 0.01);
  box(root, black, 0, 1.181, 0.19, 1.286, 0.024, 0.593, 0.009);
  box(root, carbon, 0, 0.783, -0.884, 0.468, 0.03, 0.076, 0.01);
  for (const side of [-1, 1]) {
    tube(
      root,
      black,
      [
        [side * 0.771, 0.73, -0.914],
        [side * 0.699, 0.968, -0.551],
        [side * 0.649, 1.162, -0.121],
        [side * 0.635, 1.17, 0.437],
      ],
      0.033,
      false,
      22,
    );
    box(root, black, side * 0.705, 0.866, 0.431, 0.136, 0.54, 0.128, 0.03, 0, 0, side * 0.16);
    for (let i = 0; i < 4; i++)
      strip(root, black, side * 0.331, 0.794, -0.896 + 0.01 * i, 0.259, 0.005, 0.006);
  }
  const size = [
    [0.339, 0.105, left, 0.72, -0.568, 0],
    [0.299, 0.121, -0.025, 0.69, -0.522, -0.307],
    [0.132, 0.103, -0.624, 0.71, -0.533, 0.419],
  ];
  for (const [i, [w, h, x, y, z, a]] of size.entries()) {
    const mount = joint(root, '', x, y, z, -0.19, a);
    box(mount, carbon, 0, 0, -0.028, w + 0.024, h + 0.035, 0.042, 0.014);
    box(mount, piano, 0, 0, -0.007, w + 0.016, h + 0.02, 0.014, 0.006);
    const tex = panels[i].tex;
    if (tex) {
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.anisotropy = 1;
    }
    plane(mount, face(tex), 0, 0, 0.0006, w, h).name =
      'Screen_' + ['Cluster', 'Center', 'Chrono'][i];
    box(mount, nickelM, 0, -h / 2 - 0.011, -0.004, w + 0.014, 0.003, 0.008, 0.001);
  }
  box(root, black, left, 0.792, -0.668, 0.393, 0.045, 0.236, 0.018, -0.087);
  // Carbon return under the visor and twin contrast seams.
  tube(
    root,
    carbon,
    [
      [-0.57, 0.785, -0.55],
      [left, 0.808, -0.546],
      [-0.175, 0.785, -0.55],
    ],
    0.007,
    false,
    18,
    5,
  );
  for (const z of [-0.541, -0.538])
    trim(root, [
      [-0.574, 0.788, z - 0.005],
      [left, 0.814, z - 0.005],
      [-0.178, 0.788, z - 0.005],
    ]);
  // Slim passenger vents, satin garnish and stitched airbag seam
  box(root, hide, 0.46, 0.722, -0.602, 0.574, 0.103, 0.126, 0.046);
  box(root, black, 0.458, 0.63, -0.586, 0.594, 0.079, 0.087, 0.025);
  for (let i = 0; i < 4; i++)
    strip(root, rubber, 0.463, 0.613 + i * 0.012, -0.534, 0.555, 0.006, 0.028);
  for (const x of [0.281, 0.637]) box(root, satin, x, 0.628, -0.518, 0.038, 0.014, 0.023, 0.004);
  box(root, nickelM, 0.456, 0.595, -0.527, 0.566, 0.007, 0.017, 0.002);
  box(root, hide, 0.452, 0.52, -0.624, 0.58, 0.132, 0.14, 0.044, 0.12);
  trim(root, [
    [0.174, 0.704, -0.546],
    [0.437, 0.701, -0.539],
    [0.726, 0.695, -0.55],
  ]);
  trim(root, [
    [0.254, 0.794, -0.775],
    [0.274, 0.794, -0.69],
    [0.44, 0.794, -0.673],
    [0.586, 0.794, -0.69],
    [0.62, 0.794, -0.775],
  ]);
  // Left rocker switches and right toggle stack. The console runs from the lower display to the armrest.
  const hvac = joint(root, '', -0.027, 0.578, -0.498, -0.28, -0.265);
  box(hvac, piano, 0, 0, 0, 0.309, 0.083, 0.065, 0.018);
  for (let i = 0; i < 3; i++) strip(hvac, rubber, 0, 0.012 + i * 0.008, 0.033, 0.281, 0.004, 0.014);
  for (let i = 0; i < 11; i++) {
    const x = 0.025 * (i - 5);
    box(hvac, satin, x, -0.016, 0.037, 0.023, 0.017, 0.009, 0.002);
    text(
      hvac,
      ['−', '+', 'A/C', '−', 'AUTO', '▲', 'SYNC', '+', '−', '+', '−'][i],
      x,
      -0.016,
      0.042,
      0.021,
      0.008,
      i === 5 ? red : i === 0 ? blue : white,
    );
  }
  box(hvac, nickelM, 0, -0.03, 0.024, 0.287, 0.005, 0.028, 0.002);
  const consoleG = joint(root, '', 0, 0.435, -0.174, 0.232);
  box(consoleG, black, 0, -0.054, 0, 0.267, 0.19, 0.734, 0.042);
  box(consoleG, carbon, 0, 0.026, 0, 0.261, 0.039, 0.727, 0.014);
  box(consoleG, satin, -0.079, 0.047, -0.098, 0.059, 0.012, 0.418, 0.005, 0, -0.084);
  box(consoleG, black, -0.079, 0.052, -0.098, 0.041, 0.012, 0.394, 0.005, 0, -0.084);
  for (let i = 0; i < 5; i++) {
    const x = -0.063 - i * 0.005,
      z = -0.25 + i * 0.055;
    box(consoleG, i % 2 ? nickelM : piano, x, 0.064, z, 0.032, 0.016, 0.039, 0.005);
    text(
      consoleG,
      ['P', 'R', 'N', 'D', 'M'][i],
      x,
      0.073,
      z,
      0.031,
      0.019,
      i % 2 ? '#222226' : white,
      -PI / 2,
    );
  }
  const mode = joint(consoleG, '', -0.094, 0.065, 0.064);
  put(mode, new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.026, 24), nickelM), 0, 0, 0);
  strip(mode, black, 0, 0.014, 0, 0.004, 0.002, 0.029);
  box(consoleG, black, 0.044, 0.046, -0.212, 0.114, 0.006, 0.144, 0.003);
  for (let k = 0; k < 2; k++) {
    const z = -0.068 + 0.118 * k;
    put(
      consoleG,
      new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.047, 0.012, 32), black),
      0.029,
      0.046,
      z,
    );
    put(
      consoleG,
      new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.002, 7, 36), nickelM),
      0.029,
      0.052,
      z,
      PI / 2,
    );
    put(
      consoleG,
      new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.002, 6, 28), rubber),
      0.029,
      0.053,
      z,
      PI / 2,
    );
  }
  box(root, hide, 0, 0.423, 0.136, 0.253, 0.136, 0.544, 0.041);
  for (const d of [-1, 1])
    trim(root, [
      [0.106 * d, 0.488, -0.104],
      [0.109 * d, 0.489, 0.13],
      [0.106 * d, 0.486, 0.37],
    ]);
  tube(
    root,
    hide,
    [
      [0.132, 0.645, -0.47],
      [0.146, 0.569, -0.337],
      [0.142, 0.492, -0.104],
      [0.128, 0.452, 0.015],
    ],
    0.022,
  );
  tube(
    root,
    satin,
    [
      [0.139, 0.635, -0.47],
      [0.155, 0.559, -0.337],
      [0.153, 0.483, -0.104],
      [0.138, 0.442, 0.015],
    ],
    0.008,
  );
  // Flat top/bottom rim, suede grips and carbon bridge
  const wheel = joint(root, 'SteeringWheel', left, 0.608, -0.305, -0.29);
  box(root, black, left, 0.58, -0.47, 0.134, 0.115, 0.218, 0.042, -0.27);
  const top = [
    [-0.145, 0.085, 0],
    [-0.108, 0.13, 0],
    [-0.064, 0.143, 0],
    [0.064, 0.143, 0],
    [0.108, 0.13, 0],
    [0.145, 0.085, 0],
  ];
  for (const side of [-1, 1]) {
    tube(
      wheel,
      carbon,
      top.map(([x, y]) => [x, side * y, 0]),
      0.018,
      false,
      30,
      12,
    );
    tube(
      wheel,
      hide,
      [
        [0.139 * side, 0.094, 0],
        [0.16 * side, 0.053, 0],
        [0.164 * side, 0, 0.006],
        [0.16 * side, -0.053, 0.003],
        [0.139 * side, -0.094, 0],
      ],
      0.02,
      false,
      22,
      10,
    );
    trim(wheel, [
      [0.135 * side, 0.092, 0.017],
      [0.148 * side, 0.053, 0.016],
      [0.153 * side, 0, 0.022],
      [0.149 * side, -0.053, 0.018],
      [0.134 * side, -0.094, 0.016],
    ]);
    const points = [
      [0.05, 0.047],
      [0.16, -0.005],
      [0.154, -0.066],
      [0.056, -0.031],
    ].map(([x, y]) => [x * side, y]);
    panel(wheel, nickelM, 0, 0, -0.014, points, 0.025, 0.003);
    panel(
      wheel,
      black,
      0.006 * side,
      0,
      -0.011,
      points.map(([x, y]) => [x * 0.94, y * 0.9]),
      0.024,
      0.002,
    );
    for (let j = 0; j < 3; j++) {
      const x = side * (0.088 + j * 0.02);
      box(wheel, rubber, x, -0.017, 0.018, 0.018, 0.024, 0.009, 0.002);
      text(
        wheel,
        (side < 0 ? ['−', 'Z', '+'] : ['◀', '◉', '▶'])[j],
        x,
        -0.017,
        0.024,
        0.022,
        0.012,
      );
    }
    box(wheel, piano, side * 0.105, -0.043, 0.016, 0.021, 0.009, 0.005, 0.002, 0, 0, -side * 0.27);
  }
  box(wheel, stitch, 0, 0.143, 0, 0.009, 0.038, 0.038, 0.005);
  box(wheel, satin, 0, -0.14, 0.017, 0.046, 0.013, 0.005, 0.002);
  text(wheel, 'ZR1', 0, -0.14, 0.02, 0.039, 0.011, '#111');
  const hub = [
    [-0.064, 0.045],
    [-0.04, 0.061],
    [0.04, 0.061],
    [0.064, 0.045],
    [0.073, 0.014],
    [0.045, -0.066],
    [0.031, -0.075],
    [-0.031, -0.075],
    [-0.045, -0.066],
    [-0.073, 0.014],
  ];
  panel(wheel, hide, 0, 0, -0.024, hub, 0.055, 0.008);
  tube(
    wheel,
    stitch,
    hub.map(([x, y]) => [x * 0.98, y * 0.98, 0.0393]),
    0.00092,
    true,
    52,
    5,
  );
  panel(
    wheel,
    nickelM,
    0,
    0,
    0.038,
    hub.map(([x, y]) => [x * 0.698, y * 0.698]),
    0.002,
    0.001,
  );
  panel(
    wheel,
    rubber,
    0,
    0,
    0.041,
    hub.map(([x, y]) => [x * 0.655, y * 0.655]),
    0.003,
    0.001,
  );
  plane(wheel, badge, 0, 0, 0.0455, 0.071, 0.071);
  batch(wheel);
  const doors = [],
    paddles = [],
    pedals = [];
  for (const side of [-1, 1]) {
    const paddle = joint(
      root,
      side < 0 ? 'PaddleDown' : 'PaddleUp',
      left + side * 0.115,
      0.621,
      -0.35,
      -0.222,
    );
    box(paddle, carbon, 0, 0.022, 0, 0.027, 0.128, 0.012, 0.005, 0, 0, side * 0.11);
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
    const hinge = joint(root, side < 0 ? 'TrimLeft' : 'TrimRight', 0.942 * side, 0.6, -0.87);
    // Keep the closed trim location while rotating around the same axis as the skin.
    const door = joint(hinge, 'Door lining', (0.876 - 0.942) * side, 0, 0);
    box(door, black, -0.056 * side, -0.066, 0.663, 0.076, 0.469, 1.253, 0.037);
    box(door, hide, -0.071 * side, 0.116, 0.672, 0.068, 0.106, 1.212, 0.031);
    box(door, carbon, -0.093 * side, -0.013, 0.717, 0.045, 0.216, 0.877, 0.022, -0.036);
    box(door, hide, -0.103 * side, -0.054, 0.738, 0.094, 0.074, 0.665, 0.026, -0.087);
    box(door, satin, -0.116 * side, 0.023, 0.612, 0.022, 0.025, 0.198, 0.01, -0.17);
    for (let j = 0; j < 3; j++)
      box(door, piano, -0.123 * side, -0.011, 0.493 + 0.036 * j, 0.028, 0.025, 0.033, 0.006);
    trim(door, [
      [-0.102 * side, 0.095, 0.122],
      [-0.103 * side, 0.095, 0.744],
      [-0.101 * side, 0.121, 1.183],
    ]);
    batch(door);
    doors.push(hinge);
    box(root, black, side * 0.696, 0.291, -0.119, 0.258, 0.112, 1.279, 0.021);
    const seat = joint(root, side < 0 ? 'SportSeat_L' : 'SportSeat_R', side * 0.37, 0, 0);
    box(seat, carbon, 0, 0.674, 0.366, 0.433, 0.71, 0.09, 0.044, 0.186);
    box(seat, hide, 0, 0.364, 0.012, 0.393, 0.123, 0.469, 0.046, 0.092);
    for (let j = 0; j < 6; j++)
      box(seat, hide, 0, 0.473 + j * 0.082, 0.275 + 0.014 * j, 0.263, 0.089, 0.098, 0.021, 0.17);
    for (const i of [-1, 1]) {
      box(seat, hide, 0.183 * i, 0.403, 0.03, 0.094, 0.12, 0.458, 0.046, 0.134);
      tube(
        seat,
        hide,
        [
          [i * 0.183, 0.411, 0.19],
          [i * 0.186, 0.54, 0.228],
          [i * 0.182, 0.759, 0.238],
          [i * 0.191, 0.85, 0.262],
          [i * 0.102, 0.937, 0.34],
        ],
        0.053,
        false,
        23,
        10,
      );
      trim(seat, [
        [i * 0.161, 0.429, 0.14],
        [i * 0.162, 0.54, 0.18],
        [i * 0.159, 0.759, 0.19],
        [i * 0.163, 0.85, 0.211],
        [i * 0.086, 0.922, 0.28],
      ]);
      box(seat, black, i * 0.075, 0.901, 0.277, 0.085, 0.051, 0.031, 0.012, 0, 0, i * 0.276);
      box(seat, button, i * 0.231, 0.414, 0.123, 0.024, 0.032, 0.042, 0.004);
    }
    box(seat, hide, 0, 1.009, 0.372, 0.25, 0.22, 0.135, 0.057, 0.142);
    box(
      seat,
      stitch,
      side * 0.227,
      0.751,
      0.309,
      0.045,
      0.729,
      0.011,
      0.004,
      0.086,
      0,
      0.041 * side,
    );
    const crestPlane = plane(seat, badge, 0, 1.023, 0.303, 0.086, 0.072, -0.15, PI);
    crestPlane.material.side = THREE.DoubleSide;
    batch(seat);
  }
  const mirror = joint(root, '', 0, 1.118, -0.36, -0.046, -0.34);
  box(mirror, black, 0, 0, 0, 0.228, 0.066, 0.022, 0.009);
  tube(
    mirror,
    black,
    [
      [0, 0.012, -0.01],
      [0, 0.031, -0.031],
      [0, 0.073, 0.148],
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
    artists = [cluster, telemetry, auxiliary],
    rates = [24, 12, 12];
  let gear = '',
    shift = -5,
    pick = -1;
  let prevLights = -1;
  function update(s = {}) {
    const t = s.time || 0;
    wheel.rotation.z = -(s.steer || 0) * steeringRatio;
    mode.rotation.y = (1.5 - (s.modeIndex ?? 1)) * 0.6;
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
