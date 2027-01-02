const { sin, cos, min, max, abs, PI, round } = Math;
export function createScenery(
  { ctx, fill, word, line, poly, grad, oval },
  { route: rt, state: a, roadX, width: W },
) {
  const ri = rt.id;
  function decor21(z, pr) {
    const d = rt.start + z,
      j = d / 5;
    if (d < 0 || d > 21000) return;
    const nearBridge = abs(d - 12480) <= 45 || abs(d - 17460) <= 60 || abs(d - 105) <= 70;
    const [x, y, k] = pr(z, 0);
    const P = (u, v) => [x + k * u, y - k * v];
    const sign = (t, u, h, w, c) => {
      const [X, Y] = P(u, h);
      fill('#404845', X - 0.06 * k, Y, 0.12 * k, k * h);
      fill('#e5e8cf', X - (w * k) / 2, Y - k * 0.92, k * w, k * 1.04);
      fill(c, X - ((w - 0.1) * k) / 2, Y - k * 0.87, k * (w - 0.1), k * 0.94);
      if (k > 5.9)
        word(t, X, Y - 0.17 * k, min(0.61, (w - 0.19) / t.length) * k, '#ffffff', 'center');
    };
    if (d === 1420) {
      const dark = '#542e28',
        red = '#a94d35';
      for (let l of [-1, 1]) {
        fill('#736c65', x + (l * 8 - 0.62) * k, y - 5.9 * k, k * 1.24, 5.9 * k);
        line(dark, 0.32 * k, [
          P(8 * l, 5.6),
          P(6 * l, 6.28),
          P(4 * l, 5.6),
          P(2 * l, 6.28),
          P(0, 5.6),
        ]);
      }
      fill(dark, x - 10 * k, y - 6.4 * k, 20 * k, 0.91 * k);
      for (let i = -8; i < 8; i += 2) {
        const top = (n) => 8.93 - 0.038 * n * n;
        line(red, 0.155 * k, [P(i, 6.31), P(i, top(i)), P(i + 2, top(i + 2)), P(i + 2, 6.31)]);
        line('#d3774b', 0.05 * k, [P(i, top(i) + 0.07), P(i + 2, top(i + 2) + 0.07)]);
      }
      line('#83342b', 0.21 * k, [P(-10, 6.36), P(10, 6.36)]);
      poly('#151f2844', [P(-5, 0), P(5, 0), pr(z + 5, 5), pr(z + 5, -5)]);
    }
    if (d === 220) sign('國姓 21', 6.4, 2.35, 3.4, '#14704c');
    if (d === 12435 || d === 17400)
      sign(d === 12435 ? '二櫃橋' : '長福橋', 6, 1.94, 2.68, '#196141');
    if (d === 17520) sign('南投縣', 6.13, 2.6, 2.5, '#17664b');
    if (d === 18350) sign('國道 6', 6.25, 2.1, 3, '#168156');
    if (d % 1000 === 0) {
      sign(String(d / 1000), 5.68, 1.36, 1.23, '#007c73');
      poly('#077db8', [P(5.25, 3.19), P(6.11, 3.19), P(6.06, 2.61), P(5.68, 2.28), P(5.3, 2.61)]);
      if (k > 6) word('21', x + 5.68 * k, y - 2.62 * k, 0.51 * k, '#f8ffff', 'center');
    }
    if (nearBridge) {
      for (let t of [-1, 1]) {
        const u = t * 4.92;
        poly('#67675f', [P(u, 0), P(u, 0.53), pr(z + 5, u, 0.53), pr(z + 5, u)]);
        for (let h of [0.76, 1.04]) line('#d6d8ce', 0.115 * k, [P(u, h), pr(z + 5, u, h)]);
        line('#999e9b', 0.146 * k, [P(u, 0.45), P(u, 1.06)]);
      }
      if ([12435, 12525, 17400, 17520].includes(d))
        line('#a8aaab', 0.28 * k, [P(-4.85, 0), P(4.85, 0)]);
      return;
    }
    const bend = roadX(z, 2);
    if (j % 3 === 0 && abs(bend) > 0.009) {
      const t = Math.sign(bend),
        u = -5.48 * t;
      line('#939391', k * 0.092, [P(u, 0), P(u, 2)]);
      fill('#ffd84d', x + k * (u - 0.39), y - 2.43 * k, 0.78 * k, 1.14 * k);
      line('#242421', k * 0.2, [
        P(u - t * 0.18, 2.36),
        P(u + t * 0.18, 1.87),
        P(u - t * 0.18, 1.39),
      ]);
    }
    if (j % 7 === 0 && z - a.s <= 200) {
      const u = -5.94;
      line('#71695d', 0.135 * k, [P(u, 0), P(u, 7)]);
      for (let h of [5.4, 6.15, 6.79])
        line('#273338', max(0.5, 0.024 * k), [P(u, h), pr(z + 15, u, h - 0.44), pr(z + 35, u, h)]);
      for (let i = 0; i < 3; i++)
        line('#ffc334', 0.144 * k, [P(u, 1.4 - i * 0.38), P(u, 1.18 - i * 0.38)]);
    }
    if ((d >= 17550 && d < 17850 && j % 4 === 0) || (d > 20100 && j % 6 === 0)) {
      let u = (j % 8 === 0 ? 1 : -1) * (8.9 + sin(j)),
        h = 4.5 + 1.6 * cos(j);
      fill('#cac5b3', x + (u - 2.48) * k, y - h * k, 4.96 * k, h * k);
      fill(
        j % 3 ? '#557d80' : '#995344',
        x + (u - 2.75) * k,
        y - k * (h + 0.23),
        k * 5.5,
        k * 0.34,
      );
      for (let r = -1; r <= 1; r++)
        fill('#3a4646', x + (u + r * 1.38 - 0.49) * k, y - (h - 0.49) * k, k, k * 1.02);
      fill('#4f5252', x + (u - 1.79) * k, y - 2.18 * k, 3.58 * k, 2.18 * k);
    }
    if (j % 2) return;
    for (let side of [-1, 1]) {
      if ((side === 1 && ((d > 3800 && d < 8100) || d > 14800)) || (d > 17500 && j % 6 === 0))
        continue;
      const u = side * (7 + 1.25 * sin(j * 42)),
        h = 5.9 + 2.8 * sin(j * 13);
      if (x + u * k < -4 * k || x + u * k > W + k * 4) continue;
      line('#5e513a', 0.17 * k, [P(u, 0), P(u, h)]);
      if (d > 9000 && d < 12900) {
        for (let i = -2; i <= 2; i++)
          poly(i % 2 ? '#285036' : '#567539', [
            P(u, h),
            P(u + i * 0.87 - 0.21, h + 1.41 - 0.46 * abs(i)),
            P(u + i * 1.21, h + 1.5 - 1.1 * abs(i)),
            P(u + i * 0.64 + 0.24, h + 0.97 - 0.41 * abs(i)),
          ]);
      } else {
        oval(j % 4 ? '#153b30' : '#244730', x + u * k, y - h * k, k * 2.45, k * 3.42);
        oval(
          j % 4 ? '#366345' : '#60814b',
          x + (u - 0.8) * k,
          y - (h + 1.9) * k,
          k * 1.54,
          k * 1.83,
        );
      }
    }
  }
  function decor(z, pr, i) {
    if (rt.start != null) return decor21(z, pr);
    const alpine = ri === 2,
      valley = ri === 1;
    const [x, y, q] = pr(z, -7.65);
    if (ri === 0 && i % 9 === 0) {
      for (let s of [-1, 1]) {
        const [X, Y, m] = pr(z, 6.7 * s);
        line('#566572', max(0.8, m * 0.092), [
          [X, Y],
          [X, Y - 6.4 * m],
          [X - s * m * 1.12, Y - 6.62 * m],
        ]);
        fill('#fff5c5', X - s * m * 1.12 - m * 0.33, Y - 6.65 * m, m * 0.66, 0.11 * m);
      }
    }
    if (ri === 0 && i % 130 === 64) {
      for (let s of [-1, 1]) {
        const [X, Y, m] = pr(z, 6.46 * s);
        fill('#aebbc1', X - 0.13 * m, Y - 6.5 * m, 0.26 * m, 6.5 * m);
      }
      const [cx, cy, m] = pr(z, 0);
      fill('#93a2a2', cx - 6.6 * m, cy - 6.6 * m, 13.2 * m, 0.22 * m);
      fill('#f1f6df', cx - 4 * m, cy - 7.25 * m, 8 * m, 1.98 * m);
      fill('#116450', cx - 3.94 * m, cy - 7.19 * m, 7.88 * m, 1.86 * m);
      const guide = [
        ['國道 3 號', '南下', 'SOUTH'],
        ['224', '南投・中興新村', 'Nantou'],
        ['228', '南投・中寮', 'Nantou'],
        ['231', '南投服務區', 'Service Area'],
        ['237', '名間・集集', 'Mingjian'],
        ['243', '竹山・鹿谷', 'Zhushan'],
        ['250', '竹山・林內', 'Linnei'],
        ['國道 3 號', '南下', 'SOUTH'],
      ][Math.floor(i / 130)];
      if (m > 3 && guide) {
        const [no, name, en] = guide;
        fill('#eff1cf', cx - 3.72 * m, cy - 6.88 * m, 2.21 * m, 1.24 * m);
        word(
          no,
          cx - 2.615 * m,
          cy - 6.052 * m,
          no.length > 3 ? m * 0.376 : m * 0.689,
          '#194d3f',
          'center',
        );
        word(name, cx + 1.08 * m, cy - 6.25 * m, 0.71 * m, '#ffffff', 'center');
        word(en, cx + 1.08 * m, cy - 5.62 * m, 0.45 * m, '#f1ffe9', 'center');
      }
    }
    if (valley && z >= 1640 && z < 1810) {
      const [X, Y, m] = pr(z, 0),
        [X2, Y2, m2] = pr(z + 5, 0);
      for (let s of [-1, 1]) {
        poly(
          '#6f716d',
          [pr(z, s * 5.61), pr(z + 5, s * 5.61), pr(z + 5, s * 5.61, 5.8), pr(z, s * 5.61, 5.8)],
          true,
        );
        line('#e1a445', max(1, q * 0.13), [pr(z, s * 5.6, 1.2), pr(z + 5, s * 5.6, 1.2)]);
      }
      poly(
        '#252c30',
        [pr(z, -5.62, 5.8), pr(z, 5.62, 5.8), pr(z + 5, 5.62, 5.8), pr(z + 5, -5.62, 5.8)],
        true,
      );
      if (i % 2 === 0)
        for (let s of [-1, 1])
          line('#fff8be', m * 0.082, [pr(z, s * 3, 5.7), pr(z + 5, s * 3, 5.7)]);
      if (z === 1640 && a.s < 1640) {
        fill('#4f6053', X - 14 * m, Y - 9 * m, 28 * m, 3.2 * m);
        for (let s of [-1, 1])
          fill('#58645d', X + (s === 1 ? 5.61 : -14) * m, Y - 6 * m, 8.39 * m, 6 * m);
        if (m > 5) word('大湖格隧道', X, Y - 6.65 * m, m * 0.74, '#f7e8bd', 'center');
      }
      return;
    }
    if (valley && z === 2260) {
      const P = (dx, h) => [x + q * dx, y - q * h];
      fill('#47484a', x - 4 * q, y - 4 * q, 6 * q, 4 * q);
      fill('#272e36', x - 3 * q, y - 3 * q, 4.5 * q, 3 * q);
      poly(grad(y - 12 * q, y - 3 * q, '#ae2b16', '#ff9c52', '#ce2911'), [
        P(-3, 4),
        P(-4, 10),
        P(-3, 12),
        P(0.6, 12),
        P(1.5, 10),
        P(0.6, 4),
      ]);
      for (let j = 0; j < 8; j++)
        line('#421715', q * 0.051, [
          P(-3 + 0.51 * j, 4),
          P(-4 + 0.78 * j, 10),
          P(-3 + 0.51 * j, 12),
        ]);
      for (let j = 5; j <= 11; j++) line('#421715', q * 0.054, [P(-3.23, j), P(0.8, j)]);
    }
    if (alpine && (z === 2600 || z === 3750)) {
      const [X, Y, m] = pr(z, 6.35);
      fill('#a02a21', X - 0.68 * m, Y - 5.3 * m, 1.36 * m, 5.3 * m);
      if (m > 4)
        Array.from(z === 2600 ? '昆陽' : '武嶺').forEach((v, j) =>
          word(v, X, Y - (4.1 - j) * m, m * 0.85, '#ffffff', 'center'),
        );
    }
    if (ri === 5) {
      if (z === 630 || z === 675) {
        const [u, v, m] = pr(z, -16),
          P = (xx, h) => [u + m * xx, v - h * m];
        fill('#99765b', u - 7 * m, v - 3 * m, m * 14, m * 3);
        for (let j = 0; j < 3; j++) {
          const y = 3 + j * 3.1,
            d = 7 - j * 1.42;
          fill('#6c3132', u - (d - 1) * m, v - (y + 2.48) * m, (d - 1) * 2 * m, 2.48 * m);
          for (let n = -2; n <= 2; n++)
            fill(
              '#dc4729',
              u + (n * (d - 1) * 0.47 - 0.14) * m,
              v - (y + 2.6) * m,
              0.28 * m,
              2.6 * m,
            );
          poly('#cd7225', [
            P(-d - 1, y + 3.5),
            P(-d, y + 2.28),
            P(d, y + 2.28),
            P(d + 1, y + 3.5),
            P(d - 1, y + 3),
            P(0, y + 5),
            P(1 - d, y + 3),
          ]);
          line('#ffdf71', 0.21 * m, [
            P(-d - 1, y + 3.5),
            P(-d, y + 2.37),
            P(d, y + 2.37),
            P(d + 1, y + 3.5),
          ]);
        }
        if (m > 4) word('文 武 廟', u, v - 4.16 * m, 0.95 * m, '#fff4bb', 'center');
      }
      if (z === 3510 || z === 3440) {
        const [u, v, m] = pr(z, 0),
          P = (x, h) => [u + x * m, v - h * m];
        for (const side of [-1, 1]) {
          const x = side * 9;
          line('#424e56', m * 0.42, [P(x - 0.91, 0), P(x, 11), P(x + 0.91, 0)]);
          line('#596b6b', 0.26 * m, [P(x - 1.44, 11), P(x + 1.44, 11)]);
        }
        line('#283342', max(0.75, 0.076 * m), [P(-24, 14), P(-9, 11), P(9, 11), P(24, 10)]);
        for (let j = 0; j < 3; j++) {
          const x = ((a.t * 2.8 + j * 12 + (z === 3440 ? 6 : 0)) % 36) - 18;
          const y = 11 + max(-9 - x, 0) * 0.2 - max(x - 9, 0) / 15;
          const [cx, cy] = P(x, y);
          fill('#333741', cx - 0.07 * m, cy, 0.14 * m, 0.78 * m);
          fill(['#db3437', '#febd24', '#2981c1'][j], cx - m, cy + 0.76 * m, 2 * m, 1.91 * m);
          fill('#173746', cx - 0.91 * m, cy + 0.94 * m, 1.82 * m, 1.05 * m);
          fill('#b2e6ff', cx - 0.34 * m, cy + 1.03 * m, 0.14 * m, 0.86 * m);
        }
        if (z === 3510) {
          const [x, y] = P(14, 0);
          fill('#295168', x - 5 * m, y - 4 * m, 10 * m, 4 * m);
          oval('#e4f0ee', x, y - 4 * m, 6.3 * m, 1.68 * m);
        }
      }
      if (z > 4100 && z < 4560 && i % 4 === 0) {
        const s = i % 8 ? 1 : -1,
          [u, v, k] = pr(z, s * 10),
          h = 3.78 + abs(sin(i * 5)) * 3;
        fill('#a97852', u - 3 * k, v - h * k, 6 * k, h * k);
        fill('#472e30', u - 2.75 * k, v - 2.69 * k, 5.5 * k, 2.69 * k);
        fill(i % 3 ? '#c23835' : '#153f4a', u - 3.2 * k, v - 3.83 * k, 6.4 * k, 1.36 * k);
        if (k > 4)
          word(['伊達邵', '紅茶', '碼頭'][i % 3], u, v - 2.78 * k, k * 0.97, '#fff3bd', 'center');
        for (const f of [-1, 1])
          oval('#fb4523', u + f * 2.42 * k, v - 2.05 * k, 0.32 * k, 0.41 * k);
        return;
      }
      if (i % 6 === 0) {
        const [u, v, k] = pr(z, 5.92);
        fill('#353d38', u - 0.078 * k, v - 4.58 * k, 0.156 * k, 4.58 * k);
        oval('#ffedbe', u, v - 4.62 * k, 0.31 * k, 0.31 * k);
      }
      if (abs(z - 630) < 70 || abs(z - 3480) < 55 || z > 4090) return;
    }
    if (ri === 4) {
      if (z === 300) {
        const [u, v, k] = pr(z, 14.5),
          P = (x, h) => [u + k * x, v - h * k];
        const pts = [
          [-7, 0],
          [-6, 4],
          [-5, 8],
          [-2, 10],
          [1, 9.6],
          [5, 7.3],
          [6, 3],
          [8, 0],
          [3, 0],
          [2.9, 4],
          [1.2, 6.4],
          [-1.5, 6.2],
          [-3.25, 4],
          [-3.8, 0],
        ];
        poly(
          '#62505a',
          pts.map(([x, h]) => P(x, h)),
        );
        poly('#bf896a', [P(-7, 0), P(-6, 4), P(-5, 8), P(-2, 10), P(-3, 6), P(-5, 4)]);
        poly('#8f6054', [P(1, 9.6), P(5, 7.3), P(6, 3), P(2.9, 4), P(1.2, 6.4)]);
        line('#ffcd80', k * 0.109, [P(-5, 8), P(-2, 10), P(1, 9.6), P(5, 7.3)]);
      }
      if (z === 4000) {
        const [u, v, k] = pr(z, 18),
          P = (x, h) => [u + k * x, v - h * k];
        poly('#435143', [P(-11, 0), P(-5, 3), P(1, 4), P(7, 3), P(16, 0)]);
        for (let j = 0; j < 5; j++) {
          const b = 2.8 + j * 2.45,
            d = 2.1 - j * 0.13;
          poly(j % 2 ? '#191f32' : '#ece1d0', [
            P(-d, b),
            P(d, b),
            P(d - 0.13, b + 2.45),
            P(0.13 - d, b + 2.45),
          ]);
          poly('#3b345358', [
            P(-d, b),
            P(-d * 0.44, b),
            P(-d * 0.44, b + 2.45),
            P(0.13 - d, b + 2.45),
          ]);
        }
        fill('#182338', u - 2.12 * k, v - 15.32 * k, 4.24 * k, 0.48 * k);
        fill('#ffed96', u - 1.22 * k, v - 17.64 * k, k * 2.44, k * 2.34);
        poly('#242036', [P(-1.87, 17.64), P(0, 18.94), P(1.87, 17.64)]);
        if (a.t % 2 < 1) poly('#ffe59370', [P(-0.7, 16.83), P(14, 18.8), P(14, 14.2)]);
      }
      if (i % 100 === 0 && z >= 0 && z <= 6000) {
        const [u, v, k] = pr(z, 6.21);
        fill('#293340', u - 0.068 * k, v - 2.2 * k, 0.136 * k, 2.2 * k);
        fill('#18765f', u - 0.81 * k, v - 3 * k, 1.62 * k, 1.21 * k);
        if (k > 4) word((29 - z / 1000).toFixed(1), u, v - 2.15 * k, k * 0.61, '#fff', 'center');
      }
      if (z > 5250 && i % 10 === 0) {
        const [u, v, k] = pr(z, 10 + sin(i * 1.8) * 2);
        fill('#dad4a9', u - 0.044 * k, v - 1.5 * k, 0.088 * k, 1.5 * k);
        poly(i % 20 ? '#ffb149' : '#c63536', [
          [u - k, v - k * 1.3],
          [u, v - k * 1.94],
          [u + k, v - k * 1.3],
        ]);
      }
      if (i % 6 === 0) {
        const [u, v, k] = pr(z, -7.17);
        fill('#384147', u - 0.077 * k, v - 6.1 * k, 0.154 * k, 6.1 * k);
        line('#293854', 0.13 * k, [
          [u, v - 6 * k],
          [u + 1.53 * k, v - 6.52 * k],
        ]);
        fill('#ffe59a', u + 1.13 * k, v - 6.48 * k, 0.68 * k, 0.18 * k);
      }
      if (z < 5200 && i % 4 === 0) {
        const [u, v, k] = pr(z, 9 + sin(i) * 1.5);
        poly('#41394a', [
          [u - 2 * k, v],
          [u - k, v - k],
          [u + k, v - 1.47 * k],
          [u + 1.73 * k, v],
        ]);
        fill('#f7ded9bf', u + 1.44 * k, v - k * 0.09, k * 2.2, k * 0.102);
      }
    }
    if (ri === 3 && z === 460) {
      const [X, Y, m] = pr(z, 17),
        P = (u, v) => [X + u * m, Y - v * m];
      poly('#6b6057', [P(-6, 0), P(-4, 9), P(-2, 10), P(0, 15), P(3, 13), P(4, 5), P(7, 0)]);
      poly('#b59b79', [P(-6, 0), P(-4, 9), P(-2, 10), P(0, 15), P(-1, 6)]);
    }
    if (ri === 3 && z === 2370) tower(...pr(z, 13));
    const bridge = valley && (abs(z - 1300) < 65 || abs(z - 3100) < 60 || abs(z - 100) < 45);
    if (bridge) {
      for (let t of [-1, 1])
        line('#b7503c', max(1, q * 0.166), [pr(z, 5.77 * t, 0.9), pr(z + 5, 5.77 * t, 0.9)]);
    }
    if (!bridge && i % 2 === 0)
      for (let s of [-1, 1]) {
        if (
          (s > 0 && (ri >= 3 || (alpine && z > 740))) ||
          (alpine && z > 1390 && z < 3860) ||
          (ri === 0 && i % 6)
        )
          continue;
        const [X, Y, m] = pr(z, s * (8.5 + 1.95 * sin(i * 7))),
          ht = 4.86 + 2.35 * sin(i * 37);
        if (X < -4 * m || X > W + 4 * m) continue;
        fill('#574c40', X - 0.17 * m, Y - ht * m, 0.34 * m, ht * m);
        if (ri === 3) {
          for (let j = -2; j <= 2; j++)
            poly(j % 2 ? '#19483b' : '#286044', [
              [X, Y - ht * m],
              [X + (j * 1.4 + 0.21) * m, Y - (ht + 1.8 - abs(j) * 0.53) * m],
              [X + j * 1.95 * m, Y - (ht + 0.4 - abs(j) * 0.62) * m],
              [X + (j * 1.4 + 0.3) * m, Y - (ht + 0.62 - abs(j) * 0.59) * m],
            ]);
        } else
          for (let j = 0; j < 3; j++) {
            const w = (2.55 - 0.425 * j) * m,
              top = Y - (ht + j * 0.96) * m;
            poly(['#163b34', '#24503f', '#397056'][j], [
              [X - w, top],
              [X, top - 3.1 * m],
              [X + w, top],
            ]);
            poly('#b5c57542', [
              [X + 0.5 * w, top],
              [X, top - 3.1 * m],
              [X + w, top],
            ]);
          }
      }
  }
  function tower(x, y, q) {
    const px = (i, j) => [x + i * q, y - j * q];
    poly('#e6e7db', [px(-3, 0), px(-2, 14), px(2, 14), px(3, 0)]);
    poly('#a6b6b8', [px(-3, 0), px(-2, 14), px(-0.6, 14), px(-0.8, 0)]);
    for (const [h, w, c] of [
      [12, 3, '#f8f5de'],
      [13, 2.2, '#364856'],
      [15, 2.6, '#ffefcb'],
    ]) {
      ctx.fillStyle = c;
      ctx.fillRect(x - w * q, y - (h + 1.5) * q, w * 2 * q, q * 1.5);
    }
    poly('#eff1ea', [px(-2.9, 16), px(0, 19), px(2.9, 16)]);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = '#233340';
      ctx.fillRect(x - q * 0.35, y - (4 + 3 * i) * q, 0.7 * q, q);
    }
  }

  return decor;
}
