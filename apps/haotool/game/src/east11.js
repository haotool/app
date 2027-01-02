import { shiti, inPort } from './shiti.js';
// 台11 56–74K. Kilometre posts, sampling and reconstruction documented in EAST40.md.
import * as T from 'three';
const coast = [
  [23.5526612, 121.5105718, 34.6],
  [23.5439576, 121.5084427, 32.7],
  [23.535237, 121.5059017, 41.8],
  [23.5278035, 121.5030162, 58.5],
  [23.5191956, 121.5019471, 49.1],
  [23.5106154, 121.5037025, 39.6],
  [23.5019376, 121.5043909, 33.2],
  [23.493043, 121.5051035, 35.5],
  [23.4856998, 121.5087203, 51.1],
  [23.4771436, 121.5067719, 42.4],
  [23.4706327, 121.5006803, 60.2],
  [23.4691306, 121.4912009, 39.7],
  [23.4626862, 121.490468, 58.7],
  [23.4567294, 121.4961332, 50.8],
  [23.448595, 121.4962201, 37.3],
  [23.4397378, 121.4947993, 40.3],
  [23.4332558, 121.491558, 57.6],
  [23.4251208, 121.4875219, 52.9],
  [23.4167927, 121.4837513, 58.4],
];
export function eastTrack() {
  const length = 6800,
    count = length / 2.5;
  let path = coast.map(
    ([lat, lon, y]) =>
      new T.Vector3((lon - coast[0][1]) * 20350, (y - 32) * 0.4, (coast[0][0] - lat) * 22200),
  );
  const ridge = [
    [-670, 14, 3200],
    [-850, 21, 3230],
    [-990, 29, 3080],
    [-969, 36, 2840],
    [-1141, 46, 2654],
    [-1160, 49, 2482],
    [-1030, 42, 2331],
    [-920, 38, 2210],
    [-962, 36, 2005],
    [-1120, 40, 1863],
    [-1067, 47, 1686],
    [-844, 54, 1559],
    [-817, 57, 1390],
    [-931, 56, 1225],
    [-904, 45, 1012],
    [-746, 39, 912],
    [-579, 32, 827],
    [-535, 26, 690],
    [-647, 21, 492],
    [-610, 16, 335],
    [-413, 18, 211],
    [-388, 13, 54],
    [-300, 7, -123],
    [-138, 4, -158],
    [20, 2, -100],
  ];
  path.push(...ridge.map((a) => new T.Vector3(...a)));
  for (let j = 0; j < 3; j++)
    path = path.flatMap((p, i) =>
      [0.25, 0.75].map((t) => p.clone().lerp(path[(i + 1) % path.length], t)),
    );
  const curve = new T.CatmullRomCurve3(path, true, 'centripetal');
  curve.arcLengthDivisions = count * 5;
  const scale = length / curve.getLength();
  const points = Array.from({ length: count }, (_, i) =>
    curve.getPointAt(i / count).multiplyScalar(scale),
  );
  return { id: 'east', points, width: 13, length, barrier: 7.35 };
}

export const eastSigns = new Map([
  [22, ['豐濱', 'Fengbin', '石梯坪', 'SHITIPING']],
  [254, ['港口', 'Gangkou', '石梯漁港', 'SHITI PORT']],
  [420, ['石梯坪', 'Shitiping', '長虹橋', 'CHANGHONG']],
  [610, ['秀姑巒溪', 'Xiuguluan River', '長虹橋', 'CHANGHONG']],
  [762, ['靜浦', 'Jingpu', '北回歸線', 'TROPIC']],
  [1000, ['樟原', 'Zhangyuan', '山脊回程', 'RIDGELINE']],
  [1990, ['海岸山脈', 'Coastal Range', '望海坡', 'LOOKOUT']],
  [2470, ['豐濱下坡', 'Descent', '終點', 'FINISH']],
]);
export const archStart = 664,
  archEnd = 716,
  monument = 855;
export const shore = (i) => i < 1156 || i > 2632;
export const river = (i) => i >= archStart && i < archEnd;
export const rise = (i) => 0.4 + 17.5 * (1 - ((i - 690) / 26) ** 2);
export const braces = (i) => i >= 672 && i <= 708 && i % 6 === 0;
export const terraces = (i) => i >= 465 && i < 565;
function edge(w, hill, post, side, i, rand) {
  if (river(i)) return true;
  if (!shore(i) || side === 1) return false;
  if (inPort(i)) {
    rand();
    return true;
  }
  const shelf = terraces(i);
  const far = (j) => {
    const v = w.at(j, -46);
    v.y = -5.5;
    return v;
  };
  hill.quad(
    w.at(i, -8, -0.02),
    w.at(i + 4, -8, -0.02),
    far(i + 4),
    far(i),
    shelf ? 0xb0afa5 : 0x829455,
  );
  if (i > 820 && i < 881) return true;
  // Stepped volcanic rock terraces interleaved with darker tidal pools.
  const levels = shelf ? 6 : 2;
  const shift = rand() * 2;
  for (let n = 0; n < levels; n++) {
    const x = 11 + shift + n * 3.8,
      y = (shelf ? 1.3 + 0.6 * Math.sin(i * 0.314) : -0.35) - n * 0.86;
    const face = (j, x, y) => w.at(j, -x, y + 0.16 * Math.sin(j * 1.4));
    const a = face(i, x, y),
      b = face(i + 4, x, y),
      c = face(i + 4, x + 4, y + 0.28),
      d = face(i, x + 4, y + 0.28);
    hill.quad(a, b, c, d, shelf ? (rand() < 0.48 ? 0xc5bdb1 : 0x9c968e) : 0x867666);
    hill.quad(d, c, face(i + 4, x + 4, y - 1), face(i, x + 4, y - 1), 0x585458);
    hill.quad(a, d, face(i, x + 4, y - 1), face(i, x, y - 1), 0x746c63);
  }
  return true;
}

function landmarks(w, post, updates, Batch) {
  const steel = new Batch(),
    stone = new Batch();
  shiti(w, stone, post);
  // Changhong Bridge. Parabolic ribs, vertical hangers and transverse beams.
  for (const s of [-1, 1]) {
    for (let i = archStart; i < archEnd; i++) {
      const f = (j, x, y) => w.at(j, s * x, rise(j) + y);
      for (const x of [8.1, 9.26])
        steel.quad(f(i, x, 0), f(i + 1, x, 0), f(i + 1, x, 1.59), f(i, x, 1.59), 0xe64921);
      for (const y of [0, 1.59])
        steel.quad(
          f(i, 8.1, y),
          f(i + 1, 8.1, y),
          f(i + 1, 9.26, y),
          f(i, 9.26, y),
          y ? 0xff773e : 0xab2e12,
        );
      const h = rise(i);
      if (i % 2 === 0) post(i, s * 8.64, -0.3, 0.1, h + 0.44, 0.1, 0x756d68);
      if (braces(i) && s > 0) post(i, 0, h + 0.13, 17, 0.94, 0.67, 0xe34b21);
      if (i % 4 === 0) post(i + 2, 8.6 * s, -1.13, 3.3, 1.11, 10.02, 0xbd462a);
      for (const y of [0.35, 0.82]) post(i + 0.5, s * 9.84, y, 0.09, 0.12, 2.55, 0xe84c28);
    }
    post(s > 0 ? archStart : archEnd, 0, -25, 19, 25, 3, 0xb4a89c);
  }
  steel.add(w.group, '長虹橋 · 橙紅鋼拱');
  const base = w.at(monument, -17, -0.2);
  const ring = (j, r, y) =>
    new T.Vector3(
      base.x + r * Math.cos((j * Math.PI) / 16),
      base.y + y,
      base.z + r * Math.sin((j * Math.PI) / 16),
    );
  for (let i = 0; i < 32; i++) {
    for (const [a, b, r, R, color] of [
      [-9, 0.12, 9, 7, 0x6e8a4b],
      [0.12, 0.68, 5, 4.9, 0x928679],
      [0.68, 0.87, 4.8, 4.7, 0xefe2cf],
      [0.87, 4, 3.6, 2.47, 0xfffdf5],
      [4, 8, 2.47, 1.67, 0xfbf9f3],
      [8, 13, 1.67, 1.13, 0xfffdf6],
      [13, 18, 1.13, 0.86, 0xfffdf6],
      [18, 19.2, 0.16, 0.16, 0xb1b4b3],
    ]) {
      if (a > 0.8 && i % 16 === 4) continue;
      stone.quad(ring(i, r, a), ring(i + 1, r, a), ring(i + 1, R, b), ring(i, R, b), color);
    }
    for (let j = 0; j < 12; j++) {
      const p = (i, j) =>
        ring(i, 1.2 * Math.sin((j * Math.PI) / 12), 20.12 + 1.2 * Math.cos((j * Math.PI) / 12));
      stone.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), 0x71c3cc);
    }
  }
  stone.add(w.group, '靜浦 · 北回歸線標碑');
}
export const eastZone = {
  name: '台11 · 花東海岸',
  route: '11',
  signs: eastSigns,
  edge,
  landmarks,
  shore,
};
