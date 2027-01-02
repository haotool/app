import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cachedCabin, surface, batch, weave, word, cabinBounce } from './nineCabin.js';
import { createMX } from './mxBody.js';
import { turnArrows, beamIcon, telltales } from './dashLights.js';

export const mxFrames = {
  2: [[-0.35, 1.034, 0.515], [-0.35, 0.9, -0.485], 57],
  4: [[0, 1.16, 0.7], [0, 0.665, -0.18], 57],
  5: [[0.22, 1.006, 0.398], [0, 0.801, -0.117], 34],
  6: [[-0.35, 0.935, 0.51], [-0.35, 0.74, 0.05], 56],
  7: [[-0.104, 0.998, 0.407], [0, 0.704, 0.226], 38],
};
export const mxPresets = [
  ['俯視', [4.47, 3.13, -5.62], [0, 0.51, 0], 21],
  ['車尾', [3.6, 1.57, 6.5], [0, 0.66, 0.39], 19],
  ['正面', [0, 0.814, -8], [0, 0.614, -0.84], 11.3],
  ['車門', [-7, 2.87, 5.94], [0, 0.64, 0], 17.9],
  ...[4, 5, 6, 7].map((i) => [['座艙', '中控', '方向盤', '排檔'][i - 4], ...mxFrames[i]]),
  ['尾燈', [1.37, 1.1, 3.27], [0.435, 0.711, 1.876], 31],
];
const ratio = 15.5;
export const drawMXDash = cachedCabin(createMXCabin, createMX, mxFrames, ratio);
const { PI, cos, sin } = Math,
  clamp = (x) => Math.max(0, Math.min(1, x));
function cluster(c, s) {
  c.fillStyle = '#080a0f';
  c.fillRect(0, 0, 960, 368);
  const dial = (x, r, reading, n, k) => {
    const a = PI * 0.74,
      b = PI * 1.53;
    c.save();
    c.translate(x, 184);
    c.lineWidth = 6;
    c.strokeStyle = '#a7a7ab';
    c.beginPath();
    c.arc(0, 0, r, 0, PI * 2);
    c.stroke();
    for (let i = 0; i <= n * 5; i++) {
      const v = a + (b * i) / (n * 5);
      c.save();
      c.rotate(v);
      c.fillStyle = k === 1 && i >= 37.5 ? '#ff2619' : '#e1ebf4';
      c.fillRect(r - 19, -1.5, i % 5 ? 7 : 15, i % 5 ? 2 : 5);
      c.restore();
      if (!(i % 5)) word(c, (i * k) / 5, cos(v) * r * 0.717, sin(v) * r * 0.717, r * 0.16);
    }
    c.save();
    c.rotate(a + b * clamp(reading / (k * n)));
    c.fillStyle = '#ff3931';
    c.fillRect(-15, -3, r - 2, 6);
    c.restore();
    c.restore();
  };
  dial(480, 172, (s.rpm || 0) / 1000, 9, 1);
  dial(800, 130, s.speed || 0, 12, 20);
  word(c, '×1000', 480, 239, 19);
  word(c, s.gear ?? 'N', 480, 171, 48, s.upshiftCue ? '#fda726' : '#ffffff');
  word(c, 'km/h', 800, 246, 20);
  word(c, Math.round(s.speed || 0), 151, 172, 82);
  word(c, s.manual ? '6 MT' : 'AUTO', 151, 239, 31);
  turnArrows(c, s, 292, 668, 64);
  beamIcon(c, s, 150, 80);
  if (s.absActive || s.tcsActive) word(c, s.absActive ? 'ABS' : 'TCS', 147, 296, 23, '#ffbf25');
}
function center(c, s) {
  c.fillStyle = '#130e15';
  c.fillRect(0, 0, 640, 270);
  word(c, 'MX-5', 110, 54, 43, '#f5f6fd', 'italic bold');
  word(c, (s.mode || 'CLUB').toUpperCase(), 514, 54, 28);
  c.fillStyle = '#ed3546';
  c.fillRect(32, 93, 576, 3);
  for (const [i, v] of [s.throttle || 0, s.brake || 0].entries()) {
    const y = 145 + i * 68;
    word(c, i ? 'BRAKE' : 'THROTTLE', 111, y, 22);
    for (let j = 0; j < 29; j++) {
      c.fillStyle = j >= v * 29 ? '#463c45' : i ? '#ff4e29' : '#faf3ed';
      c.fillRect(201 + j * 14, y - 15, 10, 30);
    }
  }
}
export function createMXCabin() {
  const root = new T.Group(),
    eye = new T.Vector3(...mxFrames[2][0]);
  const pbr = (color, roughness = 0.57, metalness = 0.08, map = null) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, map, envMapIntensity: 0.3 });
  const leather = pbr(0x232328, 0.6, 0.04, weave('leather')),
    dark = pbr(0x08090d),
    metal = pbr(0xafb4bd, 0.27, 0.61),
    red = pbr(0xbb1225),
    grey = pbr(0x484850);
  const face = (map) => new T.MeshBasicMaterial({ map, toneMapped: false, fog: false });
  function add(g, obj, x, y, z, a = 0, b = 0, d = 0) {
    obj.position.set(x, y, z);
    obj.rotation.set(a, b, d);
    g.add(obj);
    return obj;
  }
  const box = (g, m, x, y, z, w, h, d, r = 0, ...a) =>
    add(
      g,
      new T.Mesh(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), m),
      x,
      y,
      z,
      ...a,
    );
  const disk = (g, m, x, y, z, r, h, ...a) =>
    add(g, new T.Mesh(new T.CylinderGeometry(r, r, h, 28), m), x, y, z, PI / 2, ...a);
  const ring = (g, m, x, y, z, r, h) =>
    add(g, new T.Mesh(new T.TorusGeometry(r, h, 9, 48), m), x, y, z);
  const plane = (g, m, x, y, z, w, h, ...a) =>
    add(g, new T.Mesh(new T.PlaneGeometry(w, h), m), x, y, z, ...a);
  const moving = (name, x, y, z, a = 0) => {
    const g = add(root, new T.Group(), x, y, z, a);
    g.name = name;
    return g;
  };
  const screens = [
    surface(960, 368),
    surface(640, 270),
    surface(256, 64, (c) => {
      c.fillStyle = '#09090f';
      c.fillRect(0, 0, 256, 64);
      word(c, '22.0   A/C', 128, 32, 37);
    }),
  ];
  const instrument = (i, x, y, z, w, h, a = 0) => {
    const o = plane(root, face(screens[i].tex), x, y, z, w, h, a);
    o.name = 'Screen_' + ['Cluster', 'Center', 'Chrono'][i];
  };
  // LHD roadster, round driver vents and slim passenger outlet.
  box(root, dark, 0, 0.372, 0.264, 1.24, 0.11, 1.01);
  box(root, dark, 0, 0.621, 0.81, 1.22, 0.454, 0.115, 0.027);
  box(root, leather, 0, 0.682, -0.15, 1.393, 0.258, 0.242, 0.048);
  box(root, metal, 0.393, 0.692, -0.025, 0.48, 0.007, 0.012, 0.003);
  box(root, dark, 0.367, 0.739, -0.034, 0.384, 0.037, 0.027, 0.008);
  for (const x of [-0.6, -0.114, 0.614]) {
    disk(root, metal, x, 0.738, -0.023, 0.049, 0.026);
    disk(root, dark, x, 0.738, -0.005, 0.044, 0.016);
    for (let i = -1; i <= 1; i++)
      box(root, grey, x, 0.738 + i * 0.017, 0.004, 0.066, 0.006, 0.01, 0.002);
    ring(root, red, x, 0.738, 0.001, 0.041, 0.002);
  }
  box(root, dark, -0.35, 0.777, -0.081, 0.366, 0.18, 0.191, 0.051);
  instrument(0, -0.35, 0.781, 0.019, 0.334, 0.128, -0.09);
  box(root, dark, 0.012, 0.855, -0.112, 0.242, 0.113, 0.03, 0.013);
  instrument(1, 0.012, 0.855, -0.094, 0.224, 0.094);
  box(root, dark, 0.012, 0.602, -0.011, 0.24, 0.16, 0.107, 0.02);
  instrument(2, 0.012, 0.641, 0.045, 0.081, 0.021);
  for (let i = -1; i <= 1; i++) {
    disk(root, metal, 0.012 + i * 0.073, 0.584, 0.052, 0.031, 0.032);
    disk(root, dark, 0.012 + i * 0.073, 0.584, 0.069, 0.027, 0.011);
    box(root, red, 0.012 + i * 0.073, 0.604, 0.076, 0.003, 0.009, 0.003);
  }
  box(root, leather, 0, 0.485, 0.414, 0.274, 0.21, 0.728, 0.025);
  box(root, metal, 0, 0.596, 0.254, 0.177, 0.014, 0.219, 0.007);
  box(root, dark, 0, 0.604, 0.254, 0.162, 0.015, 0.205, 0.007);
  const lever = moving('Shifter', 0, 0.607, 0.22);
  add(lever, new T.Mesh(new T.CylinderGeometry(0.015, 0.072, 0.058, 16), leather), 0, 0.029, 0);
  add(lever, new T.Mesh(new T.CylinderGeometry(0.013, 0.013, 0.061, 16), metal), 0, 0.074, 0);
  add(lever, new T.Mesh(new T.SphereGeometry(0.036, 24, 18), leather), 0, 0.127, 0);
  const label = surface(160, 160, (c) => {
    c.fillStyle = '#0d0e11';
    c.fillRect(0, 0, 160, 160);
    for (let i = 0; i < 4; i++) {
      word(c, ['R', '1', '3', '5'][i], 22 + i * 38, 32, 25, i ? 'white' : '#ff4245');
      if (i) word(c, i * 2, 22 + i * 38, 123, 25);
      c.fillStyle = 'white';
      c.fillRect(20 + i * 38, 50, 4, i ? 51 : 26);
    }
    c.fillRect(20, 74, 118, 4);
  });
  plane(lever, face(label.tex), 0, 0.163, 0.003, 0.041, 0.041, -1.46);
  add(root, new T.Mesh(new T.CylinderGeometry(0.041, 0.044, 0.035, 20), metal), 0, 0.602, 0.415);
  box(root, dark, 0.098, 0.634, 0.394, 0.034, 0.043, 0.249, 0.01, 0.23);
  const wheel = moving('SteeringWheel', -0.35, 0.735, 0.116, -0.227);
  ring(wheel, leather, 0, 0, 0, 0.166, 0.017);
  ring(wheel, red, 0, 0, 0.008, 0.151, 0.0012);
  disk(wheel, dark, 0, 0, -0.044, 0.058, 0.14);
  disk(wheel, metal, 0, 0, 0.008, 0.069, 0.032);
  disk(wheel, leather, 0, 0, 0.019, 0.066, 0.035);
  ring(wheel, metal, 0, 0, 0.038, 0.023, 0.0027).scale.y = 0.79;
  for (const side of [-1, 1]) {
    box(wheel, metal, side * 0.01, -0.001, 0.039, 0.027, 0.003, 0.003, 0.001, 0, 0, 0.46 * side);
    box(wheel, metal, side * 0.106, -0.02, -0.004, 0.114, 0.052, 0.018, 0.008, 0, 0, 0.166 * side);
    box(wheel, dark, side * 0.107, -0.014, 0.004, 0.098, 0.048, 0.017, 0.008, 0, 0, 0.166 * side);
    for (let i = 0; i < 3; i++) {
      box(
        wheel,
        grey,
        side * (0.081 + i * 0.023),
        -0.018 + 0.005 * i,
        0.015,
        0.018,
        0.028,
        0.008,
        0.003,
      );
      box(wheel, metal, side * (0.081 + i * 0.023), -0.017 + 0.005 * i, 0.02, 0.009, 0.002, 0.002);
    }
    box(wheel, metal, side * 0.024, -0.099, 0, 0.013, 0.119, 0.021, 0.003, 0, 0, -0.171 * side);
    const x = side * 0.351;
    box(root, leather, x, 0.464, 0.365, 0.406, 0.096, 0.478, 0.043, 0.09);
    box(root, leather, x, 0.728, 0.647, 0.38, 0.557, 0.113, 0.046, 0.229);
    box(root, grey, x, 0.696, 0.575, 0.231, 0.386, 0.041, 0.019, 0.229);
    box(root, leather, x, 0.992, 0.709, 0.236, 0.194, 0.135, 0.058, 0.19);
    for (const j of [-1, 1]) {
      box(root, leather, x + 0.161 * j, 0.703, 0.555, 0.084, 0.43, 0.166, 0.038, 0.223);
      box(root, red, x + 0.128 * j, 0.702, 0.481, 0.003, 0.388, 0.005, 0.001, 0.223);
      box(root, leather, x + 0.165 * j, 0.502, 0.361, 0.085, 0.103, 0.42, 0.04, 0.119);
    }
  }
  batch(wheel);
  const innerMirror = face(null);
  const mirror = add(root, new T.Group(), 0, 1.128, 0.154, -0.03, -0.33);
  box(mirror, dark, 0, 0, 0, 0.213, 0.065, 0.021, 0.008);
  box(mirror, dark, 0, 0.051, 0, 0.012, 0.054, 0.02);
  plane(mirror, innerMirror, 0, 0, 0.012, 0.202, 0.053).name = 'Mirror_Interior';
  batch(root);
  const bounce = (shader) => cabinBounce(shader, root.matrixWorld);
  root.traverse((o) => {
    if (o.material?.isMeshStandardMaterial) {
      o.receiveShadow = true;
      o.material.onBeforeCompile = bounce;
    }
  });
  let lights = -1,
    last = -1,
    lastCenter = -1,
    gear;
  function update(s = {}) {
    const t = s.time || 0,
      g = s.gear === 'R' ? -1 : Number(s.gear) || 0;
    wheel.rotation.z = -(s.steer || 0) * ratio;
    lever.rotation.z = g < 0 ? 0.31 : g ? (1 - Math.floor((g - 1) / 2)) * 0.176 : 0;
    lever.rotation.x = g % 2 ? -0.153 : g ? 0.153 : 0;
    if (!screens[0].ctx) return;
    const lamps = telltales(s);
    if (t < last || t - last > 1 / 24 || gear !== s.gear || lamps !== lights) {
      cluster(screens[0].ctx, s);
      screens[0].tex.needsUpdate = true;
      lights = lamps;
      last = t;
      gear = s.gear;
    }
    if (t < lastCenter || t - lastCenter > 1 / 12) {
      center(screens[1].ctx, s);
      screens[1].tex.needsUpdate = true;
      lastCenter = t;
    }
  }
  update();
  return { root, eye, innerMirror, update };
}
