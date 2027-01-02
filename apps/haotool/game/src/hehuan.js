// Taiwan 14A, 25–35K. See HEHUAN.md for anchor source and compression.
import * as T from 'three';
const km = [
  [24.1202379, 121.2438957, 2814.72],
  [24.1182573, 121.2516005, 2838.86],
  [24.1194977, 121.2595155, 2904.88],
  [24.121337, 121.2672188, 3010.29],
  [24.1218492, 121.2713404, 3087.79],
  [24.1289797, 121.2705763, 3195.08],
  [24.1370263, 121.2727467, 3279.96],
  [24.1387328, 121.2798668, 3224.1],
  [24.1525005, 121.2836595, 3211.16],
  [24.1607312, 121.2832437, 3143.91],
];
export function hehuanTrack() {
  const length = 6600,
    count = length / 2.5;
  let path = km.map(
    ([lat, lon, y]) =>
      new T.Vector3((lon - km[0][1]) * 37084, (y - 2800) * 0.159, (km[0][0] - lat) * 40515),
  );
  // Imagined saddle and return along a parallel ridge west of the pass.
  for (const a of [
    [1348, 52, -1790],
    [1166, 50, -1814],
    [966, 52, -1643],
    [804, 49, -1625],
    [682, 46, -1721],
    [538, 42, -1685],
    [436, 40, -1510],
    [504, 39, -1380],
    [726, 37, -1344],
    [795, 37, -1226],
    [732, 35, -1094],
    [473, 33, -1040],
    [334, 31, -908],
    [435, 26, -767],
    [663, 23, -690],
    [694, 21, -520],
    [559, 19, -375],
    [241, 15, -403],
    [142, 12, -604],
    [32, 10, -650],
    [-149, 7, -548],
    [-142, 5, -401],
    [-232, 4, -262],
    [-197, 2, -133],
  ])
    path.push(new T.Vector3(...a));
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
  return { id: 'hehuan', points, width: 13, length, barrier: 7.35 };
}

export const summitBoards = new Map([
  [22, ['鳶峰', 'Yuanfeng', '合歡山', 'Mt. Hehuan']],
  [288, ['昆陽', 'Kunyang', '武嶺', 'Wuling']],
  [548, ['武嶺', 'Wuling', '海拔', '3,275 m']],
  [912, ['小風口', 'Xiaofengkou', '稜線', 'Ridgeline']],
  [1425, ['雲海彎', 'Sea of Clouds', '下坡', 'Descent']],
  [2290, ['箭竹坡', 'Bamboo Ridge', '鳶峰', 'Yuanfeng']],
]);
export function summitPanel(c, [cn, en, next, label]) {
  c.fillStyle = '#fff7dc';
  c.fillRect(0, 0, 1024, 288);
  c.fillStyle = '#6f4027';
  c.fillRect(7, 7, 1010, 274);
  c.fillStyle = '#f5eacc';
  c.fillRect(640, 16, 4, 256);
  c.fillStyle = 'white';
  c.beginPath();
  c.arc(110, 144, 88, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#1261a3';
  c.beginPath();
  c.arc(110, 144, 81, 0, Math.PI * 2);
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'white';
  c.font = 'bold 74px sans-serif';
  c.fillText('14甲', 110, 145, 145);
  c.font = 'bold 112px sans-serif';
  c.fillText(cn, 411, 99, 395);
  c.font = 'bold 52px sans-serif';
  c.fillText(en, 411, 204, 395);
  c.font = 'bold 77px sans-serif';
  c.fillText(next, 834, 98, 336);
  c.font = 'bold 61px sans-serif';
  c.fillText(label, 834, 201, 335);
}
const tau = Math.PI * 2;
// Smoothly taper towards the lookout and expose the saddle to the east.
export function bankHeight(i, side) {
  const u = (tau * i) / 2640;
  const ridge =
    side === 1 ? 1.3 + 1.9 * Math.cos(3 * u + 1.41) : 5.2 + 2.7 * Math.cos(7 * u - 0.25);
  return (
    Math.max(0, ridge + 2.4 * Math.cos(13 * u) + 1.8 * Math.sin(26 * u)) *
    Math.min(
      1,
      Math.max(0, (Math.abs(i - 570) - 70) / 45),
      Math.max(0, (Math.abs(i - 706) - 32) / 40),
    )
  );
}
export const lodgeIndex = 700;
export function alpineScenery(
  w,
  updates,
  { Batch, box, strip, paintTexture, randomSequence, forestAtlas, treeCards },
) {
  w.group.name = '合歡山 · 台14甲';
  const rand = randomSequence(3275),
    n = w.points.length;
  const grass = new Batch(true),
    rock = new Batch(true),
    rail = new Batch(),
    reflect = new Batch(),
    trees = new Batch(true);
  const post = (...args) => box(w, rail, ...args);
  lookout(w, rail, post, Batch, paintTexture);
  const glow = new Batch();
  for (let i = 0; i < n; i += 6) {
    for (const x of [-6.21, 0, 6.21]) {
      const p = (a, y) => w.at(i, x + a, y);
      reflect.quad(
        p(-0.104, 0.026),
        p(0.104, 0.026),
        p(0.104, 0.109),
        p(-0.104, 0.109),
        x ? 0xe4f9ff : 0xffd445,
      );
      glow.quad(
        w.at(i - 0.76, x - 0.038, 0.022),
        w.at(i - 0.76, x + 0.038, 0.022),
        w.at(i, x + 0.074, 0.022),
        w.at(i, x - 0.074, 0.022),
        x ? 0xa8def5 : 0xffb435,
      );
    }
  }
  const wetGlints = glow.add(
    w.group,
    '雨夜路釘倒影',
    new T.MeshBasicMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexColors: true,
      toneMapped: false,
    }),
  );
  updates.push(({ night = 0, wet = false }) => {
    wetGlints.visible = wet && night > 0.2;
    wetGlints.material.opacity = 0.36 * night;
  });
  for (const s of [-1, 1]) {
    for (const [x, h, X, H, c] of [
      [7.36, -0.1, 7.36, 0.22, 0x878276],
      [7.36, 0.22, 7.68, 0.22, 0xb8b8ac],
      [7.32, 0.38, 7.23, 0.53, 0x808991],
      [7.23, 0.53, 7.36, 0.67, 0xc6cac8],
      [7.36, 0.67, 7.23, 0.79, 0x949898],
      [7.23, 0.79, 7.38, 0.85, 0xe8e8da],
    ]) {
      strip(w, rail, x * s, X * s, h, H, c, 1, 0, n, 2);
    }
    for (let i = 0; i < n; i += 3) {
      post(i, s * 7.49, 0, 0.15, 0.9, 0.16, 0x777978);
      if (i % 18 === 0) {
        post(i, s * 7.67, 0.15, 0.105, 2.28, 0.105, 0xf2ede4);
        reflect.quad(
          w.at(i - 0.05, s * 7.55, 2.29),
          w.at(i - 0.05, s * 7.79, 2.29),
          w.at(i - 0.05, s * 7.79, 2.48),
          w.at(i - 0.05, s * 7.55, 2.48),
          0xf6f9ff,
        );
        for (let y = 1.08; y < 2.4; y += 0.43) post(i, s * 7.67, y, 0.12, 0.21, 0.12, 0xe33821);
      }
      const v = (j, r, h) => w.at(j, r * s, h);
      reflect.quad(
        v(i - 0.05, 7.38, 0.87),
        v(i - 0.05, 7.58, 0.87),
        v(i - 0.05, 7.58, 1.04),
        v(i - 0.05, 7.38, 1.04),
        s > 0 ? 0xff7320 : 0xffdc4c,
      );
      const a = i,
        b = i + 3,
        h = bankHeight(i, s),
        H = bankHeight(b, s);
      const ribbon = (batch, x, y, z, X, Y, Z, color) =>
        batch.quad(v(a, x, y), v(b, x, z), v(b, X, Z), v(a, X, Y), color);
      ribbon(grass, 7.7, -0.12, -0.12, 10, 0.13, 0.13, 0xb0aa63);
      ribbon(rock, 10, 0.12, 0.12, 13, 0.47 * h, 0.47 * H, 0x969382);
      ribbon(grass, 13, 0.47 * h, 0.47 * H, 21, h, H, 0x95a64a);
      ribbon(grass, 21, h, H, 34, 1.43 * h - 1, 1.43 * H - 1, 0x9d9947);
      const low = (j) => {
        const p = v(j, 41, 0);
        p.y = -18;
        return p;
      };
      grass.quad(v(a, 34, 1.43 * h - 1), v(b, 34, 1.43 * H - 1), low(b), low(a), 0x566a3f);
      if ((i < 167 || i > 2230 || (i > 1800 && i < 2030)) && rand() < 0.67) {
        const height = 4 + rand() * 9;
        treeCards(
          trees,
          v(i, 18 + rand() * 4, h * 0.77 - 0.9),
          2 + (i % 2),
          height,
          height * 0.65,
          rand() * 6,
          0.95,
        );
      }
      // Small, irregular clumps of bamboo, not a continuous hedge.
      const dx = 8.4 + rand() * 1.45;
      treeCards(
        trees,
        v(i + rand() * 2, dx, -0.17),
        6 + (i % 2),
        0.68 + rand() * 1.15,
        1.8 + rand() * 1.38,
        rand() * 6,
        0.88 + rand() * 0.48,
      );
    }
  }
  for (let i = 0; i < n; i += 6) {
    const r = w.right[i],
      q = w.right[w.wrap(i + 8)],
      turn = q.z * r.x - q.x * r.z;
    if (Math.abs(turn) < 0.129) continue;
    const side = turn > 0 ? -1 : 1,
      x = side * 8.22;
    post(i, x, 0, 0.12, 2.45, 0.13, 0x8c8884);
    const v = (u, h, j = 0) => w.at(i - j, x - side * u, h);
    rail.quad(v(-0.7, 1.12), v(0.7, 1.12), v(0.7, 2.6), v(-0.7, 2.6), 0x0d1115);
    for (const y of [1.18, 2.54])
      reflect.quad(
        v(-0.63, y, 0.05),
        v(-0.03, y, 0.05),
        v(0.62, 1.86, 0.05),
        v(0.02, 1.86, 0.05),
        0xffcf14,
      );
  }
  for (const [i, row] of summitBoards) {
    for (const s of [-1, 1]) {
      post(i, 7.86 * s, -0.2, 0.31, 8.4, 0.3, 0x433931);
      for (let j = 0; j < 4; j++) post(i, 7.86 * s, 0.1 + 0.34 * j, 0.33, 0.14, 0.33, 0xffc93c);
    }
    for (const y of [5.4, 7.89]) post(i, 0, y, 16, 0.22, 0.55, 0x513e32);
    const map = paintTexture(1024, 288, (c) => summitPanel(c, row)),
      screen = new Batch(true);
    screen.quad(
      w.at(i - 0.26, -6.8, 5.51),
      w.at(i - 0.26, 6.8, 5.51),
      w.at(i - 0.26, 6.8, 9.34),
      w.at(i - 0.26, -6.8, 9.34),
      0xffffff,
    );
    screen.add(
      w.group,
      row[1],
      new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }),
    );
  }
  // Red roofs and cream walls east of the pass.
  for (const [i, x] of [
    [lodgeIndex, 20],
    [lodgeIndex + 13, 24],
    [lodgeIndex + 20, 22],
  ]) {
    const h = i === lodgeIndex ? 9 : 6;
    post(i, x, -3, 12, h + 3, 14, 0xe5d9be);
    for (const s of [-1, 1]) {
      for (let k = -2; k <= 2; k++)
        for (let m = 0; m < h / 3; m++)
          post(i + k, x + 6.04 * s, 0.82 + m * 3, 0.15, 1.55, 1.65, 0x2c4556);
      const e = i + s * 3.15;
      rail.quad(w.at(e, x - 6, h), w.at(e, x, h + 3.4), w.at(e, x + 6, h), w.at(e, x, h), 0xd6bda3);
      rail.quad(
        w.at(i - 3.22, x, h + 3.4),
        w.at(i + 3.22, x, h + 3.4),
        w.at(i + 3.22, x + s * 7, h - 0.23),
        w.at(i - 3.22, x + s * 7, h - 0.23),
        0xca3420,
      );
      for (const xx of [-3, 0, 3])
        for (let m = 0; m < h / 3; m++)
          post(i + s * 2.82, x + xx, 0.82 + m * 3, 2.1, 1.55, 0.21, 0x2c4556);
    }
  }
  for (const [batch, meadow] of [
    [grass, true],
    [rock, false],
  ]) {
    const map = paintTexture(256, 256, (c) => {
      c.fillStyle = meadow ? '#dfdeaa' : '#dad3c8';
      c.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 6500; k++) {
        const x = rand() * 256,
          y = rand() * 256;
        c.fillStyle = rand() > 0.45 ? '#fffde352' : '#25281c77';
        if (meadow) c.fillRect(x, y, 1 + rand() * 2, rand() * 8);
        else c.fillRect(x, y, rand() * 16, rand() * 4);
      }
    });
    batch.add(
      w.group,
      meadow ? '箭竹稜線' : '砂岩片理',
      new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide }),
    );
  }
  rail.add(w.group, '雪桿、護欄與山屋');
  trees.add(
    w.group,
    '高山冷杉與箭竹',
    new T.MeshBasicMaterial({
      map: forestAtlas(),
      alphaTest: 0.47,
      side: T.DoubleSide,
      vertexColors: true,
    }),
  );
  const lit = new Batch();
  for (const [i, x] of [
    [lodgeIndex, 20],
    [lodgeIndex + 13, 24],
    [lodgeIndex + 20, 22],
  ]) {
    for (const xx of [-3, 0, 3])
      for (let m = 0; m < (i === lodgeIndex ? 3 : 2); m++) {
        if ((xx + m) % 4 === 0) continue;
        const v = (dx, y) => w.at(i - 2.88, x + xx + dx, 0.82 + m * 3 + y);
        lit.quad(v(-1, 0), v(1, 0), v(1, 1.5), v(-1, 1.5), m % 2 ? 0xffb671 : 0xffd597);
      }
  }
  const windows = lit.add(
    w.group,
    '山屋窗燈',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  updates.push(({ night = 0 }) => (windows.visible = night > 0.46));
  const dots = reflect.add(
    w.group,
    '山路反光板',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  updates.push(({ night = 0 }) => dots.material.color.setScalar(0.91 + 0.25 * night));
}

// Enlarged roadside interpretation of the east lookout's tiled marker.
export const lookoutIndex = 566;
export function wulingStone(c) {
  c.fillStyle = '#d5c8b4';
  c.fillRect(0, 0, 512, 384);
  for (let y = 0; y < 384; y += 6) {
    c.fillStyle = '#b4a08428';
    c.fillRect(Math.abs(Math.sin(y)) * 190, y, 305, 3);
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#221917';
  c.font = 'bold 178px serif';
  c.fillText('嶺 武', 256, 159, 470);
  c.font = 'bold 50px sans-serif';
  c.fillText('海拔 3,275 公尺', 256, 285, 458);
  for (const y of [0, 342]) {
    c.fillStyle = '#214946';
    c.fillRect(0, y, 512, 42);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? '#88b8b7' : '#efb231';
      const x = i * 56 + 32;
      c.beginPath();
      c.moveTo(x - 26, y + 21);
      c.lineTo(x, y + 2);
      c.lineTo(x + 26, y + 21);
      c.lineTo(x, y + 40);
      c.fill();
    }
  }
}
function lookout(w, rail, post, Batch, paintTexture) {
  const k = lookoutIndex,
    x = 13;
  post(k, x + 2, -1.25, 12, 1.91, 20, 0x90806e);
  post(k, x, 0.65, 5.2, 0.63, 2.55, 0x926644);
  for (let l = -4; l <= 4; l++) post(k + l, 20.9, 0.62, 0.13, 1.18, 0.13, 0x344b5c);
  for (const y of [1.14, 1.76]) post(k, 20.9, y, 0.11, 0.11, 20, 0x456474);
  for (const s of [-1, 1]) {
    post(k, x + s * 1.62, 1.26, 0.36, 2.91, 0.44, 0xb27157);
    post(k, x + s * 1.62, 3.66, 0.79, 0.37, 0.91, 0x634c32);
    for (let j = 0; j < 3; j++)
      post(k, x + s * 1.62, 3.3 + j * 0.12, 0.5 + j * 0.12, 0.1, 0.62, 0x3f7864);
    const v = (r, j, h) => w.at(k + s * j, x + r, h);
    for (let j = -16; j < 16; j++)
      for (const [a, b] of [
        [0, 0.27],
        [0.27, 0.54],
      ]) {
        const h = (u, t) => 5.05 - 2.1 * t + t * t + 0.31 * Math.pow(u / 16, 4);
        const p = (u, t) => v(u * 0.192, t, h(u, t));
        rail.quad(p(j, a), p(j, b), p(j + 1, b), p(j + 1, a), j % 2 ? 0xd95131 : 0x942815);
        rail.quad(
          p(j, 0.54),
          p(j + 1, 0.54),
          v((j + 1) * 0.192, 0.54, h(j + 1, 0.54) - 0.17),
          v(j * 0.192, 0.54, h(j, 0.54) - 0.17),
          j % 2 ? 0xf68943 : 0xa73521,
        );
      }
  }
  post(k, x, 3.95, 5.12, 0.24, 1.33, 0x612f24);
  post(k, x, 5.04, 5.75, 0.22, 0.36, 0xbb3d23);
  const stone = new Batch(true);
  stone.quad(
    w.at(k, -1.51 + x, 1.42),
    w.at(k, 1.51 + x, 1.42),
    w.at(k, 1.51 + x, 3.68),
    w.at(k, -1.51 + x, 3.68),
    0xffffff,
  );
  stone.add(
    w.group,
    '武嶺亭石牌',
    new T.MeshBasicMaterial({
      map: paintTexture(512, 384, wulingStone),
      toneMapped: false,
      side: T.DoubleSide,
    }),
  );
}
