// Changhua coast. From 164K to 178K the anchors are kilometre positions,
// [latitude, longitude, elevation]. Heights missing at 172/175 are interpolated.
// Northbound is an original race connection. Sources and adjustments in WEST.md.
import { guide, buildHouse, routePlaque } from './dolphin50.js';
import * as T from 'three';
const anchors = [
  [24.1794043, 120.4833489, 25.35],
  [24.1730103, 120.4764834, 28.29],
  [24.1670003, 120.4692485, 33.83],
  [24.1602134, 120.4628527, 29.43],
  [24.1535922, 120.4563231, 25.91],
  [24.146274, 120.4505735, 24.16],
  [24.1392544, 120.4444357, 31.66],
  [24.1314267, 120.4397712, 28.26],
  [24.122512, 120.4384367, 25.61],
  [24.1136744, 120.4362155, 22.95],
  [24.1049068, 120.4338031, 25.89],
  [24.0959569, 120.4328943, 35.67],
  [24.0881873, 120.4279965, 45.46],
  [24.0820644, 120.42075, 33.05],
  [24.0743322, 120.4160637, 33.24],
];
const V = T.Vector3;
export function westTrack() {
  const length = 5400,
    count = length / 2.5;
  const path = anchors.map(
    ([lat, lon, y]) =>
      new V(
        ((lon - anchors[0][1]) * 101600) / 6,
        (y - 25) * 0.6,
        ((anchors[0][0] - lat) * 110800) / 6,
      ),
  );
  for (const a of [
    [-1210, 4, 2056],
    [-1340, 3, 2120],
    [-1470, 1, 2060],
    [-1490, 1, 1910],
    [-1380, 3, 1780],
    [-1385, 4, 1660],
    [-1480, 1, 1550],
    [-1490, 0, 1400],
    [-1395, 1, 1160],
    [-1340, 0, 940],
    [-1210, 0, 818],
    [-1060, 3, 741],
    [-934, 4, 593],
    [-911, 2, 461],
    [-804, 0, 349],
    [-545, 1, 167],
    [-488, 4, 50],
    [-479, 5, -63],
    [-409, 3, -177],
    [-259, 2, -200],
    [-123, 3, -275],
    [16, 2, -240],
    [73, 1, -131],
  ])
    path.push(new V(...a));
  const curve = new T.CatmullRomCurve3(path, true, 'centripetal');
  curve.arcLengthDivisions = count * 5;
  const scale = length / curve.getLength();
  const points = Array.from({ length: count }, (_, i) =>
    curve.getPointAt(i / count).multiplyScalar(scale),
  );
  return { id: 'west', points, width: 13, length, barrier: 7.35 };
}
// Lunwei Bay, THB 176K. The 1,500 m water crossing is shortened to 217.5 m.
// These cues show a simulated breeze; they never report live weather or impose a penalty.
export const bayStart = 642,
  bayEnd = 729;
// Stylised floating solar rafts beside the crossing. Anchors are shared with Canvas.
export const pvRows = Array.from({ length: 13 }, (_, j) => 653 + 5 * j);
export const pvService = [666, 701];
export const overBay = (i) => i >= bayStart && i < bayEnd;
// Representative cup stations. Both renderers use the same animated bearing.
export const windStations = new Set([643, 688, 727]);
export const cupAngle = (t, i) => t * 6 + i * 0.54;
export const windsocks = new Set([654, 671, 688, 705, 722]);
export const flutter = (time, i, f) =>
  f * (-0.43 + 0.16 * Math.sin(5 * time + i * 0.063 - f * 4) + 0.06 * Math.sin(8 * time - f * 5));
export const warningLevel = (time) => 0.53 + 0.47 * Math.sin(time * 4.1);
function windPanel(c) {
  c.fillStyle = '#343b42';
  c.fillRect(0, 34, 1024, 246);
  c.fillStyle = '#10161a';
  c.fillRect(8, 42, 1008, 230);
  c.fillStyle = '#ffbd38';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.font = '900 74px "Noto Sans CJK TC",sans-serif';
  c.fillText('崙 尾 灣 橋', 592, 106);
  c.fillStyle = '#fff1a1';
  c.fillText('注 意 橫 風', 592, 205);
  c.fillStyle = '#ffad22';
  for (const x of [28, 943]) for (let j = 0; j < 11; j++) c.fillRect(x, 57 + j * 19, 52, 10);
  c.fillStyle = '#fff';
  c.fillRect(129, 111, 15, 128);
  c.beginPath();
  c.arc(136, 99, 12, 0, 2 * Math.PI);
  c.fill();
  for (let j = 0; j < 5; j++) {
    c.fillStyle = j % 2 ? '#fff' : '#ff5833';
    const x = 156 + j * 33,
      h = 106 + j * 11,
      r = 50 - j * 6;
    c.beginPath();
    c.moveTo(x, h - r);
    c.lineTo(x + 33, h - r + 17);
    c.lineTo(x + 33, h + r + 5);
    c.lineTo(x, h + r);
    c.fill();
  }
}
function bridge(w, updates, bulk, steel, box, Batch) {
  const flags = new Batch(),
    flash = new Batch();
  const { at } = w;
  for (let i = bayStart; i < bayEnd; i += 3) {
    for (const s of [-1, 1]) {
      const x = s * 7.78;
      bulk.quad(at(i, x, 0), at(i + 3, x, 0), at(i + 3, x, -1.8), at(i, x, -1.8), 0x7d8484);
      steel(i, x, 0.8, 0.13, 0.61, 0.16, 0x246d5b);
      for (const y of [0.94, 1.31])
        bulk.quad(
          at(i, x, y),
          at(i + 3, x, y),
          at(i + 3, x, y + 0.105),
          at(i, x, y + 0.105),
          0x488678,
        );
    }
    if (i % 15 === 0) {
      box(w, bulk, i, 0, -22, 3.3, 19, 2.8, 0x77777a);
      box(w, bulk, i, 0, -3.3, 14, 1.55, 3, 0x909393);
    }
    if ((i - bayStart) % 12 === 0) {
      steel(i, 7.62, 1.39, 0.59, 1.25, 0.31, 0x212930);
      for (const y of [1.72, 2.31]) {
        const center = at(i - 0.075, 7.62, y);
        const bulb = (j) =>
          at(i - 0.075, 7.62 + 0.22 * Math.sin(j * 0.785398), y + 0.22 * Math.cos(j * 0.785398));
        for (let j = 0; j < 8; j += 2)
          flash.quad(center, bulb(j), bulb(j + 1), bulb(j + 2), 0xffac10);
      }
    }
  }
  for (const i of windsocks) {
    steel(i, 7.88, 0, 0.15, 6.82, 0.15, 0x8b9399);
    steel(i, 7.88, 6.65, 0.2, 0.24, 0.2, 0xdc451f);
    steel(i, 7.7, 6.25, 0.46, 0.07, 0.08, 0x717d82);
    for (let j = 0; j < 5; j++) {
      const ring = (u, k) => {
        const a = (k * Math.PI) / 5,
          r = 0.48 - 0.052 * u;
        return at(i + 0.4 * r * Math.cos(a), 7.47 - 0.73 * u, 6.27 + r * Math.sin(a));
      };
      for (let k = 0; k < 10; k++)
        flags.quad(
          ring(j, k),
          ring(j + 1, k),
          ring(j + 1, k + 1),
          ring(j, k + 1),
          j % 2 ? 0xfffef2 : 0xff4411,
        );
    }
  }
  const mat = () =>
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
  const warning = flash.add(w.group, '崙尾灣橋 · 風力警示燈', mat());
  const socks = flags.add(w.group, '崙尾灣橋 · 風向袋', mat());
  const pos = socks.geometry.attributes.position,
    base = pos.array.slice();
  updates.push(({ time = 0, night = 0 }) => {
    warning.material.color.setScalar(0.32 + warningLevel(time) * 1.4);
    socks.material.color.setScalar(0.96 - 0.44 * night);
    let n = 0;
    for (const i of windsocks) {
      let a = 0;
      for (let k = 1; k <= 5; k++) {
        const b = flutter(time, i, k / 5);
        for (let j = 0; j < 10; j++) {
          for (let q = 0; q < 4; q++, n++)
            pos.setY(n, base[n * 3 + 1] + (q === 1 || q === 2 ? b : a));
        }
        a = b;
      }
    }
    pos.needsUpdate = true;
  });
}
export const westSigns = new Map([
  [24, ['線  西', 'Xianxi', '伸  港', 'Shengang', 166]],
  [292, ['鹿  港', 'Lukang', '線  西', 'Xianxi', 169]],
  [614, ['崙尾灣橋', 'Lunwei Bay', null, null, null, 'wind']],
  [648, ['彰  濱', 'Changbin', '鹿  港', 'Lukang', 177]],
  [1138, ['海  堤', 'Seawall', '肉粽角', 'Rozong Cape', 0]],
  [1685, ['伸  港', 'Shengang', '彰  濱', 'Changbin', 0]],
  [2104, ['西  濱', 'West Coast', '終  點', 'Finish', 0]],
]);
export const westTowers = new Map([
  [65, 65],
  [176, 85],
  [262, 91],
  [354, 101],
  [507, 94],
  [623, 64],
  [737, 65],
  [839, 69],
  [952, -32],
  [1040, -37],
  [1144, -32],
  [1226, -35],
  [1300, -37],
  [1371, -37],
  [1443, -38],
  [1534, -34],
  [1624, -54],
  [1721, -35],
  [1824, -32],
  [1923, -45],
  [2035, -54],
]);
export function westPanel(c, row) {
  if (row[5] === 'wind') return windPanel(c);
  const [a, b, d, e, num] = row;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const i of [0, 1]) {
    const x = 255 + 514 * i;
    c.fillStyle = num ? '#036a48' : '#094358';
    c.fillRect(x - 250, 44, 500, 242);
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    c.strokeRect(x - 245, 49, 490, 232);
    c.fillStyle = '#fff';
    c.font = '900 91px "Noto Sans CJK TC",sans-serif';
    c.fillText(i ? d : a, x + 46, 121, 320);
    c.font = 'bold 53px Arial';
    c.fillText(i ? e : b, x + 46, 223, 336);
    c.save();
    c.translate(x - 173, 156);
    if (i && num) c.rotate(0.69);
    c.beginPath();
    c.moveTo(0, 64);
    c.lineTo(0, -53);
    c.lineTo(-35, -18);
    c.moveTo(0, -53);
    c.lineTo(35, -18);
    c.lineWidth = 15;
    c.stroke();
    c.restore();
  }
  c.fillStyle = num ? '#ffc526' : '#f07933';
  c.fillRect(780, 0, 239, 44);
  c.fillStyle = '#161d26';
  c.font = '900 40px Arial';
  c.fillText(num ? '61   /   ' + num : 'WEST   61', 900, 24);
}
export function westScenery(
  w,
  updates,
  { Batch, box, strip, paintTexture, forestAtlas, treeCards, randomSequence, bakeTreeShade },
) {
  w.group.name = '台 61 · 彰濱風場';
  const bulk = new Batch(),
    silver = new Batch(),
    white = new Batch(),
    details = new Batch(),
    lights = new Batch(),
    trees = new Batch(true),
    rnd = randomSequence(6154),
    plants = [];
  const industrial = (i, x, y, a, h, d, col) => box(w, bulk, i, x, y, a, h, d, col);
  const steel = (i, x, y, a, h, d, col) => box(w, silver, i, x, y, a, h, d, col);
  const coast = (i) => i > 875 && i < 2113;
  const cylinder = (b, a, z, r, r2, color, n = 8) => {
    const axis = z.clone().sub(a).normalize();
    const side = axis
      .clone()
      .cross(Math.abs(axis.y) > 0.9 ? new V(1, 0, 0) : new V(0, 1, 0))
      .normalize();
    const up = axis.clone().cross(side);
    let last, end;
    for (let k = 0; k <= n; k++) {
      const d = (k / n) * 2 * Math.PI,
        u = side.clone().multiplyScalar(Math.sin(d)).addScaledVector(up, Math.cos(d));
      const A = a.clone().addScaledVector(u, r),
        B = z.clone().addScaledVector(u, r2);
      if (k) b.quad(last, A, B, end, color);
      last = A;
      end = B;
    }
  };
  // Lunwei East. Float at sea level, independent of road elevation.
  // Reuse existing batches, including the night-lit maintenance beacons.
  const afloat = (i, x, d) => w.at(i, x, 0).setY(-5 + d);
  for (const i of pvRows) {
    for (const x of [22, 42, 62]) {
      const a = afloat(i - 1.9, x, 0.38),
        b = afloat(i + 1.9, x, 0.38);
      bulk.quad(a, b, afloat(i + 1.9, x + 17, 0.38), afloat(i - 1.9, x + 17, 0.38), 0xacb6b6);
      for (let k = 0; k < 4; k++)
        for (let j = 0; j < 6; j++) {
          const n = i - 1.84 + 0.93 * k,
            u = x + 0.22 + 2.76 * j;
          silver.quad(
            afloat(n, u, 0.9),
            afloat(n + 0.87, u, 0.49),
            afloat(n + 0.87, u + 2.68, 0.49),
            afloat(n, u + 2.68, 0.9),
            (k + j) % 3 ? 0x154568 : 0x1d5078,
          );
        }
    }
  }
  // Maintenance deck with yellow railings, transformers and red beacons.
  for (let i = 650; i < 715; i += 5) {
    steel(i, 18, -1.9, 4.8, 0.45, 12.52, 0x969c99);
    for (const x of [15.8, 20.2]) {
      steel(i, x, -20, 0.55, 18.3, 0.54, 0x484e56);
      for (const h of [-0.96, -0.45]) steel(i, x, h, 0.09, 0.09, 12.51, 0xf7ae22);
      for (const j of [-2, 0, 2]) steel(i + j, x, -1.5, 0.085, 1.1, 0.085, 0xf7ae22);
    }
  }
  for (const i of pvService) {
    steel(i, 21, -1.85, 9, 0.55, 10.5, 0x818887);
    industrial(i, 22, -1.3, 5.4, 4.7, 8.6, 0xdbdcd3);
    industrial(i, 22, 3.4, 5.9, 0.35, 9.1, 0x2b7581);
    for (const k of [-1, 0, 1]) industrial(i + k, 19.25, 0.05, 0.16, 2.8, 1.7, 0x344253);
    steel(i, 22, 3.75, 0.13, 3.4, 0.15, 0x455359);
    box(w, lights, i, 22, 7, 0.38, 0.5, 0.38, 0xff3c17);
  }
  // Flat floodplain and reclaimed land. The sea on the northbound leg
  // runs along the outside (left) of this clockwise course.
  for (let i = 0; i < 2160; i += 3) {
    if (overBay(i)) continue;
    const bank = (i) => (coast(i) ? -28 : -114);
    const y = (i) => -4.18 - w.points[i % 2160].y;
    bulk.quad(
      w.at(i, -9, -1),
      w.at(i + 3, -9, -1),
      w.at(i + 3, bank(i + 3), y(i + 3)),
      w.at(i, bank(i), y(i)),
      0xaba07f,
    );
    for (const [x, X, y, Y, c] of [
      [-10, 12, -4.1, -4.1, 0x74755a],
      [11, 112, -4.1, -4.15, 0x939561],
    ]) {
      bulk.quad(w.at(i, x, y), w.at(i + 3, x, y), w.at(i + 3, X, Y), w.at(i, X, Y), c);
    }
  }
  for (const s of [-1, 1]) {
    strip(w, bulk, s * 6.49, s * 7.8, -0.004, -0.02, 0x525659, 1, 0, 2160, 2);
    for (const [x, y, u, v, c] of [
      [7.34, 0, 7.34, 0.19, 0x636764],
      [7.34, 0.19, 7.54, 0.49, 0x9f9f96],
      [7.54, 0.49, 7.54, 0.81, 0xb6bab6],
      [7.54, 0.81, 7.83, 0.81, 0xe2e1d2],
    ]) {
      strip(w, bulk, x * s, u * s, y, v, c, 1, 0, 2160, 2);
    }
    for (let i = 0; i < 2160; i += 8) {
      steel(i, 7.58 * s, 0.81, 0.17, 0.14, 0.19, 0x42464b);
      lights.quad(
        w.at(i - 0.055, 7.5 * s, 0.83),
        w.at(i - 0.055, 7.64 * s, 0.83),
        w.at(i - 0.055, 7.64 * s, 0.94),
        w.at(i - 0.055, 7.5 * s, 0.94),
        s < 0 ? 0xfbe375 : 0xff8034,
      );
      if (s === -1 && i % 16 === 0) {
        steel(i, -8, -0.2, 0.16, 9.2, 0.16, 0x555f68);
        steel(i, -6.25, 8.93, 3.7, 0.14, 0.16, 0x58636b);
        steel(i, -4.62, 8.82, 1.04, 0.18, 0.43, 0xc4c5c3);
        box(w, lights, i, -4.62, 8.8, 0.93, 0.06, 0.42, 0xffecb7);
      }
    }
  }
  // Anemometer, instrument cabinet and hazard bands on the left parapet.
  for (const i of windStations) {
    const x = -7.82;
    steel(i, x, 0.75, 0.18, 5.9, 0.18, 0x627587);
    steel(i, x, 1.44, 0.65, 1.03, 0.47, 0xd5e1e0);
    for (let k = 0; k < 5; k++) steel(i, x, 2.75 + k * 0.38, 0.21, 0.19, 0.21, 0xff6a2c);
    const rotor = new Batch(),
      o = new V();
    for (let j = 0; j < 3; j++) {
      const a = (j * 2 * Math.PI) / 3,
        end = new V(0.66 * Math.cos(a), 0, 0.66 * Math.sin(a));
      cylinder(rotor, o, end, 0.036, 0.036, 0x37465a, 5);
      cylinder(
        rotor,
        end,
        end.clone().add(new V(-Math.sin(a) * 0.21, 0, Math.cos(a) * 0.21)),
        0.176,
        0.043,
        0xff7722,
        8,
      );
    }
    const hub = rotor.add(w.group, '崙尾灣風速計');
    hub.position.copy(w.at(i, x, 6.59));
    updates.push(({ time = 0 }) => {
      hub.rotation.y = cupAngle(time, i);
    });
  }
  bridge(w, updates, bulk, steel, box, Batch);
  buildHouse(w, bulk, lights, box);
  const notice = new Batch(true);
  const map = paintTexture(512, 176, routePlaque);
  notice.quad(
    w.at(guide - 0.05, 9, 2.7),
    w.at(guide - 0.05, 15.4, 2.7),
    w.at(guide - 0.05, 15.4, 4.9),
    w.at(guide - 0.05, 9, 4.9),
    0xffffff,
  );
  notice.add(
    w.group,
    '伸港白色海豚屋',
    new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }),
  );
  // Black and amber direction boards through the tight return bends.
  for (let i = 822; i < 2160; i += 6) {
    const r = w.right[i],
      q = w.right[w.wrap(i + 9)],
      turn = q.z * r.x - q.x * r.z;
    if (Math.abs(turn) < 0.17) continue;
    const sign = turn > 0 ? -1 : 1,
      x = sign * 8.24;
    steel(i, x, -0.39, 0.13, 2.3, 0.12, 0x565c62);
    const v = (u, h, j = 0) => w.at(i - j, x - sign * u, h);
    bulk.quad(v(-1, 1.2), v(1, 1.2), v(1, 2.52), v(-1, 2.52), 0x132032);
    for (const k of [-0.76, 0.05]) {
      lights.quad(
        v(k, 1.21, 0.04),
        v(k + 0.39, 1.21, 0.04),
        v(k + 0.89, 1.86, 0.04),
        v(k + 0.5, 1.86, 0.04),
        0xffb72b,
      );
      lights.quad(
        v(k, 2.51, 0.04),
        v(k + 0.39, 2.51, 0.04),
        v(k + 0.89, 1.86, 0.04),
        v(k + 0.5, 1.86, 0.04),
        0xffb72b,
      );
    }
  }
  // Wind turbine towers with staggered rotations, all blades instanced.
  const blade = new T.Shape();
  blade.moveTo(-0.43, 0);
  blade.lineTo(-1.46, 7);
  blade.lineTo(-1.33, 15);
  blade.lineTo(-0.05, 29);
  blade.lineTo(0.53, 29);
  blade.lineTo(0.82, 8);
  blade.lineTo(0.44, 0);
  const geom = new T.ExtrudeGeometry(blade, { depth: 0.39, bevelEnabled: false });
  const rotors = new T.InstancedMesh(
    geom,
    new T.MeshStandardMaterial({ color: 0xf9f6e8, side: T.DoubleSide }),
    3 * westTowers.size,
  );
  const hubs = [];
  for (const [i, x] of westTowers) {
    const a = w.at(i, x, -19),
      b = w.at(i, x, 47);
    cylinder(white, a, b, 1.85, 0.94, 0xf4efe6, 12);
    const out = w.at(i - 1.48, x, 47);
    cylinder(white, w.at(i + 1.26, x, 47), out, 1.3, 1.4, 0xe8e7dd);
    cylinder(white, out, w.at(i - 2.19, x, 47), 1.37, 0.1, 0xfffcf4);
    box(w, lights, i, x, 48.25, 0.34, 0.43, 0.34, 0xf83e21);
    const v = out.clone().sub(b);
    hubs.push([out, Math.atan2(v.x, v.z), rnd() * 6.28]);
  }
  const dummy = new T.Object3D();
  function turbine({ time = 0 }) {
    let n = 0;
    for (const [hub, yaw, start] of hubs)
      for (let j = 0; j < 3; j++) {
        dummy.position.copy(hub);
        dummy.rotation.set(0, yaw, start + (j * Math.PI * 2) / 3 + time * 0.83, 'YXZ');
        dummy.updateMatrix();
        rotors.setMatrixAt(n++, dummy.matrix);
      }
    rotors.instanceMatrix.needsUpdate = true;
  }
  turbine({});
  rotors.frustumCulled = false;
  rotors.name = '風場轉子';
  w.group.add(rotors);
  updates.push(turbine);
  // Low coastal tetrapods catch the light between the seawall and the beach.
  for (let i = 950; i < 1810; i += 1.5) {
    const base = w.at(i, -12 - rnd() * 4, -0.55);
    for (let j = 0; j < 3; j++) {
      const angle = j * 2.094 + i;
      const end = base
        .clone()
        .add(new V(1.39 * Math.sin(angle), j === 1 ? 1.99 : -0.81, 1.42 * Math.cos(angle)));
      cylinder(details, base, end, 0.62, 0.41, j % 2 ? 0x838781 : 0x737670, 4);
    }
  }
  // Container depots, corrugated steel sheds and alternating safety bands.
  for (let i = 0; i < 2160; i += 24) {
    if (i < 70 || i > 1830 || i % 192 === 0 || (i > 473 && i < 612)) continue;
    const x = 38 + 19 * rnd(),
      h = 7 + Math.floor(rnd() * 8);
    if (i === 72 || (i > 630 && i < 738)) continue;
    industrial(i, x, -7, 23, h + 5, 29, 0xbcbdb3);
    industrial(i, x, h - 2, 24, 0.52, 30, i % 72 ? 0x4f798f : 0xaf5234);
    industrial(i, x - 11.61, h - 4.7, 0.3, 1.25, 25, 0x4e5c62);
    for (const j of [-3, 0, 3]) industrial(i + j, x - 11.59, -3, 0.26, 5, 5, 0x72736d);
    if (i % 48 === 0)
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 2; k++) {
          industrial(
            i + 2.53 * j,
            16.4,
            -0.76 + 2.59 * k,
            2.47,
            2.53,
            6.2,
            [0xb85532, 0x25666b, 0x356284, 0xe2d9bf][(i / 48 + j + k) % 4],
          );
        }
  }
  // Steel transmission towers on the inland straight.
  let previousTower = false;
  for (let i = 39; i < 495; i += 56) {
    const h = 31;
    for (const s of [-1, 1]) {
      let prev = w.at(i, -33 + s * 4, -8);
      for (let k = 1; k <= 6; k++) {
        const X = (7 - k) * 0.62;
        const point = w.at(i, -33 + s * X, k * 5);
        cylinder(silver, prev, point, 0.17, 0.1, 0x465362, 4);
        cylinder(silver, prev, w.at(i, -33 - s * X, k * 5), 0.081, 0.072, 0x535f65, 4);
        prev = point;
      }
    }
    for (const y of [h - 1, h - 6, h - 11]) steel(i, -33, y, 12, 0.32, 0.7, 0x444f53);
    if (previousTower)
      for (const x of [-38, -28]) {
        let p = w.at(i - 56, x, 30);
        for (let j = 1; j <= 8; j++) {
          const q = w.at(i - 56 + j * 7, x, 30 - 3 * Math.sin((Math.PI * j) / 8));
          cylinder(silver, p, q, 0.047, 0.047, 0x242a31, 3);
          p = q;
        }
      }
    previousTower = true;
  }
  for (const [i, row] of westSigns) {
    for (const x of [-8.1, 8.1]) steel(i, x, -0.1, 0.36, 8.37, 0.43, 0x4f5d63);
    steel(i, 0, 5.61, 16.4, 0.33, 1.23, 0x37424a);
    steel(i, 0, 7.95, 16.4, 0.16, 0.25, 0x535c66);
    const map = paintTexture(1024, 288, (c) => westPanel(c, row));
    const screen = new Batch(true);
    screen.quad(
      w.at(i - 0.29, -6.72, 5.83),
      w.at(i - 0.29, 6.72, 5.83),
      w.at(i - 0.29, 6.72, 9.61),
      w.at(i - 0.29, -6.72, 9.61),
      0xffffff,
    );
    screen.add(
      w.group,
      row[1],
      new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }),
    );
  }
  // Tide pools inside the loop and a narrow land strip under the industrial blocks.
  const water = new Batch();
  for (let i = 0; i < 2160; i += 6) {
    for (const s of [-1, 1]) {
      if (s < 0 && coast(i)) continue;
      if (rnd() > 0.51) {
        const x = s * (10 + rnd() * 2),
          h = 1.5 + rnd() * 5;
        if (overBay(i) || (s > 0 && i >= 30 && i <= 72)) {
          rnd();
          continue;
        }
        treeCards(trees, w.at(i, x, -0.46), 6, h, h * 1.75, rnd() * 6, 0.85);
        plants.push({ i, x, h, kind: 6 });
      }
    }
    if (i < 920 || i > 1825 || (i % 192 !== 0 && i % 192 !== 6)) continue;
    water.quad(
      w.at(i, 24, -2.1),
      w.at(i + 6, 24, -2.1),
      w.at(i + 6, 82, -2.8),
      w.at(i, 82, -2.8),
      0x4d8a88,
    );
  }
  water.add(w.group, '彰濱水塘');
  const atlas = forestAtlas();
  if (atlas) {
    bakeTreeShade(w, atlas, plants, updates, [...westSigns.keys()]);
    trees.add(
      w.group,
      '防風林',
      new T.MeshBasicMaterial({
        map: atlas,
        alphaTest: 0.48,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
  }
  bulk.add(w.group, '防潮堤與工業區');
  silver.add(w.group, '輸電塔與燈具');
  white.add(w.group, '白色風塔');
  details.add(w.group, '消波塊');
  const bulbs = lights.add(
    w.group,
    '位置燈',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  updates.push(({ night = 0 }) => bulbs.material.color.setScalar(0.45 + 2.8 * night));
}
