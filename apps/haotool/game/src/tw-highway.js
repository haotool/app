import { tollMesh } from './tollMesh.js';
import * as T from 'three';
import { opposingTraffic } from './tw-traffic.js';
export const divided = (w, i) => w.id === 'freeway' || i < 1628 || i >= 3744;

// Information gantries on the closed course. Never use as public road directions.
export const signs = {
  freeway: [
    [13, 1, '桃園', 'Taoyuan', '新竹', 'Hsinchu', 41, '林口', 'Linkou'],
    [172, 1, '中壢', 'Zhongli', '桃園', 'Taoyuan', 49, '桃園', 'Taoyuan'],
    [425, 1, '中壢', 'Zhongli', '新竹', 'Hsinchu', 62, '中壢', 'Zhongli'],
    [704, 1, '新竹', 'Hsinchu', '湖口', 'Hukou', 83, '湖口', 'Hukou'],
    [929, 1, '苗栗', 'Miaoli', '新竹', 'Hsinchu', 99, '新竹系統', 'Hsinchu'],
    [1090, 3, '關西', 'Guanxi', '龍潭', 'Longtan', 79, '關西', 'Guanxi'],
    [1300, 3, '臺北', 'Taipei', '大溪', 'Daxi', 62, '大溪', 'Daxi'],
    [1570, 3, '中和', 'Zhonghe', '鶯歌', 'Yingge', 50, '三鶯', 'Sanying'],
    [1803, 3, '新店', 'Xindian', '中和', 'Zhonghe', 35, '中和', 'Zhonghe'],
    [2058, 3, '新店', 'Xindian', '南港', 'Nangang', 26, '新店', 'Xindian'],
    [2257, 3, '南港', 'Nangang', '汐止', 'Xizhi', 14, '南港', 'Nangang'],
    [2367, 1, '內湖', 'Neihu', '臺北', 'Taipei', 17, '內湖', 'Neihu'],
  ],
  taiwan: [
    [13, 1, '桃園', 'Taoyuan', '新竹', 'Hsinchu', 41, '林口', 'Linkou'],
    [176, 1, '新竹', 'Hsinchu', '苗栗', 'Miaoli', 62, '中壢', 'Zhongli'],
    [486, 1, '三義', 'Sanyi', '臺中', 'Taichung', 132, '苗栗', 'Miaoli'],
    [703, 1, '彰化', 'Changhua', '嘉義', 'Chiayi', 178, '臺中', 'Taichung'],
    [1085, 1, '臺南', 'Tainan', '高雄', 'Kaohsiung', 264, '嘉義', 'Chiayi'],
    [1436, 1, '岡山', 'Gangshan', '高雄', 'Kaohsiung', 349, '岡山', 'Gangshan'],
    [1646, '17', '東港', 'Donggang', '林邊', 'Linbian'],
    [1810, '1', '枋山', 'Fangshan', '楓港', 'Fenggang'],
    [1965, '9', '大武', 'Dawu', '臺東', 'Taitung'],
    [2244, '11', '成功', 'Chenggong', '花蓮', 'Hualien'],
    [2542, '11', '長濱', 'Changbin', '豐濱', 'Fengbin'],
    [2828, '11', '壽豐', 'Shoufeng', '花蓮', 'Hualien'],
    [3016, '9', '南澳', 'Nanao', '蘇澳', 'Suao'],
    [3397, '2', '頭城', 'Toucheng', '貢寮', 'Gongliao'],
    [3668, '2', '瑞芳', 'Ruifang', '基隆', 'Keelung'],
    [3788, 1, '臺北', 'Taipei', '桃園', 'Taoyuan', 17, '內湖', 'Neihu'],
  ],
};

function drawPanel(c, [, route, zh, en, zh2, en2, exit, place, latin]) {
  const green = c.createLinearGradient(0, 0, 0, 233);
  green.addColorStop(0, '#09755d');
  green.addColorStop(1, '#005944');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const type = (v, x, y, size, max = 260) => {
    c.font = 'bold ' + size + 'px "Noto Sans CJK TC","PingFang TC",Arial,sans-serif';
    c.fillText(String(v), x, y, max);
  };
  const arrow = (x, y, exit = false) => {
    c.save();
    c.translate(x, y);
    if (exit) c.rotate(Math.PI / 4);
    c.beginPath();
    c.moveTo(0, -26);
    c.lineTo(29, 0);
    c.lineTo(20, 9);
    c.lineTo(7, -3);
    c.lineTo(7, 27);
    c.lineTo(-7, 27);
    c.lineTo(-7, -3);
    c.lineTo(-20, 9);
    c.lineTo(-29, 0);
    c.closePath();
    c.fill();
    c.restore();
  };
  const panel = (x, w) => {
    c.fillStyle = green;
    c.fillRect(x, 0, w, 232);
    c.strokeStyle = c.fillStyle = '#fffdf3';
    c.lineWidth = 4;
    c.strokeRect(x + 5, 5, w - 10, 222);
  };
  panel(0, 300);
  panel(300, 300);
  panel(600, 424);
  if (typeof route === 'number') {
    // Outline the five lobes first so the overlaps are not visible.
    for (const [r, col] of [
      [26, '#323738'],
      [24, '#fffdf4'],
    ]) {
      c.fillStyle = col;
      for (let j = 0; j < 5; j++) {
        const a = -Math.PI / 2 + (2 * j * Math.PI) / 5;
        c.beginPath();
        c.arc(150 + 20 * Math.cos(a), 116 + 20 * Math.sin(a), r, 0, 7);
        c.fill();
      }
      c.beginPath();
      c.arc(150, 116, r, 0, 7);
      c.fill();
    }
    c.fillStyle = '#151d23';
    type(route, 150, 119, 58);
    c.fillStyle = '#fff';
    type(route === 1 ? '南' : '北', 150, 40, 54);
    type(route === 1 ? 'SOUTH' : 'NORTH', 150, 190, 41);
    const diff = place === zh;
    type((diff ? zh2 : zh).split('').join(' '), 450, 61, 84);
    type(diff ? en2 : en, 450, 135, 46);
    arrow(450, 191);
    type(place.split('').join(' '), 812, 64, 83, 356);
    type(latin, 812, 136, 48, 350);
    arrow(812, 191, true);
    c.fillStyle = '#eeba32';
    c.fillRect(600, 232, 424, 56);
    c.fillStyle = '#161e26';
    type(exit + '   出 口', 812, 261, 46, 390);
  } else {
    c.fillStyle = '#06458e';
    c.beginPath();
    c.moveTo(66, 55);
    c.quadraticCurveTo(150, 17, 234, 55);
    c.quadraticCurveTo(223, 165, 150, 201);
    c.quadraticCurveTo(77, 165, 66, 55);
    c.fill();
    c.stroke();
    c.fillStyle = '#fff';
    type(route, 150, 113, 94);
    for (const [x, a, b] of [
      [450, zh, en],
      [812, zh2, en2],
    ]) {
      type(a.split('').join(' '), x, 62, 80);
      type(b, x, 135, 45);
      arrow(x, 191);
    }
  }
}
// Paginated atlases keep both texture dimensions below 2048 px.
function gantries(w, kit, updates, posts, beam) {
  const { Batch, paintTexture, box } = kit,
    rows = signs[w.id];
  for (let page = 0; page < rows.length; page += 7) {
    const pageRows = rows.slice(page, page + 7),
      height = pageRows.length * 292;
    const plate = new Batch(true);
    const map = paintTexture(1024, height, (c) => {
      pageRows.forEach((row, j) => {
        c.save();
        c.translate(0, 292 * j + 2);
        drawPanel(c, row);
        c.restore();
      });
    });
    if (map) map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
    pageRows.forEach((row, j) => {
      const [i] = row,
        metal = 0x8d9b9d,
        dark = 0x435157;
      const part = (x, y, a, h, d, c) => box(w, posts, i, x, y, a, h, d, c);
      for (const side of [-1, 1]) {
        const x = side < 0 ? -7.74 : 8.17;
        part(x, -0.25, 0.56, 1.75, 0.67, 0xa3a29b);
        part(x, 1.5, 0.31, 6.89, 0.31, metal);
        for (let k = 0; k < 3; k++) part(x, 0.29 + k * 0.36, 0.58, 0.16, 0.69, 0xcb922e);
      }
      for (const h of [5.6, 7.7]) {
        part(0.2, h, 16.21, 0.18, 0.35, metal);
        part(0.2, h - 0.05, 16.18, 0.05, 0.31, dark);
      }
      for (let j = 0; j < 12; j++) {
        const x = -7.7 + j * 1.32;
        beam(w.at(i, x, 5.7), w.at(i, x + 1.32, 7.78), 0.087, dark);
        beam(w.at(i, x, 7.78), w.at(i, x + 1.32, 5.7), 0.077, metal);
      }
      part(0, 5.35, 15.98, 0.069, 1.25, 0x596568);
      part(0, 5.39, 15.98, 0.067, 0.72, 0xa8aeac);
      for (let k = -7; k <= 7; k++) part(k, 5.21, 0.06, 0.15, 0.88, metal);
      for (const [a, b, left, right] of [
        [-6.53, -2.63, 0, 300],
        [-2.46, 1.44, 300, 600],
        [1.61, 7.12, 600, 1024],
      ]) {
        const h = 5.52,
          H = h + 3.022,
          u = (left + 0.5) / 1024,
          U = (right - 0.5) / 1024,
          v = 1 - (292 * j + 233.5) / height,
          V = 1 - (292 * j + 2.5) / height;
        const mount = (x, y, tx, ty) => plate.put(w.at(i - 0.179, x, y), 0xffffff, tx, ty);
        part((a + b) / 2, h, b - a, H - h, 0.65, 0x505e60);
        plate.faces(mount(a, h, u, v), mount(b, h, U, v), mount(b, H, U, V), mount(a, H, u, V));
        if (row[6] && left === 600) {
          const V = 1 - (292 * j + 234.5) / height,
            v = 1 - (292 * j + 289.5) / height;
          part((a + b) / 2, H, b - a, 0.72, 0.59, 0x57686a);
          plate.faces(
            mount(a, H, u, v),
            mount(b, H, U, v),
            mount(b, H + 0.72, U, V),
            mount(a, H + 0.72, u, V),
          );
        }
      }
    });
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, map, toneMapped: false });
    plate.add(w.group, '交流道預告 · ' + pageRows[0][2], mat);
    updates.push(({ night = 0 }) => mat.color.setScalar(0.97 - night * 0.34));
  }
}

// Butt joints, soot at the foot and rain streaks share a repeating strip.
function cement(kit) {
  return kit.paintTexture(512, 96, (c) => {
    const r = kit.randomSequence(917),
      im = c.createImageData(512, 96);
    const streak = Array.from({ length: 512 }, () => r() ** 6 * 28);
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 512; x++) {
        const k = (y * 512 + x) * 4;
        const dark = streak[x] * (1 - y / 96) + (x % 256 < 2 ? 45 : 0);
        const v = 223 - 59 * (y / 96) ** 2 - 26 * Math.exp(-((y - 86) ** 2) / 33) - dark + r() * 29;
        im.data[k] = v;
        im.data[k + 1] = v;
        im.data[k + 2] = v * 0.988;
        im.data[k + 3] = 255;
      }
    c.putImageData(im, 0, 0);
    for (let i = 0; i < 17; i++) {
      c.fillStyle = 'rgba(41,37,33,.09)';
      c.fillRect(r() * 510, 0, r() * 16, r() * 82);
    }
  });
}
export function roadEquipment(w, kit, updates) {
  const { Batch, strip, box } = kit,
    n = w.points.length,
    F = w.id === 'freeway';
  const concrete = new Batch(true),
    lights = new Batch(),
    arrows = new Batch(),
    posts = new Batch(),
    edges = new Batch(),
    masts = new Batch(),
    shades = new Batch();
  const steel = 0x859497,
    dark = 0x414e54;
  const part = (...args) => box(w, posts, ...args);
  // Crossed steel struts along arbitrary vectors. One quad on each axis.
  const beam = (a, b, width, tint, batch = posts) => {
    const v = b.clone().sub(a).normalize(),
      u = new T.Vector3(0, 1, 0);
    if (Math.abs(v.y) > 0.9) u.set(0, 0, 1);
    const axis = v.clone().cross(u).normalize();
    for (const d of [axis, v.cross(axis)]) {
      d.multiplyScalar(width * 0.5);
      batch.quad(a.clone().sub(d), a.clone().add(d), b.clone().add(d), b.clone().sub(d), tint);
    }
  };
  const ranges = F
    ? [[0, n]]
    : [
        [0, 1628],
        [3744, n],
      ];
  const rail = (lo, hi, x, s) => {
    for (const [a, b, h, H, c] of [
      [0, 0.03, -0.09, 0.105, 0x786f65],
      [0.03, 0.19, 0.105, 0.36, 0xa4a09a],
      [0.19, 0.24, 0.36, 0.89, 0xc6c3bf],
      [0.24, 0.49, 0.89, 0.89, 0xeee8df],
      [0.49, 0.56, 0.89, 0.27, 0xc7c4be],
      [0.56, 0.69, 0.27, -0.1, 0x857f7b],
    ]) {
      let p, q;
      for (let i = lo; i <= hi; i += 2) {
        const a0 = concrete.put(w.at(i, x + s * a, h), c, i / 4, Math.max(0, h / 0.89));
        const a1 = concrete.put(
          w.at(i, x + s * b, H),
          c,
          i / 4,
          Math.min(1, Math.max(0, H / 0.89)),
        );
        if (i > lo) concrete.faces(p, q, a1, a0);
        p = a0;
        q = a1;
      }
    }
  };
  for (const [lo, hi] of ranges) {
    rail(lo, hi, 7.35, 1);
    rail(lo, hi, -7.35, -1);
    rail(lo, hi, -22.35, -1);
    strip(w, edges, -22.41, -21.48, -0.007, -0.006, 0x575656, 1, lo, hi);
    strip(w, edges, -8.51, -7.95, -0.007, -0.006, 0x555452, 1, lo, hi);
    for (let i = lo; i < hi; i += 4) {
      for (const x of [-2, 2, -6.19, 6.19]) {
        const a = w.at(i + 2.8, x - 0.065, 0.018),
          b = w.at(i + 2.8, x + 0.065, 0.018);
        lights.quad(
          a,
          b,
          w.at(i + 2.86, x + 0.065, 0.041),
          w.at(i + 2.86, x - 0.065, 0.041),
          x < -6 ? 0xffc048 : 0xe2dbbf,
        );
      }
      if (i % 8 === 0) {
        for (const s of [-1, 1]) {
          const a = 6.9 * s,
            b = 7.25 * s;
          edges.quad(
            w.at(i, a, 0.003),
            w.at(i, b, 0.003),
            w.at(i + 0.27, b, 0.003),
            w.at(i + 0.27, a, 0.003),
            0x282e31,
          );
          edges.quad(
            w.at(i, 6.53 * s, 0.004),
            w.at(i, 7.36 * s, 0.004),
            w.at(i + 0.024, 7.36 * s, 0.004),
            w.at(i + 0.024, 6.53 * s, 0.004),
            0x46484a,
          );
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    strip(w, edges, side * 6.499, side * 6.89, -0.002, -0.005, 0x535457);
    strip(w, edges, side * 6.89, side * 7.52, -0.005, -0.006, 0x646460);
    if (!F) {
      strip(w, edges, side * 7.37, side * 7.37, 0.43, 0.78, steel, 1, 1628, 3744, 2);
      strip(w, edges, side * 7.37, side * 7.55, 0.78, 0.86, 0xd0d8dc, 1, 1628, 3744, 2);
      strip(w, edges, side * 7.37, side * 7.48, 0.56, 0.61, 0x515e67, 1, 1628, 3744, 2);
      for (let i = 1628; i < 3744; i += 3)
        box(w, edges, i, side * 7.56, -0.06, 0.17, 0.93, 0.2, steel, true);
    }
    for (let i = 0; i < n; i += 8) {
      const high = divided(w, i),
        x = side * 7.58,
        h = high ? 0.9 : 0.82,
        u = x - side * 0.075;
      if (!high) part(i, x, 0.75, 0.12, 0.4, 0.12, dark);
      else box(w, edges, i, x, h, 0.21, 0.2, 0.11, dark);
      lights.quad(
        w.at(i - 0.04, u - 0.07, h + 0.025),
        w.at(i - 0.04, u + 0.07, h + 0.025),
        w.at(i - 0.04, u + 0.07, h + 0.16),
        w.at(i - 0.04, u - 0.07, h + 0.16),
        side > 0 ? 0xff8e32 : 0xffd257,
      );
    }
  }
  w.flyovers = F
    ? [
        [83, 0.39, 12],
        [212, -0.45, 14],
        [412, 0.26, 9],
        [584, -0.65, 12],
        [694, -0.5, 13],
        [815, 0.7, 10],
        [947, 0.26, 12],
        [996, -0.73, 9],
        [1150, 0.35, 12],
        [1281, -0.26, 12],
        [1585, 0.53, 9],
        [1741, 0.41, 12],
        [1881, -0.61, 14],
        [2037, 0.58, 11],
        [2123, -0.55, 14],
        [2344, 0.28, 11],
      ]
    : [
        [120, 0.51, 13],
        [241, -0.43, 11],
        [423, 0.72, 8],
        [682, 0.54, 10],
        [854, -0.66, 13],
        [1142, -0.78, 11],
        [1384, 0.28, 10],
        [1498, 0.59, 12],
        [1602, -0.48, 11],
        [3770, -0.6, 10],
      ];
  w.masts = new Set();
  for (let i = 0; i < n; i += 16) {
    if (
      !divided(w, i) ||
      signs[w.id].some((r) => Math.abs(i - r[0]) < 3) ||
      w.flyovers.some(([j]) => Math.abs(i - j - 2) < 6)
    )
      continue;
    w.masts.add(i);
    box(w, masts, i, -7.71, 0.88, 0.31, 0.57, 0.33, dark);
    const p = (d, h) => w.at(i, -7.71 + d, h);
    beam(p(0, 1.37), p(0, 8.14), 0.155, steel, masts);
    for (const s of [-1, 1]) {
      let a = p(0, 8.13);
      for (const [x, h] of [
        [0.26, 8.95],
        [0.84, 9.43],
        [1.72, 9.78],
        [3.12, 10.02],
      ]) {
        const b = p(x * s, h);
        beam(a, b, 0.098, steel, masts);
        a = b;
      }
      box(w, masts, i, -7.71 + 3.5 * s, 9.92, 1.03, 0.17, 0.42, dark);
      box(w, lights, i, -7.71 + 3.5 * s, 9.88, 0.95, 0.072, 0.35, 0xffeacc);
    }
  }
  for (const [lo, hi] of F
    ? [
        [52, 126],
        [285, 396],
        [526, 720],
        [868, 920],
        [1080, 1234],
        [1380, 1504],
        [1690, 1800],
        [1870, 1982],
        [2164, 2282],
      ]
    : [
        [110, 261],
        [475, 672],
        [970, 1190],
        [1470, 1520],
        [3760, 3801],
      ]) {
    strip(w, shades, -7.68, -7.68, 0.89, 1.09, 0x355448, 1, lo, hi, 2);
    for (let i = lo; i < hi; i += 0.5) {
      const p = (a, y) => w.at(i + a * 0.055, -7.7 + a * 0.064, y);
      shades.quad(p(-1, 1), p(1, 1), p(1, 1.58), p(-1, 1.58), 0x356650);
    }
  }
  gantries(w, kit, updates, posts, beam);
  if (F) tollMesh(w, kit, posts, beam, lights);
  for (let i = 0; i < n; i += 6) {
    const a = w.right[w.wrap(i - 8)],
      b = w.right[w.wrap(i + 8)];
    const turn = a.x * b.z - a.z * b.x;
    if (Math.abs(turn) < 0.193) continue;
    const side = Math.sign(turn),
      x = -side * (side > 0 && divided(w, i) ? 7.78 : 8.24);
    part(i, x, 0.14, 0.12, 1.78, 0.15, steel);
    part(i, x, 1.27, 1.07, 1.14, 0.08, 0xf5bc0f);
    const q = (dx, y) => w.at(i - 0.06, x + dx * side, y);
    for (const s of [-1, 1])
      arrows.quad(
        q(-0.02, 1.84),
        q(0.47, 1.84),
        q(0.0, 1.84 + 0.54 * s),
        q(-0.49, 1.84 + 0.54 * s),
        0x161a1b,
      );
  }
  concrete.add(
    w.group,
    '混凝土護欄',
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map: cement(kit) }),
  );
  posts.add(w.group, '交流道桁架與路標');
  edges.add(w.group, '路肩排水與鋼護欄');
  shades.add(w.group, '防眩板');
  masts.add(w.group, '雙臂路燈');
  arrows.add(w.group, '彎道導向標');
  const bulbs = lights.add(
    w.group,
    '路燈與反光標',
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  updates.push(({ night = 0 }) => bulbs.material.color.setScalar(0.77 + night * 1.3));
  crossings(w, kit);
  opposingTraffic(w, kit, updates);
}

// Crossings have closed soffits. Heights are relative to the road, even at
// an inclined segment, so the truck envelope is clear on either carriageway.
function crossings(w, { Batch, box, strip, paintTexture }) {
  const F = w.id === 'freeway';
  const deck = new Batch(),
    wall = new Batch(true),
    frame = new Batch();
  const grey = 0xb7b5ae,
    umber = 0x747573,
    rail = 0x727f83,
    lip = 0xbcbdb8;
  for (const [i, angle, span] of w.flyovers) {
    const at = (x, y, z) => w.at(i + (angle * x + z) * 0.4, x, y);
    const cross = (x, X, y, Y, z, Z, clr) =>
      deck.quad(at(x, y, z), at(X, y, z), at(X, Y, Z), at(x, Y, Z), clr);
    const a = -65,
      b = 53;
    cross(a, b, 7.46, 7.46, 0, span, 0x615d52);
    cross(a, b, 7.76, 7.76, 0, span, rail);
    for (let s = 1.1; s < span - 1; s += 1.79) {
      cross(a, b, 7.46, 6.27, s, s + 0.16, 0x686a65);
      cross(a, b, 6.27, 6.27, s + 0.16, s + 0.92, 0x595b58);
      cross(a, b, 6.27, 7.46, s + 0.92, s + 1.08, 0x747774);
    }
    for (const z of [0, span]) {
      cross(a, b, 7.46, 8.28, z, z, grey);
      cross(a, b, 7.4, 7.47, z, z, umber);
      cross(a, b, 8.28, 8.35, z, z, 0xd1cdc6);
      for (const h of [8.48, 8.76]) cross(a, b, h, h + 0.079, z, z, rail);
      for (let x = a; x < b; x += 2.4) cross(x, x + 0.12, 8.3, 8.76, z, z, rail);
    }
    // Cap beams and flared columns. All piers are outside the median.
    for (const x of [-51, -25, 12, 39]) {
      const c = i + (angle * x + span * 0.5) * 0.4;
      box(w, deck, c, x, -5, 1.68, 10.14, span * 0.59, grey);
      box(w, deck, c, x, 4.8, 1.95, 0.5, span * 0.73, 0x989791);
      box(w, deck, c, x, 5.21, 2.25, 1.09, span - 0.62, grey);
      box(w, deck, c, x, 6.21, 2.31, 0.14, span - 0.54, umber);
    }
  }
  // Parallel elevated express lanes taper away outside the two playable loops.
  const elevated = F
    ? [
        [2378, 2508, 1],
        [334, 463, -1],
        [499, 669, 1],
        [1794, 1878, -1],
        [1952, 2095, 1],
        [2260, 2350, 1],
      ]
    : [
        [3790, 3880, 1],
        [154, 228, -1],
        [624, 747, 1],
        [1020, 1138, -1],
        [1496, 1616, 1],
      ];
  w.elevated = elevated;
  for (const [lo, hi, s] of elevated) {
    const location = (i, x, y) => {
      const edge = Math.min(i - lo, hi - i),
        away = Math.max(0, 22 - edge) ** 2 * 0.054;
      return w.at(i, s * ((s > 0 ? 14.3 : 29.5) + away + x), y + Math.cos((i - lo) * 0.033) * 1.1);
    };
    const band = (x, X, y, Y, c) => {
      for (let i = lo; i < hi; i += 2) {
        deck.quad(
          location(i, x, y),
          location(i, X, Y),
          location(i + 2, X, Y),
          location(i + 2, x, y),
          c,
        );
      }
    };
    band(-5.5, 5.5, 13.6, 13.6, 0x47494b);
    band(-5.5, 5.5, 13.2, 13.2, 0x777770);
    band(-2.95, 2.95, 11.35, 11.35, 0x555552);
    for (const sign of [-1, 1]) {
      const x = sign * 5.5;
      band(x, x, 13.18, 14.48, lip);
      band(x, x, 14.48, 14.59, 0xe6e2d8);
      band(x, x, 13.13, 13.35, 0x878580);
      band(sign * 3.82, sign * 2.95, 13.2, 11.35, 0x858681);
      band(x, x, 14.71, 14.81, rail);
    }
    for (let i = lo; i <= hi; i += 10) {
      const edge = Math.min(i - lo, hi - i),
        away = Math.max(0, 22 - edge) ** 2 * 0.054;
      const x = s * ((s > 0 ? 14.3 : 29.5) + away),
        h = 11.5 + Math.cos((i - lo) * 0.033) * 1.1;
      if (!w.flyovers.some(([j]) => Math.abs(j - w.wrap(i)) < 6)) {
        box(w, deck, i, x, -7, 2.2, h + 6, 2, grey);
        box(w, deck, i, x, h - 1.4, 4.8, 1.23, 2.28, grey);
        box(w, deck, i, x, h - 0.26, 5.2, 0.24, 2.53, umber);
      }
      if (i % 20 === lo % 20) {
        box(w, deck, i, x + s * 5.16, h + 2, 0.12, 7.79, 0.12, rail);
        box(w, deck, i, x + s * 4.23, h + 9.67, 2.03, 0.12, 0.27, rail);
      }
    }
  }
  const spans = F
    ? [
        [24, 68],
        [150, 209],
        [365, 474],
        [497, 560],
        [692, 736],
        [934, 969],
        [1044, 1120],
        [1798, 1854],
        [1938, 2046],
        [2138, 2200],
        [2278, 2356],
      ]
    : [
        [12, 44],
        [76, 141],
        [243, 320],
        [580, 722],
        [900, 1040],
        [1130, 1166],
        [1432, 1560],
        [3768, 3810],
      ];
  const sound = paintTexture(256, 256, (c) => {
    c.fillStyle = '#aac3c4';
    c.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 4; j++) {
      const grad = c.createLinearGradient(0, j * 64, 0, j * 64 + 64);
      const blue = j === 2 || j === 0;
      grad.addColorStop(0, blue ? '#719aa8' : '#b8c6c5');
      grad.addColorStop(1, blue ? '#4b7286' : '#d3d8d4');
      c.fillStyle = grad;
      c.fillRect(0, j * 64, 256, 62);
      c.fillStyle = 'rgba(30,59,63,.35)';
      for (let k = 0; k < 9; k++) c.fillRect(0, j * 64 + 4 + k * 7, 256, 1);
      c.fillStyle = '#42616b';
      c.fillRect(0, j * 64 + 60, 256, 4);
    }
  });
  w.noiseWalls = spans;
  for (const [lo, hi] of spans) {
    for (const x of hi % 3 ? [8.35] : [8.35, -23.55]) {
      for (let i = lo; i < hi; i += 2) {
        const next = Math.min(i + 2, hi);
        wall.quad(w.at(i, x, 0), w.at(next, x, 0), w.at(next, x, 4.33), w.at(i, x, 4.33), 0xffffff);
        box(w, frame, i, x, 0.2, 0.23, 4.25, 0.14, rail);
      }
      for (const y of [1.08, 2.16, 3.24, 4.3]) {
        strip(w, frame, x - 0.08, x - 0.08, y, y + 0.106, 0xbfc6c6, 1, lo, hi);
      }
    }
  }
  deck.add(w.group, '高架路廊與跨越橋');
  frame.add(w.group, '隔音牆鋼框');
  wall.add(w.group, '吸音隔音牆', new T.MeshLambertMaterial({ map: sound, side: T.DoubleSide }));
}
