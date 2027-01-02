import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surface, batch, weave, word, cabinBounce } from './nineCabin.js';
import { turnArrows, beamIcon, telltales } from './dashLights.js';

export const gr86Frames = {
  2: [[-0.364, 1.038, 0.467], [-0.364, 0.904, -0.533], 57],
  4: [[0, 1.068, 0.717], [0, 0.676, -0.2], 58],
  5: [[0.2, 0.93, 0.326], [0, 0.676, -0.19], 37],
  6: [[-0.364, 0.885, 0.463], [-0.364, 0.735, -0.012], 54],
  7: [[-0.125, 0.938, 0.398], [0, 0.59, 0.091], 38],
};
export const gr86Presets = [
  ['俯視', [4.7, 3.22, -5.97], [0, 0.53, 0], 22],
  ['車尾', [4, 1.68, 6.8], [0, 0.64, 0.32], 20],
  ['正面', [0, 0.856, -8], [0, 0.64, -0.84], 14.8],
  ['車門', [-7, 2.55, 5.94], [0, 0.64, 0], 19],
  ...[4, 5, 6, 7].map((i) => [['座艙', '中控', '方向盤', '排檔'][i - 4], ...gr86Frames[i]]),
  ['尾燈', [1.391, 1.18, 3.27], [0.436, 0.788, 2.016], 29],
];
const ratio = 13.5;
const { PI, cos, sin } = Math,
  clamp = (x) => Math.max(0, Math.min(1, x));
function cluster(c, s) {
  c.fillStyle = '#080a0f';
  c.fillRect(0, 0, 960, 368);
  const r = 157;
  c.save();
  c.translate(480, 184);
  for (let i = 0; i <= 90; i++) {
    const a = PI * (0.73 + (1.54 * i) / 90);
    c.save();
    c.rotate(a);
    c.fillStyle = i >= 74 ? '#ff2519' : '#f0ece8';
    c.fillRect(r - 16, -1.5, i % 5 ? 7 : 17, i % 5 ? 2 : 5);
    c.restore();
    if (i % 10 === 0) word(c, i / 10, cos(a) * 119, sin(a) * 119, 28);
  }
  c.rotate(PI * (0.73 + 1.54 * clamp((s.rpm || 0) / 9000)));
  c.fillStyle = '#ff3038';
  c.fillRect(81, -4, 86, 8);
  c.restore();
  word(c, '×1000 rpm', 480, 249, 17);
  word(c, s.gear ?? 'N', 774, 183, 99, s.upshiftCue ? '#fda726' : '#ffffff');
  word(c, 'km/h', 480, 215, 19);
  word(c, Math.round(s.speed || 0), 480, 155, 68);
  word(c, s.manual ? '6 MT' : 'AUTO', 774, 266, 30);
  word(c, 'GR 86', 170, 157, 47);
  word(c, Math.round(s.rpm || 0) + ' rpm', 170, 215, 24);
  turnArrows(c, s, 282, 678, 65);
  beamIcon(c, s, 150, 80);
  if (s.absActive || s.tcsActive) word(c, s.absActive ? 'ABS' : 'TCS', 147, 296, 23, '#ffbf25');
}
function center(c, s) {
  c.fillStyle = '#130e15';
  c.fillRect(0, 0, 640, 270);
  word(c, 'GR86', 110, 54, 43, '#f5f6fd', 'italic bold');
  word(c, (s.mode || 'ROAD').toUpperCase(), 514, 54, 28);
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
export function createGR86Cabin() {
  const root = new T.Group(),
    eye = new T.Vector3(...gr86Frames[2][0]);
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
  // The exterior already contains a finished dash, bolsters and console.
  instrument(0, -0.364, 0.767, -0.209, 0.383, 0.147);
  instrument(1, 0, 0.686, -0.209, 0.281, 0.109);
  for (const side of [-1, 1]) {
    box(root, red, side * 0.433, 0.679, -0.247, 0.393, 0.002, 0.006);
    box(root, grey, side * 0.365, 0.657, 0.52, 0.241, 0.39, 0.018, 0.007);
    for (const k of [-1, 1]) {
      const x = side * 0.365 + 0.172 * k;
      box(root, leather, x, 0.681, 0.511, 0.089, 0.44, 0.143, 0.037, 0.147);
      box(root, red, x, 0.683, 0.436, 0.004, 0.39, 0.005, 0.002, 0.147);
    }
  }
  for (const i of [-1, 0, 1]) {
    const temp = surface(128, 128, (c) => {
      c.fillStyle = '#090a10';
      c.fillRect(0, 0, 128, 128);
      word(c, i ? '22.0' : 'A/C', 64, 64, 38);
    });
    plane(root, face(temp.tex), 0.109 * i, 0.553, -0.157, 0.046, 0.046);
  }
  box(root, metal, 0, 0.543, 0.104, 0.182, 0.016, 0.22, 0.007);
  box(root, dark, 0, 0.552, 0.104, 0.17, 0.014, 0.21, 0.006);
  const lever = moving('Shifter', 0, 0.556, 0.104);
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
  add(
    lever,
    new T.Mesh(new T.CylinderGeometry(0.024, 0.025, 0.009, 32), dark),
    0,
    0.16,
    0.003,
    0.11,
  );
  plane(lever, face(label.tex), 0, 0.165, 0.003, 0.034, 0.034, -1.46);
  const wheel = moving('SteeringWheel', -0.364, 0.716, -0.01, -0.294);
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
  }
  ring(wheel, metal, 0, 0, 0.039, 0.02, 0.0018).scale.set(0.39, 0.86, 1);
  ring(wheel, metal, 0, 0.004, 0.039, 0.019, 0.0018).scale.y = 0.38;
  box(wheel, dark, 0, -0.105, 0.016, 0.046, 0.036, 0.008, 0.002);
  box(wheel, red, 0.009, -0.105, 0.021, 0.018, 0.018, 0.003);
  batch(wheel);
  const innerMirror = face(null);
  const mirror = add(root, new T.Group(), 0, 1.114, -0.071, -0.03, -0.33);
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
