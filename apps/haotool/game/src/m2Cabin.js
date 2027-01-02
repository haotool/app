import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surface, batch, weave, word, cabinBounce } from './nineCabin.js';
import { turnArrows, beamIcon, telltales } from './dashLights.js';

export const m2Frames = {
  2: [[-0.373, 1.106, 0.484], [-0.373, 0.972, -0.516], 57],
  4: [[0, 1.123, 0.647], [0, 0.74, -0.33], 62],
  5: [[0.117, 0.951, 0.192], [0.026, 0.773, -0.383], 37],
  6: [[-0.373, 0.856, 0.422], [-0.373, 0.721, -0.132], 52],
  7: [[-0.129, 0.922, 0.305], [0, 0.59, -0.021], 38],
};
export const m2Presets = [
  ['俯視', [5.02, 3.5, -6.44], [0, 0.58, 0], 22],
  ['車尾', [4.3, 1.82, 7.29], [0, 0.68, 0.33], 21],
  ['正面', [0, 0.923, -8.4], [0, 0.685, -0.84], 15.6],
  ['車門', [-7.5, 2.8, 6.34], [0, 0.69, 0], 19],
  ...[4, 5, 6, 7].map((i) => [['座艙', '中控', '方向盤', '排檔'][i - 4], ...m2Frames[i]]),
  ['車尾', [0.936, 1.107, 4.124], [0.112, 0.541, 2.264], 35],
  ['引擎艙', [0.09, 2.176, -2.827], [0, 0.704, -1.57], 32],
];
const ratio = 15;
const { PI, cos, sin } = Math,
  clamp = (x) => Math.max(0, Math.min(1, x));
export function cluster(c, s) {
  c.fillStyle = '#05070f';
  c.fillRect(0, 0, 960, 368);
  for (const side of [-1, 1]) {
    const v = side < 0 ? clamp((s.speed || 0) / 300) : clamp((s.rpm || 0) / 8000);
    for (let i = 0; i <= 48; i++) {
      const y = 319 - i * 5.8,
        x = 480 + side * (294 - Math.abs(24 - i) * 3.7);
      c.fillStyle = i > 42 ? '#ff2828' : i < v * 48 ? '#2fbeff' : '#1e3449';
      c.fillRect(x - 16, y, 32, 4);
      if (i % 6 === 0) {
        c.fillStyle = 'white';
        c.fillRect(x + side * 22 - 7, y, 14, 3);
        word(c, side < 0 ? Math.round(i * 6.25) : i / 6, x + side * 63, y, 22);
      }
    }
  }
  word(c, 'M2', 480, 56, 35, '#e5efff', 'italic bold');
  word(c, s.gear ?? 'N', 580, 157, 78, s.upshiftCue ? '#fda726' : '#ffffff');
  word(c, 'km/h', 392, 220, 22);
  word(c, Math.round(s.speed || 0), 392, 148, 86);
  word(c, s.manual ? '6 MT' : 'AUTO', 580, 220, 22);
  word(c, Math.round(s.rpm || 0) + ' rpm', 480, 287, 24);
  turnArrows(c, s, 349, 611, 55);
  beamIcon(c, s, 123, 62);
  if (s.absActive || s.tcsActive) word(c, s.absActive ? 'ABS' : 'TCS', 129, 306, 23, '#ffbf25');
}
export function center(c, s) {
  c.fillStyle = '#071426';
  c.fillRect(0, 0, 640, 270);
  word(c, 'M2', 110, 54, 43, '#f5f6fd', 'italic bold');
  word(c, (s.mode || 'ROAD').toUpperCase(), 514, 54, 28);
  c.fillStyle = '#0072ca';
  c.fillRect(32, 93, 576, 3);
  for (const [i, v] of [s.throttle || 0, s.brake || 0].entries()) {
    const y = 145 + i * 68;
    word(c, i ? 'BRAKE' : 'THROTTLE', 111, y, 22);
    for (let j = 0; j < 29; j++) {
      c.fillStyle = j >= v * 29 ? '#36445f' : i ? '#ff4e29' : '#3fb7ff';
      c.fillRect(201 + j * 14, y - 15, 10, 30);
    }
  }
}
export function createM2Cabin() {
  const root = new T.Group(),
    eye = new T.Vector3(...m2Frames[2][0]);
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
  instrument(0, -0.373, 0.858, -0.386, 0.447, 0.141);
  instrument(1, 0.059, 0.858, -0.386, 0.411, 0.141);
  box(root, dark, -0.157, 0.858, -0.399, 0.91, 0.158, 0.022, 0.009);
  const blue = pbr(0x0095cd),
    navy = pbr(0x1746a5);
  for (const side of [-1, 1]) {
    box(root, metal, side * 0.37, 0.744, -0.388, 0.73, 0.006, 0.014);
    box(root, blue, side * 0.37, 0.752, -0.387, 0.73, 0.004, 0.014);
    box(root, grey, side * 0.396, 0.68, 0.68, 0.283, 0.46, 0.022, 0.009);
    for (const k of [-1, 1]) {
      const x = side * 0.396 + 0.184 * k;
      box(root, leather, x, 0.687, 0.642, 0.099, 0.51, 0.165, 0.039, -0.135);
      box(root, blue, x, 0.687, 0.556, 0.004, 0.39, 0.005, 0.002, -0.135);
    }
    box(root, dark, 0.636 * side, 0.681, -0.38, 0.163, 0.091, 0.027, 0.013);
    for (let j = 0; j < 4; j++)
      box(root, grey, 0.636 * side, 0.652 + 0.018 * j, -0.363, 0.15, 0.006, 0.008);
  }
  for (let j = 0; j < 7; j++)
    box(root, grey, 0.039 * (j - 3), 0.616, -0.377, 0.035, 0.032, 0.024, 0.005);
  box(root, metal, 0, 0.518, -0.042, 0.172, 0.01, 0.18, 0.005);
  box(root, dark, 0, 0.524, -0.042, 0.161, 0.01, 0.168, 0.005);
  const lever = moving('Shifter', 0, 0.527, -0.042);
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
  const wheel = moving('SteeringWheel', -0.373, 0.67, -0.135, -0.273);
  const rim = Array.from(
    { length: 80 },
    (_, i) =>
      new T.Vector3(0.18 * sin((i * PI) / 40), Math.max(-0.152, 0.18 * cos((i * PI) / 40)), 0),
  );
  const path = new T.CatmullRomCurve3(rim, true);
  wheel.add(new T.Mesh(new T.TubeGeometry(path, 96, 0.019, 10, true), leather));
  box(wheel, red, 0, 0.18, 0, 0.013, 0.04, 0.04, 0.009);
  disk(wheel, dark, 0, 0, -0.044, 0.058, 0.14);
  disk(wheel, metal, 0, 0, 0.008, 0.072, 0.032);
  disk(wheel, leather, 0, 0, 0.019, 0.069, 0.035);
  ring(wheel, metal, 0, 0, 0.038, 0.022, 0.002);
  for (let i = 0; i < 4; i++)
    add(
      wheel,
      new T.Mesh(new T.CircleGeometry(0.018, 10, (i * PI) / 2, PI / 2), i % 2 ? blue : metal),
      0,
      0,
      0.039,
    );
  for (const side of [-1, 1]) {
    box(wheel, red, side * 0.109, 0.036, -0.009, 0.036, 0.026, 0.027, 0.005, 0, 0, -0.18 * side);
    box(wheel, metal, side * 0.114, -0.02, -0.004, 0.123, 0.052, 0.018, 0.008, 0, 0, 0.166 * side);
    box(wheel, dark, side * 0.108, -0.014, 0.004, 0.098, 0.048, 0.017, 0.008, 0, 0, 0.166 * side);
    for (let i = 0; i < 3; i++) {
      box(
        wheel,
        grey,
        side * (0.084 + i * 0.023),
        -0.018 + 0.005 * i,
        0.015,
        0.018,
        0.028,
        0.008,
        0.003,
      );
      box(wheel, metal, side * (0.084 + i * 0.023), -0.017 + 0.005 * i, 0.02, 0.009, 0.002, 0.002);
    }
    box(wheel, metal, side * 0.024, -0.099, 0, 0.013, 0.103, 0.021, 0.003, 0, 0, -0.174 * side);
  }
  box(wheel, dark, 0, -0.105, 0.016, 0.044, 0.032, 0.008, 0.002);
  for (let i = 0; i < 3; i++)
    box(
      wheel,
      [blue, navy, red][i],
      0.009 * (i - 1),
      -0.105,
      0.021,
      0.008,
      0.016,
      0.003,
      0,
      0,
      -0.32,
    );
  batch(wheel);
  const innerMirror = face(null);
  const mirror = add(root, new T.Group(), 0, 1.233, -0.311, -0.03, -0.33);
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
