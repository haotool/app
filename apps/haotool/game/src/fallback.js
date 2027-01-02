/* global devicePixelRatio, document, innerHeight, innerWidth */
import { river, shore, terraces } from './east11.js';
import { overBay } from './west.js';
import { cliff, onShore, inlet, beach } from './cape.js';
import { lookoutIndex, bankHeight, lodgeIndex } from './hehuan.js';
import { tea, overlook } from './beiyi.js';
import { galleries, EAST_START, EAST_END } from './east.js';
import { drawTraffic } from './traffic.js';
import { trackData } from './world.js';
import { vehicles } from './vehicles.js';
import {
  bridges,
  tw21Bridge,
  kilometrePosts,
  forestJunction,
  village,
  sideRoad,
  clearVerge,
  overlook as tw21Lookout,
} from './tw21Streets.js';
import { tw21Gates, hillside, flatBonusGate } from './tw21Scenery.js';
import { FlatRoad } from './flatroad.js';
import { divided } from './tw-highway.js';
const { sin, cos, PI, max, min, floor, abs } = Math;
const clamp = (x, a, b) => min(b, max(a, x)),
  wrap = (a, n) => ((a % n) + n) % n;
const rand = (x) => wrap(sin(x * 73.25362 + 1) * 6371.375, 1);
function grad(c, y1, y2, ...colors) {
  const g = c.createLinearGradient(0, y1, 0, y2);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function poly(c, color, ...pts) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let j = 2; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
  c.closePath();
  c.fill();
}
function sky(c, W, H, h, a, night, hero, water = true, lowland = false) {
  c.fillStyle = night
    ? grad(c, 0, h, '#081432', '#414266', '#c56161', '#ffaf77')
    : hero
      ? grad(c, 0, h, '#476685', '#a4bbca', '#edd1bd', '#ffe8b3')
      : grad(c, 0, h, '#235983', '#86b8d9', '#ffecd4');
  c.fillRect(0, 0, W, H);
  const sx = hero ? W * 0.765 : W * 0.5 - H * Math.atan2(sin(a + 0.46), cos(a + 0.46)),
    sy = h - H * (hero ? 0.244 : 0.21);
  const halo = c.createRadialGradient(sx, sy, 1, sx, sy, 0.51 * H);
  halo.addColorStop(0, '#fff7d7');
  halo.addColorStop(0.08, '#ffe6ae99');
  halo.addColorStop(1, '#fff2b600');
  c.fillStyle = halo;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fffbe4';
  c.beginPath();
  c.arc(sx, sy, 0.022 * H, 0, PI * 2);
  c.fill();
  for (let k = 0; k < 3; k++) {
    const high = h - H * (hero ? 0.17 : 0.12) + k * 0.047 * H;
    c.fillStyle = grad(
      c,
      high - 0.077 * H,
      h,
      ...(night
        ? [
            ['#785364', '#ca876f'],
            ['#413552', '#87586a'],
            ['#242b49', '#55405b'],
          ]
        : [
            ['#748fa9', '#e0d9cc'],
            ['#516e87', '#a5b5bf'],
            ['#324d64', '#7d9baa'],
          ])[k],
    );
    c.beginPath();
    c.moveTo(0, h + 1);
    for (let i = 0; i <= 320; i++) {
      const u = i / 320,
        x = a + ((u - 0.5) * W) / H + 1.23 * k;
      const y =
        high +
        H *
          (0.042 * sin(x * 9) +
            0.016 * cos(x * 27) +
            0.008 * sin(x * 82) +
            0.005 * cos(x * 136) +
            0.0021 * sin(x * 371));
      c.lineTo(W * u, lowland ? h + (y - h) * 0.21 : y);
    }
    c.lineTo(W, h + 1);
    c.fill();
  }
  if (!water) return;
  c.fillStyle = night
    ? grad(c, h, h + H * 0.23, '#ac7072', '#33395b', '#152135')
    : grad(c, h, h + H * 0.23, '#88afbd', '#32798c', '#16364d');
  c.fillRect(0, h, W, H);
  c.fillStyle = '#fffde833';
  for (let i = 0; i < 270; i++)
    c.fillRect(
      W * rand(i),
      h + H * 0.25 * rand(i + 500),
      rand(i + 3) * H * 0.035,
      rand(i) * H * 0.002,
    );
  for (let i = 0; i < 100; i++) {
    const t = rand(i * 2 + 13);
    c.fillStyle = '#ffdfa366';
    c.fillRect(sx + (rand(i + 5) - 0.5) * H * t * 0.43, h + t * H * 0.21, H * 0.028, 1 + t * 1.6);
  }
}
function texture() {
  const b = document.createElement('canvas');
  b.width = b.height = 384;
  const c = b.getContext('2d'),
    img = c.createImageData(384, 384);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = Math.random() > 0.52 ? 222 : 7;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
    img.data[i + 3] = Math.random() * 14;
  }
  c.putImageData(img, 0, 0);
  return b;
}
function pine(k) {
  const b = document.createElement('canvas');
  b.width = 180;
  b.height = 260;
  const c = b.getContext('2d');
  poly(c, '#362e27', 85, 260, 89, 26, 92, 26, 97, 260);
  for (let i = 0; i < 550; i++) {
    const t = rand(i + k * 97),
      j = rand(i + 86),
      y = 20 + t * (k ? 180 : 91);
    const spread = k ? 10 + t * 58 : 73 * sin(t * PI) ** 0.45;
    const x = 89 + (j - 0.5) * 2 * spread;
    if (!k && i < 20) poly(c, '#362e27', 86, 167, x, y, 92, 155);
    c.fillStyle = ['#1e3128', '#233927', '#334531', '#536134', '#748052'][
      clamp(floor(rand(i + 44) * 3 + 2 - t * 1.25 - j), 0, 4)
    ];
    c.beginPath();
    c.arc(x, y, 3 + rand(i * 7) * 11, 0, PI * 2);
    c.fill();
  }
  return b;
}
function showcase(c, W, H, s, g, look, inc, zoom, grain, { drawBody, drawDash }) {
  const garage = g.phase === 'garage',
    home = g.phase === 'home',
    p = g.preset || 0;
  const high = H * 0.52;
  if (garage) {
    c.fillStyle = grad(c, 0, H, '#141824', '#413c3a', '#ae9886', '#3b3632', '#0d1014');
    c.fillRect(0, 0, W, H);
    for (let i = 0; i <= 9; i++) {
      c.fillStyle = '#0c151a88';
      c.fillRect((W * i) / 9, 0, 2, H * 0.49);
      c.fillRect((W * i) / 9, H * 0.49, W / 9 - 2, H * 0.02);
      c.fillStyle = '#ffdfb9';
      c.fillRect((W * (i + 0.07)) / 9, H * 0.46, W * 0.089, H * 0.004);
    }
  } else {
    sky(c, W, H, 0.39 * H, -0.56 + look, g.night, true);
    for (let i = 0; i < 16; i++) {
      const x = rand(i) * W,
        y = H * (0.398 + 0.11 * rand(i + 17)),
        z = H * (0.012 + rand(i * 21) * 0.033);
      poly(c, '#ffeed6ba', x, y, x + 0.54 * z, y - z, x + 0.54 * z, y);
      poly(c, '#263746', x - z * 0.1, y, x + 0.8 * z, y, x + 0.64 * z, y + z * 0.1, x, y + z * 0.1);
    }
    c.fillStyle = grad(c, high, H, '#6d6d70', '#373c44', '#1d232d');
    c.fillRect(0, high, W, H);
    for (let i = 0; i < 13; i++) {
      const x = ((i - 0.3) * W) / 11;
      c.fillStyle = '#202a34';
      c.fillRect(x, 0.464 * H, 0.012 * H, 0.056 * H);
      c.fillStyle = '#a2abb4';
      c.fillRect(x, 0.464 * H, 0.004 * H, 0.056 * H);
    }
    c.fillStyle = grad(
      c,
      0.46 * H,
      0.493 * H,
      '#f4ded0',
      '#666e75',
      '#272d35',
      '#b4b0aa',
      '#303644',
    );
    c.fillRect(0, 0.46 * H, W, 0.033 * H);
    c.fillStyle = '#e1ded2';
    c.fillRect(0, 0.557 * H, W, 0.006 * H);
  }
  c.fillStyle = grain;
  c.fillRect(0, high, W, H);
  if (garage && p >= 4 && p <= 7) {
    drawDash(c, W, H, s, g);
    return;
  }
  let view = garage
    ? ['hatch', 'rear', 'front', 'side', null, null, null, null, 'engine'][p]
    : 'hero';
  if (abs(look) > 0.54 && view !== 'engine')
    view = ['hero', 'side', 'chase', 'rear', 'chase', 'side', 'hero'][
      Math.round((abs(Math.atan2(sin(look), cos(look))) * 6) / PI)
    ];
  const wide = W > H * 1.13 && home;
  let width = wide ? min(0.6 * W, 1.15 * H) : min(0.93 * W, 1.27 * H);
  if (['front', 'rear', 'engine', 'hatch'].includes(view)) width = min(width, 0.76 * H);
  drawBody(
    c,
    W * (wide ? 0.671 : 0.5),
    H * ((home && !wide ? 0.62 : 0.739) + inc * 0.12),
    width / zoom,
    s,
    view,
    g,
  );
}
export class Fallback {
  constructor(canvas, course = 'ridge', vehicle = vehicles[0], stage) {
    this.vehicle = vehicle;
    vehicle.drawBody.preload?.();
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.setCourse(course, stage);
    this.look = 0;
    this.zoom = 1;
    this.incline = 0;
    this.pines = [pine(0), pine(1)];
    this.grain = this.ctx.createPattern(texture(), 'repeat');
    this.resize('標準');
  }
  setCourse(id, stage) {
    this.timingGates = new Set([...tw21Gates, ...(stage?.gates || [])]);
    this.targets = new Map(stage?.targets?.map((target) => [target.index, target]));
    this.world = trackData(id);
    this.course = id;
    this.furniture =
      id === 'ridge' ? null : new FlatRoad(id, this.world.points.length, this.world.length);
    this.normal = this.world.points.map((_, k, points) => {
      const N = points.length,
        A = points[this.world.open ? max(k - 1, 0) : (k + N - 1) % N],
        B = points[this.world.open ? min(k + 1, N - 1) : (k + 1) % N];
      const x = A.z - B.z,
        z = B.x - A.x,
        n = Math.hypot(x, z);
      return { x: x / n, z: z / n };
    });
  }
  resize(q) {
    this.quality = q;
    const width = this.canvas.clientWidth || innerWidth,
      height = this.canvas.clientHeight || innerHeight;
    const ratio = min(
      devicePixelRatio || 1,
      Math.sqrt((q === '高' ? 2500000 : q === '標準' ? 1500000 : 600000) / (width * height)),
    );
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
  }
  draw(s, g) {
    const { drawBody, drawDash } = this.vehicle,
      tw = this.course === 'freeway' || this.course === 'taiwan';
    const tw21 = this.course === 'tw21',
      half = this.world.width / 2,
      ali = this.course === 'ali',
      eleven = this.course === 'east',
      cape = this.course === 'cape',
      alpine = this.course === 'hehuan',
      beiyi = this.course === 'beiyi',
      west = this.course === 'west',
      speed = this.course === 'speed',
      ridge = this.course === 'ridge',
      furniture = this.furniture,
      t = g.t ?? s.time ?? 0;
    const c = this.ctx,
      W = this.canvas.width,
      H = this.canvas.height;
    c.save();
    if (['home', 'garage'].includes(g.phase)) {
      showcase(c, W, H, s, g, this.look, this.incline, this.zoom, this.grain, this.vehicle);
      c.restore();
      return;
    }
    const photo = g.phase === 'photo',
      cam = photo ? 0 : g.cam || 0,
      night = g.night > 0.5,
      wet = s.wet;
    const look = this.look + (g.head || 0) + (photo ? -0.58 : 0);
    const pose = g.pose || s;
    const a = pose.a + look,
      sn = sin(a),
      cs = cos(a),
      dir = cos(a - s.road.at(s.index).a) > 0 ? 1 : -1;
    const back = [6.7, 10.8, -0.4, -1, -1, -2][cam] * (abs(sin(look)) > 0.84 ? 0.55 : 1),
      elev = [2.34, 3.82, 1.04, 1.01, 1.04, 0.61][cam];
    const F = min(H * 1.2, W * 0.98) * (1 - clamp(s.speed / 250, 0, 1) * 0.105);
    const horizon =
      H * ((cam === 2 ? 0.331 : cam <= 1 ? 0.366 : 0.407) + this.incline * 0.47) + s.h * dir * F;
    const X = pose.x - sn * back,
      Z = pose.z + cs * back,
      Y = pose.y + elev - back * dir * s.h;
    const points = this.world.points,
      N = points.length,
      m = floor(s.index);
    const inland =
      tw21 ||
      ali ||
      (eleven && !shore(wrap(m, N))) ||
      (cape && !onShore(wrap(m, N))) ||
      alpine ||
      beiyi ||
      speed ||
      (west && !overBay(wrap(m, N)) && (wrap(m, N) < 875 || wrap(m, N) > 2113)) ||
      (tw && !(this.course === 'taiwan' && wrap(m, N) > 1710 && wrap(m, N) < 3710));
    sky(c, W, H, horizon, a, night, false, !inland, west);
    if (alpine) {
      const h = horizon - 0.014 * H;
      c.fillStyle = night
        ? grad(c, h, h + H * 0.18, '#ae7473', '#493e58', '#262f4a')
        : grad(c, h, h + H * 0.18, '#e9eced', '#c8d5dc', '#8a9eaa');
      c.beginPath();
      c.moveTo(0, H);
      for (let i = 0; i <= 120; i++) {
        const u = i / 120,
          r = a + (u * W) / H;
        c.lineTo(W * u, h + H * (0.013 * cos(r * 12) + 0.009 * sin(r * 26) + 0.003 * cos(r * 77)));
      }
      c.lineTo(W, H);
      c.fill();
    }
    if (alpine && g.night > 0.9) {
      c.fillStyle = '#00133599';
      c.fillRect(0, 0, W, max(0, horizon + H * 0.05));
    }
    if (inland) {
      c.fillStyle = grad(
        c,
        horizon,
        H,
        ...(night
          ? ['#463946', '#222630']
          : speed
            ? ['#829471', '#485238']
            : ['#667659', '#4c5541']),
      );
      c.fillRect(0, horizon, W, H);
    }
    const sample = (i) => {
      const k = this.world.open ? clamp(i, 0, N - 1) : wrap(i, N),
        p = points[k],
        { x: nx, z: nz } = this.normal[k];
      const x = p.x - X,
        z = p.z - Z;
      return {
        k,
        d: x * sn - z * cs,
        r: x * cs + z * sn,
        y: Y - p.y,
        rd: nx * cs + nz * sn,
        dd: nx * sn - nz * cs,
      };
    };
    function project(q, x = 0, y = 0) {
      const h = F / max(0.2, q.d + x * q.dd);
      return [W * 0.5 + (q.r + x * q.rd) * h, horizon + (q.y - y) * h, h];
    }
    const cars = [...(g.others || []), ...(g.traffic || [])].map((o) => ({
      o,
      i: Math.round(wrap(o.index, N)) % N,
    }));
    const road = grad(
      c,
      horizon,
      H,
      ...(night
        ? ['#484355', '#242738', '#151a28']
        : wet
          ? ['#a9bccb', '#424f60', '#262f3d']
          : ['#65666b', '#53565b', '#353942']),
    );
    const left = night ? '#676977' : '#c5c4ba';
    const posts = night ? '#262e3a' : '#494f55';
    const lin = alpine && night ? '#f5f6ff' : night ? '#c0ad8f' : '#f0ebd8';
    const limit = ridge ? (this.quality === '低' ? 112 : 178) : this.quality === '低' ? 100 : 138;
    const concrete = night ? '#59616c' : '#b1afa7';
    const border = night ? '#343a44' : '#73716c';
    let B = sample(m + dir * limit);
    for (let n = limit - 1; n >= -8; n--) {
      const A = sample(m + dir * n),
        k = A.k,
        far = B;
      B = A;
      if (k === far.k) continue;
      if (max(A.d, far.d) < -0.4 || abs(A.r) > max(4, ((A.d * W) / F) * 0.59) + 33) continue;
      const P = project;
      const band = (x1, x2, y1, y2, color) => {
        // Clip the nearest ribbon against the camera plane for side views.
        if (A.d - abs(A.dd) * max(abs(x1), abs(x2)) < 1) {
          const v = (q, x, y) => [q.r + q.rd * x, q.y - y, q.d + q.dd * x];
          const points = [v(A, x1, y1), v(A, x2, y2), v(far, x2, y2), v(far, x1, y1)];
          const out = [],
            near = 0.12,
            emit = ([x, y, z]) => out.push(W * 0.5 + (F * x) / z, horizon + (F * y) / z);
          let p = points[3];
          for (const q of points) {
            if (p[2] < near !== q[2] < near) {
              const t = (near - p[2]) / (q[2] - p[2]);
              emit([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), near]);
            }
            if (q[2] >= near) emit(q);
            p = q;
          }
          if (out.length >= 6) poly(c, color, ...out);
          return;
        }
        // The common case avoids four temporary screen-space arrays per ribbon.
        const u = F / (A.d + A.dd * x1),
          v = F / (A.d + A.dd * x2);
        const p = F / max(0.2, far.d + far.dd * x2),
          q = F / max(0.2, far.d + far.dd * x1);
        const a = W * 0.5 + (A.r + A.rd * x1) * u,
          b = W * 0.5 + (A.r + A.rd * x2) * v;
        const d = W * 0.5 + (far.r + far.rd * x2) * p,
          e = W * 0.5 + (far.r + far.rd * x1) * q;
        if (max(a, b, d, e) < 0 || min(a, b, d, e) > W) return;
        c.fillStyle = color;
        c.beginPath();
        const over = y1 > 9 && y2 > 9,
          front = over ? -0.66 : 0.43,
          back = over ? 0.66 : -0.38;
        c.moveTo(a, horizon + (A.y - y1) * u + front);
        c.lineTo(b, horizon + (A.y - y2) * v + front);
        c.lineTo(d, horizon + (far.y - y2) * p + back);
        c.lineTo(e, horizon + (far.y - y1) * q + back);
        c.closePath();
        c.fill();
      };
      const bridge = tw21 && tw21Bridge(min(k, far.k));
      const inside = ridge && k >= 500 && k < 620;
      const express = tw && divided(this.world, k),
        near = n < 51;
      const east = this.course === 'taiwan' && k >= EAST_START && k <= EAST_END;
      const gallery =
        east &&
        ((k >= galleries[0][0] && k < galleries[0][1]) ||
          (k >= galleries[1][0] && k < galleries[1][1]));
      if (eleven) {
        if (shore(k) && !river(k)) {
          band(-8, -39, -0.1, -4, night ? '#41414c' : terraces(k) ? '#afa899' : '#819757');
          if (terraces(k))
            for (let j = 0; j < 5; j++) {
              const x = -12 - j * 3.5,
                y = 0.62 - j * 0.87 + 0.4 * sin(k * 0.24);
              band(x, x - 3.6, y, y + 0.2, night ? '#514f59' : '#c7bcb0');
              band(x - 3.6, x - 3.6, y + 0.2, y - 0.8, night ? '#373741' : '#736968');
            }
        }
        furniture.eastBridge(c, P, A, far, k, night);
      }
      if (cape) {
        if (onShore(k))
          band(-9, -38, -0.01, -4, night ? '#453943' : beach(k) ? '#e4bb73' : '#b69667');
        furniture.cape(c, P, A, k, night, t);
      }
      if (west) {
        if (overBay(k))
          for (const side of [-1, 1]) {
            const x = side * 7.78;
            for (const y of [0.94, 1.31]) band(x, x, y, y + 0.105, night ? '#24494c' : '#488678');
          }
        furniture.shoreline(c, P, A, k, night, t);
      }
      if (east) furniture.harbor(c, P, A, k, night);
      const timing = speed && furniture.boards.has(k);
      const elevated =
        express &&
        dir > 0 &&
        (this.course === 'freeway'
          ? k < 104 ||
            k > 2376 ||
            (k >= 505 && k < 669) ||
            (k >= 1952 && k < 2096) ||
            (k >= 2260 && k < 2350)
          : k < 44 || k > 3790 || (k >= 624 && k < 748) || (k >= 1496 && k < 1616));
      if (express) {
        if (!elevated && near && k % 3 === 0) {
          const side = sin(k * 0.6) > 0 ? 1 : -1;
          const [x, y, z] = P(A, side * (side < 0 ? 24.12 : 9.8));
          if (z < F * 0.18 && x >= -3 * z && x <= W + 3 * z) {
            const size = z * (1.1 + 1.05 * rand(k));
            c.globalAlpha = night ? 0.69 : 1;
            c.drawImage(this.pines[0], x - size * 1.66, y - size, size * 3.32, size * 1.34);
            c.globalAlpha = 1;
          }
        }
        band(-22.6, -7.46, 0, 0, road);
        if (near) {
          band(-21.08, -20.91, 0.01, 0.01, lin);
          band(-9.09, -8.92, 0.01, 0.01, '#f0bb3c');
          if (k % 4 < 2) {
            band(-17.1, -16.94, 0, 0, lin);
            band(-13.1, -12.94, 0, 0, lin);
          }
        }
        band(-22.55, -22.55, 0, 0.87, concrete);
      }
      for (const sign of [-1, 1]) {
        const x = sign * (tw21 ? half - 0.01 : 6.49);
        if (tw21) {
          band(x, sign * 6.55, -0.01, -0.05, night ? '#38393b' : '#857e70');
          if (bridge) {
            if (bridge === bridges[0] && sign < 0) {
              const t = (k - bridge.start) / (bridge.end - bridge.start);
              const h = 1.08 + 34 * (t - 0.5) ** 2;
              const red = night ? '#7f3529' : '#c53824';
              band(-10, -10, 0.35, 0.52, red);
              if (A.d - 10 * A.dd > 1) {
                const [u, v, z] = P(A, -10);
                if (k === bridge.start || k === bridge.end - 1) {
                  c.fillStyle = night ? '#5a5143' : '#d5c6ac';
                  for (const dx of [-1.3, 0.28])
                    c.fillRect(u + dx * z, v - 10 * z, 0.47 * z, 11 * z);
                  for (const h of [4.2, 6.62, 8.94])
                    c.fillRect(u - 1.3 * z, v - h * z, 2.04 * z, 0.52 * z);
                }
                c.fillStyle = red;
                if (k % 2 === 0) c.fillRect(u - 0.06 * z, v - h * z, 0.12 * z, (h + 0.35) * z);
                const [x, y] = P(
                  far,
                  -10,
                  1.08 + 34 * ((far.k - bridge.start) / (bridge.end - bridge.start) - 0.5) ** 2,
                );
                c.lineWidth = max(1, 0.15 * z);
                c.strokeStyle = red;
                c.beginPath();
                c.moveTo(u, v - h * z);
                c.lineTo(x, y);
                c.stroke();
              }
            }
          } else {
            const h = max(0, hillside(k, sign)) * 4.7;
            band(
              sign * 6.55,
              sign * 7.6,
              -0.05,
              h,
              night ? '#393c42' : k % 3 ? '#969587' : '#848477',
            );
            band(sign * 7.6, sign * 21, h, h * 2.8, night ? '#273328' : '#52643b');
          }
        } else if (express || speed || west || (eleven && river(k)))
          band(x, sign * 7.7, -0.01, -0.01, night ? '#303442' : '#585957');
        else
          band(
            x,
            sign * (inside ? 7.35 : 13),
            -0.03,
            -0.03,
            inside ? '#38373a' : night ? '#433a33' : '#867550',
          );
      }
      const asphalt = tw21 ? half + 0.02 : 6.52;
      band(-asphalt, asphalt, 0, 0, inside ? '#25252a' : road);
      if (speed) {
        if (near) {
          band(-4.17, -4.08, 0, 0, '#e6be77');
          band(4.08, 4.17, 0, 0, '#e6be77');
        }
        if (timing && k > 0 && A.d > 2) {
          const [x, y] = P(A, -6),
            [X, Y] = P(A, 6),
            z = F / A.d;
          c.strokeStyle = '#efeee4';
          c.lineWidth = max(1, z * 0.052);
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(X, Y);
          c.stroke();
        }
      } else if (tw21 || ali || eleven || cape || beiyi || alpine) {
        for (const x of [-0.16, 0.16]) band(x - 0.073, x + 0.073, 0.01, 0.01, '#f9be24');
      } else if (k % 4 < 2) {
        if (express) {
          band(-2.09, -1.94, 0, 0, lin);
          band(1.94, 2.09, 0, 0, lin);
        } else band(-0.073, 0.073, 0, 0, lin);
      }
      if (
        (tw21
          ? this.timingGates.has(k)
          : (k === 0 && !tw) || (east && (k === EAST_START || k === EAST_END))) &&
        A.d > 1
      ) {
        const blend = (t) => ({
          ...A,
          d: A.d + (far.d - A.d) * t,
          r: A.r + (far.r - A.r) * t,
          y: A.y + (far.y - A.y) * t,
        });
        const tiles = tw21 ? 9 : 12;
        for (let j = -tiles; j < tiles; j++)
          for (let row = 0; row < 3; row++) {
            const u = blend(row * 0.19),
              v = blend((row + 1) * 0.19),
              x = j * 0.5;
            const [a, b] = P(u, x),
              [e, f] = P(u, x + 0.5),
              [g, h] = P(v, x + 0.5),
              [l, o] = P(v, x);
            poly(c, (j + row) % 2 ? '#f3ebdb' : '#232830', a, b, e, f, g, h, l, o);
          }
      }
      for (const sign of [-1, 1]) {
        const x = sign * (tw21 ? this.world.barrier : 7.35);
        if (n < 30 && !inside) {
          if (express || speed) {
            band(sign * 0.61, sign * 1.18, 0, 0, '#0c0c1415');
            if (express) {
              band(sign * 2.86, sign * 3.4, 0, 0, '#0c0c1413');
              band(sign * 4.59, sign * 5.14, 0, 0, '#0c0c1413');
            }
          } else {
            band(sign * 2.1, sign * 2.75, 0, 0, '#0c0c1411');
            band(sign * 3.7, sign * 4.35, 0, 0, '#0c0c1411');
          }
        }
        if (n < 88)
          band(
            sign * (tw21 ? half - 0.6 : 5.93),
            sign * (tw21 ? half - 0.44 : 6.08),
            0,
            0,
            (tw || west) && sign < 0 ? '#ffcb40' : lin,
          );
        if (express && near && k % 4 === 3 && A.d > 2) {
          const [u, v, z] = P(A, sign * 2);
          c.fillStyle = night ? '#fff1b5' : '#d8d4be';
          c.fillRect(u - 0.055 * z, v, 0.11 * z, max(0.72, 0.028 * z));
        }
        if (alpine && k % 6 === 0 && A.d > 1 && n < 63) {
          const stud = (x) => {
            const [u, v, z] = P(A, x, 0.106);
            c.fillStyle = x ? '#eefbff' : '#ffda58';
            c.fillRect(u - z * 0.1, v, max(0.86, z * 0.2), max(0.76, z * 0.08));
            if (night && wet) c.fillRect(u - 0.04 * z, v + 0.13 * z, 0.08 * z, 0.14 * z);
          };
          stud(sign * 6.21);
          if (sign === 1) stud(0);
        }
        if (ridge && !inside && s.road.guide[k] < 49)
          band(sign * 6.18, sign * 6.94, 0, 0, k % 4 < 2 ? '#bc3824' : '#f5e9cf');
        if (inside) {
          if ((k === 500 && dir === 1) || (k === 619 && dir === -1)) {
            const [px, py, z] = P(A);
            if (z < F * 0.5) {
              c.save();
              c.translate(px, py);
              c.scale(z * sign, z);
              poly(
                c,
                '#6e655b',
                7.35,
                0,
                7.35,
                -4.65,
                4,
                -7.2,
                0,
                -7.45,
                0,
                -18,
                4,
                -20,
                9,
                -18,
                18,
                -21,
                36,
                0,
              );
              poly(
                c,
                '#ccc2ab',
                7.35,
                0,
                7.35,
                -4.65,
                4,
                -7.2,
                0,
                -7.45,
                0,
                -9.5,
                5,
                -9,
                9.5,
                -5.6,
                9.5,
                0,
              );
              poly(
                c,
                '#f2ae33',
                7.6,
                0,
                7.6,
                -4.7,
                4,
                -7.45,
                0,
                -7.7,
                0,
                -8.1,
                4,
                -7.85,
                8,
                -4.95,
                8,
                0,
              );
              c.restore();
            }
          }
          band(x, x, 0, 4.65, '#484749');
          band(x, x, 1.24, 1.44, '#ffb448');
          band(x, sign * 4, 4.65, 7.2, '#333338');
          band(sign * 4, 0, 7.2, 7.45, '#1c1e23');
          if (k % 4 < 2) band(sign * 3.37, sign * 3.79, 7.18, 7.18, '#ffe1ab');
        } else {
          const coast = tw21
            ? bridge || village(k) > 0.4 || hillside(k, sign) < -0.34
            : ali
              ? false
              : eleven
                ? river(k) || (shore(k) && sign < 0)
                : cape
                  ? onShore(k) && sign < 0
                  : beiyi
                    ? overlook(k) && sign === -1
                    : west
                      ? overBay(k) || (k > 875 && k < 2113 && sign < 0)
                      : tw
                        ? this.course === 'taiwan' && k > 1720 && k < 3710 && sign === 1
                        : sign === -1 && (k < 360 || k > 1260);
          const i = sign === 1 ? k : k + 10000;
          if (express || speed) furniture.verge(c, P, A, k, sign, night, W, t, this.quality);
          if (beiyi && sign < 0 && k >= 540 && k < 580) {
            band(-7.8, -23, -0.12, 0.7, night ? '#334136' : '#67813c');
            furniture.shipai(c, P, A, k, night);
          }
          const railway = ali && sign < 0 && k >= 876 && k <= 951,
            teaHouse = ali && sign > 0 && k >= 390 && k <= 417;
          const garden = ali
            ? sign > 0
              ? k < 320 || (k > 2160 && k < 2460)
              : k >= 315 && k < 540
            : beiyi && tea(k) && sign === 1;
          const mihu = ali && sign < 0 && k >= 558 && k < 615;
          if (mihu) {
            band(-7.65, -23, -0.14, -0.21, night ? '#33452d' : '#739248');
            if (k >= 590 && k < 592) {
              band(-10, -10, 0, 1.27, '#55301b');
              band(-9.25, -14, 5.15, 6.9, '#363c3b');
            }
            furniture.mihu(c, P, A, k, night);
          } else if (railway) {
            band(-8, -18, 0, 0, night ? '#3c383a' : '#958679');
            for (const x of [-11.58, -10.82]) band(x, x - 0.1, 0.08, 0.08, '#c6c0b5');
            if (k >= 907 && k <= 921) {
              const vermilion = night ? '#712525' : '#c82a1b',
                cream = night ? '#83715c' : '#ffedc6',
                glass = night ? '#fdd88c' : '#22303a';
              band(-9.84, -9.84, 0.45, 2.46, vermilion);
              band(-9.84, -9.84, 2.46, 3.96, cream);
              if (k % 5) band(-9.83, -9.83, 2.57, 3.51, glass);
              band(-9.84, -12.56, 3.96, 3.96, '#57575a');
              if (k === 907 && A.d > 1) {
                const [u, v, z] = P(A, -11.2);
                c.save();
                c.translate(u, v);
                c.scale(z, z);
                c.fillStyle = vermilion;
                c.fillRect(-1.36, -3.96, 2.72, 3.51);
                c.fillStyle = cream;
                c.fillRect(-1.36, -3.89, 2.72, 1.52);
                for (const x of [-1.14, 0.08]) {
                  c.fillStyle = glass;
                  c.fillRect(x, -3.63, 1.06, 1.04);
                  c.fillStyle = '#fff4dc';
                  c.fillRect(x + 0.41, -1.71, 0.24, 0.24);
                }
                c.strokeStyle = cream;
                c.lineWidth = 0.16;
                c.beginPath();
                c.moveTo(-1.36, -2.29);
                c.lineTo(0, -1.7);
                c.lineTo(1.36, -2.29);
                c.stroke();
                c.restore();
              }
            }
          } else if (teaHouse) {
            band(8, 23, 0, 0, night ? '#34333d' : '#a0978a');
            if (k >= 398 && k <= 408) {
              band(12, 12, 0, 4.2, night ? '#5c2924' : '#99432d');
              band(10, 15, 4.2, 5.6, '#323839');
              if (k % 3) band(11.98, 11.98, 0.91, 3.12, night ? '#ffd783' : '#e1ad64');
              if (k === 398 && A.d > 1) {
                const [u, v, z] = P(A, 15);
                c.save();
                c.translate(u, v);
                c.scale(z, z);
                c.fillStyle = night ? '#602921' : '#88371e';
                c.fillRect(-3, -4.2, 7, 4.2);
                poly(c, '#3e3b34', -5, -4.2, 0, -5.6, 5, -4.2);
                c.fillStyle = '#ffebbc';
                c.textAlign = 'center';
                c.font = 'bold 1.1px sans-serif';
                c.fillText('石棹茶坊', 0.5, -2.4, 6);
                c.restore();
              }
            }
          } else if (alpine) {
            const h = bankHeight(k, sign);
            band(sign * 10, sign * 13, 0.1, h * 0.47, night ? '#45424b' : '#867e6d');
            band(sign * 13, sign * 21, h * 0.47, h, night ? '#394037' : '#82924b');
            band(sign * 21, sign * 34, h, 1.43 * h - 1, night ? '#302e35' : '#96954d');
            if (sign === 1 && k === lookoutIndex) furniture.lookout(c, P, A, night);
            if (sign === 1 && k === lodgeIndex && A.d > 12) {
              const [u, v, z] = P(A, 20);
              c.save();
              c.translate(u, v);
              c.scale(z, z);
              c.fillStyle = night ? '#726565' : '#ebdfc5';
              c.fillRect(-6, -9, 12, 10);
              poly(c, night ? '#81352f' : '#be3622', -7, -8.6, 0, -12.4, 7, -8.6);
              c.fillStyle = night ? '#ffcf6b' : '#354c58';
              for (const x of [-4, 0, 4])
                for (let l = 0; l < 3; l++) c.fillRect(x - 1, -2.25 - l * 3, 2, 1.4);
              c.restore();
            }
            if (k % 18 === 0 && A.d > 2) {
              const [u, v, z] = P(A, 7.67 * sign);
              c.fillStyle = '#f0e7db';
              c.fillRect(u, v - 2.48 * z, 0.11 * z, 2.4 * z);
              c.fillStyle = '#ef3929';
              for (let j = 1.08; j < 2.4; j += 0.43)
                c.fillRect(u, v - (j + 0.21) * z, 0.12 * z, 0.21 * z);
              c.fillStyle = '#f5fcff';
              c.fillRect(u - 0.05 * z, v - 2.48 * z, max(1, 0.22 * z), max(0.8, 0.17 * z));
            }
          } else if (cape && sign === 1 && cliff(k) && A.d > 3 && far.d > 3) {
            furniture.cliffs(c, P, A, far, night);
          } else if (garden) {
            for (let j = 6; j >= 0; j--) {
              const x = 8.7 + j * 2,
                h = 0.1 + j * 0.8;
              band(
                sign * (x + 0.35),
                sign * (x + 1.5),
                h + 0.94,
                h + 1.35,
                night ? '#253b2a' : '#88a842',
              );
              band(sign * x, sign * (x + 0.35), h, h + 0.94, night ? '#1d2b25' : '#435f30');
            }
          } else if ((!cape || (!inlet(k) && !beach(k))) && !coast && !express && !speed && !west) {
            const h = (t) => 5 + 4 * sin(t * 0.055) + 2 * sin(t * 0.024);
            const p = P(A, sign * 11, -0.15),
              q = P(far, sign * 11, -0.15),
              r = P(far, sign * 17, h(far.k)),
              t = P(A, sign * 17, h(A.k));
            poly(
              c,
              night ? '#373440' : k % 3 ? '#85745d' : '#907e62',
              p[0],
              p[1] + 1,
              q[0],
              q[1],
              r[0],
              r[1],
              t[0],
              t[1],
            );
          }
          if (
            !mihu &&
            !railway &&
            !teaHouse &&
            !(beiyi && sign < 0 && k >= 536 && k < 581) &&
            (!eleven || !coast) &&
            (!cape || (!coast && !inlet(k) && !beach(k) && !cliff(k))) &&
            (!alpine || k < 167 || k > 2230) &&
            !garden &&
            !bridge &&
            (!tw21 || (village(k) < 0.4 && !clearVerge(k, sign))) &&
            !speed &&
            (!west || (!coast && !(sign > 0 && k >= 30 && k <= 72))) &&
            k % (west ? 12 : express ? 7 : 3) === 0 &&
            (!coast || rand(i) > 0.8)
          ) {
            const [px, py, z] = P(
              A,
              sign * ((express ? (sign < 0 ? 28.2 : 14.5) : 10.3) + rand(i) * (express ? 5 : 3)),
            );
            if (px > -z * 5 && px < W + z * 5 && z < F * 0.42) {
              const size = z * (express ? 5 + rand(i * 2) * 6 : 6 + rand(i * 2) * 9);
              c.globalAlpha = night ? 0.66 : 1;
              const flower =
                ali &&
                k % 6 === 0 &&
                (k < 66 || (k > 720 && k < 930) || (k > 1120 && k < 1400) || k > 2450);
              const width = size * (flower ? 0.92 : 0.62);
              c.drawImage(
                flower ? furniture.blossoms() : this.pines[coast ? 0 : k % 2],
                px - width / 2,
                py - size,
                width,
                size,
              );
              c.globalAlpha = 1;
            }
          }
          if (express && sign < 0) furniture.opposing(c, P, A, far, dir, W, t);
          if (express && sign > 0) {
            // Dual deck in the built-up west coast sections. The parapet, deck
            // underside and support legs follow the same projected road sample.
            if (elevated && A.d > 1 && far.d > 1) {
              if (k % 10 === 0 && A.d > 4) {
                const [u, v, z] = P(A, 14.2);
                if (z < F * 0.2 && u < W + 3 * z && u > -3 * z) {
                  c.fillStyle = night ? '#333643' : '#b2aaa0';
                  c.fillRect(u - z, v - 11.8 * z, 2 * z, 12.8 * z);
                  c.fillStyle = night ? '#212633' : '#878174';
                  c.fillRect(u + 0.46 * z, v - 11.8 * z, 0.55 * z, 12.8 * z);
                  c.fillRect(u - 2.48 * z, v - 11.7 * z, 4.96 * z, 1.2 * z);
                }
              }
              band(8.95, 19.45, 13.2, 13.2, night ? '#232633' : '#676562');
              band(11.16, 17.4, 11.45, 11.45, night ? '#121928' : '#494744');
              band(10.5, 11.16, 13.2, 11.45, night ? '#242631' : '#928d83');
              band(8.95, 8.95, 13.13, 14.54, night ? '#545c69' : '#c3c1b8');
            }
            const walls =
              this.course === 'freeway'
                ? (k >= 24 && k < 68) || (k >= 150 && k < 210) || k % 340 > 240
                : k % 340 < 96;
            if (walls && n < 106) {
              band(8.36, 8.36, 0.81, 4.23, night ? '#455767' : '#92b4c2');
              if (near) {
                band(8.36, 8.36, 1.18, 2.18, night ? '#202d45' : '#47738a');
                band(8.36, 8.36, 3.17, 4.21, night ? '#202d45' : '#47738a');
                const [u, v, z] = P(A, 8.36);
                if (z < F * 0.36) {
                  c.fillStyle = posts;
                  c.fillRect(u, v - 4.28 * z, z * 0.125, 3.65 * z);
                }
              }
            }
          }
          if (tw21 && sign < 0 && Math.abs(k - tw21Lookout) < 6) {
            band(x, -12, -0.01, -0.05, night ? '#413b3a' : '#ad9477');
            band(-11.6, -11.6, 0.82, 0.96, night ? '#342d29' : '#78553a');
          }
          if (tw21 && sideRoad(min(k, far.k), sign)) {
            band(x, sign < 0 ? -22 : 28, -0.01, -0.03, night ? '#393c42' : '#737376');
            continue;
          }
          if (!express && !speed && !west && (!tw21 || village(k) < 0.5) && k % 2 === 0) {
            const [px, py, z] = P(A, x);
            c.fillStyle = posts;
            c.fillRect(px, py - 0.94 * z, max(0.7, z * 0.15), 0.94 * z);
            if (k % 6 === 0) {
              c.fillStyle = sign === 1 ? '#fe6335' : '#fff1cc';
              c.fillRect(px, py - z, max(1, z * 0.18), max(0.7, z * 0.27));
            }
          }
          if (
            !speed &&
            (!tw21 ||
              (!bridge &&
                village(k) < 0.5 &&
                !kilometrePosts.has(k) &&
                !(sign < 0 && Math.abs(k - forestJunction) <= 4))) &&
            k % 6 === 0 &&
            s.road.guide[k] < 43
          ) {
            const next = sample(k + dir * 5),
              curve = (next.rd * A.dd - next.dd * A.rd) * dir;
            if (sign * curve < 0) {
              const [px, py, z] = P(A, sign * (tw21 ? 6 : 8), 1.16);
              c.fillStyle = posts;
              c.fillRect(px - 0.09 * z, py, 0.18 * z, 1.22 * z);
              c.fillStyle = tw21 ? '#ffc337' : '#162331';
              c.fillRect(px - z, py - z * 1.4, 2 * z, z * 1.4);
              for (const b of tw21 ? [0] : [-0.5, 0.4]) {
                const r = px + z * b,
                  f = -sign * dir * z;
                poly(
                  c,
                  tw21 ? '#16191b' : '#ffbd36',
                  r - f * 0.44,
                  py - 1.4 * z,
                  r,
                  py - 1.4 * z,
                  r + f * 0.6,
                  py - 0.7 * z,
                  r,
                  py,
                  r - f * 0.44,
                  py,
                  r + f * 0.16,
                  py - 0.7 * z,
                );
              }
            }
          }
        }
        if (bridge) {
          band(x, x, -0.12, 0.68, left);
          band(x, x, 0.8, 0.93, concrete);
          band(x, x, 1.12, 1.25, concrete);
        } else if (tw21 && village(k) > 0.5) {
          band(x, x, 0.01, 0.17, concrete);
        } else if (express || speed || west) {
          band(x, x, 0, 0.89, concrete);
          if (near) {
            band(x, x, 0.02, 0.23, border);
            band(x, x + sign * 0.38, 0.89, 0.89, night ? '#78808a' : '#d8d7ce');
            if (speed && k % 8 < 4) band(x, x, 0.34, 0.58, '#f95c1a');
            if (!speed && k % 8 === 0) {
              const [u, v, z] = P(A, x, 0.9);
              if (z < F * 0.34) {
                c.fillStyle = posts;
                c.fillRect(u, v - 0.18 * z, 0.2 * z, 0.18 * z);
                c.fillStyle = sign > 0 ? '#ff812f' : '#ffdf84';
                c.fillRect(u + 0.03 * z, v - 0.16 * z, 0.14 * z, 0.13 * z);
              }
            }
          }
        } else {
          band(x, x, 0.31, 0.87, posts);
          band(x, x, 0.47, 0.56, left);
          band(x, x, 0.72, 0.88, left);
        }
      }
      if (gallery) {
        band(-7.2, 7.2, 0, 0, '#0b1a3061');
        band(-8.24, -8.24, 0, 6.27, k % 3 ? '#6a6964' : '#83817d');
        band(-8.23, -8.23, 1, 1.3, '#efa833');
        band(-8.4, 8.4, 6.27, 6.27, k % 3 ? '#44474d' : '#393c41');
        if (k % 3 === 1 && A.d > 1) {
          for (const side of [-1, 1]) band(side * 4.4, side * 4.87, 6.22, 6.22, '#ffe3ae');
          const [u, v, z] = P(A, 8.21);
          c.save();
          c.translate(u, v);
          c.scale(z, z);
          c.fillStyle = concrete;
          c.fillRect(-0.56, -6.3, 1.12, 6.5);
          c.fillStyle = border;
          c.fillRect(0.13, -6.3, 0.46, 6.5);
          c.fillStyle = '#1c2532';
          c.fillRect(-0.59, -2, 1.18, 1.32);
          c.fillStyle = '#edb136';
          for (let j = 0; j < 3; j++) c.fillRect(-0.59, -1.97 + j * 0.4, 1.18, 0.19);
          c.restore();
        }
        if ((k === galleries[0][0] || k === galleries[1][0]) && A.d > 1) {
          const [u, v, z] = P(A);
          c.fillStyle = concrete;
          c.fillRect(u - 9 * z, v - 7.8 * z, 18 * z, 2 * z);
          c.fillStyle = posts;
          c.fillRect(u - 9 * z, v - 6.2 * z, 18 * z, 0.4 * z);
          c.fillStyle = '#eca931';
          for (let j = -8; j <= 8; j++)
            c.fillRect(u + (j - 0.23) * z, v - 6.2 * z, 0.46 * z, 0.4 * z);
        }
      }
      if (elevated && !night && n < 62) {
        band(-6.47, 2.28, 0, 0, '#0c12223d');
        band(2.28, 2.57, 0, 0, '#0c12221d');
      }
      if (
        !inside &&
        n < 36 &&
        n > 1 &&
        (ridge ? k % 13 === 5 : speed ? k % 24 === 0 : k % 16 === 0) &&
        !night
      ) {
        const U = P(A, 6.47),
          V = P(far, 6.47),
          Q = P(sample(k + dir * 4), -6.47),
          R = P(sample(k + dir * 5), -6.47);
        if (Q[2] < F * 0.18) poly(c, '#1a1d2a3e', U[0], U[1], V[0], V[1], R[0], R[1], Q[0], Q[1]);
      }
      if (furniture) {
        if (!night && n > 0 && n < 90 && express && furniture.bridges.has(k)) {
          const p = P(A, -7),
            q = P(A, 7),
            b = sample(k + dir * 4);
          if (b.d > 1) {
            const u = P(b, 7),
              v = P(b, -7);
            poly(c, '#11182963', p[0], p[1], q[0], q[1], u[0], u[1], v[0], v[1]);
          }
        }
        furniture.portal(c, P, A, k, night);
        if (tw21 && this.targets.has(k)) flatBonusGate(c, P, A, this.targets.get(k));
      } else if ((k === 24 || k === 650 || k === 1250) && A.d > 2) {
        const [x, y, z] = P(A);
        c.fillStyle = '#19232c';
        for (const sign of [-1, 1])
          c.fillRect(x + z * (sign * 8 - 0.35), y - 7.4 * z, 0.7 * z, 7.4 * z);
        c.fillRect(x - z * 8.4, y - 7.4 * z, 16.8 * z, 2 * z);
        c.fillStyle = '#ff7230';
        c.fillRect(x - z * 8.4, y - 5.48 * z, 16.8 * z, 0.12 * z);
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        c.font = 'italic 900 ' + 1.52 * z + 'px sans-serif';
        c.fillText('RIVIERA  CORSA', x, y - 5.95 * z, 15 * z);
      }
      for (const { o, i } of cars)
        if (k === i && !o.finished) {
          const dx = o.x - X,
            dz = o.z - Z,
            depth = dx * sn - dz * cs;
          if (depth < 1) continue;
          const size = F / depth;
          if (o.traffic) {
            drawTraffic(
              c,
              W * 0.5 + size * (dx * cs + dz * sn),
              horizon + size * (Y - o.y),
              size,
              o,
              dir > 0,
            );
            continue;
          }
          c.save();
          if (o.ghost) c.globalAlpha = 0.42;
          c.filter =
            ['hue-rotate(183deg)', 'saturate(10%)', 'hue-rotate(62deg)'][
              cars.findIndex((a) => a.o === o)
            ] || 'none';
          drawBody(
            c,
            W * 0.5 + size * (dx * cs + dz * sn),
            horizon + size * (Y - o.y),
            size * 2.27,
            o,
            dir > 0 ? 'rear' : 'front',
            g,
          );
          c.restore();
        }
    }
    const fade = grad(
      c,
      horizon - H * 0.035,
      horizon + H * 0.18,
      '#b4d6eb00',
      night ? '#92899913' : '#b8d9ed3d',
      '#b4d6eb00',
    );
    c.fillStyle = fade;
    c.fillRect(0, 0, W, H);
    c.fillStyle = this.grain;
    c.fillRect(0, clamp(horizon - H * 0.02, 0, H), W, H);
    if (wet) {
      c.strokeStyle = '#dcecf93b';
      c.lineWidth = 1.08;
      c.beginPath();
      for (let j = 0; j < 120; j++) {
        const x = W * rand(j + 300),
          y = H * wrap(rand(j) + s.time * (1 + rand(j + 17)), 1);
        c.moveTo(x, y);
        c.lineTo(x + 2, y + H * 0.028);
      }
      c.stroke();
    }
    if ((night || (ridge && wrap(m, N) >= 500 && wrap(m, N) < 620)) && s.lights) {
      const far = s.high ?? g.high;
      c.save();
      c.beginPath();
      c.rect(0, horizon, W, H);
      c.clip();
      for (const side of [-1, 1]) {
        c.save();
        c.translate(
          W * 0.5 + side * H * 0.093,
          max(0, horizon + H * (far ? 0.08 : side > 0 ? 0.15 : 0.19)),
        );
        c.scale(H * (far ? 0.34 : 0.29), H * (far ? 0.29 : 0.17));
        const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        glow.addColorStop(0, far ? '#fff5d940' : '#ffeca82c');
        glow.addColorStop(1, '#fff2b400');
        c.fillStyle = glow;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
      c.restore();
    }
    if (photo) {
      const view =
        cos(look) < -0.6
          ? 'front'
          : abs(sin(look)) > 0.81
            ? 'side'
            : abs(sin(look)) > 0.25
              ? 'chase'
              : 'rear';
      const w = min(W * 0.91, H * (['chase', 'side'].includes(view) ? 1.26 : 0.68));
      drawBody(c, W * 0.5, H * 0.785, w / this.zoom, s, view, g);
    } else if (cam < 2) {
      const width = min(W * 0.61, F * (cam ? 0.228 : 0.342));
      const view = cos(look) < -0.5 ? 'front' : abs(sin(look)) > 0.72 ? 'side' : 'rear';
      const bottom = min(H * 0.826, max(H * 0.64, horizon + F * 0.424));
      drawBody(
        c,
        W * 0.5,
        bottom + s.rumble * 1.8 * sin(s.time * 111),
        view === 'side' ? min(width * 2.16, W * 0.83) : width,
        s,
        view,
        g,
      );
    } else if (cam === 2) drawDash(c, W, H, s, g);
    else if (cam === 4) drawBody(c, W * 0.5, H, W, s, 'hood', g);
    c.restore();
  }
}
