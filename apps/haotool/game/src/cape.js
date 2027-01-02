// T2 north coast, see CAPE.md. Distances in the sim are compressed.
import * as T from 'three';
const anchors = [
  [25.1226249, 121.8778727, 28.5],
  [25.1213931, 121.8868755, 26.9],
  [25.1197543, 121.8957887, 40.5],
  [25.1219232, 121.9043101, 33.4],
  [25.1238465, 121.9128923, 29.9],
  [25.1178272, 121.9165922, 28],
  [25.1117588, 121.9132381, 38],
  [25.1097366, 121.9191284, 65.3],
  [25.1038314, 121.9189021, 59.7],
  [25.0953654, 121.9164151, 46.1],
  [25.0878323, 121.9121782, 36.6],
  [25.079324, 121.9144504, 25.9],
  [25.0727457, 121.9191206, 29.8],
  [25.0660664, 121.9247978, 29.7],
  [25.0600409, 121.9275385, 29.5],
  [25.0447877, 121.9256223, 32.7],
  [25.0363823, 121.9282592, 33.3],
  [25.0278527, 121.9272784, 31.4],
  [25.0206524, 121.9303112, 52.3],
  [25.0182468, 121.9395368, 36.5],
];
export function capeTrack() {
  const length = 6400,
    count = length / 2.5;
  let path = anchors.map(
    ([lat, lon, y]) =>
      new T.Vector3((lon - anchors[0][1]) * 20200, (y - 26) * 0.31, (anchors[0][0] - lat) * 22200),
  );
  // Ease the approach into the Fulong left at 98K.
  path[17].x += 29;
  // Fictional ridge above the coast, back to Nanya.
  for (const a of [
    [1275, 3, 2480],
    [1100, 8, 2550],
    [920, 13, 2450],
    [870, 17, 2180],
    [705, 22, 2095],
    [543, 27, 2196],
    [339, 32, 2142],
    [314, 36, 1960],
    [473, 40, 1790],
    [486, 44, 1580],
    [347, 50, 1438],
    [135, 46, 1478],
    [-45, 38, 1370],
    [-35, 32, 1160],
    [177, 27, 1007],
    [173, 23, 807],
    [-28, 21, 702],
    [-162, 17, 799],
    [-316, 14, 741],
    [-303, 10, 533],
    [-104, 7, 401],
    [-130, 5, 231],
    [-254, 3, 105],
    [-183, 2, -24],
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
  return { id: 'cape', points, width: 13, length, barrier: 7.35 };
}

export const capeSigns = new Map([
  [22, ['南雅奇岩', 'Nanya', '鼻頭角', 'BITOU CAPE']],
  [283, ['龍洞灣', 'Longdong', '澳底', 'AODI']],
  [568, ['澳底漁港', 'Aodi', '福隆', 'FULONG']],
  [889, ['福隆沙灘', 'Fulong', '雙溪河口', 'SHUANGXI']],
  [1280, ['山脊連彎', 'Ridgeline', '回程', 'RETURN']],
  [2114, ['南雅下坡', 'Descent', '終點', 'FINISH']],
]);
export function capePanel(c, [name, en, next, eng], route = '2') {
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
  c.fillText(route, 103, 148);
  c.font = 'bold 94px "Noto Sans CJK TC", sans-serif';
  c.fillText(name, 414, 103, 402);
  c.font = 'bold 61px sans-serif';
  c.fillText(en, 414, 205, 390);
  c.font = 'bold 72px "Noto Sans CJK TC", sans-serif';
  c.fillText(next, 828, 105, 338);
  c.font = 'bold 40px sans-serif';
  c.fillText(eng, 828, 202, 336);
}

export const onShore = (i) => i < 1104 || i >= 2460;
export const inlet = (i) => i > 585 && i < 687;
export const beach = (i) => i >= 915 && i <= 1040;
export const beacon = 198,
  footbridge = 976;

export function capeScenery(
  w,
  updates,
  { Batch, box, strip, paintTexture, forestAtlas, treeCards, randomSequence, bakeTreeShade },
  zone = null,
) {
  const signs = zone?.signs || capeSigns;
  w.group.name = zone?.name || '台2線 · 東北角';
  const N = w.points.length,
    rand = randomSequence(84),
    trees = new Batch(true),
    plants = [];
  const hill = new Batch(),
    rail = new Batch(),
    foil = new Batch(),
    roadside = new Batch();
  const post = (...args) => box(w, rail, ...args);
  for (const side of [-1, 1]) {
    for (const [x, y, X, Y, c] of [
      [7.36, -0.06, 7.36, 0.54, 0x998d7e],
      [7.36, 0.54, 7.76, 0.54, 0xe6dcc9],
      [7.4, 0.71, 7.4, 0.87, 0xadc5c9],
      [7.4, 0.87, 7.59, 0.87, 0xe1eaeb],
    ]) {
      strip(w, rail, x * side, X * side, y, Y, c, 1, 0, N, 2);
    }
    for (let i = 0; i < N; i += 4) {
      post(i, 7.5 * side, 0.54, 0.16, 0.33, 0.16, 0x576771);
      const x = 7.5 * side;
      foil.quad(
        w.at(i - 0.05, x - 0.09, 0.88),
        w.at(i - 0.05, x + 0.09, 0.88),
        w.at(i - 0.05, x + 0.09, 1.01),
        w.at(i - 0.05, x - 0.09, 1.01),
        0xffc846,
      );
      const p = (j, x, y) => w.at(j, side * x, y);
      if (zone?.edge(w, hill, post, side, i, rand)) continue;
      if (!zone && onShore(i) && side < 0) {
        const end = (j) => {
          const q = p(j, beach(i) ? 41 : 27, 0);
          q.y = -5.5;
          return q;
        };
        hill.quad(
          p(i, 8, -0.023),
          p(i + 4, 8, -0.023),
          end(i + 4),
          end(i),
          beach(i) ? 0xf0c982 : 0xa0876e,
        );
        if (!inlet(i) && !beach(i)) {
          for (let l = 0; l < 2; l++) {
            const x = 13 + rand() * 10,
              j = i + rand() * 4,
              h = i < 90 && i % 12 === 0 ? 6.4 : rand() * 2.6;
            const base = p(j, x, -2.25),
              phase = rand() * 3;
            const ring = (k, t) => {
              const a = (t * Math.PI) / 3 + phase,
                r = (3.8 - 0.88 * k) * (1 + 0.15 * Math.cos(3 * a));
              return new T.Vector3(
                base.x + r * Math.cos(a) + k * 0.29,
                base.y + ((h + 2) * k) / 4 + 0.34 * Math.sin(a),
                base.z + r * Math.sin(a),
              );
            };
            for (let k = 0; k < 4; k++)
              for (let t = 0; t < 6; t++) {
                hill.quad(
                  ring(k, t),
                  ring(k, t + 1),
                  ring(k + 1, t + 1),
                  ring(k + 1, t),
                  [0x856245, 0xba8e5e, 0xad7442, 0xe0ae73][k],
                );
              }
          }
        }
        continue;
      }
      if (!zone && (inlet(i) || beach(i))) {
        if (i % 8 === 0) {
          const h = 5 + Math.floor(rand() * 3) * 3;
          post(i, 17, -2, 11, h + 2, 17, 0xd1c9b6);
          post(i, 17, h, 12, 0.51, 18, rand() < 0.5 ? 0x16899b : 0xc75c43);
          for (const k of [-2, 0, 2])
            for (let y = 1; y < h; y += 3) post(i + k, 11.42, y, 0.25, 2, 3.65, 0x395562);
        }
        continue;
      }
      const h = (j) =>
        7 +
        4 * Math.sin(j * 0.032) +
        1.45 * Math.sin(j * 0.13) +
        3 * Number(zone ? zone.shore(i) : onShore(i));
      const ribbon = (x, y, X, Y, c) =>
        hill.quad(p(i, x, y(i)), p(i + 4, x, y(i + 4)), p(i + 4, X, Y(i + 4)), p(i, X, Y(i)), c);
      ribbon(
        9,
        () => -0.3,
        13,
        (j) => h(j) * 0.58,
        rand() < 0.5 ? 0x89725b : 0x988067,
      );
      ribbon(13, (j) => h(j) * 0.58, 19, h, 0x53703c);
      ribbon(19, h, 39, () => -12, 0x40562d);
      const height = 8 + rand() * 8,
        kind = Math.floor(rand() * 5);
      treeCards(trees, p(i, 18, h(i) - 1), kind, height, 12, rand() * 6, 0.93);
      plants.push({ i, x: 18 * side, h: height, kind });
      const shrub = 3 + rand() * 3,
        rotation = rand() * 6;
      if (zone || !cliff(i) || i % 24 === 0)
        treeCards(trees, p(i, 10.8, -0.2), 6, shrub, 5, rotation, 0.89);
    }
  }
  if (zone) zone.landmarks(w, post, updates, Batch);
  else {
    portAndCliff(w, hill, post, Batch, paintTexture);
    landmarks(w, post, updates, Batch);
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
  for (const [i, row] of signs) {
    for (const s of [-1, 1]) {
      post(i, 7.84 * s, -0.2, 0.29, 8.71, 0.32, 0x555e63);
      for (let b = 0; b < 5; b++) post(i, 7.84 * s, 0.07 + 0.36 * b, 0.32, 0.17, 0.35, 0xf5b721);
    }
    for (const y of [5.35, 7.71]) post(i, 0, y, 16.1, 0.2, 0.55, 0x5e676f);
    const map = paintTexture(1024, 288, (c) => capePanel(c, row, zone?.route));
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
  const atlas = forestAtlas();
  if (atlas) {
    bakeTreeShade(w, atlas, plants, updates, [...signs.keys()]);
    trees.add(
      w.group,
      '海岸林',
      new T.MeshBasicMaterial({
        map: atlas,
        alphaTest: 0.5,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    );
  }
  hill.add(w.group, '山坡與海灘');
  rail.add(w.group, '護欄、砂岩與港灣');
  roadside.add(w.group, '山道導引板');
  const lights = foil.add(
    w.group,
    '反光片',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  updates.push(({ night = 0 }) => lights.material.color.setScalar(0.84 + 0.42 * night));
}

function landmarks(w, post, updates, Batch) {
  const tower = new Batch(),
    bridge = new Batch(),
    lens = new Batch();
  const base = w.at(beacon, -18, 4);
  const pt = (j, r, y) =>
    new T.Vector3(
      base.x + r * Math.cos((Math.PI * j) / 12),
      base.y + y,
      base.z + r * Math.sin((Math.PI * j) / 12),
    );
  function drum(a, b, r, R, col, batch = tower) {
    for (let j = 0; j < 24; j++)
      batch.quad(pt(j, r, a), pt(j + 1, r, a), pt(j + 1, R, b), pt(j, R, b), col);
  }
  drum(-13, 0, 11, 7, 0x826b52);
  drum(-0.4, 0, 7.3, 7.3, 0x96a651);
  drum(0, 8.9, 2.66, 2.02, 0xfff8ed);
  drum(8.9, 9.51, 2.03, 2.94, 0xdad9d1);
  drum(9.51, 9.71, 2.94, 2.94, 0xfffdf3);
  drum(9.71, 9.72, 2.94, 1.48, 0xfffdf3);
  drum(10.55, 10.66, 2.85, 2.85, 0x2b3641);
  for (let j = 0; j < 24; j += 2)
    tower.quad(
      pt(j, 2.85, 9.71),
      pt(j + 0.14, 2.85, 9.71),
      pt(j + 0.14, 2.85, 10.55),
      pt(j, 2.85, 10.55),
      0x24303b,
    );
  drum(9.71, 10.12, 1.53, 1.53, 0x2b3641);
  drum(10.12, 11.47, 1.47, 1.47, 0xffffff, lens);
  drum(11.47, 12.3, 1.87, 0.11, 0xae352a);
  for (const y of [2, 5.5])
    for (let j = 0; j < 24; j += 6) {
      const r = 2.79 - 0.072 * y;
      tower.quad(
        pt(j, r, y),
        pt(j + 1, r, y),
        pt(j + 1, r - 0.1, y + 1.4),
        pt(j, r - 0.1, y + 1.4),
        0x2f3944,
      );
    }
  tower.add(w.group, '鼻頭角燈塔');
  const beaconLight = lens.add(
    w.group,
    '白頓光',
    new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }),
  );
  updates.push(({ time = 0 }) =>
    beaconLight.material.color.setHex(time % 11 < 6 ? 0xfff6b3 : 0x61747e),
  );
  // Fishing cutters with a blue hull band, cabin and navigation mast.
  for (let i = 594; i < 684; i += 11) {
    const x = -21 - (i % 3) * 3;
    post(i + 0.6, x, -5, 5.9, 4, 13, 0x0b588b);
    post(i + 0.6, x, -1, 6, 1.1, 13, 0xffeee4);
    for (const side of [-1, 1]) {
      const p = (j, width, h) => w.at(i + j, x + side * width, h);
      bridge.quad(p(-2, 2.95, -5), p(-3, 0, -5), p(-4, 0, -0.45), p(-2, 2.95, -1), 0x13628f);
      bridge.quad(p(-2, 3, -1), p(-4, 0, -0.45), p(-4.3, 0, 0.94), p(-2, 3, 0.1), 0xffeee4);
      bridge.quad(p(-2, 3, 0.1), p(-4.3, 0, 0.94), p(-4.3, 0, 1.1), p(-2, 3, 0.26), 0xb5261c);
      bridge.quad(p(-2, 3, 0.1), p(-4.3, 0, 0.94), p(-4.3, 0, 0.94), p(-2, 0, 0.1), 0xa2927d);
      for (let j = -1.6; j <= 3; j += 1.4)
        post(i + j, x + side * 3, 0.06, 0.08, 0.75, 0.08, 0xf8f7e7);
      post(i + 0.6, x + side * 3, 0.76, 0.09, 0.09, 13, 0xe9f1ef);
    }
    post(i + 1, x, 0, 4, 3, 6, 0xefe3d7);
    post(i + 1, x, 1.6, 4.11, 0.97, 6.1, 0x173440);
    post(i + 1, x, 3, 4.5, 0.38, 7, 0xc64432);
    post(i, x, 3, 0.2, 5, 0.2, 0xdfdbcc);
    post(i, x, 6, 5, 0.17, 0.17, 0xe8dabc);
    post(i, x, 7.5, 1.3, 0.7, 0.09, 0xee4c35);
  }
  // Curved span with a raised deck and paired rails at the river mouth.
  const k = footbridge;
  const arch = (i) => 0.68 + 7.7 * Math.sin((Math.PI * i) / 32);
  const point = (i, s, y) => w.at(k + s, -10 - i * 2, arch(i) + y);
  for (let i = 0; i < 32; i++) {
    bridge.quad(point(i, -1, 0), point(i, 1, 0), point(i + 1, 1, 0), point(i + 1, -1, 0), 0x987042);
    for (const s of [-1, 1]) {
      for (const [a, b, col] of [
        [-1, 0, 0xdcc9a3],
        [1.3, 1.52, 0x905022],
        [0.61, 0.76, 0x905022],
      ]) {
        bridge.quad(point(i, s, a), point(i + 1, s, a), point(i + 1, s, b), point(i, s, b), col);
      }
      post(k + s, -10 - i * 2, arch(i), 0.17, 1.52, 0.18, 0x90603d);
    }
    if (i % 8 === 0) post(k, -10 - i * 2, -15, 1.76, 14.5 + arch(i), 4.3, 0xbcb6a4);
  }
  bridge.add(w.group, '福隆彩虹橋');
}
// Shared profile for the tilted beds, dark seams and jointed faces at Longdong.
export const cliff = (i) => i >= 238 && i < 474;
export const strata = [
  0x574b45, 0xb99a7f, 0x6c5044, 0x987566, 0x553e37, 0xbb8b6d, 0xd6bc9c, 0x786861, 0xb9aa93,
];
const layers = [0, 0.18, 0.305, 0.336, 0.49, 0.508, 0.601, 0.784, 0.818, 1];
export const escarpment = (i, j) => {
  const h = layers[j],
    edge = Math.min(1, (i - 237) / 12, (475 - i) / 17);
  const relief =
    0.81 + 0.15 * Math.cos(i * 0.119) + 0.08 * Math.sin(i * 0.26) + 0.039 * Math.cos(i * 3);
  const y =
    19.6 * edge * (h * relief + 0.074 * Math.sin(i * 0.147 + h) + 0.016 * Math.cos(i * 0.55)) -
    0.56;
  const x =
    9.85 +
    Math.sin(i * 0.51) * 0.55 +
    0.55 * Math.cos(i * 1.9) +
    2.5 * h +
    0.24 * Math.cos(j * 2.4);
  return [x, y];
};
const seafood = ['海鮮', '漁港', '活魚', '鮮蚵'];
export function marketPanel(c) {
  for (let j = 0; j < 4; j++) {
    const x = 128 * j;
    c.fillStyle = '#4a322b';
    c.fillRect(x, 0, 128, 288);
    c.fillStyle = '#fff8da';
    c.fillRect(x + 4, 4, 120, 280);
    c.fillStyle = ['#cd321e', '#10576b', '#af2820', '#e74826'][j];
    c.fillRect(x + 9, 9, 110, 270);
    c.font = '900 97px "Noto Sans CJK TC", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff5c2';
    for (let l = 0; l < 2; l++) c.fillText(seafood[j][l], x + 64, 83 + l * 112, 102);
  }
}
function portAndCliff(w, hill, post, Batch, paintTexture) {
  let prev;
  for (let i = 238; i <= 474; i++) {
    const row = layers.map((_, j) => w.at(i, ...escarpment(i, j)));
    if (prev) {
      for (let j = 0; j < strata.length; j++) {
        hill.quad(prev[j], row[j], row[j + 1], prev[j + 1], i % 7 === 0 ? 0x655950 : strata[j]);
        if ((i * 3 + j * 7) % 11 === 0) {
          const seam = (v, t) => v[j].clone().lerp(v[j + 1], t);
          const p = (t, q) =>
            seam(prev, t).lerp(seam(row, t), q).addScaledVector(w.right[i], -0.09);
          hill.quad(p(0, 0.4), p(0, 0.44), p(1, 0.61), p(1, 0.5), 0x57433a);
        }
      }
      hill.quad(prev.at(-1), row.at(-1), w.at(i, 19, 0), w.at(i - 1, 19, 0), 0x595e39);
    }
    prev = row;
  }
  const signs = new Batch(true);
  for (let i = 592; i < 687; i += 8) {
    const j = (i / 8) % 4,
      col = [0xcc3326, 0x16858e, 0xae2824, 0xe46624][j];
    // A tiled fish counter and a row of tanks, below a striped awning.
    post(i, 10.44, 0, 1.24, 0.73, 11, 0xc6b8a1);
    for (const k of [-1.4, 0, 1.4]) {
      post(i + k, 10.44, 0.73, 1.2, 0.72, 3.3, 0x36989b);
      post(i + k, 10.44, 1.45, 1.23, 0.1, 3.33, 0xeaf6f0);
    }
    for (let k = -6; k < 6; k++) {
      const a = i + k * 0.51,
        b = a + 0.51;
      hill.quad(
        w.at(a, 11.8, 3.83),
        w.at(b, 11.8, 3.83),
        w.at(b, 8.6, 2.84),
        w.at(a, 8.6, 2.84),
        k % 2 ? col : 0xf5ddaa,
      );
    }
    post(i, 8.63, 2.5, 0.18, 0.37, 15.42, col);
    for (const k of [-2.9, 2.9]) post(i + k, 8.8, 0, 0.1, 2.68, 0.1, 0x454c53);
    post(i - 2.9, 10.1, 5.66, 3.45, 0.14, 0.19, 0x353b42);
    const v = (x, y) => w.at(i - 3, x, y),
      u = j * 0.25;
    signs.faces(
      signs.put(v(8.62, 3.6), 0xffffff, u, 0),
      signs.put(v(10.78, 3.6), 0xffffff, u + 0.25, 0),
      signs.put(v(10.78, 8.46), 0xffffff, u + 0.25, 1),
      signs.put(v(8.62, 8.46), 0xffffff, u, 1),
    );
  }
  signs.add(
    w.group,
    '澳底海鮮街',
    new T.MeshBasicMaterial({
      map: paintTexture(512, 288, marketPanel),
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
}
