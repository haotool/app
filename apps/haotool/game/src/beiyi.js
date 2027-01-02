// T9 km 50–62 [latitude,longitude,height]. See BEIYI.md for scaling.
import * as T from 'three';
const anchors = [
  [24.884444, 121.7462691, 368.8],
  [24.8784983, 121.7488943, 408.2],
  [24.877277, 121.7554434, 449.7],
  [24.8767488, 121.7604001, 442.1],
  [24.8708547, 121.7650603, 465.4],
  [24.8725299, 121.770119, 507.1],
  [24.8689247, 121.7735334, 532.8],
  [24.8666441, 121.7772544, 546],
  [24.8658086, 121.7826536, 508.1],
  [24.8614351, 121.7783892, 464.5],
  [24.8628044, 121.785651, 418.4],
  [24.8580106, 121.7906027, 370],
  [24.8551799, 121.7908127, 316.6],
];
export function beiyiTrack() {
  const length = 6000,
    count = length / 2.5;
  let path = anchors.map(
    ([lat, lon, y]) =>
      new T.Vector3((lon - anchors[0][1]) * 45450, (y - 300) * 0.25, (anchors[0][0] - lat) * 49950),
  );
  // Open up the two close hairpins for multiple racers. Add the fictional return.
  path[8].x += 68;
  path[8].z -= 42;
  path[9].x -= 70;
  path[9].z += 90;
  path[10].z += 85;
  for (const a of [
    [1965, 2, 1578],
    [1827, 3, 1619],
    [1691, 9, 1521],
    [1566, 13, 1432],
    [1364, 19, 1488],
    [1190, 27, 1402],
    [1191, 33, 1207],
    [1068, 32, 1102],
    [937, 24, 1081],
    [800, 17, 1150],
    [714, 14, 1121],
    [559, 9, 863],
    [387, 7, 846],
    [271, 11, 713],
    [125, 15, 777],
    [-68, 25, 774],
    [-142, 29, 653],
    [-99, 28, 485],
    [-155, 24, 326],
    [-292, 20, 206],
    [-328, 12, 18],
    [-214, 10, -131],
    [-79, 14, -132],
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
  return { id: 'beiyi', points, width: 13, length, barrier: 7.35 };
}

export const passSigns = new Map([
  [27, ['坪林茶鄉', 'Pinglin', '北宜公路', 'BEIYI HIGHWAY']],
  [520, ['石牌縣界', 'Shipai', '金面大觀', 'JINMIAN']],
  [806, ['九彎十八拐', 'Hairpin Turns', '頭城', 'TOUCHENG']],
  [1335, ['山谷連彎', 'Valley', '北返', 'RETURN']],
  [2000, ['茶園彎道', 'Tea Terraces', '坪林', 'PINGLIN']],
]);
export function passPanel(c, [name, en, next, eng]) {
  c.fillStyle = '#ebebe3';
  c.fillRect(0, 0, 1024, 288);
  c.fillStyle = '#11654c';
  c.fillRect(8, 8, 628, 272);
  c.fillStyle = '#644128';
  c.fillRect(640, 8, 376, 272);
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(103, 140, 80, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#0054ad';
  c.beginPath();
  c.arc(103, 140, 73, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 118px Arial';
  c.fillText('9', 103, 148);
  c.font = 'bold 94px "Noto Sans CJK TC", sans-serif';
  c.fillText(name, 414, 103, 402);
  c.font = 'bold 61px sans-serif';
  c.fillText(en, 414, 205, 390);
  c.font = 'bold 72px "Noto Sans CJK TC", sans-serif';
  c.fillText(next, 828, 105, 338);
  c.font = 'bold 40px sans-serif';
  c.fillText(eng, 828, 202, 336);
}
export const tea = (i) => i < 128 || (i >= 1710 && i < 1970) || i >= 2220;
export const overlook = (i) => (i > 531 && i < 665) || (i > 875 && i < 1100);
export function passScenery(
  w,
  updates,
  { Batch, box, strip, paintTexture, forestAtlas, treeCards, randomSequence, bakeTreeShade },
) {
  w.group.name = '台 9 · 北宜越嶺';
  const N = w.points.length,
    rand = randomSequence(951),
    trees = new Batch(true),
    plants = [];
  const leaves = new Batch(true),
    stone = new Batch(true),
    rail = new Batch(),
    hill = new Batch(),
    foil = new Batch(),
    roadside = new Batch();
  const post = (i, x, y, a, b, d, c) => box(w, rail, i, x, y, a, b, d, c);
  shipai(w, rail, hill, { Batch, box, paintTexture });
  for (const side of [-1, 1]) {
    // Galvanised W-beam and amber reflectors above a concrete footing.
    for (const [x, y, X, Y, c] of [
      [7.36, 0, 7.36, 0.18, 0x808175],
      [7.36, 0.18, 7.7, 0.18, 0xaeaea3],
      [7.34, 0.41, 7.27, 0.54, 0x939c9d],
      [7.27, 0.54, 7.37, 0.66, 0xd0d2d2],
      [7.37, 0.66, 7.27, 0.8, 0x989ea3],
      [7.27, 0.8, 7.39, 0.85, 0xecf0f1],
    ]) {
      strip(w, rail, x * side, X * side, y, Y, c, 1, 0, N, 2);
    }
    for (let i = 0; i < N; i += 3) {
      post(i, 7.48 * side, 0, 0.15, 0.965, 0.19, 0x65716f);
      const x = 7.45 * side;
      foil.quad(
        w.at(i - 0.06, x - 0.095, 0.855),
        w.at(i - 0.06, x + 0.095, 0.855),
        w.at(i - 0.06, x + 0.095, 1.02),
        w.at(i - 0.06, x - 0.095, 1.02),
        0xffbb39,
      );
    }
    // The outer bank drops away on the descent. Keep the near embankment
    // close to the road so it never folds across a tight turn.
    const clear = (i) => overlook(i) && side === -1;
    for (let i = 0; i < N; i += 3) {
      const p = (j, x, y) => w.at(j, side * x, y);
      const ribbon = (x, y, X, Y, col) =>
        hill.quad(p(i, x, y), p(i + 3, x, y), p(i + 3, X, Y), p(i, X, Y), col);
      if (tea(i) && side === 1) {
        ribbon(8, -0.4, 23, 5.6, 0x7d6d39);
        if (i % 12 === 0) treeCards(trees, p(i, 23, 4.8), 1, 8 + rand() * 6, 11, rand() * 3, 0.91);
        const hedge = (x, y, X, Y, col) =>
          leaves.quad(p(i, x, y), p(i + 3, x, y), p(i + 3, X, Y), p(i, X, Y), col);
        for (let k = 0; k < 7; k++) {
          const x = 8.76 + 2 * k,
            y = 0.1 + 0.8 * k;
          hedge(x, y, x + 0.38, y + 0.95, 0x51753b);
          hedge(x + 0.38, y + 0.95, x + 1.51, y + 1.35, rand() < 0.5 ? 0xa4c44e : 0x99b548);
        }
        continue;
      }
      if (clear(i)) continue;
      const bank = side === 1 || Math.sin(i * 0.026) > 0.25;
      const h = (j) => (bank ? 8 + 4 * Math.sin(j * 0.033) + 2 * Math.sin(j * 0.092) : 0.1);
      const base = (j) => p(j, 9.6, -0.4),
        top = (j) => p(j, 18, h(j));
      const mid = (j) => p(j, 11.3, h(j) * 0.5);
      stone.quad(base(i), base(i + 3), mid(i + 3), mid(i), bank ? 0xa2a997 : 0x6b7d3c);
      hill.quad(mid(i), mid(i + 3), top(i + 3), top(i), rand() < 0.5 ? 0x4d6236 : 0x526738);
      for (let t = 0; t < 2; t++) {
        const x = (t ? 16 + rand() * 3 : 10.18 + rand() * 0.96) * side,
          j = i + Math.floor(rand() * 3);
        const height = t ? 9 + rand() * 10 : 2 + rand() * 7;
        const kind = t ? Math.floor(rand() * 5) : i % 24 === 0 ? 1 : 6;
        treeCards(
          trees,
          w.at(j, x, t ? h(j) * 0.67 - 0.8 : -0.35),
          kind,
          height,
          t ? height * 0.83 : Math.min(height * 1.25, 2 * (Math.abs(x) - 7.93)),
          rand() * 6,
          0.79 + rand() * 0.25,
        );
        if (t) plants.push({ i: j, x, h: height, kind });
      }
    }
  }
  // Forested foothills descending to a mosaic of rice paddies, each below the lowest road.
  for (let i = 0; i < N; i += 4) {
    for (const side of [-1, 1]) {
      const foot = (j) => {
        const p = w.at(j, side * 22);
        p.y = -8;
        return p;
      };
      hill.quad(
        w.at(i, side * 12, -0.45),
        w.at(i + 4, side * 12, -0.45),
        foot(i + 4),
        foot(i),
        0x455d38,
      );
    }
  }
  const V = T.Vector3;
  for (let x = -1200; x < 3400; x += 74)
    for (let z = -1000; z < 2400; z += 44) {
      const plane = (u, v) => new V(x + u, -9, z + v);
      hill.quad(
        plane(0, 0),
        plane(73, 0),
        plane(73, 43),
        plane(0, 43),
        [0x7c934b, 0xa3a760, 0x719053, 0x5e8345, 0x809591][Math.floor(rand() * 5)],
      );
    }
  // Clusters of farm buildings on low ground east of the switchbacks.
  for (let i = 0; i < 115; i++) {
    const x = 1820 + rand() * 540,
      z = 620 + rand() * 980,
      a = 4 + rand() * 6,
      b = 3 + rand() * 6;
    const p = (u, v, h) => new V(x + u, -10 + h, z + v);
    for (const j of [-1, 1]) {
      hill.quad(p(j * a, -4, 0), p(j * a, 4, 0), p(j * a, 4, b), p(j * a, -4, b), 0xa9a99e);
      hill.quad(p(-a, j * 4, 0), p(a, j * 4, 0), p(a, j * 4, b), p(-a, j * 4, b), 0xd6d4bb);
    }
    hill.quad(p(-a, -4, b), p(-a, 4, b), p(a, 4, b), p(a, -4, b), i % 2 ? 0x407687 : 0x984635);
  }
  // Chevron boards, with arrow tips pointing towards the inside of each bend.
  for (let i = 0; i < N; i += 5) {
    const r = w.right[i],
      q = w.right[w.wrap(i + 8)],
      turn = q.z * r.x - q.x * r.z;
    if (Math.abs(turn) < 0.131) continue;
    const side = turn > 0 ? -1 : 1,
      x = side * 8.11;
    post(i, x, 0, 0.115, 2.12, 0.12, 0x707572);
    const v = (u, h, j = 0) => w.at(i - j, x - side * u, h);
    roadside.quad(v(-0.7, 1.18), v(0.7, 1.18), v(0.7, 2.72), v(-0.7, 2.72), 0x161c1f);
    for (const y of [1.23, 2.67])
      foil.quad(
        v(-0.61, y, 0.05),
        v(0.01, y, 0.05),
        v(0.61, 1.95, 0.05),
        v(-0.01, 1.95, 0.05),
        0xffbe13,
      );
  }
  for (const [i, row] of passSigns) {
    for (const s of [-1, 1]) {
      post(i, 7.84 * s, -0.2, 0.29, 8.71, 0.32, 0x555e63);
      for (let b = 0; b < 5; b++) post(i, 7.84 * s, 0.07 + 0.36 * b, 0.32, 0.17, 0.35, 0xf5b721);
    }
    for (const y of [5.35, 7.71]) post(i, 0, y, 16.1, 0.2, 0.55, 0x5e676f);
    const map = paintTexture(1024, 288, (c) => passPanel(c, row));
    const screen = new Batch(true);
    screen.quad(
      w.at(i - 0.29, -6.72, 5.59),
      w.at(i - 0.29, 6.72, 5.59),
      w.at(i - 0.29, 6.72, 9.37),
      w.at(i - 0.29, -6.72, 9.37),
      0xffffff,
    );
    screen.add(
      w.group,
      row[1],
      new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }),
    );
  }
  // Break up bare concrete and tea hedges with small, tileable procedural textures.
  for (const [batch, green] of [
    [leaves, true],
    [stone, false],
  ]) {
    const map = paintTexture(384, 128, (c) => {
      c.fillStyle = green ? '#c7cd97' : '#aeaaa0';
      c.fillRect(0, 0, 384, 128);
      for (let i = 0; i < 4400; i++) {
        const x = rand() * 385,
          y = rand() * 129;
        c.fillStyle = rand() > 0.5 ? '#ffffff53' : '#1c211b5e';
        c.fillRect(x, y, green ? 4 : 2, green ? 3 : 1);
      }
      if (!green) {
        c.strokeStyle = '#383c3180';
        c.lineWidth = 2;
        for (let y = 0; y < 4; y++)
          for (let x = -1; x < 6; x++) c.strokeRect(x * 64 + 32 * (y % 2), y * 32, 64, 32);
      }
    });
    batch.add(
      w.group,
      green ? '茶樹' : '擋土牆',
      new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: true }),
    );
  }
  const atlas = forestAtlas();
  if (atlas) {
    bakeTreeShade(w, atlas, plants, updates, [...passSigns.keys()]);
    trees.add(
      w.group,
      '坪林闊葉林',
      new T.MeshBasicMaterial({
        map: atlas,
        alphaTest: 0.5,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
  }
  hill.add(w.group, '茶畦與蘭陽平原');
  rail.add(w.group, '鋼板護欄');
  roadside.add(w.group, '山道導引板');
  const lights = foil.add(
    w.group,
    '反光片',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  updates.push(({ night = 0 }) => lights.material.color.setScalar(0.84 + 0.42 * night));
}

// Scenic interpretation of the Shipai park. See BEIYI.md for references.
export const monumentIndex = 551,
  deckIndex = 561;
export function stoneFace(c) {
  const grad = c.createLinearGradient(0, 0, 256, 64);
  grad.addColorStop(0, '#93836d');
  grad.addColorStop(0.25, '#dac4a4');
  grad.addColorStop(0.72, '#c1ac90');
  grad.addColorStop(1, '#766251');
  c.fillStyle = grad;
  c.fillRect(0, 0, 256, 512);
  for (let j = 1; j < 4500; j++) {
    const r = j % 20 === 0 ? 11 : 2;
    c.fillStyle = j % 2 ? '#271c121b' : '#fffde51c';
    c.fillRect(128 + 128 * Math.sin(j * 22.071), 256 + 256 * Math.cos(j * 2.16), r, r * 0.73);
  }
  c.font = 'bold 107px "Noto Serif CJK TC",serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  Array.from('金面大觀').forEach((letter, j) => {
    c.fillStyle = '#ede1be';
    c.fillText(letter, 130, 100 + 106 * j);
    c.fillStyle = '#312616';
    c.fillText(letter, 128, 97 + 106 * j);
  });
}
export function hydrangeas(c) {
  let seed = 594;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dot = (x, y, r, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  };
  for (let i = 0; i < 730; i++) {
    const x = random() * 512,
      y = 95 + random() * 181 + 21 * Math.sin(x * 0.052);
    dot(x, y, 6 + random() * 14, ['#29492b', '#487027', '#355920', '#5d8133'][i % 4]);
  }
  for (let j = 0; j < 14; j++) {
    const x = random() * 512,
      y = 61 + random() * 80 + 21 * Math.sin(x * 0.052);
    const colors = [
      ['#70567c', '#b78bcd', '#f0c7ff'],
      ['#526598', '#829ee5', '#bccbff'],
      ['#977f8c', '#d6aabc', '#fff1f9'],
    ][j % 3];
    dot(x, y, 27, colors[0]);
    for (let i = 0; i < 50; i++) {
      const a = random() * Math.PI * 2,
        d = 23 * Math.sqrt(random()),
        h = d * Math.sin(a);
      dot(
        x + d * Math.cos(a),
        y + h,
        random() * 5 + 2,
        colors[Math.max(0, Math.min(2, Math.floor(1.1 + random() - h * 0.05)))],
      );
    }
  }
}
function shipai(w, rail, hill, { Batch, box, paintTexture }) {
  const flowers = new Batch(true);
  const block = (...args) => box(w, rail, ...args);
  for (let k = 540; k < 580; k++) {
    hill.quad(
      w.at(k, -7.8, -0.12),
      w.at(k + 1, -7.8, -0.12),
      w.at(k + 1, -23, 0.7),
      w.at(k, -23, 0.7),
      0x65823f,
    );
    if (k < 548 || k > 554) {
      // Low flowering shrubs on the roadside, away from the armco.
      const x = -9.15 - Math.sin(k) * 0.37;
      for (const d of [-1, 1]) {
        const v = (t, y) => w.at(k + t * 0.58, x + t * 0.75 * d, y);
        flowers.quad(v(-1, 0.01), v(1, 0.01), v(1, 1.76), v(-1, 1.76), 0xffffff);
      }
    }
  }
  flowers.add(
    w.group,
    '石牌繡球花',
    new T.MeshLambertMaterial({
      map: paintTexture(512, 256, hydrangeas),
      alphaTest: 0.5,
      side: T.DoubleSide,
    }),
  );
  const s = monumentIndex,
    x = -10.3;
  block(s, x, 0, 4.5, 0.83, 3.3, 0x6e665f);
  block(s, x, 0.83, 3.9, 0.32, 2.7, 0xaaa18e);
  block(s, x, 1.15, 3.36, 0.58, 2.2, 0x494840);
  const face = new Batch(true),
    p = (u, y, j = 0) => w.at(s - 0.35 + j, x + u, y);
  const edges = [
    [-1.35, 1.73],
    [1.34, 1.73],
    [1.22, 5.45],
    [0.71, 6.14],
    [-0.68, 6.21],
    [-1.36, 5.67],
  ];
  const idx = edges.map(([u, y]) => face.put(p(u, y), 0xffffff, 0.5 + u / 2.72, (y - 1.73) / 4.48));
  face.faces(...idx.slice(0, 4));
  face.faces(idx[0], ...idx.slice(3));
  edges.forEach(([u, y], j) => {
    const [a, b] = edges[(j + 1) % edges.length];
    rail.quad(p(u, y), p(a, b), p(a, b, 0.64), p(u, y, 0.64), 0x796a58);
  });
  rail.quad(
    p(-1.35, 1.73, 0.64),
    p(1.34, 1.73, 0.64),
    p(1.22, 5.45, 0.64),
    p(-1.36, 5.67, 0.64),
    0x94836b,
  );
  rail.quad(
    p(-1.36, 5.67, 0.64),
    p(1.22, 5.45, 0.64),
    p(0.71, 6.14, 0.64),
    p(-0.68, 6.21, 0.64),
    0x94836b,
  );
  face.add(
    w.group,
    '金面大觀',
    new T.MeshLambertMaterial({ map: paintTexture(256, 512, stoneFace), side: T.DoubleSide }),
  );
  const wood = 0x78492f,
    beam = 0x382c25,
    cap = 0xab7750;
  // Staggered timber decks on V-shaped trestles.
  for (let j = 0; j < 3; j++) {
    const i = deckIndex + j * 2.4,
      x = -13.2 - j * 0.85,
      h = 3.35 + j * 1.45;
    block(i, x, h - 0.4, 8, 0.4, 6, wood);
    block(i, x, h - 0.08, 8.1, 0.12, 6.08, cap);
    for (const t of [-1, 1]) {
      const a = i + t * 0.92;
      block(a, x, 0.05, 0.65, h - 0.35, 0.66, beam);
      for (const d of [-1, 1]) {
        const v = (u, y) => w.at(a, x + d * u, y);
        rail.quad(v(0, 0.25), v(0.55, 0.25), v(3.79, h - 0.38), v(3.2, h - 0.38), beam);
      }
      for (let m = -2; m <= 2; m++) block(i + m * 0.57, x + t * 3.85, h, 0.12, 1.38, 0.13, beam);
      for (const y of [0.28, 0.72, 1.19])
        block(i, x + t * 3.85, h + y, 0.12, 0.094, 6.15, y === 1.19 ? cap : beam);
    }
    for (let m = -2; m <= 2; m++)
      if (j > 0 || m !== 0) block(i - 1.16, x + m * 1.86, h, 0.13, 1.38, 0.12, beam);
    for (const y of [0.28, 0.72, 1.19])
      for (const d of [-1, 1])
        block(i - 1.16, x + d * 2.55, h + y, 2.62, 0.096, 0.12, y === 1.19 ? cap : beam);
    const n = j === 0 ? 16 : 7;
    for (let l = 1; l <= n; l++) {
      const a = i - 1.2 - (l - 0.5) * 0.144,
        y = h - ((l - 1) * (j === 0 ? 3.08 : 1.45)) / n;
      block(a, x, y - 0.2, 2.54, 0.2, 0.36, l % 2 ? wood : cap);
      if (l % 3 === 1) for (const d of [-1, 1]) block(a, x + 1.24 * d, y, 0.1, 1.11, 0.12, beam);
    }
    for (const d of [-1, 1]) {
      const v = (a, y) => w.at(a, x + 1.24 * d, y),
        start = i - 1.18,
        end = start - n * 0.144,
        low = h - (j === 0 ? 3.08 : 1.45);
      rail.quad(
        v(start, h + 1.04),
        v(start, h + 1.16),
        v(end, low + 1.16),
        v(end, low + 1.04),
        cap,
      );
    }
  }
}
