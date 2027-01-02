import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surface, batch, weave, word, cabinBounce } from './nineCabin.js';
import { turnArrows, beamIcon, telltales } from './dashLights.js';

export const emiraFrames = {
  2: [[-0.383, 1.018, 0.139], [-0.383, 0.884, -0.861], 57],
  4: [[0, 1.06, 0.248], [0, 0.715, -0.414], 73],
  5: [[0.115, 0.905, 0.066], [0, 0.697, -0.432], 34],
  6: [[-0.383, 0.902, 0.056], [-0.383, 0.675, -0.335], 57],
  7: [[-0.137, 0.8, 0.075], [0, 0.556, -0.142], 49],
};
export const emiraPresets = [
  ['俯視', [5.02, 3.5, -6.44], [0, 0.58, 0], 22],
  ['車尾', [4.3, 1.82, 7.29], [0, 0.68, 0.33], 21],
  ['正面', [0, 0.923, -8.4], [0, 0.685, -0.84], 15.6],
  ['車門', [-7.5, 2.8, 6.34], [0, 0.69, 0], 19],
  ...[4, 5, 6, 7].map((i) => [['座艙', '中控', '方向盤', '排檔'][i - 4], ...emiraFrames[i]]),
  ['車尾', [0.972, 1.162, 3.872], [0.12, 0.561, 2.03], 35],
];
const ratio = 14;
const { PI, cos, sin } = Math;
export function cluster(c, s) {
  c.fillStyle = '#05070f';
  c.fillRect(0, 0, 960, 368);
  for (let i = 0; i <= 64; i++) {
    const a = PI * (1 + i / 64),
      v = Math.min(1, (s.rpm || 0) / 8000);
    const radial = (r) => [480 + r * cos(a), 309 + r * sin(a)];
    c.strokeStyle = i >= 54 ? '#ef3535' : i < 64 * v ? '#e8ce29' : '#2b3849';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(...radial(234));
    c.lineTo(...radial(i % 8 === 0 ? 195 : 212));
    c.stroke();
    if (i % 8 === 0) word(c, i / 8, ...radial(172), 24);
  }
  word(c, 'EMIRA', 148, 115, 32, '#e5efff', 'italic bold');
  word(c, s.gear ?? 'N', 480, 193, 61, s.upshiftCue ? '#fda726' : '#ffffff');
  word(c, 'km/h', 480, 334, 22);
  word(c, Math.round(s.speed || 0), 480, 270, 73);
  word(c, s.manual ? '6 MT' : 'AUTO', 810, 179, 29);
  word(c, Math.round(s.rpm || 0) + ' rpm', 810, 235, 26);
  turnArrows(c, s, 246, 714, 62);
  beamIcon(c, s, 123, 62);
  if (s.absActive || s.tcsActive) word(c, s.absActive ? 'ABS' : 'TCS', 129, 306, 23, '#ffbf25');
}
export function center(c, s) {
  c.fillStyle = '#071426';
  c.fillRect(0, 0, 640, 270);
  word(c, 'EMIRA', 110, 54, 43, '#f5f6fd', 'italic bold');
  word(c, (s.mode || 'ROAD').toUpperCase(), 514, 54, 28);
  c.fillStyle = '#edd124';
  c.fillRect(32, 93, 576, 3);
  for (const [i, v] of [s.throttle || 0, s.brake || 0].entries()) {
    const y = 145 + i * 68;
    word(c, i ? 'BRAKE' : 'THROTTLE', 111, y, 22);
    for (let j = 0; j < 29; j++) {
      c.fillStyle = j >= v * 29 ? '#36445f' : i ? '#ff4e29' : '#c6ef61';
      c.fillRect(201 + j * 14, y - 15, 10, 30);
    }
  }
}
export function createEmiraCabin() {
  const root = new T.Group(),
    eye = new T.Vector3(...emiraFrames[2][0]);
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
  const screens = [surface(960, 368), surface(640, 270)];
  const instrument = (i, x, y, z, w, h, a = 0) => {
    const o = plane(root, face(screens[i].tex), x, y, z, w, h, a);
    o.name = 'Screen_' + ['Cluster', 'Center', 'Chrono'][i];
  };
  // Separate binnacle and floating central display.
  const yellow = pbr(0xffcf04, 0.45),
    green = pbr(0x003629);
  box(root, leather, 0, 0.637, -0.532, 1.442, 0.199, 0.162, 0.038);
  box(root, dark, -0.383, 0.743, -0.51, 0.396, 0.161, 0.137, 0.047);
  box(root, leather, -0.383, 0.819, -0.491, 0.365, 0.026, 0.166, 0.011);
  instrument(0, -0.383, 0.741, -0.44, 0.303, 0.112);
  instrument(1, 0, 0.706, -0.419, 0.229, 0.126, -0.11);
  box(root, dark, 0, 0.706, -0.434, 0.249, 0.145, 0.025, 0.009, -0.11);
  for (const side of [-1, 1]) {
    const x = side * 0.383;
    box(root, metal, side * 0.368, 0.661, -0.449, 0.701, 0.006, 0.012);
    box(root, grey, x, 0.38, 0.013, 0.421, 0.101, 0.513, 0.039);
    box(root, leather, x, 0.609, 0.177, 0.36, 0.395, 0.121, 0.049, -0.176);
    box(root, yellow, x, 0.619, 0.114, 0.013, 0.348, 0.007, 0.003, -0.176);
    for (const k of [-1, 1]) {
      box(root, leather, x + 0.172 * k, 0.635, 0.138, 0.076, 0.39, 0.143, 0.036, -0.15);
      box(root, yellow, x + 0.172 * k, 0.639, 0.066, 0.004, 0.308, 0.005, 0.002, -0.15);
    }
    box(root, metal, 0.634 * side, 0.689, -0.437, 0.146, 0.049, 0.024, 0.011);
    box(root, dark, 0.634 * side, 0.689, -0.431, 0.141, 0.042, 0.02, 0.01);
    for (let j = 0; j < 3; j++)
      box(root, grey, 0.634 * side, 0.676 + 0.013 * j, -0.42, 0.128, 0.004, 0.008);
    box(root, dark, side * 0.052, 0.604, -0.43, 0.102, 0.039, 0.085, 0.012);
    for (let j = 0; j < 3; j++)
      box(root, grey, side * 0.052, 0.592 + 0.011 * j, -0.386, 0.092, 0.003, 0.009);
    disk(root, metal, side * 0.086, 0.541, -0.397, 0.023, 0.078);
    disk(root, dark, side * 0.086, 0.541, -0.355, 0.019, 0.009);
    ring(root, grey, side * 0.086, 0.541, -0.347, 0.013, 0.002);
    box(root, metal, side * 0.085, 0.479, -0.116, 0.015, 0.023, 0.509, 0.006);
    box(root, leather, side * 0.085, 0.464, -0.116, 0.024, 0.024, 0.509, 0.009);
    box(root, grey, side * 0.072, 0.315, -0.312, 0.018, 0.309, 0.113, 0.009);
    box(root, grey, side * 0.073, 0.315, 0.078, 0.019, 0.309, 0.087, 0.007);
    box(root, metal, side * 0.041, 0.372, -0.136, 0.017, 0.021, 0.305, 0.006);
    disk(root, metal, side * 0.041, 0.384, -0.071, 0.023, 0.033);
  }
  box(root, dark, 0, 0.475, -0.127, 0.165, 0.021, 0.516, 0.008);
  box(root, leather, 0, 0.447, 0.228, 0.188, 0.075, 0.192, 0.026);
  box(root, red, 0, 0.503, 0.024, 0.059, 0.036, 0.093, 0.014, -0.17);
  box(root, grey, 0, 0.513, -0.022, 0.071, 0.012, 0.012, 0.005);
  for (let i = 0; i < 5; i++)
    box(root, grey, 0.021 * (i - 2), 0.541, -0.39, 0.017, 0.02, 0.071, 0.005);
  const lever = moving('Shifter', 0, 0.487, -0.153);
  add(lever, new T.Mesh(new T.CylinderGeometry(0.017, 0.062, 0.055, 16), leather), 0, 0.027, 0);
  add(lever, new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.175, 16), metal), 0, 0.021, 0);
  add(lever, new T.Mesh(new T.SphereGeometry(0.035, 24, 18), metal), 0, 0.12, 0);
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
  add(
    lever,
    new T.Mesh(new T.CylinderGeometry(0.024, 0.025, 0.009, 32), dark),
    0,
    0.15,
    0.003,
    0.11,
  );
  plane(lever, face(label.tex), 0, 0.155, 0.003, 0.034, 0.034, -1.46);
  const wheel = moving('SteeringWheel', -0.383, 0.676, -0.318, -0.273);
  const rim = Array.from(
    { length: 80 },
    (_, i) =>
      new T.Vector3(
        0.18 * sin((i * PI) / 40),
        Math.max(-0.145, Math.min(0.17, 0.18 * cos((i * PI) / 40))),
        0,
      ),
  );
  const path = new T.CatmullRomCurve3(rim, true);
  wheel.add(new T.Mesh(new T.TubeGeometry(path, 96, 0.019, 10, true), leather));
  box(wheel, yellow, 0, 0.17, 0, 0.012, 0.043, 0.043, 0.004);
  disk(wheel, dark, 0, 0, -0.044, 0.058, 0.14);
  disk(wheel, metal, 0, 0, 0.008, 0.072, 0.032);
  disk(wheel, leather, 0, 0, 0.019, 0.069, 0.035);
  ring(wheel, metal, 0, 0, 0.038, 0.022, 0.002);
  disk(wheel, yellow, 0, 0, 0.039, 0.02, 0.003);
  disk(wheel, green, 0, 0, 0.041, 0.012, 0.002);
  for (const side of [-1, 1]) {
    box(wheel, metal, side * 0.115, 0.002, -0.004, 0.121, 0.052, 0.018, 0.008, 0, 0, 0.077 * side);
    box(wheel, dark, side * 0.11, 0.002, 0.004, 0.098, 0.048, 0.017, 0.008, 0, 0, 0.077 * side);
    for (let i = 0; i < 3; i++) {
      box(
        wheel,
        grey,
        side * (0.084 + i * 0.023),
        0.001 + 0.002 * i,
        0.015,
        0.018,
        0.028,
        0.008,
        0.003,
      );
      box(wheel, metal, side * (0.084 + i * 0.023), 0.001 + 0.002 * i, 0.02, 0.009, 0.002, 0.002);
    }
    box(wheel, metal, side * 0.049, -0.099, 0, 0.013, 0.103, 0.021, 0.003, 0, 0, 0.354 * side);
  }
  box(wheel, dark, 0, -0.105, 0.003, 0.083, 0.037, 0.012, 0.005);
  box(wheel, metal, 0, -0.115, 0.011, 0.053, 0.003, 0.003);
  batch(wheel);
  const innerMirror = face(null);
  const mirror = add(root, new T.Group(), 0, 1.097, -0.402, -0.03, -0.33);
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
