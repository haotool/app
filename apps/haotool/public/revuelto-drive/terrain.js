import { clamp } from './math.js';
const { sin, cos, abs, min, max, PI } = Math;
// 台 21 公開里程牌資料（公里、經度、緯度、海拔）。每段內插 200 點，彎道為遊戲估計值。
// https://taiwanhelper.com/road/tw21?km=7
const posts = [
  [0, 120.8604715, 24.1607681, 511.476],
  [1, 120.8688465, 24.1588638, 555.973],
  [2, 120.86984, 24.1533463, 621.181],
  [3, 120.8687269, 24.1456529, 690.113],
  [4, 120.8716147, 24.1496015, 710.514],
  [5, 120.8758301, 24.1544249, 742.884],
  [6, 120.8775622, 24.149296, 807.374],
  [7, 120.8753605, 24.1416315, 869.666],
  [8, 120.8746613, 24.1353841, 862.89],
  [9, 120.8737292, 24.1299417, 802.016],
  [10, 120.8787751, 24.1318671, 733.906],
  [11, 120.8818053, 24.1285709, 668.627],
  [12, 120.8782862, 24.1260214, 599.626],
  [13, 120.8825163, 24.1231588, 539.566],
  [14, 120.8890274, 24.1203335, 507.75],
  [15, 120.8892433, 24.1143395, 452.466],
  [16, 120.8913134, 24.1068072, 443.655],
  [17, 120.8891588, 24.0995831, 413.094],
  [18, 120.8864394, 24.0908987, 394.92],
  [19, 120.8828975, 24.0828841, 374.52],
  [20, 120.8773521, 24.0779411, 346.32],
  [21, 120.8757356, 24.0692448, 345.09],
];
function build21() {
  const xy = posts.map(([, lon, lat]) => [
    (lon - posts[0][1]) * 101650,
    (lat - posts[0][2]) * 110760,
  ]);
  const length = ([x, y]) => Math.hypot(x, y),
    sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  function unit(d) {
    const r = length(d) || 1;
    return d.map((x) => x / r);
  }
  const tangent = xy.map((p, i) => {
    const a = unit(sub(p, xy[i - 1] || p)),
      b = unit(sub(xy[i + 1] || p, p));
    return unit([a[0] + b[0], a[1] + b[1]]);
  });
  const path = [xy[0]];
  for (let j = 0; j < 21; j++) {
    const p = xy[j],
      q = xy[j + 1],
      axis = unit(sub(q, p)),
      t = tangent[j],
      u = tangent[j + 1];
    const count = [2, 3, 2, 3, 2, 3, 2, 2, 3, 2, 2, 3, 2, 3, 2, 3, 2, 1, 2, 2, 1][j];
    function sample(amplitude) {
      let points = [p],
        s = [0];
      for (let k = 1; k <= 400; k++) {
        const f = k / 400,
          g = 1 - f,
          bend = amplitude * sin(PI * f * count) * sin(PI * f) ** 2 * (j % 2 ? 1 : -1);
        const r = [0, 1].map(
          (i) =>
            p[i] +
            (q[i] - p[i]) * f * f * (3 - 2 * f) +
            500 * f * g * (g * t[i] - f * u[i]) +
            (i ? axis[0] : -axis[1]) * bend,
        );
        points.push(r);
        s.push(s[k - 1] + length(sub(r, points[k - 1])));
      }
      return { points, s, total: s[400] };
    }
    let lo = 0,
      hi = 640;
    for (let z = 0; z < 17; z++) {
      const n = (lo + hi) / 2;
      if (sample(n).total < 1000) lo = n;
      else hi = n;
    }
    const { points, s, total } = sample((lo + hi) / 2);
    let k = 1;
    for (let i = 1; i <= 200; i++) {
      const target = (total * i) / 200;
      while (k < 400 && s[k] < target) k++;
      const f = (target - s[k - 1]) / (s[k] - s[k - 1]);
      path.push(i === 200 ? q : points[k].map((v, d) => v * f + points[k - 1][d] * (1 - f)));
    }
  }
  function at(i) {
    return path[clamp(i, 0, path.length - 1)];
  }
  const dir = path.map((p, i) => unit(sub(at(i + 2), at(i - 2))));
  const bends = path.map((p, i) => {
    const l = dir[max(0, i - 5)],
      r = dir[min(i + 5, path.length - 1)];
    return clamp(
      Math.atan2(l[1] * r[0] - l[0] * r[1], l[1] * r[1] + l[0] * r[0]) / 50,
      -0.024,
      0.024,
    );
  });
  const grades = posts.map((p, i) => {
    const l = i ? p[3] - posts[i - 1][3] : posts[1][3] - p[3],
      r = i < 21 ? posts[i + 1][3] - p[3] : l;
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  });
  function elev(d) {
    const km = clamp(d / 1000, 0, 21),
      j = min(20, Math.floor(km)),
      f = km - j,
      g = 1 - f;
    return (
      posts[j][3] +
      (posts[j + 1][3] - posts[j][3]) * f * f * (3 - 2 * f) +
      f * g * (grades[j] * g - grades[j + 1] * f)
    );
  }
  function interp(d, a, j) {
    const i = clamp(d / 5, 0, 4200),
      k = min(4199, Math.floor(i)),
      w = i - k;
    return j === undefined ? a[k] * (1 - w) + a[k + 1] * w : a[k][j] * (1 - w) + a[k + 1][j] * w;
  }
  function project(s) {
    const x = interp(s, path, 0),
      y = interp(s, path, 1),
      u = interp(s, dir, 0),
      v = interp(s, dir, 1);
    return (z) => (interp(z, path, 0) - x) * v - (interp(z, path, 1) - y) * u;
  }
  return { path, elev, project, curve: (d) => interp(d, bends) };
}
let tw21;
export const profile = () => tw21 || (tw21 = build21());

export function createRoad(rt, wet) {
  const grade = (s) => (height(s + 5) - height(s - 5)) * 0.1;
  function planMountain(a) {
    const grip = wet ? 9.6 : 14.2,
      brake = wet ? 6.6 : 8.4;
    let cap = Infinity,
      dir = 0,
      meters = 0;
    for (let dist = 0; dist <= 360 && dist + a.s < rt.len; dist += 10) {
      const k = roadX(a.s + dist, 2);
      const target = grip / max(0.0002, abs(k)) + 2 * brake * max(0, dist - 12);
      if (target < cap) {
        cap = target;
        dir = k;
        meters = dist;
      }
    }
    a.nextBend = abs(dir) > 0.008 ? { side: dir > 0 ? '右' : '左', meters } : null;
    return Math.sqrt(cap);
  }
  const roadX = (s, n = 0) =>
    rt.start != null
      ? n === 2
        ? profile().curve(rt.start + s)
        : 0
      : rt.waves.reduce((r, [h, k, p = 0]) => r + (h * sin(s / k + p + (n * PI) / 2)) / k ** n, 0);
  const height = (s) =>
    rt.start != null ? profile().elev(rt.start + s) : rt.rise[0] * sin(s / rt.rise[1]);

  return { height, grade, roadX, planMountain };
}
