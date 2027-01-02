import { profile } from './terrain.js';
import { clamp } from './math.js';
const { sin, cos, abs, min, max, PI, round } = Math;
import { createScenery } from './scenery.js';
export function drawRoad(
  { ctx, fill, word, line, poly, grad, oval },
  frame,
  { vehicle, trafficCar, rear },
) {
  const { config, state: a, geometry, viewport, mode, mirror, auto, insideZ, ghost, input } = frame;
  const { car, route: rt, wet } = config,
    ri = rt.id;
  const { roadX, height, grade } = geometry;
  const { width: W, height: H } = viewport;
  const decor = createScenery(
    { ctx, fill, word, line, poly, grad, oval },
    { route: rt, state: a, roadX, width: W },
  );
  function cockpitZ() {
    const scale = min(W * 0.32, H * 0.96),
      x = W * 0.5,
      y = H * 0.967;
    const P = (u, v) => [x + u * scale, y + v * scale];
    const r = scale * 0.322;
    for (let s of [-1, 1]) {
      const e = s < 0 ? 0 : W;
      poly('#182027', [
        [e, 0],
        [e + s * -W * 0.057, 0],
        [e + s * -W * 0.169, H * 0.689],
        [e, H * 0.89],
      ]);
      line('#3e474d', 2, [
        [e + s * -W * 0.057, 0],
        [e + s * -W * 0.169, H * 0.689],
      ]);
    }
    poly(grad(H * 0.625, H, '#82898c', '#31373a', '#0a0b0e', '#101316'), [
      [0, H * 0.756],
      [W * 0.19, H * 0.702],
      P(-0.48, -0.259),
      P(-0.25, -0.325),
      P(0.24, -0.325),
      P(0.38, -0.282),
      [W * 0.82, H * 0.7],
      [W, H * 0.757],
      [W, H],
      [0, H],
    ]);
    fill('#0a0e15', x - r * 0.81, y - r * 0.77, r * 1.62, r * 1.48);
    const vel = a.v * 3.6,
      gear = min(9, 1 + Math.floor(vel / 34));
    const rpm = min(1, 0.117 + (vel % 34) / 46 + 0.12 * Number(input.gas || auto));
    function dial(u, v, d, f, col) {
      const [X, Y] = P(u, v),
        R = scale * d;
      oval('#494d54', X, Y, R, R);
      oval('#12151e', X, Y, R * 0.89, R * 0.89);
      for (let j = 0; j <= 10; j++) {
        const a = 2.43 + j * 0.45;
        line(j > 7 ? col : '#c9d0d9', 1, [
          [X + cos(a) * R * 0.73, Y + sin(a) * R * 0.73],
          [X + cos(a) * R * 0.84, Y + sin(a) * R * 0.84],
        ]);
      }
      const a = 2.43 + 4.5 * f;
      line(col, 1.6, [
        [X, Y],
        [X + cos(a) * R * 0.72, Y + sin(a) * R * 0.72],
      ]);
    }
    if (W >= 490) {
      const values = [a.v / 74, rpm, 0.62 - 0.08 * a.drift];
      for (let i = 0; i < 3; i++)
        dial(0.435 + i * 0.135, -0.286, 0.063, clamp(values[i], 0, 1), '#e73338');
      fill('#131820', x + scale * 0.392, y - scale * 0.246, scale * 0.36, scale * 0.4);
      for (let j = 0; j < 4; j++)
        fill('#485054', x + scale * 0.42, y - scale * (0.223 - 0.018 * j), scale * 0.303, 1);
      fill('#25343d', x + scale * 0.418, y - scale * 0.14, scale * 0.304, scale * 0.16);
      word('D' + gear, x + 0.57 * scale, y - 0.045 * scale, 12, '#eff1fc', 'center');
    }
    dial(0, -0.1, 0.141, rpm, '#ff372a');
    word(round(vel) + '', x, y - 0.075 * scale, max(11, 0.082 * scale), '#fff', 'center');
    const theta = a.steer * 1.38,
      pt = (i, f) => [x + r * f * cos(i + theta), y + r * f * sin(i + theta)];
    for (let n of [0, PI, PI / 2])
      poly('#262b31', [pt(n - 0.1, 1), pt(n + 0.1, 1), pt(n + 0.41, 0.24), pt(n - 0.41, 0.24)]);
    for (let [width, c] of [
      [0.15, '#0b0f12'],
      [0.106, '#333a40'],
    ])
      line(
        c,
        width * r,
        Array.from({ length: 49 }, (_, i) => pt((PI * i) / 24, 1)),
      );
    line('#ec2637', 0.152 * r, [pt(-PI / 2 - 0.042, 1), pt(-PI / 2 + 0.042, 1)]);
    oval('#18191d', x, y + r * 0.14, r * 0.3, r * 0.29);
  }

  const cab = insideZ && car.cockpit && mode !== 'edit',
    eye = cab ? 1.22 : 3.04,
    backZ = cab ? 3.55 : 8.8,
    offset = cab ? a.x - 0.31 : a.x * 0.83;
  const F = min(W * 0.815, H * 1.12) * (1 - 0.046 * min(a.v / 94, 1)),
    hor = 0.36 * H,
    s = a.s,
    X = roadX(s),
    T = roadX(s, 1),
    Y = height(s),
    slope = rt.start != null ? grade(s) : (rt.rise[0] / rt.rise[1]) * cos(s / rt.rise[1]),
    rim = rt.wall + 1.02;
  const base = Math.floor(s / 5) * 5;
  const projX = rt.start != null ? profile().project(rt.start + s) : null;
  const lateral = (z) => (projX ? projX(rt.start + z) : roadX(z) - X - T * (z - s));
  // 覆蓋相機前最近一段路面，避免直式畫面在每個五公尺接縫露出背景。
  const px = [];
  for (let z = base - 10; z <= base + 235; z += 5) {
    const k = F / max(0.75, z - s + backZ);
    px.push([
      W / 2 + k * (lateral(z) - offset),
      hor + k * (eye - clamp(height(z) - Y - slope * (z - s), -8, 2)),
      k,
    ]);
  }
  function pr(z, x, y = 0) {
    const [u, v, k] = px[(z - base + 10) / 5];
    return [u + x * k, v - y * k, k];
  }
  function strip(z, j, k, c, y = 0) {
    poly(c, [pr(z, j, y), pr(z, k, y), pr(z + 5, k, y), pr(z + 5, j, y)], true);
  }
  const seen = a.cars
    .filter((c) => c.s >= s - (cab ? 0.1 : 3) && c.s < s + 230)
    .sort((b, c) => b.s - c.s);

  let ghostPending = ghost && ghost.s > s - (cab ? 0 : 2) && ghost.s < s + 222;
  let nd = 0;
  for (let z = base + 230; z >= base - 10; z -= 5) {
    const i = z / 5,
      dist = z - s;
    const A = pr(z, -rim),
      B = pr(z + 5, -rim),
      C = pr(z, rim),
      D = pr(z + 5, rim);
    const chain = rt.start + z;
    const baseColor = ri === 2 ? '#87974e' : ri === 1 ? '#304c37' : '#516748';
    const mountainColor = chain > 15000 ? '#759459' : '#355a3b';
    const turf = rt.start != null ? mountainColor : baseColor;
    const c = wet ? '#435763' : ri === 1 && z > 1635 && z < 1810 ? '#2c3336' : '#555961';
    poly(turf, [[0, A[1]], A, B, [0, B[1]]], true);
    if (rt.start != null) {
      const creek = abs(chain - 17460) < 230 || abs(chain - 12480) < 112 || chain < 200;
      const orchard = chain > 15000 && !creek;
      poly(
        creek ? '#9f9b82' : orchard ? (i % 6 ? '#8ca64d' : '#b4ad67') : turf,
        [C, [W, C[1]], [W, D[1]], D],
        true,
      );
      if (creek) strip(z, rim + 1.5, 18 + 2 * sin(z * 0.1), '#528988');
      else if (orchard) strip(z, 9, 9.4, '#b3b99d');
      else {
        const h = 2.14 + 1.24 * sin(z * 0.027);
        poly('#485445', [pr(z, -5.4), pr(z + 5, -5.4), pr(z + 5, -6.2, h), pr(z, -6.2, h)]);
      }
    } else if (ri < 3) poly(ri === 2 ? '#88a260' : turf, [C, [W, C[1]], [W, D[1]], D], true);
    else if (ri === 5) strip(z, rim, 7.8 + 1.6 * cos(z * 0.042), z > 4120 ? '#907961' : '#306c51');
    else if (ri === 4)
      strip(
        z,
        rim,
        z < 5170 ? 9 + 1.45 * cos(z * 0.08) : 17 + 4 * sin(z * 0.021),
        z < 5170 ? '#695a5c' : '#efc38a',
      );
    else strip(z, rim, 11 + 4 * sin(z * 0.02), z > 1170 && z < 1660 ? '#eedeb9' : '#ab9a80');
    strip(z, -rim, rim, c);
    if (i % 2) strip(z, -rim, rim, '#e4f3ff07');
    for (let t of [-1, 1]) {
      strip(z, t * (rim - 0.47), t * (rim - 0.32), !ri && t < 0 ? '#ffd354' : '#f1f1dd');
      strip(z, t * rim * 0.92, t * rim, '#05132c2b');
      if (ri === 1 || ri === 2 || ri >= 4) strip(z, t * 0.045, t * 0.147, '#f2bc40');
      else if (!ri && i % 3 === 0) strip(z, t * 1.8 - 0.073, t * 1.8 + 0.073, '#f5f5ed');
    }
    if (ri === 3 && i % 3 === 0) strip(z, -0.08, 0.08, '#fcf5db');
    if (wet && dist < 110) {
      for (let j of [-1, 1]) strip(z, j * 2.8, j * 3.62, '#d6e5f110');
    }
    if ((ri === 1 || ri === 3 || (rt.start != null && chain < 15000)) && i % 4 === 0)
      poly('#0c171e38', [pr(z, 4), pr(z + 5, 5), pr(z + 5, -2), pr(z + 5, -4)]);
    if (dist < 170) {
      for (let j of [-1, 1]) {
        const r = j * rim;
        poly('#788688', [pr(z, r, 0.43), pr(z + 5, r, 0.43), pr(z + 5, r, 0.73), pr(z, r, 0.73)]);
        line('#d9e2df', max(0.5, A[2] * 0.057), [pr(z, r, 0.73), pr(z + 5, r, 0.73)]);
        line('#576163', max(0.6, A[2] * 0.138), [pr(z, r), pr(z, r, 0.48)]);
        if (i % 4 === 0)
          fill(
            '#ffcd62',
            pr(z, r)[0] - 0.093 * A[2],
            A[1] - 0.833 * A[2],
            max(0.9, 0.173 * A[2]),
            max(0.9, 0.134 * A[2]),
          );
      }
    }
    if (dist > -2.5) decor(z, pr, i);
    if (z === rt.len)
      for (let j = -4; j < 4; j++)
        for (let n = 0; n < 2; n++) {
          const p = pr(z, j),
            q = pr(z + 5, j),
            l = (v) => [
              p[0] + v * (q[0] - p[0]),
              p[1] + v * (q[1] - p[1]),
              p[2] + v * (q[2] - p[2]),
            ];
          const [x, y, m] = l(n * 0.25),
            [x2, y2, m2] = l((n + 1) * 0.25);
          poly((j + n) % 2 ? '#f4f4eb' : '#14212c', [
            [x, y],
            [x + m, y],
            [x2 + m2, y2],
            [x2, y2],
          ]);
        }
    const G = rt.gates.find((g) => g[0] === z);
    if (G && dist > 0) {
      const [x, y, m] = pr(z, G[1]),
        c = '#c7ff6e';
      const p = [
        [x - 1.65 * m, y],
        [x - 1.65 * m, y - 3.42 * m],
        [x + 1.65 * m, y - 3.42 * m],
        [x + 1.65 * m, y],
      ];
      line('#203936', m * 0.23, p);
      line(c, m * 0.105, p);
      fill('#bbf7662e', x - 1.65 * m, y - 3.4 * m, 3.3 * m, 3.4 * m);
    }
    if (ghostPending && ghost.s >= z) {
      const d = ghost.s - s,
        k = F / (d + backZ);
      const x = W / 2 + k * (lateral(ghost.s) + ghost.x - offset),
        y = hor + k * (eye - clamp(height(ghost.s) - Y - slope * d, -8, 2));
      if (abs(d) > 1.3 || abs(a.x - ghost.x) > 0.94) {
        ctx.save();
        ctx.globalAlpha = 0.37;
        vehicle(x, y, k, ghost.yaw, 0.31, false);
        ctx.restore();
        line('#70eeff', max(1, 0.057 * k), [
          [x - 0.98 * k, y + 0.63 * k],
          [x + 0.98 * k, y + 0.63 * k],
        ]);
        if (k > 5) word('最佳', x, y - 2.36 * k, 12, '#bbfbff', 'center');
      }
      ghostPending = false;
    }
    while (nd < seen.length && seen[nd].s >= z) {
      const o = seen[nd++],
        d = o.s - s,
        m = F / (d + backZ);
      trafficCar(o, [
        W / 2 + m * (lateral(o.s) + o.x - offset),
        hor + m * (eye - clamp(height(o.s) - Y - slope * d, -8, 2)),
        m,
      ]);
    }
  }
  if (a.pulse > 0) {
    const X = W / 2 + (F * (a.x - offset)) / backZ;
    for (let j of [-1, 1])
      poly(grad(hor, H * 0.78, '#ebfcff08', '#edfaff65', '#fefcce30'), [
        [X + j * F * 0.07, H * 0.77],
        [X + F * (j * 0.08 - 0.16), hor + F * 0.07],
        [X + F * (j * 0.08 + 0.16), hor + F * 0.07],
      ]);
  }
  if (wet)
    for (let i = 0; i < 54; i++) {
      const x = (i * 137) % W,
        y = (i * 113 + a.t * (410 + a.v * 3)) % H;
      line('#dcefff70', 1, [
        [x, y],
        [x - 4, y + 16],
      ]);
    }
  const yaw = -a.steer * (0.075 + car.loose * a.drift * 0.275);
  if (cab) cockpitZ();
  else {
    const m = F / 8.8,
      cx = W / 2 + 0.17 * a.x * m,
      cy = hor + 3.04 * m;
    if (a.drift > 0.23) {
      for (let j of [-1, 1]) {
        line('#151c2475', m * 0.16, [
          [cx + j * m * 0.86, cy + 0.4 * m],
          [cx + (j * 1.53 - a.steer) * m, H],
        ]);
        for (let f = 0; f < 5; f++)
          oval(
            '#f2f8fc22',
            cx + (j * (1.1 + f * 0.082) - a.steer * f * 0.09) * m,
            cy + m * (0.33 + 0.07 * f + 0.08 * sin(f + a.t * 9)),
            m * (0.23 + f * 0.08),
            m * (0.12 + f * 0.047),
          );
      }
    }
    const braking = input.brake || a.brakeUntil > a.t;
    if (wet)
      for (const sign of [-1, 1]) {
        const px = cx + (sign * 0.68 + sin(yaw) * car.l * 0.47) * m,
          py = cy + m * 0.62;
        const g = grad(
          py,
          py + 1.12 * m,
          braking ? '#ff5326ad' : '#ff432251',
          '#fe724415',
          '#fe724400',
        );
        poly(g, [
          [px - 0.18 * m, py],
          [px + 0.18 * m, py],
          [px + 0.31 * m, py + m],
          [px - 0.31 * m, py + m],
        ]);
      }
    vehicle(cx, cy, m, yaw, 0.31, braking);
  }
  fill(grad(0, H * 0.34, '#031221a6', '#02111800'), 0, 0, W, H * 0.34);
  rear();
  if (ghost) {
    const gap = round(a.s - ghost.s);
    const y = mirror ? min(52, clamp(W * 0.266, 106, 230) * 0.243) + 12 : 7;
    fill('#051424c9', W / 2 - 43, y, 86, 19);
    word(
      gap === 0 ? '影車齊平' : (gap > 0 ? '領先 ' : '落後 ') + abs(gap) + ' m',
      W / 2,
      y + 14,
      12,
      '#99f5ff',
      'center',
    );
  }
}
