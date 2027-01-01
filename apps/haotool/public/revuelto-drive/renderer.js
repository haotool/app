import { mesh } from './mesh.js';
import { drawRoad } from './road-view.js';
import { profile } from './terrain.js';
import { drawHud } from './hud.js';
import { clamp } from './math.js';
const { sin, cos, min, max, abs, PI, round } = Math;
export function createRenderer(canvas, find, set) {
  const main = canvas.getContext('2d');
  let ctx = main;
  const off = document.createElement('canvas'),
    back = document.createElement('canvas');
  let skyKey = '',
    mirrorKey = -1;
  function fill(c, x, y, w, h) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function oval(c, x, y, w, h) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, PI * 2);
    ctx.fill();
  }

  function poly(c, points, seam = false) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
    if (seam) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 0.54;
      ctx.stroke();
    }
  }
  function line(color, width, pts) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  function grad(y, h, ...colors) {
    const f = ctx.createLinearGradient(0, y, 0, h);
    colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
    return f;
  }
  function word(s, x, y, sz, color = '#fff', align = 'left') {
    ctx.font = '700 ' + sz + 'px system-ui';
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  }

  const shells = new Map(),
    sprites = new Map();
  const tools = { ctx, fill, word, line, poly, grad, oval };
  function resize({ width, height, dpr }) {
    canvas.width = round(width * dpr);
    canvas.height = round(height * dpr);
    main.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    mirrorKey = -1;
    skyKey = '';
  }
  function render(frame) {
    const { config, state: a, geometry, viewport, mode, mirror } = frame;
    const { width: W, height: H, dpr } = viewport;
    const { car, route: rt, wet } = config,
      ci = car.id,
      ri = rt.id;
    const { roadX } = geometry;
    if (!shells.has(ci)) shells.set(ci, mesh(car));
    function renderBody(cx, cy, k, yaw, pitch, stop) {
      const u = cos(yaw),
        v = sin(yaw),
        a = cos(pitch),
        b = sin(pitch);
      function project([x, y, z]) {
        let r = x * u - z * v,
          d = z * u + x * v;
        return [cx + r * k, cy - (a * y + b * d) * k, d * a - y * b];
      }
      const list = shells
        .get(ci)
        .map(([c, pts]) => {
          const pp = pts.map(project);
          return [pp.reduce((sum, p) => sum + p[2], 0) / pp.length, c, pp];
        })
        .sort((a, b) => b[0] - a[0]);

      for (let [, c, pp] of list) {
        if (c === 'stop' && !stop) continue;
        if (c === 'led' || c === 'stop') {
          ctx.shadowColor = '#ff3517';
          ctx.shadowBlur = stop ? 15 : 5;
          c = stop ? '#ffdfab' : '#ff4231';
        }
        poly(c, pp, true);
        ctx.shadowBlur = 0;
      }
    }
    function vehicle(x, y, k, yaw, pitch, stop, garage = false) {
      const sy = sin(yaw),
        cy = cos(yaw),
        sp = sin(pitch),
        u = car.w * 0.49,
        v = car.l * 0.49;
      function ground(dx, z) {
        return [x + (dx * cy - z * sy) * k, y - (z * cy + dx * sy) * k * sp];
      }
      function shadow(x, y, w, h, dark) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(w, h);
        const g = ctx.createRadialGradient(0, 0, 0.16, 0, 0, 1);
        g.addColorStop(0, 'rgba(1,9,17,' + dark + ')');
        g.addColorStop(0.55, 'rgba(4,13,22,' + dark * 0.73 + ')');
        g.addColorStop(1, 'rgba(6,14,23,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
      const light = wet ? 0.22 : 0.53;
      shadow(x - k * 0.42, y + 0.17 * k, k * (1.68 + abs(sy)), k * (0.28 + abs(cy) * 0.79), light);
      for (let n = 0; n < 4; n++) {
        const d = n * 0.078;
        poly('#02081329', [
          ground(-u - d, -v - d),
          ground(u + d, -v - d),
          ground(u + d, v + d),
          ground(-u - d, v + d),
        ]);
      }
      for (let side of [-1, 1])
        for (let front of [-1, 1]) {
          const [X, Y] = ground(
            side * u * 0.92,
            front * car.ax * 0.5 + (ci === 1 ? -0.03 : (0.025 * car.l) / 4.495),
          );
          shadow(X, Y, k * 0.34, k * 0.104, 0.95);
        }
      if (garage) {
        renderBody(x, y, k, yaw, pitch, stop);
        return;
      }
      const ang = round(yaw * 32),
        id = ci + '_' + ang + '_' + +stop;
      let bmp = sprites.get(id);
      if (!bmp) {
        bmp = document.createElement('canvas');
        bmp.width = 324;
        bmp.height = 260;
        const main = ctx;
        ctx = bmp.getContext('2d');
        renderBody(162, 178, 78, ang / 32, 0.31, stop);
        ctx = main;
        if (sprites.size >= 14) sprites.delete(sprites.keys().next().value);
        sprites.set(id, bmp);
      }
      ctx.drawImage(bmp, x - (162 * k) / 78, y - (178 * k) / 78, (324 * k) / 78, (260 * k) / 78);
    }

    function sky() {
      const key = ri + ':' + wet + ':' + W + '/' + H + '/' + dpr;
      if (key !== skyKey) {
        skyKey = key;
        off.width = round(W * dpr);
        off.height = round(H * dpr);
        ctx = off.getContext('2d');
        ctx.scale(dpr, dpr);
        const y = H * 0.36;
        fill(
          wet
            ? grad(0, y, '#263947', '#92a4b0', '#c6cdbc')
            : ri === 5
            ? grad(0, y, '#4293ad', '#b2dbde', '#ffebc7')
            : ri === 4
            ? grad(0, y, '#645982', '#fc9070', '#ffe19d')
            : ri === 2
            ? grad(0, y, '#14598c', '#90ccf2', '#e0f0ff')
            : grad(0, y, '#307b9e', '#f4cfac', '#ffeac5'),
          0,
          0,
          W,
          H,
        );
        const glow = ctx.createRadialGradient(
          0.761 * W,
          0.21 * H,
          0,
          0.761 * W,
          0.21 * H,
          0.44 * H,
        );
        glow.addColorStop(0, '#fff7cfde');
        glow.addColorStop(1, '#ffe4ad00');
        fill(glow, 0, 0, W, y);
        oval('#fffbe3', 0.761 * W, 0.21 * H, 0.044 * H, 0.044 * H);
        fill(
          ri === 5
            ? grad(y, H, '#84bbba', '#236a7a', '#143c45')
            : ri === 4
            ? grad(y, H, '#9e7794', '#276277', '#113a58')
            : ri === 3
            ? grad(y, H, '#5c99b1', '#087587', '#054e65')
            : grad(y, H, '#657859', '#29403b'),
          0,
          y,
          W,
          H,
        );
        for (let layer = 0; layer < 5; layer++) {
          const p = [[0, y + 8]];
          for (let j = 0; j <= 180; j++) {
            const t = j / 180,
              off = 4.7 * layer;
            const h =
              (ri === 2 ? 0.29 : ri === 1 ? 0.269 : rt.start != null ? 0.234 : 0.17) - layer * 0.03;
            const ridge =
              0.88 +
              0.34 * cos(t * 7.4 + off) +
              0.21 * sin(t * 20 + off) +
              0.091 * cos(t * 52 + off) +
              0.046 * sin(t * 122 + off) +
              0.022 * sin(t * 351);
            p.push([
              W * t,
              y +
                3 -
                H *
                  h *
                  ridge *
                  (rt.start != null
                    ? 0.83 + 0.26 * cos(t * 6 + layer * 0.45)
                    : ri === 5
                    ? 0.8 + 0.25 * cos(t * 6)
                    : ri >= 3
                    ? max(0, 1 - (ri === 4 ? 1.65 : 1.36) * t)
                    : 1),
            ]);
          }
          p.push([W, y + 8]);
          poly(
            (ri === 2
              ? ['#a4bfd7', '#789bc3', '#5b7f9b', '#416782', '#40576b']
              : ['#aea899', '#8e9892', '#697f7f', '#446567', '#274c48'])[layer],
            p,
          );
          if (ri === 2 && layer === 2)
            for (let j = 0; j < 100; j++)
              oval(
                '#f5fcff65',
                (W * j) / 100,
                y - H * (0.108 + 0.033 * sin(j * 0.147) + 0.025 * cos(j)),
                W * 0.06,
                H * 0.035,
              );
        }
        if (ri === 5) {
          for (let j = 0; j < 4; j++) {
            const u = 1 - j * 0.091;
            oval(
              ['#bbd4d0', '#97b6a7', '#4e8c83', '#31695d'][j],
              u * W,
              y + H * 0.017,
              W * 0.117,
              H * (0.048 - j * 0.007),
            );
          }
          for (let j = 0; j < 148; j++)
            fill(
              '#c7ffff5c',
              W * (0.46 + 0.53 * abs(sin(j * 78))),
              y + H * (0.041 + j * 0.0022),
              W * (0.005 + 0.021 * abs(cos(j * 33))),
              1,
            );
          for (let j = 0; j < 3; j++) {
            const x = W * (0.685 + j * 0.106),
              v = y + H * (0.08 + 0.062 * j),
              k = H * (0.023 + j * 0.009);
            poly('#eee5cd', [
              [x - k * 1.75, v],
              [x + 1.6 * k, v],
              [x + k, v + 0.44 * k],
              [x - k, v + 0.44 * k],
            ]);
            fill('#144758', x - k, v - 0.54 * k, k * 2, 0.54 * k);
            fill('#fff4d2', x - 1.13 * k, v - 0.68 * k, k * 2.26, k * 0.16);
            fill('#d6ffff7f', x - 2 * k, v + 0.58 * k, k * 4, 0.1 * k);
          }
        }
        if (ri === 4) {
          for (let i = 0; i < 110; i++) {
            const h = i * 0.0037;
            fill(
              '#ffd4978c',
              W * (0.76 + (0.012 + h * 0.25) * sin(i * 16)),
              y + H * (0.018 + h),
              W * (0.012 + h * 0.23) * (0.65 + 0.5 * cos(i * 6.14)),
              1.3,
            );
          }
          for (let i = 0; i < 9; i++) {
            const x = W * (0.57 + 0.057 * i),
              v = y + H * (0.032 + 0.018 * sin(i * 3.5));
            poly('#464160', [
              [x, v],
              [x + 0.021 * W, v],
              [x + 0.017 * W, v + 0.007 * H],
              [x + 0.003 * W, v + 0.007 * H],
            ]);
            fill('#f7e7be', x + 0.008 * W, v - 0.009 * H, 0.006 * W, 0.009 * H);
          }
        }
        if (ri === 3)
          for (let i = 0; i < 30; i++)
            fill(
              '#faf6dd54',
              W * (0.765 + 0.046 * sin(i * 31)),
              y + i * H * 0.006,
              W * 0.039 * (1 + cos(i)),
              1,
            );
        if (ri === 0)
          for (let i = 0; i < 57; i++) {
            const h = H * (0.03 + 0.052 * abs(sin(18 * i)));
            fill('#476070', (W * i) / 57, y - h, W / 54, h + 2);
            for (let j = 0; j < 5; j++)
              fill('#b7d6db88', (W * i) / 57 + 1, y - h + 2 + j * 4, W / 70, 0.9);
          }
        ctx = main;
      }
      ctx.drawImage(off, 0, 0, W, H);
    }
    function trafficCar(c, pos, reverse = false) {
      const [x, y, q] = pos;
      if (x < -2 * q || x > W + 2 * q || q < 0.5) return;
      const paint = ['#c1cdd5', '#e6e8dd', '#416d89', '#c54830', '#ece6d3', '#727883', '#f7b833'][
        c.id % 7
      ];
      const van = c.id % 5 === 2,
        h = van ? 2 : 1.5,
        w = van ? 1 : 0.91;
      const P = (X, Y) => [x + X * q, y - Y * q],
        block = (C, X, Y, U, V) => fill(C, x + X * q, y - Y * q, U * q, V * q);
      oval('#03091692', x - 0.14 * q, y, 1.37 * q, 0.2 * q);
      for (let s of [-1, 1]) block('#10181c', s * 0.76 - 0.12, 0.46, 0.24, 0.46);
      poly(grad(y - h * q, y, paint, paint, '#26313d'), [
        P(-w, 0.2),
        P(-w, 0.97),
        P(-0.706, h),
        P(0.706, h),
        P(w, 0.97),
        P(w, 0.2),
      ]);
      poly('#173143', [P(-0.764, 0.93), P(-0.64, h - 0.069), P(0.64, h - 0.069), P(0.764, 0.93)]);
      block('#b4d3db77', -0.63, h - 0.12, 1.16, 0.073);
      block('#101f27', -w, 0.37, w * 2, 0.134);
      block('#f6f7dd', -0.214, 0.58, 0.428, 0.15);
      for (let s of [-1, 1]) {
        const turn = c.signal === s && (a.t + c.id * 0.07) % 0.68 < 0.365;
        if (turn || c.brake) {
          ctx.shadowBlur = turn ? 9 : 5;
          ctx.shadowColor = turn ? '#ff9c10' : '#fa2100';
        }
        block(
          turn ? '#ffd83d' : reverse ? '#fdfade' : c.brake ? '#ff8877' : '#b61d22',
          s * 0.67 - 0.202,
          0.831,
          0.404,
          0.144,
        );
        if (turn) block('#ff9217', s * 0.815 - 0.077, 0.94, 0.154, 0.306);
        ctx.shadowBlur = 0;
      }
    }
    function rear() {
      if (!mirror) return;
      const w = clamp(W * 0.266, 106, 230),
        h = min(52, w * 0.243),
        left = (W - w) * 0.5;
      const tick = ri + ':' + Math.floor(a.t * 15);
      if (tick !== mirrorKey) {
        mirrorKey = tick;
        if (back.width !== round(w * 1.25) || back.height !== round(h * 1.25)) {
          back.width = round(w * 1.25);
          back.height = round(h * 1.25);
        }
        ctx = back.getContext('2d');
        ctx.setTransform(1.25, 0, 0, 1.25, 0, 0);
        fill(grad(0, h, '#6388a4', '#d3d9ca', '#435649'), 0, 0, w, h);
        const rearX = rt.start != null ? profile().project(rt.start + a.s) : null;
        const proj = (z, x) => {
          const m = (0.53 * w) / (a.s - z + 3.6);
          return [
            w * 0.5 +
              (x -
                a.x +
                (rearX ? rearX(rt.start + z) : roadX(z) - roadX(a.s) + (a.s - z) * roadX(a.s, 1))) *
                m,
            h * 0.347 + 2.03 * m,
            m,
          ];
        };
        const bound = rt.wall + 1;
        for (let z = Math.floor(a.s / 10) * 10 - 100; z <= a.s; z += 10) {
          const e = min(a.s, z + 10);
          poly('#414c53', [proj(z, -bound), proj(z, bound), proj(e, bound), proj(e, -bound)], true);
          for (let j of [-bound, bound]) line('#e4eeea', 1, [proj(z, j), proj(e, j)]);
          for (let j of ri ? [0] : [-1.8, 1.8])
            line('#e1e2d7', 1, [proj(z, j), proj(min(z + 4, e), j)]);
        }
        for (let c of a.cars)
          if (c.s < a.s - 1.7 && c.s > a.s - 112) trafficCar(c, proj(c.s, c.x), true);
        ctx = main;
      }
      fill('#07151ddd', left - 3, 3, w + 6, h + 6);
      ctx.drawImage(back, left, 6, w, h);
      for (let j of [-1, 1])
        if (a.cars.some((c) => abs(c.s - a.s) < 9 && (c.x - a.x) * j > 1.62))
          fill('#ffc353', W / 2 + j * (w / 2 + 6) - 2, 6, 4, h);
    }
    sky();
    if (mode !== 'view') drawRoad(tools, frame, { vehicle, trafficCar, rear });
    drawHud(tools, frame, { vehicle, find, set });
  }
  return { render, resize };
}
