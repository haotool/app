import * as T from 'three';
// Taiwan 18, 56–73K. Kilometre control points, not GPS-quality navigation.
const km = [
  [23.4339996, 120.6632333, 1250.778],
  [23.4399788, 120.6691329, 1293.464],
  [23.4460286, 120.6749788, 1301.154],
  [23.4525923, 120.6771677, 1237.88],
  [23.4571805, 120.6850982, 1229.92],
  [23.4630652, 120.6893019, 1299.053],
  [23.4667736, 120.6957251, 1337.973],
  [23.4727432, 120.6984366, 1326.707],
  [23.4710839, 120.7079628, 1365.289],
  [23.4757769, 120.7122864, 1369.34],
  [23.4768916, 120.7188839, 1377.273],
  [23.4686423, 120.7183436, 1399.652],
  [23.4632529, 120.7218698, 1421.009],
  [23.4618847, 120.7253017, 1443.192],
  [23.4681172, 120.7304305, 1481.859],
  [23.4728056, 120.7349231, 1500.928],
  [23.4790504, 120.7364642, 1537.496],
  [23.4833028, 120.7407924, 1581.743],
];
export function aliTrack() {
  const length = 6600,
    count = length / 2.5;
  let path = km.map(
    ([lat, lon, y]) =>
      new T.Vector3((lon - 120.7) * 38000, (y - 1250) * 0.18, (23.46 - lat) * 41500),
  );
  // Spread the two tight switchbacks so the outside verges do not fold.
  path[10].z += 52;
  path[11].x -= 84;
  path[12].x -= 95;
  path[12].z += 32;
  path[13].x += 56;
  path[13].z += 5;
  path[14].x += 45;
  for (const a of [
    [1760, 57, -956],
    [1920, 53, -694],
    [1753, 51, -522],
    [1489, 46, -392],
    [1445, 41, -108],
    [1738, 38, 26],
    [1768, 37, 254],
    [1432, 35, 368],
    [1196, 34, 225],
    [981, 32, 282],
    [820, 29, 589],
    [531, 26, 658],
    [385, 24, 305],
    [514, 21, 64],
    [385, 20, -101],
    [118, 19, -95],
    [-46, 17, 236],
    [138, 16, 527],
    [64, 12, 729],
    [-268, 10, 791],
    [-420, 10, 598],
    [-668, 9, 669],
    [-736, 7, 1043],
    [-1062, 4, 1363],
    [-1508, 2, 1484],
    [-1560, 1, 1260],
  ])
    path.push(new T.Vector3(...a));
  for (let j = 0; j < 3; j++)
    path = path.flatMap((p, i) =>
      [0.25, 0.75].map((t) => p.clone().lerp(path[(i + 1) % path.length], t)),
    );
  const curve = new T.CatmullRomCurve3(path, true, 'centripetal');
  curve.arcLengthDivisions = count * 6;
  const scale = length / curve.getLength();
  const points = Array.from({ length: count }, (_, i) =>
    curve.getPointAt(i / count).multiplyScalar(scale),
  );
  return { id: 'ali', points, width: 13, length, barrier: 7.35 };
}
export const aliBoards = new Map([
  [23, ['隙頂', 'Xiding', '阿里山', 'ALISHAN']],
  [390, ['石棹', 'Shizhuo', '茶園', 'TEA TERRACES']],
  [570, ['迷糊步道', 'Mihu Trail', '竹林', 'BAMBOO']],
  [890, ['十字路', 'Shizilu', '森林鐵路', 'FOREST RAILWAY']],
  [1490, ['雲海彎', 'Cloud Pass', '下山', 'DESCENT']],
  [2100, ['茶園彎道', 'Tea Terraces', '隙頂', 'XIDING']],
]);
export function aliPanel(c, [name, en, next, eng]) {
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
  c.font = 'bold 104px Arial';
  c.fillText('18', 103, 148);
  c.font = 'bold 94px "Noto Sans CJK TC", sans-serif';
  c.fillText(name, 414, 103, 402);
  c.font = 'bold 61px sans-serif';
  c.fillText(en, 414, 205, 390);
  c.font = 'bold 72px "Noto Sans CJK TC", sans-serif';
  c.fillText(next, 828, 105, 338);
  c.font = 'bold 40px sans-serif';
  c.fillText(eng, 828, 202, 336);
}
export function aliScenery(
  w,
  updates,
  { Batch, box, strip, paintTexture, forestAtlas, treeCards, randomSequence, bakeTreeShade },
) {
  w.group.name = '台 18 · 阿里山茶路';
  const N = w.points.length,
    rand = randomSequence(1856),
    trees = new Batch(true),
    plants = [];
  const leaves = new Batch(true),
    stone = new Batch(true),
    rail = new Batch(),
    hill = new Batch(),
    foil = new Batch(),
    roadside = new Batch();
  const post = (i, x, y, a, b, d, c) => box(w, rail, i, x, y, a, b, d, c);
  const blooms = new Batch(true);
  landmarks(w, post, rail, foil, { Batch, paintTexture });
  mihuTrail(w, post, rail, { Batch, paintTexture });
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
    const p = (j, x, y) => w.at(j, side * x, y);
    // A high edge recedes into the cloud layer on the valley side.
    for (let i = 0; i < N; i += 3) {
      const face = (batch, x, y, X, Y, col) =>
        batch.quad(p(i, x, y), p(i + 3, x, y), p(i + 3, X, Y), p(i, X, Y), col);
      const foot = (j) => {
        const v = p(j, 22, 0);
        v.y = -20;
        return v;
      };
      hill.quad(p(i, 12, -0.45), p(i + 3, 12, -0.45), foot(i + 3), foot(i), 0x365331);
      const tea = side > 0 ? i < 315 || (i >= 2160 && i < 2460) : i >= 315 && i < 540;
      if (tea) {
        face(hill, 8, -0.3, 24, 7.7, 0x836239);
        if ([39, 198, 426, 2178, 2325].includes(i)) {
          const floor = (x, y, z, span, thick, deep, color) =>
            post(i + 1.5 + z, side * x, y, span, thick, deep, color);
          for (let k = 0; k < 40; k++) {
            floor(8.3 + k * 0.4, 0.19 + k * 0.2, 0, 0.42, 0.21, 3.2, 0x9e7748);
            if (k % 4 === 0)
              for (const d of [-0.56, 0.56])
                floor(8.3 + k * 0.4, 0.19 + k * 0.2, d, 0.15, 1.26, 0.15, 0x583620);
          }
          for (const d of [0.94, 1.44])
            for (const j of [i + 0.94, i + 2.06]) {
              rail.quad(
                p(j, 8.3, d),
                p(j, 24.3, d + 8),
                p(j, 24.3, d + 8.14),
                p(j, 8.3, d + 0.14),
                0x674226,
              );
            }
          continue;
        }
        for (let k = 0; k < 8; k++) {
          const x = 8.55 + k * 2,
            y = 0.08 + k;
          face(leaves, x, y, x + 0.24, y + 1, 0x557343);
          face(leaves, x + 0.24, y + 1, x + 0.67, y + 1.39, 0x7e9e4a);
          face(leaves, x + 0.67, y + 1.39, x + 1.65, y + 1.39, rand() < 0.5 ? 0xa7c366 : 0x9cbf5e);
        }
        if (i % 21 === 0) treeCards(trees, p(i, 23, 6.9), 2, 13 + rand() * 5, 8, rand() * 6, 0.96);
        continue;
      }
      const train = side < 0 && i >= 876 && i <= 951,
        house = side > 0 && i >= 390 && i <= 417;
      if (train || house) {
        face(hill, 8, -0.2, 22, -0.15, 0x73614d);
        treeCards(trees, p(i, 21, -0.6), 2, 15 + rand() * 6, 11, rand() * 6, 0.94);
        continue;
      }
      if (side < 0 && i >= 558 && i < 615) {
        face(hill, 7.65, -0.16, 22, -0.21, 0x809444);
        if (i % 6 === 0) {
          const a = i >= 570 && i <= 594 ? 20 : 11.8,
            b = 10.8 + 2 * Math.sin(i);
          for (const r of [-1, 1]) {
            const v = (s, y) => p(i + s * b * 0.14, a + r * s * b * 0.29, y * b - 0.34);
            blooms.quad(v(-1, 0), v(1, 0), v(1, 1), v(-1, 1), i % 12 ? 0xffcdd4 : 0xffffff);
          }
        }
        treeCards(trees, p(i, 22, -0.7), i % 2 ? 2 : 4, 13 + 5 * Math.sin(i), 12, i, 0.97);
        continue;
      }
      if (
        side < 0 &&
        ((i > 63 && i < 240) ||
          (i > 555 && i < 700) ||
          (i > 1420 && i < 1680) ||
          (i > 2130 && i < 2460))
      ) {
        if (i % 18 === 0) treeCards(trees, p(i, 12, -1), 6, 2.5, 4, rand() * 6, 0.93);
        continue;
      }
      const h = (j) =>
        Math.max(0, 4 * Math.sin(j * 0.026) + 3 * Math.cos(j * 0.051) + side * 2 + 3);
      const base = (j) => p(j, 9.34, -0.55),
        top = (j) => p(j, 21, h(j)),
        mid = (j) => p(j, 11, h(j) * 0.48);
      stone.quad(base(i), base(i + 3), mid(i + 3), mid(i), 0x9ea298);
      hill.quad(mid(i), mid(i + 3), top(i + 3), top(i), rand() < 0.5 ? 0x455e35 : 0x516638);
      const x = 15 + rand() * 4,
        j = i + Math.floor(rand() * 3),
        height = 13 + rand() * 13,
        kind = i % 15 === 0 ? 4 : i % 2 ? 2 : 3;
      treeCards(
        trees,
        p(j, x, h(j) * 0.54 - 0.7),
        kind,
        height,
        height * 0.56,
        rand() * 6,
        0.78 + rand() * 0.22,
      );
      plants.push({ i: j, x: x * side, h: height, kind });
      if (side > 0 && i >= 561 && i <= 696) {
        for (let k = 0; k < 8; k++) {
          const q = i + rand() * 3,
            d = 10.5 + rand() * 1.3,
            t = 11 + rand() * 7,
            r = rand() * 1.95 - 0.5;
          hill.quad(
            p(q, d, 0),
            p(q + 0.066, d, 0),
            p(q + r + 0.045, d - 2, t),
            p(q + r, d - 2, t),
            k % 3 ? 0x799050 : 0x96a855,
          );
          if (k % 3 === 0) treeCards(trees, p(q, d, t - 6), 6, 7, 6, rand() * 6, 0.8);
        }
      } else if (
        i % 6 === 0 &&
        (i < 66 || (i > 720 && i < 930) || (i > 1120 && i < 1400) || i > 2450)
      ) {
        const a = 10.8,
          b = 7 + rand() * 4;
        for (const r of [-1, 1]) {
          const v = (s, y) => p(i + s * b * 0.14, a + r * s * b * 0.29, y * b - 0.3);
          blooms.quad(v(-1, 0), v(1, 0), v(1, 1), v(-1, 1), rand() > 0.5 ? 0xffcdcf : 0xffffff);
        }
      } else treeCards(trees, p(j, 10, -0.45), 6, 2 + rand() * 4, 4, rand() * 6, 0.88);
    }
  }
  const blossoms = paintTexture(512, 512, cherryTree);
  blooms.add(
    w.group,
    '山櫻花',
    new T.MeshBasicMaterial({
      map: blossoms,
      alphaTest: 0.52,
      vertexColors: true,
      side: T.DoubleSide,
    }),
  );
  // Chevron boards, with arrow tips pointing towards the inside of each bend.
  for (let i = 0; i < N; i += 5) {
    const r = w.right[i],
      q = w.right[w.wrap(i + 8)],
      turn = q.z * r.x - q.x * r.z;
    if (Math.abs(turn) < 0.131) continue;
    const side = turn > 0 ? -1 : 1,
      x = side * 8.11;
    const anchor = i === 580 ? 582.65 : i;
    post(anchor, x, 0, 0.115, 2.12, 0.12, 0x707572);
    const v = (u, h, j = 0) => w.at(anchor - j, x - side * u, h);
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
  for (const [i, row] of aliBoards) {
    for (const s of [-1, 1]) {
      post(i, 7.84 * s, -0.2, 0.29, 8.71, 0.32, 0x555e63);
      for (let b = 0; b < 5; b++) post(i, 7.84 * s, 0.07 + 0.36 * b, 0.32, 0.17, 0.35, 0xf5b721);
    }
    for (const y of [5.35, 7.71]) post(i, 0, y, 16.1, 0.2, 0.55, 0x5e676f);
    const map = paintTexture(1024, 288, (c) => aliPanel(c, row));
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
    bakeTreeShade(w, atlas, plants, updates, [...aliBoards.keys()]);
    trees.add(
      w.group,
      '阿里山杉林',
      new T.MeshBasicMaterial({
        map: atlas,
        alphaTest: 0.5,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
  }
  hill.add(w.group, '石棹茶園');
  rail.add(w.group, '鋼板護欄');
  roadside.add(w.group, '山道導引板');
  const lights = foil.add(
    w.group,
    '反光片',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  updates.push(({ night = 0 }) => lights.material.color.setScalar(0.84 + 0.42 * night));
}

export function cherryTree(c) {
  let seed = 174;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.strokeStyle = '#412f2e';
  c.lineCap = 'round';
  const branch = (x, y, X, Y, size) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.lineWidth = size;
    c.stroke();
  };
  branch(256, 523, 271, 329, 24);
  for (let i = 0; i < 26; i++) {
    const t = ((i + 0.5) / 26) * Math.PI,
      x = 250 + Math.cos(t) * (115 + rand() * 86),
      y = 285 - Math.sin(t) * (105 + rand() * 110);
    branch(268, 365 + rand() * 44, x, y, 4 + rand() * 7);
    for (let j = 0; j < 11; j++) {
      const X = x + rand() * 83 - 41,
        Y = y + rand() * 74 - 37;
      branch(x, y, X, Y, 2);
      for (let k = 0; k < 50; k++) {
        c.fillStyle = ['#ba5478', '#f088ab', '#f6a8bb', '#ffceda', '#ffe6eb'][
          Math.floor(rand() * 3 + k / 25)
        ];
        c.beginPath();
        c.arc(X + rand() * 51 - 26, Y + rand() * 39 - 17 - k * 0.36, rand() * 5 + 1, 0, 7);
        c.fill();
      }
    }
  }
}
function landmarks(w, post, rail, foil, { Batch, paintTexture }) {
  // Red diesel and cream-striped carriages beside a short narrow-gauge siding.
  const red = 0xc72223,
    cream = 0xfff3cf,
    dark = 0x20323a;
  for (let i = 881; i <= 945; i++) {
    post(i, -11.2, -0.25, 3.8, 0.43, 2.62, 0x77736c);
    for (const s of [-1, 1]) {
      post(i + s * 0.25, -11.2, 0.18, 1.8, 0.12, 0.32, 0x553c2a);
      post(i, -11.2 + s * 0.381, 0.3, 0.1, 0.14, 2.59, 0x535558);
    }
  }
  // Locomotive. The front grille bends the cream stripe into a chevron.
  const nose = 907.25;
  post(909, -11.2, 0.51, 2.37, 0.86, 10.6, 0x222325);
  post(909, -11.2, 1.29, 2.67, 0.17, 10.67, 0x737572);
  post(909.25, -11.2, 1.46, 2.31, 2.08, 10, red);
  post(908.46, -11.2, 1.46, 2.67, 2.93, 2.86, red);
  post(908.46, -11.2, 4.39, 2.83, 0.21, 3.12, 0x912729);
  for (const side of [-1, 1]) {
    post(907.86, -11.2 + side * 0.64, 3.58, 1.09, 0.67, 0.12, dark);
    post(908.45, -11.2 + side * 1.35, 3.33, 0.08, 0.91, 2.3, dark);
    post(909.25, -11.2 + side * 1.16, 2.75, 0.038, 0.26, 10, cream);
    post(908.46, -11.2 + side * 1.35, 2.75, 0.04, 0.26, 2.87, cream);
    post(nose, -11.2 + side * 0.89, 3.05, 0.41, 0.4, 0.19, cream);
    post(nose, -11.2 + side * 0.89, 2.12, 0.21, 0.21, 0.19, 0xf5b543);
    const a = (x, h) => w.at(nose - 0.06, -11.2 + side * x, h);
    foil.quad(a(0, 1.75), a(1.16, 2.75), a(1.16, 3.01), a(0, 2.01), cream);
  }
  for (let j = 0; j < 13; j++)
    post(nose - 0.022, -11.2, 1.58 + j * 0.137, 1.25, 0.049, 0.075, 0x471010);
  for (let j = 0; j < 7; j++) post(909.25 + j * 0.27, -10.025, 1.64, 0.033, 0.91, 0.039, 0x5f2015);
  for (const i of [914, 919]) {
    post(i, -11.2, 0.6, 2.14, 0.57, 11.65, 0x242222);
    post(i, -11.2, 1.14, 2.72, 1.31, 11.7, red);
    post(i, -11.2, 2.45, 2.72, 1.51, 11.7, cream);
    post(i, -11.2, 3.96, 2.8, 0.22, 11.83, 0x625e58);
    post(i, -11.2, 4.17, 2.28, 0.22, 11.69, 0x8d8880);
    for (const s of [-1, 1]) {
      post(i + s * 1.6, -11.2, 0.41, 2.29, 0.54, 2.37, 0x161414);
      post(i - 2.35, -11.2 + s * 0.65, 2.57, 0.92, 1.16, 0.04, dark);
    }
    for (let j = -4; j <= 4; j++) post(i + j * 0.505, -9.83, 2.57, 0.045, 1.16, 1.02, dark);
  }
  // Hillside tea house with a pitched roof, cedar framework and red lanterns.
  const wood = 0x713623;
  post(403, 15, -0.35, 11, 1.05, 26, 0x777264);
  post(403, 16, 0.69, 7, 5.55, 23, wood);
  for (let i = 399; i <= 407; i++) {
    post(i, 10, 0.7, 0.36, 5, 0.36, wood);
    post(i, 12.48, 1.84, 0.1, 2.55, 2, 0xe8ab62);
    post(i, 9.36, 4, 0.46, 0.98, 0.46, red);
    post(i, 9.36, 3.9, 0.28, 0.16, 0.28, 0xffbf3a);
  }
  for (const x of [8.4, 21.6]) {
    rail.quad(
      w.at(397.8, x, 5.4),
      w.at(408.2, x, 5.4),
      w.at(408.2, 15, 8.6),
      w.at(397.8, 15, 8.6),
      0x354146,
    );
    post(403, x, 5.17, 0.37, 0.29, 26, wood);
  }
  const sign = new Batch(true),
    map = paintTexture(512, 192, (c) => {
      c.fillStyle = '#593426';
      c.fillRect(0, 0, 512, 192);
      c.fillStyle = '#ffe397';
      c.font = 'bold 109px sans-serif';
      c.textAlign = 'center';
      c.fillText('石棹茶坊', 256, 138, 488);
    });
  sign.quad(
    w.at(397.7, 10, 4.34),
    w.at(397.7, 19, 4.34),
    w.at(397.7, 19, 7.72),
    w.at(397.7, 10, 7.72),
    0xffffff,
  );
  sign.add(w.group, '石棹茶坊', new T.MeshBasicMaterial({ map, side: T.DoubleSide }));
}

// Asymmetric granite silhouette shared by the extruded monument and Canvas.
const profile = [
  [0.03, 0.98],
  [0, 0.45],
  [0.07, 0.24],
  [0.28, 0.09],
  [0.57, 0.01],
  [0.83, 0.07],
  [0.94, 0.23],
  [1, 0.67],
  [0.92, 0.96],
  [0.53, 1],
];
export function mihuStone(c) {
  c.save();
  c.beginPath();
  for (const [x, y] of profile) c.lineTo(x * 384, y * 512);
  c.closePath();
  c.clip();
  const gradient = c.createLinearGradient(30, 0, 264, 490);
  for (const [t, v] of [
    [0, '#b7ad98'],
    [0.28, '#81776b'],
    [0.63, '#b5a593'],
    [1, '#636447'],
  ])
    gradient.addColorStop(t, v);
  c.fillStyle = gradient;
  c.fillRect(0, 0, 384, 512);
  let seed = 5423;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6200; i++) {
    const a = rand() * 384,
      b = rand() * 512,
      d = rand() ** 6 * 20 + 2;
    c.fillStyle = rand() < 0.55 ? '#43392043' : '#ffeed949';
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(a + d, b - 2);
    c.lineTo(a + d * 0.72, b + d * 0.51);
    c.fill();
  }
  c.strokeStyle = '#3e3a28';
  c.lineWidth = 13;
  for (const [x, y] of [
    [95, 240],
    [304, 169],
    [285, 320],
  ]) {
    c.fillStyle = '#f0a451';
    c.beginPath();
    for (let k = 0; k < 5; k++)
      c.arc(x + 13 * Math.sin(1.257 * k), y + 13 * Math.cos(1.257 * k), 8, 0, Math.PI * 2);
    c.fill();
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  for (const [i, g] of [...'迷糊步道', 'Mihu Trail'].entries()) {
    const x = [190, 154, 211, 183, 191][i],
      y = [80, 172, 262, 359, 447][i];
    c.font = i === 4 ? 'bold 44px serif' : 'bold 84px "Noto Sans CJK TC",sans-serif';
    c.lineWidth = 17;
    c.strokeStyle = '#48372b';
    c.strokeText(g, x + 3, y + 5);
    c.lineWidth = 12;
    c.strokeStyle = '#e7dbc7';
    c.strokeText(g, x, y);
    c.fillStyle = i === 4 ? '#4b3726' : '#ab2021';
    c.fillText(g, x, y);
  }
  c.restore();
}
function mihuTrail(w, post, rail, { Batch, paintTexture }) {
  // Distances are adjusted for the chase camera. Keep chevrons and steel rail visible.
  const grey = 0x706e5e,
    cedar = 0x804927,
    shade = 0x523321;
  const point = (x, y, d) => w.at(582 + x * 0.48 + d, -13.66 + x * 4, 0.96 + (1 - y) * 5.38);
  const b = new Batch(true);
  const face = profile.map(([x, y]) => b.put(point(x, y, 0), 0xffffff, x, 1 - y));
  const mid = b.put(point(0.5, 0.5, 0), 0xffffff, 0.5, 0.5);
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;
    b.i.push(mid, face[i], face[j]);
    const a = profile[i],
      z = profile[j];
    rail.quad(point(...a, 0), point(...z, 0), point(...z, 0.52), point(...a, 0.52), grey);
  }
  const map = paintTexture(384, 512, mihuStone);
  b.add(
    w.group,
    '迷糊步道・題字石碑',
    new T.MeshBasicMaterial({ map, alphaTest: 0.38, side: T.DoubleSide }),
  );
  post(582.55, -11.65, 0.92, 3.03, 4.31, 0.31, grey);
  for (let i = 0; i < 13; i++) {
    const x = -9 - i * 0.84;
    post(
      582.74,
      x,
      -0.22,
      0.88,
      0.98 + 0.26 * Math.sin(i * 1.5),
      4.51,
      i % 3 === 1 ? 0x928778 : grey,
    );
  }
  // Shingled timber shelter with slatted balustrades, six steps and a ridge cap.
  post(591, -14, -0.38, 8.22, 1.68, 6, shade);
  for (const x of [-17.6, -14, -10.4]) {
    for (const i of [590, 592]) post(i, x, 1.3, 0.34, 4.12, 0.34, cedar);
    post(591, x, 5.16, 0.28, 0.33, 6.9, shade);
  }
  for (const i of [590, 592]) {
    post(i, -14, 5.08, 8.24, 0.34, 0.24, cedar);
    for (const x of [-16.56, -11.44]) {
      post(i, x, 2.47, 2.26, 0.18, 0.22, cedar);
      for (let k = -4; k <= 4; k++) post(i, x + k * 0.23, 1.27, 0.08, 1.2, 0.08, cedar);
    }
  }
  for (const x of [-17.6, -10.4]) {
    post(591, x, 2.47, 0.21, 0.17, 5.16, cedar);
    for (let j = 0; j < 20; j++) post(590 + j * 0.1, x, 1.27, 0.083, 1.21, 0.083, cedar);
  }
  for (let j = 0; j < 6; j++)
    post(588.15 + j * 0.19, -14, -0.03, 2.81, 0.22 * (j + 1), 0.51, j % 2 ? 0x976848 : 0x865940);
  for (const x of [-18.75, -9.25]) {
    const v = (i, x, h) => w.at(i, x, h);
    rail.quad(
      v(589.4, x, 5.4),
      v(592.6, x, 5.4),
      v(592.6, -14, 7.19),
      v(589.4, -14, 7.19),
      0x344043,
    );
    post(591, x, 5.21, 0.25, 0.23, 8.05, shade);
    for (const i of [589.4, 592.6])
      rail.quad(v(i, x, 5.43), v(i, -14, 7.22), v(i, -14, 6.96), v(i, x, 5.17), cedar);
  }
  post(591, -14, 7.15, 0.33, 0.19, 8.45, 0x242823);
}
