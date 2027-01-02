import * as T from 'three';

// Low-poly profiles for the far side of the divider. Model forward is +Z.
// Material colours are baked except for small per-instance changes in body hue.
function shell(kit, kind) {
  const V = (x, y, z) => new T.Vector3(x, y, z),
    b = new kit.Batch();
  const paint = 0xeeeeed,
    glass = 0x425769,
    black = 0x181a1c,
    rubber = 0x282a2c,
    trim = 0x939ca3;
  const truck = kind === 2,
    bus = kind === 3,
    tall = kind === 1;
  const h = bus ? 5.55 : truck ? 4.25 : tall ? 2.42 : 2.33,
    r = truck || bus ? 1.235 : 0.935;
  // Each section has a bumper, side wall and two bevels. Windshields slope over
  // the tapered body rather than being painted onto a rectangular shell.
  const band = (lo, hi, c, base = true) => {
    const ring = ([y, x, z, Z]) =>
      [
        [-x + 0.17, -z],
        [x - 0.17, -z],
        [x, -z + 0.19],
        [x, Z - 0.19],
        [x - 0.17, Z],
        [-x + 0.17, Z],
        [-x, Z - 0.19],
        [-x, -z + 0.19],
      ].map(([a, b]) => V(a, y, b));
    const bot = ring(lo),
      top = ring(hi);
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      b.quad(bot[j], bot[k], top[k], top[j], c);
    }
    if (base) {
      b.quad(top[0], top[1], top[2], top[7], c);
      b.quad(top[2], top[3], top[6], top[7], c);
      b.quad(top[3], top[4], top[5], top[6], c);
    }
  };
  const quad = (x, X, y, Y, z, c) => b.quad(V(x, y, z), V(X, y, z), V(X, Y, z), V(x, Y, z), c);
  const side = (x, y, Y, z, Z, c) => b.quad(V(x, y, z), V(x, y, Z), V(x, Y, Z), V(x, Y, z), c);
  const roof = truck ? 3.74 : bus ? 3.44 : tall ? 1.82 : 1.48;
  const sill = bus ? 1.54 : truck ? 1.47 : tall ? 1.13 : 0.95;
  const lip = truck || bus ? 0.39 : 0.2;
  band([lip, r - 0.08, h - 0.06, h - 0.06], [lip + 0.15, r, h, h], black, false);
  band([lip + 0.15, r, h, h], [sill, r - 0.044, h - 0.06, h - 0.06], paint);
  if (bus || truck) {
    const z = truck ? -h + 2.35 : h - 0.07,
      H = truck ? 2.71 : 3.2;
    band([sill, r - 0.044, z, h - 0.06], [H, r - 0.09, z - 0.04, h - 0.22], glass, false);
    band(
      [H, r - 0.09, z - 0.04, h - 0.22],
      [truck ? 3.07 : roof, r - 0.14, z - 0.075, h - 0.26],
      paint,
    );
    if (truck) {
      band([0.86, r + 0.03, h, h - 2.47], [roof, r + 0.03, h, h - 2.47], 0xe2dfd7);
      for (const s of [-1, 1]) {
        const x = s * (r + 0.044);
        side(x, 1.89, 2.1, -h + 0.22, h - 2.62, 0x27668e);
        side(x, 2.16, 2.21, -h + 0.22, h - 2.62, 0x47697a);
        for (let j = 0; j <= 10; j++)
          side(x, 2.23, roof - 0.12, -h + 0.25 + j * 0.55, -h + 0.305 + j * 0.55, 0xa9b2b4);
        for (let j = 0; j < 3; j++) {
          const z = -h + 1 + j * 0.46;
          b.quad(
            V(x, 2.43, z),
            V(x, 2.43, z + 0.3),
            V(x, 3.4, z + 0.84),
            V(x, 3.4, z + 0.54),
            0x3987a4,
          );
        }
        side(x, 0.86, 1.0, -h + 0.21, h - 2.61, 0x73777a);
        side(x, roof - 0.11, roof, -h + 0.21, h - 2.61, 0x969794);
        side(x, 1.05, 1.86, -h + 0.22, -h + 0.28, trim);
        side(x, 1.05, 1.86, h - 2.72, h - 2.62, trim);
        side(s * r, 1.14, sill, h - 2.23, h - 0.3, 0x679fba);
        side(s * (r - 0.04), sill, 2.73, h - 1.99, h - 1.86, 0xa7b2b4);
        side(s * r, 1.04, 1.1, h - 2.1, h - 1.71, 0x252933);
        side(s * (r + 0.044), 0.94, 1.04, -h + 0.22, h - 2.62, 0xf6bd27);
      }
    }
    for (const s of [-1, 1]) {
      side(s * (r + 0.14), 1.8, 2.22, h - 0.44, h - 0.21, 0x464b52);
      quad(s * (r - 0.1), s * (r + 0.14), 2.09, 2.17, h - 0.33, 0x40464a);
    }
    if (bus)
      for (const s of [-1, 1]) {
        side(s * r, 0.98, 1.27, -h + 0.19, h - 0.2, 0xe98731);
        side(s * r, 0.71, 0.94, -h + 0.19, h - 0.2, 0x2d8175);
        for (let i = -h + 1; i < h; i += 1.45) side(s * (r - 0.03), sill, H, i, i + 0.07, black);
      }
  } else {
    const z = tall ? 2.21 : 1.75,
      Z = 1.36;
    const glassTop = [roof - 0.065, 0.736, z - 0.36, 0.54];
    band([sill, 0.882, z, Z], glassTop, glass, false);
    band(glassTop, [roof, 0.697, z - 0.445, 0.48], paint);
    for (const s of [-1, 1]) {
      b.quad(
        V(s * 0.885, sill, -0.61),
        V(s * 0.885, sill, -0.48),
        V(s * 0.74, roof, -0.48),
        V(s * 0.74, roof, -0.61),
        black,
      );
      side(s * 1.027, sill + 0.08, sill + 0.19, 0.8, 1.02, black);
      quad(s * 0.83, s * 1.043, sill + 0.06, sill + 0.165, 0.97, black);
      side(s * 0.939, 0.3, 0.36, -h * 0.56, h * 0.56, 0x4f575c);
      side(s * 0.902, sill - 0.14, sill - 0.105, -1.38, -1.16, 0xa2a7aa);
      side(s * 0.902, sill - 0.14, sill - 0.105, -0.38, -0.19, 0xa2a7aa);
      b.quad(
        V(s * 0.897, sill, 0.18),
        V(s * 0.88, sill, 0.29),
        V(s * 0.74, roof - 0.065, 0.04),
        V(s * 0.74, roof - 0.065, -0.03),
        trim,
      );
    }
  }
  const lamp = truck || bus ? 0.71 : 0.61;
  const light = new T.Color().setRGB(4.4, 4.52, 4.71);
  quad(-0.48, 0.48, lip + 0.08, sill - 0.13, h + 0.004, black);
  if (bus || truck) {
    for (let j = 0; j < 5; j++)
      quad(-0.42, 0.42, 0.72 + j * 0.11, 0.755 + j * 0.11, h + 0.012, 0x6e7d87);
    quad(-0.95, 0.95, 1.44, 1.53, h, 0x38444e);
  }
  quad(-0.21, 0.21, lip + 0.14, lip + 0.26, h + 0.016, 0xf8f7f2);
  for (const s of [-1, 1]) {
    quad(s * 0.5, s * (r - 0.115), lamp, lamp + 0.146, h + 0.004, light);
    quad(s * 0.5, s * (r - 0.135), lamp, lamp + 0.18, -h - 0.013, 0xd02022);
    for (const z of [h * 0.65, -h * 0.65]) {
      const radius = truck || bus ? 0.47 : 0.341;
      const rim = (a, k, d) =>
        V(s * (r + d), radius * (1 + k * Math.sin(a)), z + radius * k * Math.cos(a));
      for (let j = 0; j < 4; j++) {
        const a = (Math.PI / 2) * j;
        for (const [k, d, c] of [
          [1, 0.004, rubber],
          [0.59, 0.01, trim],
        ])
          b.quad(rim(a, k, d), rim(a + 0.7854, k, d), rim(a + 1.5708, k, d), rim(0, 0, d), c);
      }
    }
  }
  const R = r + 0.09;
  b.quad(V(-R, 0.038, -h), V(R, 0.038, -h), V(R, 0.038, h), V(-R, 0.038, h), 0x282e35);
  return b.add(new T.Group(), 'traffic');
}

export function opposingTraffic(w, kit, updates) {
  const F = w.id === 'freeway',
    rand = kit.randomSequence(6821);
  const colors = [0xf8faf9, 0x737c83, 0xe4e5e7, 0x688798, 0xf2ece4, 0xf7bb48, 0x494d56, 0x93adb6];
  const batches = Array.from({ length: 4 }, (_, k) => {
    const { geometry, material } = shell(kit, k),
      m = new T.InstancedMesh(geometry, material, 64);
    m.name = '對向車流 · ' + ['房車', '休旅車', '貨車', '客運'][k];
    m.frustumCulled = false;
    m.count = 0;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    w.group.add(m);
    return m;
  });
  const cars = [],
    period = F ? w.points.length : 1724;
  // Each lane has a single speed, seeded variation in headway and a closed
  // phase. Thus cars on the same lane cannot catch up or pass through others.
  for (let lane = 0; lane < 3; lane++) {
    const count = Math.floor(period / [25, 32, 44][lane]);
    for (let k = 0; k < count; k++) {
      const p = rand(),
        type = lane === 2 && p > 0.24 ? (p > 0.76 ? 3 : 2) : p > 0.53 ? 1 : 0;
      const x = -11 - 4 * lane,
        speed = [29, 25, 21][lane] / 2.5,
        head = ((k + rand() * 0.54) * period) / count + (lane === 2 ? 6 : 0);
      cars.push({
        x,
        speed,
        head,
        type,
        mesh: batches[type],
        color: new T.Color(type >= 2 ? 0xffffff : colors[Math.floor(rand() * colors.length)]),
      });
    }
  }
  // Two soft point sprites per active pair of front lamps. Depth testing hides
  // far-side lights behind the divider when viewed from the driver's seat.
  const lamp = kit.paintTexture(32, 32, (c) => {
    const halo = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    halo.addColorStop(0, '#ffffff');
    halo.addColorStop(0.2, 'rgba(237,245,255,.82)');
    halo.addColorStop(0.42, 'rgba(228,239,255,.26)');
    halo.addColorStop(1, 'rgba(189,229,255,0)');
    c.fillStyle = halo;
    c.fillRect(0, 0, 32, 32);
  });
  const pos = new T.BufferAttribute(new Float32Array(4 * 64 * 2 * 3), 3).setUsage(
    T.DynamicDrawUsage,
  );
  const glow = new T.Points(
    new T.BufferGeometry().setAttribute('position', pos),
    new T.PointsMaterial({
      size: 1.16,
      map: lamp,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  );
  glow.name = '對向近光燈';
  glow.frustumCulled = false;
  glow.visible = false;
  w.group.add(glow);
  const temp = new T.Object3D(),
    light = new T.Vector3();
  updates.push(({ position, time = 0, night = 0 }) => {
    if (!position) return;
    for (const m of batches) m.count = 0;
    let dots = 0;
    for (const { x, speed, head, mesh, color, type } of cars) {
      const local = (((head - speed * time) % period) + period) % period;
      const idx = F ? local : local + 3744;
      const p = w.points[w.wrap(Math.floor(idx))];
      if ((p.x - position.x) ** 2 + (p.z - position.z) ** 2 > 342 ** 2 || mesh.count >= 64)
        continue;
      const center = w.at(idx, x, 0.018),
        d = w.at(idx + 0.4, x).sub(w.at(idx - 0.4, x));
      if (!F) center.y -= Math.max(0, 14 - Math.min(local, period - local)) * 0.29;
      const k = mesh.count++;
      temp.position.copy(center);
      temp.rotation.set(Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(-d.x, -d.z), 0, 'YXZ');
      temp.updateMatrix();
      mesh.setMatrixAt(k, temp.matrix);
      mesh.setColorAt(k, color);
      if (night > 0.1 && (position.x - center.x) * d.x + (position.z - center.z) * d.z < 0) {
        for (const s of [-1, 1]) {
          light
            .set(
              (type >= 2 ? 0.88 : 0.72) * s,
              type >= 2 ? 0.81 : 0.7,
              [2.39, 2.48, 4.31, 5.61][type],
            )
            .applyMatrix4(temp.matrix);
          pos.setXYZ(dots++, light.x, light.y, light.z);
        }
      }
    }
    glow.visible = dots > 0;
    if (dots) {
      glow.geometry.setDrawRange(0, dots);
      glow.material.opacity = night;
      pos.clearUpdateRanges();
      pos.addUpdateRange(0, dots * 3);
      pos.needsUpdate = true;
    }
    for (const m of batches) {
      m.visible = m.count > 0;
      if (m.visible) {
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
      }
    }
  });
}
