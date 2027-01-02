/* global atob */
import { eastCoast } from './east.js';
import * as T from 'three';
import { roadEquipment, signs, divided } from './tw-highway.js';
import { taiwanData } from './taiwan-data.js';

const V = T.Vector3,
  color = (x) => new T.Color(x);
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const mix = (a, b, t) => a + (b - a) * t;

export function taiwanTrack(id) {
  const { controls, length } = taiwanData[id];
  const spline = new T.CatmullRomCurve3(
    controls.map((p) => new V(...p).multiplyScalar(0.01)),
    true,
    'centripetal',
  );
  const n = length / 2.5;
  spline.arcLengthDivisions = n * 4;
  const scale = length / spline.getLength();
  const points = Array.from({ length: n }, (_, i) =>
    spline.getPointAt(i / n).multiplyScalar(scale),
  );
  return { id, points, width: 13, barrier: 7.35, length };
}

// Signed square-root encoding preserves coastal detail in one byte per sample.
// Broad landforms and water use Mapzen elevations. Road cuts, vertical relief,
// canopies and all structures are authored visual approximations for gameplay.
function relief(w, kit, updates) {
  const { Batch, randomSequence, noise, treeCards, forestAtlas } = kit;
  const {
    grid: [step, nx, nz, ox, oz],
    relief: data,
  } = taiwanData[w.id];
  const map = atob(data),
    F = w.id === 'freeway',
    rnd = randomSequence(371);
  const dist = new Float32Array(map.length).fill(1e8),
    nearest = new Uint16Array(map.length);
  const land = new Batch(true),
    plants = new Batch(true);
  const base = new Float32Array(map.length);
  // Stamp a conservative road exclusion corridor into the elevation grid.
  for (let i = 0; i < w.points.length; i += 2) {
    const p = w.points[i],
      u = p.x / step - ox,
      v = p.z / step - oz;
    for (let b = Math.floor(v) - 6; b <= v + 7; b++)
      for (let a = Math.floor(u) - 6; a <= u + 7; a++) {
        const k = b * nx + a,
          d = (u - a) ** 2 + (v - b) ** 2;
        if (d < dist[k]) {
          dist[k] = d;
          nearest[k] = i;
        }
      }
  }
  const green = color(0x546836),
    grey = color(0x67725c),
    amber = color(0x889448);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i,
        x = (i + ox) * step,
        z = (j + oz) * step;
      const e = map.charCodeAt(k) - 60,
        h = (e * Math.abs(e)) / 9;
      const d = Math.sqrt(dist[k]) * step,
        near = w.points[nearest[k]];
      const a = noise(x * 0.036, z * 0.036),
        b = noise(x * 0.009, z * 0.009);
      const peak = Math.pow(Math.max(h, 0), 0.78) * (F ? 0.41 : 0.35) * (0.9 + a * 0.25);
      const offshore =
        !F &&
        nearest[k] > 1628 &&
        nearest[k] < 3745 &&
        d < 122 &&
        (x - near.x) * w.right[nearest[k]].x + (z - near.z) * w.right[nearest[k]].z > 40;
      const height = h <= 1 || offshore ? -28 + h * 0.008 : peak + (b - 0.5) * 6 - 1;
      const weight = smooth((d - 32) / (h <= 1 || offshore ? 28 : 58));
      const y = (base[k] = mix(near.y - 1.62, height, weight));
      const c = green
        .clone()
        .lerp(amber, clamp(0.5 + b * 0.7 - h * 0.001))
        .lerp(grey, clamp((peak - 83) / 90))
        .multiplyScalar(0.5 + a * 0.53 + rnd() * 0.18);
      land.put(new V(x, y, z), c, x / 57, z / 57);
      if (i && j && Math.max(y, base[k - 1], base[k - nx], base[k - nx - 1]) > -17)
        land.faces(k - nx - 1, k - 1, k, k - nx);
      if (y > 13 && d > 54 && h > 60 && b > 0.39 && rnd() > 0.39) {
        const ht = 10 + 14 * rnd();
        treeCards(
          plants,
          new V(x, y - 4, z),
          rnd() > 0.26 ? 0 : 2,
          ht,
          ht * (0.64 + 0.41 * rnd()),
          rnd() * 6,
          0.77 + 0.49 * rnd(),
          false,
        );
      }
    }
  const grain = kit.paintTexture(256, 256, (ctx) => {
    const img = ctx.createImageData(256, 256);
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const k = (j * 256 + i) * 4;
        const v = 183 + 68 * rnd() + 16 * Math.sin(0.09817 * j + Math.sin(0.24543 * i));
        img.data[k] = v;
        img.data[k + 1] = v;
        img.data[k + 2] = v;
        img.data[k + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
  });
  land.add(
    w.group,
    '臺灣地形 · Mapzen DEM',
    new T.MeshLambertMaterial({
      map: grain,
      vertexColors: true,
      flatShading: false,
      side: T.DoubleSide,
    }),
  );
  function sample(p) {
    const u = p.x / step - ox,
      v = p.z / step - oz,
      i = Math.floor(u),
      j = Math.floor(v);
    if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return -100;
    const k = j * nx + i;
    return mix(mix(base[k], base[k + 1], u - i), mix(base[k + nx], base[k + nx + 1], u - i), v - j);
  }
  const atlas = forestAtlas();
  const trees = new T.MeshBasicMaterial({
    map: atlas,
    alphaTest: 0.45,
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const cliffs = new Batch(),
    brush = new Batch(true),
    occluders = [];
  for (let i = 0; i < w.points.length; i++) {
    const coast = !F && i > 1620 && i < 3745;
    const city = F
      ? i < 229 || i > 1950 || (i > 400 && i < 692)
      : i < 160 || i > 3745 || (i > 1520 && i < 1647) || (i > 630 && i < 745);
    for (const s of [-1, 1]) {
      const open = coast && s > 0;
      const verge = s < 0 && divided(w, i) ? 14.5 : 0;
      if (!open && i % 2 === 0) {
        const ht = 0.78 + 2.28 * rnd();
        treeCards(
          brush,
          w.at(i + rnd(), s * (verge + 10.5 + 5 * rnd()), -0.82),
          6 + (i % 2),
          ht,
          ht * 1.69,
          rnd() * 6,
          0.74 + 0.34 * rnd(),
        );
      }
      if (i % 3 === 0 && rnd() < (open ? 0.046 : city ? 0.2 : 0.75)) {
        const ht = (6.5 + rnd() * 9) * (s < 0 && i < 72 ? 0.51 : 1);
        const x = s * (verge + 15.6 + 6 * rnd()),
          kind = rnd() > 0.73 ? 5 : Math.floor(rnd() * 2);
        treeCards(
          plants,
          w.at(i + rnd(), x, -2.14),
          kind,
          ht,
          ht * 0.91,
          rnd() * 6,
          0.81 + 0.34 * rnd(),
        );
        occluders.push({ i, x, h: ht, kind });
      }
    }
  }
  for (const [lo, hi] of F
    ? [
        [290, 370],
        [818, 906],
        [1234, 1394],
        [1444, 1570],
        [2174, 2264],
      ]
    : [
        [446, 565],
        [1897, 2088],
        [2134, 2200],
        [2483, 2570],
        [2746, 2864],
        [3027, 3280],
        [3291, 3351],
        [3537, 3690],
      ]) {
    let last;
    const cut = divided(w, lo) ? 14.6 : 0;
    for (let i = lo; i <= hi; i += 2) {
      const h = (11 + 26 * noise(i * 0.043, 5)) * smooth((i - lo) / 13) * smooth((hi - i) / 13),
        row = [];
      for (let j = 0; j < 6; j++) {
        const f = j / 5;
        row.push(
          w.at(i, -13 - cut - 13 * f - 3 * noise(i * 0.39, f), -1.8 + h * (f + rnd() * 0.11)),
        );
      }
      row.push(w.at(i, -34 - cut, -1));
      if (last)
        for (let j = 0; j < 6; j++) {
          const c = color(j === 5 ? 0x495e36 : j > 3 ? 0x72795a : 0x77756c).multiplyScalar(
            0.56 + 0.63 * rnd(),
          );
          cliffs.quad(last[j], last[j + 1], row[j + 1], row[j], c);
        }
      if (h > 4) {
        const p = row[5].clone();
        p.y -= 1.3;
        treeCards(plants, p, Math.floor(2 * rnd()), 6 + 7 * rnd(), 11, rnd() * 6, 0.98);
      }
      last = row;
    }
  }
  cliffs.add(w.group, '沿岸山壁與隘口');
  if (atlas) {
    kit.bakeTreeShade(
      w,
      atlas,
      occluders,
      updates,
      signs[w.id].map((row) => row[0]),
    );
    plants.add(w.group, '季風林', trees);
    brush.add(w.group, '路肩灌木', trees);
    updates.push(({ night = 0 }) =>
      trees.color.setRGB(1 - 0.72 * night, 1 - 0.68 * night, 1 - 0.55 * night),
    );
  }
  return sample;
}

function town(w, kit, updates, height) {
  const { Batch, paintTexture, randomSequence, box } = kit;
  const F = w.id === 'freeway',
    rnd = randomSequence(286);
  const facades = new Batch(true),
    solid = new Batch(),
    markers = new Batch();
  const district = F
    ? [
        [0, 203],
        [382, 665],
        [1031, 1112],
        [1902, 2108],
        [2257, 2399],
      ]
    : [
        [0, 116],
        [149, 231],
        [310, 352],
        [665, 739],
        [1082, 1115],
        [1352, 1430],
        [1519, 1642],
        [2250, 2294],
        [2953, 3023],
        [3406, 3474],
        [3744, 3837],
      ];
  // Four facade strips on one atlas. Each bay is a different mixture of
  // tinted glass, balcony parapets, tile cladding, grilles and window A/C.
  const litWindows = [],
    pick = randomSequence(881);
  const skyline = paintTexture(1024, 512, (ctx) => {
    for (let style = 0; style < 4; style++) {
      const x0 = style * 256;
      const tile = ['#d8d5cc', '#e7cab8', '#c5d6d6', '#e4e1d6'][style];
      ctx.fillStyle = tile;
      ctx.fillRect(x0, 0, 256, 512);
      for (let j = 0; j < 16; j++) {
        const y = j * 32;
        ctx.fillStyle = ['#929794', '#ad8674', '#576167', '#bbbeb6'][style];
        ctx.fillRect(x0, y, 256, style === 2 ? 2 : 4);
        for (let k = 0; k < 8; k++) {
          const lit = pick() > 0.845,
            shutter = pick() > 0.77;
          const x = x0 + k * 32,
            dx = [5, 4, 1, 7][style],
            dy = [6, 5, 2, 5][style],
            h = [20, 22, 29, 18][style],
            w = 32 - 2 * dx;
          if (lit) litWindows.push([x + dx, y + dy, w - 1, h - 2]);
          const glass = ctx.createLinearGradient(0, y + dy, 0, y + dy + h);
          glass.addColorStop(
            0,
            lit ? '#f5e9d4' : shutter ? '#9fa8ab' : style === 2 ? '#7dabb8' : '#526079',
          );
          glass.addColorStop(
            1,
            lit ? '#a8aba2' : shutter ? '#7b8181' : style === 2 ? '#516672' : '#283745',
          );
          ctx.fillStyle = glass;
          ctx.fillRect(x + dx, y + dy, w, h);
          ctx.fillStyle = '#b9c0bf';
          ctx.fillRect(x + 15, y + dy, 1, h);
          if (style !== 2 && pick() > 0.69) {
            ctx.fillStyle = '#5a5955';
            ctx.fillRect(x + 15, y + h + dy, 12, 6);
            ctx.fillStyle = '#ecebe6';
            ctx.fillRect(x + 15, y + h + dy - 1, 11, 5);
            ctx.fillStyle = '#918e88';
            ctx.fillRect(x + 16, y + h + dy, 4, 3);
          }
          if (style === 1) {
            ctx.fillStyle = '#6e6760';
            ctx.fillRect(x, y + 21, 32, 2);
            for (let a = 0; a < 6; a++) ctx.fillRect(x + 5 * a + 1, y + 23, 1, 6);
            ctx.fillStyle = '#eee7df';
            ctx.fillRect(x, y + 29, 32, 3);
          }
        }
        const shade = ctx.createLinearGradient(x0, y, x0, y + 11);
        shade.addColorStop(0, 'rgba(40,40,40,.30)');
        shade.addColorStop(1, 'rgba(40,40,40,0)');
        ctx.fillStyle = shade;
        ctx.fillRect(x0, y, 256, 11);
      }
    }
  });
  // Building bases use global Cartesian footprints. Reject any bounding circle
  // near a non-adjacent part of either loop, especially inside the north turn.
  const locations = [];
  function clear(p, r) {
    for (let j = 0; j < w.points.length; j += 5) {
      const q = w.points[j];
      if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 < (r + (divided(w, j) ? 25 : 15)) ** 2) return false;
    }
    for (const [q, d] of locations)
      if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 < (d + r) ** 2) return false;
    locations.push([p, r]);
    return true;
  }
  const block = (p, y, h, r, s, c, batch = solid, style = 0) => {
    if (p === landmark) {
      y *= 0.68;
      h *= 0.68;
      r *= 0.72;
      s *= 0.72;
    }
    const ring = (m, a) =>
      [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ].map(([x, z]) => new V(p.x + x * a, y + m, p.z + z * a));
    const bottom = ring(0, r),
      top = ring(h, s);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      if (batch.uv) {
        const u = style * 0.25 + 0.002,
          U = u + 0.246,
          v = h / 45;
        batch.faces(
          batch.put(bottom[j], c, u),
          batch.put(bottom[k], c, U),
          batch.put(top[k], c, U, v),
          batch.put(top[j], c, u, v),
        );
      } else batch.quad(bottom[j], bottom[k], top[k], top[j], c);
    }
    solid.quad(...top, 0xa6a39a);
  };
  // Eight stepped modules, teal fins and an antenna evoke Taipei's skyline.
  const landmark = w.at(0, -102).addScaledVector(new V(w.right[0].z, 0, -w.right[0].x), 280),
    deck = 0;
  if (clear(landmark, 16)) {
    const glass = 0x5b999a;
    block(landmark, deck - 18, 49, 10, 6.5, glass);
    for (let k = 0; k < 14; k++)
      block(landmark, deck + k * 2.1, 0.22, 9 - k * 0.18, 9 - k * 0.18, 0x98b8af);
    for (let j = 0; j < 8; j++) {
      const y = deck + 31 + j * 8;
      block(landmark, y, 7.55, 6.45, 8.35, glass);
      for (let k = 0; k < 4; k++)
        block(landmark, y + k * 1.87, 0.19, 6.65 + k * 0.47, 6.65 + k * 0.47, 0x98b8af);
      block(landmark, y + 7.49, 0.55, 8.7, 8.7, 0xcbc9ac);
    }
    block(landmark, deck + 95, 8, 5, 4, glass);
    block(landmark, deck + 103, 12, 1.1, 0.26, 0x7f9391);
    block(landmark, deck + 115, 1, 0.4, 0.38, 0xff3b27, markers);
  }
  if (!F) {
    const port = w.at(1569, 71),
      floor = height(port);
    if (clear(port, 23) && floor > -12) {
      for (const x of [-9, 9]) {
        const leg = port.clone();
        leg.x += x;
        block(leg, floor - 16, 48, 6.8, 6.8, 0x4e7d83);
        block(leg, floor + 32, 10, 6.8, 3.4, 0x4e7d83);
      }
      block(port, floor + 27, 7, 14, 12, 0x4d737e);
      block(port, floor + 34, 35, 6, 6, 0x587d88);
      block(port, floor + 69, 8, 6, 2, 0x779698);
      block(port, floor + 77, 8, 0.55, 0.26, 0x6e757b);
      for (let j = 0; j < 14; j++) block(port, floor + 35 + j * 2.4, 0.22, 6.1, 6.1, 0x9bb1ba);
    }
  }
  for (const [lo, hi] of district) {
    for (let i = lo; i < hi; i += 3)
      for (const side of [-1, 1]) {
        const p = w.at(i, side * (38 + 141 * rnd())),
          r = 4.2 + 7 * rnd(),
          y = height(p);
        if (y < -9 || y > p.y + 19 || !clear(p, r * 1.46)) continue;
        let h = 8 + rnd() ** 1.8 * (i < 146 ? 27 : i > 1518 && i < 1627 ? 48 : 39);
        // Preserve the arch of the Taipei tower from the start, even if a new
        // facade seed places a high-rise directly in front of it.
        const delta = p.clone().sub(w.points[0]),
          u = landmark.clone().sub(w.points[0]),
          depth = delta.dot(u) / u.lengthSq();
        if (depth > 0 && depth < 1 && delta.addScaledVector(u, -depth).length() < r * 1.42 + 20) {
          h = Math.min(h, depth * 25 - y);
          if (h < 4) continue;
        }
        const tone = [0xe9e3df, 0xd6d9da, 0xf6e7d6, 0xd2d7d4, 0xf3eee9][Math.floor(5 * rnd())];
        const style = (pick() * 4) | 0;
        block(p, y - 12, h + 12, r, r, tone, facades, style);
        if (style === 1 && r > 6) {
          for (let k = 0; k < 3; k++) {
            const tank = p.clone();
            tank.x += r * 0.55;
            tank.z += k * 1.7 - 1.7;
            block(tank, y + h + 0.95, 1.57, 0.7, 0.67, 0xb5c0bf);
            block(tank, y + h + 2.52, 0.26, 0.69, 0.32, 0xd8dfde);
          }
        }
        block(p, y + h, 1, r + 0.2, r + 0.2, 0x96988d);
        if (rnd() > 0.29)
          block(p, y + h + 0.6, r * 0.37, r * 0.5, r * 0.5, rnd() > 0.55 ? 0x477285 : 0x969a9e);
      }
  }
  const windows = paintTexture(1024, 512, (c) => {
    c.fillStyle = 'black';
    c.fillRect(0, 0, 1024, 512);
    for (const [i, j, w, h] of litWindows) {
      c.fillStyle = (i + j) % 3 ? '#ffcb8e' : '#d2eff9';
      c.fillRect(i, j, w, h);
    }
  });
  const city = new T.MeshLambertMaterial({
    map: skyline,
    vertexColors: true,
    side: T.DoubleSide,
    emissive: windows ? 0xffffff : 0,
    emissiveMap: windows,
    emissiveIntensity: 0,
  });
  facades.add(w.group, '市區樓群', city);
  updates.push(({ night = 0 }) => (city.emissiveIntensity = night * 1.7));
  if (markers.p.length)
    markers.add(w.group, '塔尖航警燈', new T.MeshBasicMaterial({ vertexColors: true }));
  // Twin-pylon cable-stayed crossing and river valley flyovers.
  const pylons = F ? [136, 1054, 1914] : [51, 769, 965, 1559];
  for (const i of pylons) {
    for (const s of [-1, 1]) {
      box(w, solid, i, s > 0 ? 9.9 : -24.1, -2.2, 1.2, 32, 2, 0xc9cac5);
      box(w, solid, i, s > 0 ? 9.9 : -24.1, 27.7, 1.35, 0.72, 2.3, 0xbc4932);
      for (let j = 1; j <= 7; j++)
        for (const d of [-1, 1]) {
          const top = w.at(i, s > 0 ? 9.9 : -24.1, 15 + j * 1.9);
          const toe = w.at(i + j * d * 2.4, s > 0 ? 9.9 : -24.1, 0.48),
            q = new V(0, 0.22, 0);
          solid.quad(top, toe, toe.clone().add(q), top.clone().add(q), 0xe1e1d8);
        }
    }
    box(w, solid, i, -7.1, 21.7, 34.1, 1.1, 1.72, 0xc9cac5);
  }
  solid.add(w.group, '城市地標與斜張橋');
}

export function taiwanScenery(w, updates, kit) {
  roadEquipment(w, kit, updates);
  const sample = relief(w, kit, updates);
  town(w, kit, updates, sample);
  if (w.id === 'taiwan') {
    coastalPlanting(w, kit);
    eastCoast(w, kit);
  }
  cropDistance(w, updates);
}

// Keep one draw per material but only submit nearby triangles. Repack immutable
// 180 metre index tiles every 45 m. The same visibility set serves all mirrors.
function cropDistance(w, updates) {
  const blocks = [];
  for (const mesh of w.group.children) {
    const g = mesh.geometry,
      index = g?.getIndex();
    if (mesh.isInstancedMesh || !index || index.count < 3600) continue;
    const buckets = new Map(),
      a = index.array,
      p = g.attributes.position.array;
    const horizon = /反光|路肩|防眩|護欄|路燈/.test(mesh.name)
      ? 352
      : /隔音|Lane paint|灌木/.test(mesh.name)
        ? 448
        : /漁港|高架|Gravel|桁架/.test(mesh.name)
          ? 594
          : mesh.name.includes('DEM')
            ? 1330
            : /市區|城市/.test(mesh.name)
              ? 1050
              : 825;
    for (let j = 0; j < a.length; j += 3) {
      const k = a[j] * 3,
        x = Math.round(p[k] / 180),
        z = Math.round(p[k + 2] / 180),
        key = x * 256 + z;
      if (!buckets.has(key)) buckets.set(key, { x: x * 180, z: z * 180, rows: [] });
      buckets.get(key).rows.push(a[j], a[j + 1], a[j + 2]);
    }
    const tiles = Array.from(buckets.values());
    for (const cell of tiles) cell.rows = new a.constructor(cell.rows);
    blocks.push({ g, index, tiles, horizon });
    index.setUsage(T.DynamicDrawUsage);
  }
  const last = new V(1e5, 0, 0);
  updates.push(({ position }) => {
    if (!position || last.distanceToSquared(position) < 45 * 45) return;
    last.copy(position);
    for (const { g, index, tiles, horizon } of blocks) {
      let end = 0;
      for (const tile of tiles) {
        if ((tile.x - last.x) ** 2 + (tile.z - last.z) ** 2 > horizon ** 2) continue;
        index.array.set(tile.rows, end);
        end += tile.rows.length;
      }
      g.setDrawRange(0, end);
      if (end) {
        index.clearUpdateRanges();
        index.addUpdateRange(0, end);
        index.needsUpdate = true;
      }
    }
  });
}

// Palm fronds are split down their midribs and curved in three dimensions.
function coastalPlanting(w, kit) {
  const { Batch, randomSequence } = kit,
    rnd = randomSequence(55345);
  const grove = new Batch();
  for (const [lo, hi] of [
    [1360, 1414],
    [1540, 1730],
    [1768, 1902],
    [2200, 2316],
    [2330, 2440],
    [2516, 2610],
  ]) {
    for (let i = lo; i < hi; i += 8) {
      const h = 7 + rnd() * 5,
        side = rnd() > 0.55 ? -1 : 1;
      const foot = w.at(i, side * (14.5 + 4 * rnd() + (side < 0 && divided(w, i) ? 15 : 0)), -1.15),
        top = foot.clone().add(new V(rnd() * 1.5 - 0.75, h, rnd() * 1.5 - 0.75));
      const ring = (p, j, r) =>
        p.clone().add(new V(Math.cos(j * 1.2566) * r, 0, Math.sin(j * 1.2566) * r));
      for (let j = 0; j < 5; j++)
        grove.quad(
          ring(foot, j, 0.21),
          ring(foot, j + 1, 0.21),
          ring(top, j + 1, 0.105),
          ring(top, j, 0.105),
          0x7e6a51,
        );
      for (let j = 0; j < 9; j++) {
        const theta = j * 2.4 + i,
          span = 2.3 + 1.18 * rnd(),
          rise = j < 6 ? 0.1 : 1.8;
        const u = new V(Math.cos(theta), 0, Math.sin(theta)),
          v = new V(-u.z, 0, u.x);
        const leaf = (a, b) =>
          top
            .clone()
            .addScaledVector(u, span * a)
            .addScaledVector(v, 0.41 * b * Math.sin(Math.PI * a))
            .add(new V(0, (5 + rise) * a - (6.4 - rise * 0.3) * a * a - 0.21 * Math.abs(b), 0));
        const tone = j < 6 ? 0x426127 : 0x6b823c;
        for (let k = 0; k < 3; k++) {
          const a = k / 3,
            b = (k + 1) / 3;
          grove.quad(leaf(a, -1), leaf(b, -1), leaf(b, 0), leaf(a, 0), tone);
          grove.quad(leaf(a, 1), leaf(b, 1), leaf(b, 0), leaf(a, 0), tone);
        }
      }
    }
  }
  grove.add(w.group, '南臺灣濱海椰林');
}
