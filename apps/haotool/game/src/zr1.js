import { withBeams, updateLamps } from './bodyLamps.js';
// 2026 ZR1. Panel batching, material setup and wheel tools adapted from nine.js.
import * as THREE from 'three';
const { PI, sin, cos, abs, max, min } = Math,
  TAU = 2 * PI;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t),
  xyz = (a, b) => a.map((v, i) => v + b[i]);
const clamp = (x) => min(1, max(0, x)),
  v3 = (a) => new THREE.Vector3(...a);
function smooth(a, t) {
  const s = clamp(t) * (a.length - 1),
    i = min(a.length - 2, Math.floor(s)),
    q = s - i;
  return a[i].map((v, j) => {
    const w = a[i + 1][j],
      left = (w - a[max(0, i - 1)][j]) * 0.5,
      right = (a[min(i + 2, a.length - 1)][j] - v) * 0.5;
    return v + q * (left + q * (3 * (w - v) - 2 * left - right + q * (2 * (v - w) + left + right)));
  });
}
function color(name, base, metal = 0.14, rough = 0.42, extra = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: base,
    metalness: metal,
    roughness: rough,
    envMapIntensity: 0.53,
    side: THREE.DoubleSide,
    ...extra,
  });
  m.name = name;
  return m;
}
function palette() {
  const studio = { value: 0 };
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xffcf00,
    metalness: 0.32,
    roughness: 0.246,
    emissive: 0x622e00,
    emissiveIntensity: 0.26,
    clearcoat: 1,
    clearcoatRoughness: 0.115,
    envMapIntensity: 0.46,
    side: THREE.DoubleSide,
  });
  paint.name = 'Competition Yellow';
  // Use a narrow overcoat and a broad metallic layer. Sampled strip lights
  // are evaluated from the reflection vector, never painted onto the mesh.
  const fill = { value: 1 },
    dusk = { value: 0 };
  paint.onBeforeRender = (_, scene) => {
    studio.value = scene.fog?.density === 0 ? 1 : 0;
    fill.value = scene.environmentIntensity ?? 1;
    dusk.value = scene.fog?.density > 0.025 ? 1 : 0;
    paint.envMap = scene.environment;
    paint.envMapIntensity = (studio.value ? 0.161 : 0.39) * fill.value;
  };
  const lamp = (name, tone, power) =>
    color(
      name,
      name === 'DRL' ? 0xafafa9 : name === 'Lightbar' || name === 'Brake' ? 0x520316 : 0x272326,
      0.22,
      0.21,
      { emissive: tone, emissiveIntensity: power, toneMapped: false },
    );
  const glass = color('Smoked glass', 0x080e18, 0.45, 0.117, {
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  glass.forceSinglePass = true;
  glass.onBeforeRender = (_, scene) => {
    glass.envMap = scene.environment;
    glass.envMapIntensity =
      (scene.fog?.density === 0 ? 0.138 : 0.3) * (scene.environmentIntensity ?? 1);
  };
  // Glossy light cards are evaluated in reflection space, so highlights
  // travel along the actual shoulder and arch normals when orbiting.
  paint.onBeforeCompile = (shader) => {
    shader.uniforms.showroom = studio;
    shader.fragmentShader =
      'uniform float showroom;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(showroom>0.0){
        vec3 eye=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float rim=1.-abs(dot(normal,eye));
        float strip=1.-smoothstep(.006,.069,abs(r.y-.42-.28*r.z));
        float soft=1.-smoothstep(.06,.68,abs(r.x+.50));
        float floor=1.-smoothstep(-.6,.11,r.y);
        outgoingLight*=1.-.24*floor-.095*rim;
        outgoingLight+=vec3(.99,.95,.88)*(.036+.31*rim*rim)*strip;
        outgoingLight+=diffuseColor.rgb*.135*soft*(1.-floor);
      }
      #include <opaque_fragment>`,
      );
  };
  const tail = lamp('Lightbar', 0xff091b, 1.42),
    front = lamp('DRL', 0xf0f9ff, 1.5),
    stop = lamp('Brake', 0xff0612, 0.01);
  return {
    paint,
    glass,
    tail,
    stop,
    front,
    gap: color('Deep cavities', 0x030405, 0.02, 0.92),
    rubber: color('Tyre', 0x161719, 0.012, 0.69),
    trim: color('Satin charcoal', 0x25252b, 0.45, 0.345),
    piano: color('Piano black', 0x101219, 0.53, 0.215),
    alloy: color('Titanium', 0x797b7f, 0.73, 0.255),
    carbon: color('Turbonite', 0x292b30, 0.69, 0.27),
    tint: color('Lamp housings', 0x08090b, 0.46, 0.236),
    steel: color('PCCB', 0x807b75, 0.49, 0.58),
    mirror: color('Mirror', 0xb6ccdd, 0.96, 0.058),
    reverse: lamp('Reverse', 0xcccfd4, 0),
    amber: [lamp('Blink_L', 0xf28109, 0), lamp('Blink_R', 0xf28109, 0)],
  };
}
function part(parent, name, p = [0, 0, 0]) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...p);
  parent.add(g);
  return g;
}
function reconcileTangents(position, normal) {
  const groups = new Map();
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)]
      .map((x) => Math.round(x * 10000))
      .join(',');
    const group = groups.get(key);
    if (group) group.push(i);
    else groups.set(key, [i]);
  }
  for (const group of groups.values())
    if (group.length > 1) {
      const old = group.map((i) => new THREE.Vector3().fromBufferAttribute(normal, i));
      for (let q = 0; q < group.length; q++) {
        const sum = old[q].clone();
        for (let j = 0; j < old.length; j++)
          if (j !== q) {
            const alignment = old[q].dot(old[j]);
            if (abs(alignment) > 0.946) sum.addScaledVector(old[j], Math.sign(alignment));
          }
        sum.normalize();
        normal.setXYZ(group[q], sum.x, sum.y, sum.z);
      }
    }
}
class Panels {
  constructor(group, side = 1, origin = [0, 0, 0]) {
    this.group = group;
    this.side = side;
    this.o = origin;
    this.map = new Map();
  }
  buf(m) {
    if (!this.map.has(m)) this.map.set(m, { p: [], i: [] });
    return this.map.get(m);
  }
  add(b, p) {
    b.p.push((p[0] - this.o[0]) * this.side, p[1] - this.o[1], p[2] - this.o[2]);
  }
  patch(m, u, v, fn) {
    const b = this.buf(m),
      k = b.p.length / 3;
    for (let j = 0; j <= v; j++)
      for (let i = 0; i <= u; i++) {
        this.add(b, fn(i / u, j / v));
        if (i && j) {
          const c = k + j * (u + 1) + i;
          b.i.push(c - u - 2, c - u - 1, c, c - u - 2, c, c - 1);
        }
      }
  }
  face(m, ...ps) {
    const b = this.buf(m),
      k = b.p.length / 3;
    for (const p of ps) this.add(b, p);
    if (ps.length > 4) {
      const n = new THREE.Vector3();
      ps.forEach((p, i) => n.add(v3(p).cross(v3(ps[(i + 1) % ps.length]))));
      const drop = n
        .toArray()
        .map(abs)
        .indexOf(max(abs(n.x), abs(n.y), abs(n.z)));
      const xy = ps.map((p) => new THREE.Vector2(...p.filter((_, j) => j !== drop)));
      for (const f of THREE.ShapeUtils.triangulateShape(xy, [])) b.i.push(...f.map((j) => j + k));
    } else for (let i = 2; i < ps.length; i++) b.i.push(k, k + i - 1, k + i);
  }
  seam(m, A, B, closed = false) {
    for (let k = 0; k < A.length - (closed ? 0 : 1); k++) {
      const j = (k + 1) % A.length;
      this.face(m, A[k], A[j], B[j], B[k]);
    }
  }
  solid(m, A, d, edge = m) {
    const B = A.map((p) => xyz(p, d));
    this.face(m, ...A);
    this.face(m, ...B.slice().reverse());
    this.seam(edge, A, B, true);
  }
  box(m, x, y, z, w, h, l) {
    this.solid(
      m,
      [
        [x - w / 2, y - h / 2, z - l / 2],
        [x + w / 2, y - h / 2, z - l / 2],
        [x + w / 2, y + h / 2, z - l / 2],
        [x - w / 2, y + h / 2, z - l / 2],
      ],
      [0, 0, l],
    );
  }
  rod(m, a, b, r, n = 6, r2 = r) {
    const d = v3(b).sub(v3(a));
    if (d.lengthSq() < 1e-10) return;
    // Hidden tips of mouldings and trim do not need cap triangles.
    const thread = max(r, r2) < 0.009;
    if (thread) n = min(n, 5);
    d.normalize();
    const x = d
        .clone()
        .cross(abs(d.y) > 0.91 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0))
        .normalize(),
      y = d.clone().cross(x);
    const A = [],
      B = [];
    for (let i = 0; i < n; i++) {
      const v = x
        .clone()
        .multiplyScalar(cos((i * TAU) / n))
        .addScaledVector(y, sin((i * TAU) / n));
      A.push(v3(a).addScaledVector(v, r).toArray());
      B.push(v3(b).addScaledVector(v, r2).toArray());
    }
    this.seam(m, A, B, true);
    if (!thread) {
      this.face(m, ...A.slice().reverse());
      this.face(m, ...B);
    }
  }
  line(m, R, ...a) {
    for (let i = 1; i < a.length; i++) this.rod(m, a[i - 1], a[i], R);
  }
  loft(m, rows, cols = 12, segs = 16) {
    this.patch(m, cols, segs, (u, v) =>
      smooth(
        rows.map((r) => smooth(r, u)),
        v,
      ),
    );
  }
  bake() {
    for (const [m, b] of this.map) {
      const geo = new THREE.BufferGeometry();
      const pos = new THREE.Float32BufferAttribute(b.p, 3);
      geo.setAttribute('position', pos);
      geo.setIndex(b.i);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      // The pole of a revolved disc and the final collapsed hood patch
      // have coincident vertices. Keep valid unit normals at these poles.
      const normal = geo.attributes.normal,
        uv = new Float32Array(2 * pos.count);
      if (m.name === 'Competition Yellow' || m.name === 'Rosso') reconcileTangents(pos, normal);
      for (let i = 0; i < normal.count; i++) {
        const a = abs(normal.getX(i)),
          b = abs(normal.getY(i)),
          c = abs(normal.getZ(i));
        if (a + b + c < 1e-6) normal.setXYZ(i, 0, 1, 0);
        uv[i * 2] = a > max(b, c) ? pos.getZ(i) : pos.getX(i);
        uv[i * 2 + 1] = b > max(a, c) ? pos.getZ(i) : pos.getY(i);
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const obj = new THREE.Mesh(geo, m);
      obj.name = this.group.name + ' · ' + m.name;
      obj.castShadow = !m.transparent;
      obj.receiveShadow = !m.transparent;
      this.group.add(obj);
    }
    this.map.clear();
  }
}
function wheel(root, M, s, front, spec) {
  if (spec) return buildRim(root, M, s, front, spec);
  return buildRim(root, M, s, front, {
    radius: front ? 0.3365 : 0.35295,
    width: front ? 0.275 : 0.345,
    track: front ? 1.684 : 1.678,
    axle: 1.361,
    rim: front ? 0.254 : 0.2667,
    dish: front ? 0 : 0.0065,
    disc: front ? 0.21 : 0.205,
  });
}
function buildRim(
  root,
  M,
  s,
  front,
  { radius: r, width, rim: rz, track, axle, dish = 0, disc, spokes },
) {
  const w = width / 2;
  const n = (front ? 'F' : 'R') + (s < 0 ? 'L' : 'R');
  const suspension = part(root, 'Suspension_' + n, [(s * track) / 2, r, front ? -axle : axle]);
  const knuckle = part(suspension, 'Knuckle_' + n),
    spin = part(knuckle, 'Spin_' + n);
  const offset = [dish, 0, 0];
  const p = new Panels(spin, s, offset),
    k = new Panels(knuckle, s, offset);
  const pt = (x, h, a) => [x, h * cos(a), h * sin(a)];
  const ring = (m, profile, count = 48) => {
    for (let i = 1; i < profile.length; i++)
      p.patch(m, count, 1, (a, t) => {
        const [x, h] = mix(profile[i - 1], profile[i], t);
        return pt(x, h, TAU * a);
      });
  };
  ring(M.rubber, [
    [-w, rz],
    [-w, r - 0.032],
    [-w * 0.93, r - 0.012],
    [-w * 0.78, r],
    [w * 0.72, r],
    [w * 0.91, r - 0.008],
    [w, r - 0.026],
    [w, r - 0.042],
    [w - 0.008, rz],
    [w - 0.022, rz - 0.006],
  ]);
  ring(M.trim, [
    [w - 0.006, rz + 0.009],
    [w - 0.002, rz + 0.012],
    [w - 0.005, rz + 0.016],
  ]);
  for (const f of [-0.55, -0.19, 0.19, 0.55])
    ring(
      M.gap,
      [
        [w * f - 0.004, r],
        [w * f + 0.004, r],
      ],
      40,
    );
  // Double sidewall moulding and siped outer shoulder.
  ring(
    M.trim,
    [
      [w - 0.0009, r - 0.031],
      [w - 0.0002, r - 0.033],
      [w - 0.001, r - 0.034],
    ],
    44,
  );
  for (let i = 0; i < 48; i++) {
    const a = (TAU * i) / 48;
    p.face(
      M.gap,
      pt(w * 0.735, r, a),
      pt(w * 0.737, r, a + 0.015),
      pt(w * 0.921, r - 0.0085, a + 0.079),
      pt(w * 0.926, r - 0.009, a + 0.065),
    );
  }
  const lip = w - 0.006;
  // Deep barrel stays occluded behind the rim, even with a bright sky.
  ring(M.gap, [
    [-w, 0],
    [-w, rz - 0.009],
    [lip - 0.018, rz - 0.009],
  ]);
  ring(M.piano, [
    [lip - 0.018, rz - 0.009],
    [lip, rz - 0.008],
    [lip, rz + 0.011],
    [lip - 0.016, rz + 0.012],
  ]);
  ring(M.alloy, [
    [lip + 0.0005, rz + 0.006],
    [lip + 0.0005, rz + 0.009],
  ]);
  ring(M.carbon, [
    [lip + 0.0005, rz - 0.009],
    [lip + 0.0005, rz - 0.004],
  ]);
  for (let i = 0; i < 36; i++) {
    const a = (i * TAU) / 36;
    for (const side of [-1, 1]) {
      const at = (t, u) => pt(side * w * t, r + 0.0005 * abs(sin(a + side * u)), a + side * u);
      p.face(M.gap, at(0.21, 0.014), at(0.21, 0), at(0.54, 0.048), at(0.54, 0.063));
      p.face(M.gap, at(0.56, 0.048), at(0.56, 0.063), at(0.759, 0.115), at(0.759, 0.101));
    }
    // Short ribs on the outer sidewall, below each tread block.
    p.face(
      M.trim,
      pt(w, r - 0.032, a),
      pt(w, r - 0.032, a + 0.014),
      pt(w - 0.001, r - 0.05, a + 0.03),
      pt(w - 0.001, r - 0.05, a + 0.015),
    );
  }
  const dx = lip - 0.062;
  ring(M.steel, [
    [dx - 0.035, disc],
    [dx, disc],
    [dx, 0.102],
  ]);
  ring(M.trim, [
    [dx, 0.103],
    [dx + 0.013, 0.098],
    [dx + 0.013, 0],
  ]);
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 2; j++) {
      const a = (i * TAU) / 24 + 0.07 * j,
        t = disc - 0.014 - j * 0.029,
        v = pt(dx + 0.001, t, a);
      p.face(M.gap, ...Array.from({ length: 6 }, (_, b) => xyz(v, pt(0, 0.004, (b * PI) / 3))));
    }
  if (spokes) spokes(p, M, pt, lip, dx, rz);
  else {
    // Five paired, tapered blades machined back to the edge of a centre-lock hub.
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5,
        f = (rho, ang, depth = 0) => pt(lip - depth, rho, a + ang);
      const d = front ? 0.025 : 0.035;
      for (let b of [-1, 1]) {
        const face = [
          f(0.052, b * 0.05, d),
          f(0.052, b * 0.19, d),
          f(0.157, b * 0.103, 0.003),
          f(rz, b * 0.377),
          f(rz, b * 0.259),
          f(0.164, b * 0.026, 0.003),
        ];
        p.solid(M.carbon, face, [-0.015, 0, 0], M.piano);
        p.line(
          M.alloy,
          0.0017,
          f(0.054, b * 0.182, d - 0.001),
          f(0.157, b * 0.1, 0.002),
          f(rz, b * 0.376, -0.001),
        );
      }
      p.rod(M.alloy, pt(lip - 0.021, 0.045, a), pt(lip - 0.013, 0.045, a), 0.011, 6);
    }
    p.rod(M.trim, [dx, 0, 0], [lip - 0.019, 0, 0], 0.065, 24);
    p.rod(M.carbon, [lip - 0.019, 0, 0], [lip - 0.009, 0, 0], 0.042, 12);
    p.rod(M.gap, [lip - 0.009, 0, 0], [lip - 0.006, 0, 0], 0.033, 20);
    p.face(
      M.alloy,
      ...[
        [0.017, -0.014],
        [0.017, 0.014],
        [-0.007, 0.012],
        [-0.02, 0],
        [-0.007, -0.012],
      ].map(([y, z]) => [lip - 0.005, y, z]),
    );
  }
  const sign = front ? 1 : -1;
  k.solid(
    M.paint,
    [
      [-0.103, 0.11],
      [-0.068, 0.192],
      [0, 0.214],
      [0.068, 0.192],
      [0.103, 0.11],
      [0.072, 0.09],
      [-0.072, 0.09],
    ].map(([y, z]) => [dx + 0.026, y, sign * z]),
    [-0.095, 0, 0],
  );
  for (let i = -1; i <= 1; i++)
    k.box(M.steel, dx + 0.027, i * 0.031, sign * 0.157, 0.004, 0.012, 0.045);
  for (let i = -1; i < 2; i++)
    k.rod(
      M.piano,
      [dx + 0.027, i * 0.053, sign * 0.136],
      [dx + 0.03, i * 0.053, sign * 0.136],
      0.011,
      8,
    );
  k.rod(M.steel, [dx + 0.029, -0.045, sign * 0.17], [dx + 0.029, 0.045, sign * 0.17], 0.0025, 5);
  k.bake();
  p.bake();
  return { knuckle, spin, suspension, front, index: (front ? 0 : 2) + (s > 0 ? 1 : 0) };
}
const profile = [
  [-2.36, 0.474, 0.474, 0.825],
  [-2.19, 0.563, 0.585, 0.895],
  [-1.98, 0.622, 0.717, 0.954],
  [-1.7, 0.675, 0.774, 0.976],
  [-1.361, 0.738, 0.805, 0.984],
  [-1.09, 0.773, 0.82, 0.977],
  [-0.945, 0.797, 0.812, 0.949],
  [-0.87, 0.793, 0.799, 0.932],
  [-0.35, 0.788, 0.789, 0.903],
  [0.47, 0.818, 0.846, 0.959],
  [0.82, 0.856, 0.914, 0.998],
  [1.361, 0.904, 0.943, 1.011],
  [1.8, 0.916, 0.939, 1.002],
  [2.18, 0.911, 0.924, 0.977],
  [2.32, 0.902, 0.908, 0.938],
];
const row = (z) => {
  let i = 0;
  while (i < profile.length - 2 && profile[i + 1][0] < z) i++;
  const A = profile[i],
    B = profile[i + 1],
    a = profile[max(0, i - 1)],
    b = profile[min(i + 2, profile.length - 1)];
  const h = B[0] - A[0],
    t = clamp((z - A[0]) / h);
  return A.map((x, k) => {
    const y = B[k],
      l = (h * (y - a[k])) / (B[0] - a[0]),
      r = (h * (b[k] - x)) / (b[0] - A[0]);
    return x + t * (l + t * (3 * (y - x) - 2 * l - r + t * (2 * (x - y) + l + r)));
  });
};
const arc = (z) => Math.sqrt(max(0, (z > 0 ? 0.381 : 0.365) ** 2 - (abs(z) - 1.361) ** 2));
const bend = (x, z) =>
  z + x * x * (0.247 * clamp((-z - 1.76) / 0.6) - 0.148 * clamp((z - 1.76) / 0.56));
const points = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
function rail(z, t) {
  const [, h, c, w] = row(z),
    r = arc(z),
    base = (z > 0 ? 0.35295 : 0.3365) + r;
  const outer = min(1.013, w + (0.0048 * r) / 0.386);
  const f = clamp((-z - 0.945) / 0.4);
  const [x, y] = smooth(
    [
      [outer, base],
      [w - 0.003, base + 0.43 * (c - base)],
      [w - 0.016, c - min(0.054, (c - base) * 0.29)],
      [w - 0.063, c - 0.012],
      [0.75, h + (c - h) * 0.934 * f],
    ],
    t,
  );
  // Draw the door inward below the belt, keeping the scoop proud.
  const undercut = 0.023 * sin(PI * clamp((z + 0.87) / 1.34)) ** 2 * sin(PI * t) ** 2 * (1 - t);
  return [x - undercut, y, bend(x, z)];
}
function side(p, M, z0, z1, n = 12) {
  const [start, end] = [z0, z1];
  const z = (u) => start + (end - start) * u;
  p.patch(M.paint, n, 16, (u, v) => rail(z(u), v));
  p.patch(M.paint, n, 6, (u, v) => {
    const [x, y] = rail(z(u), 0),
      X = x - 0.044 * v * v;
    return [X, y * (1 - v) + 0.164 * v, bend(X, z(u))];
  });
  p.patch(M.trim, n, 1, (u, v) => {
    const x = row(z(u))[3] - 0.035 - v * 0.022;
    return [x, 0.166 - 0.043 * v, bend(x, z(u))];
  });
}
function fender(p, M, s) {
  const z = (u) => s * 1.361 - (s > 0 ? 0.381 : 0.365) * cos(u * PI);
  p.patch(M.paint, 44, 16, (u, v) => rail(z(u), v));
  p.patch(M.paint, 44, 1, (u, v) => xyz(rail(z(u), 0), [-0.019 * v, -0.004 * v, 0]));
  p.patch(M.gap, 44, 1, (u, v) => xyz(rail(z(u), 0), [-0.019 - 0.414 * v, -0.004 + 0.009 * v, 0]));
  for (const i of [0, 1]) {
    const [x, y, d] = rail(z(i), 0);
    p.face(M.gap, [x, y, d], [x - 0.433, y, d], [x - 0.433, 0.133, d], [x - 0.044, 0.133, d]);
  }
}
function deck(x, z) {
  const [, h, c] = row(z),
    a = x / 0.75;
  return [
    x,
    h + 0.008 * (1 - a * a) + (c - h) * 0.934 * clamp((-z - 0.945) / 0.4) * a ** 6,
    bend(x, z),
  ];
}
function canopy(p, M, g) {
  const { paint: Y, piano: B, gap: K } = M;
  for (const [a, b] of [
    [-2.36, -0.945],
    [1.83, 2.32],
  ])
    p.patch(Y, 24, 36, (u, v) => deck(u * 0.75, a + (b - a) * v));
  const roof = (u, z) => [
    0.639 * u,
    1.234 -
      0.039 * u ** 4 -
      0.105 * (z - 0.16) ** 2 -
      0.013 * sin(PI * u) ** 2 * sin((PI * (z + 0.145)) / 0.635),
    z,
  ];
  p.patch(M.trim, 16, 12, (u, v) => roof(u, -0.145 + 0.635 * v));
  const pane = (u, v) => {
    const [x, y, z] = mix(deck(0.75 * u, -0.945), roof(u, -0.145), v);
    return [
      x,
      y + (0.094 + 0.04 * (1 - u * u)) * v * (1 - v),
      z - 0.288 * v * (1 - v) * (1 - u * u),
    ];
  };
  g.side = p.side;
  g.patch(M.glass, 20, 14, (u, v) => pane(0.933 * u, 0.04 + 0.917 * v));
  p.patch(B, 3, 14, (u, v) => pane(0.933 + 0.067 * u, v));
  for (const a of [0, 0.957]) p.patch(B, 16, 1, (u, v) => pane(0.935 * u, a + 0.043 * v));
  p.line(B, 0.009, ...points(12, (u) => pane(u, 0)));
  p.line(B, 0.011, ...points(12, (u) => roof(1, -0.145 + 0.635 * u)));
  const rear = (u, v) => mix(roof(u, 0.49), deck(0.75 * u, 1.83), v);
  p.patch(M.carbon, 22, 23, rear);
  p.line(B, 0.008, ...points(18, (u) => rear(0.086, u)));
  p.line(B, 0.008, ...points(18, (u) => rear(0.676, u)));
  const rearGlass = (u, v) => xyz(rear(0.086 + 0.59 * u, 0.057 + 0.855 * v), [0, 0.005, 0]);
  p.patch(M.tint, 12, 13, rearGlass);
  for (let i = 0; i < 7; i++) {
    const v = 0.24 + i * 0.077;
    p.line(M.trim, 0.024, rearGlass(0.12, v), rearGlass(0.39, v + 0.03));
    p.line(M.piano, 0.021, rearGlass(0.49, v), rearGlass(0.69, v + 0.03));
  }
  for (let i = 0; i < 9; i++) {
    const v = 0.1 + i * 0.086;
    p.line(M.carbon, 0.022, rear(0.71, v), rear(0.923, v + 0.027));
  }
  p.patch(Y, 7, 23, (u, v) => mix(rear(0.963, v), rail(0.49 + 1.34 * v, 0.74), u));
  p.patch(Y, 6, 21, (u, v) => mix(rail(0.47 + 1.36 * v, 1), rear(1, v), u));
  p.face(B, roof(1, 0.49), [0.868, 0.818, 0.47], rail(0.47, 1), rail(0.49, 0.74));
  p.patch(B, 6, 12, (u, v) => mix(pane(1, v), mix([0.868, 0.79, -0.87], roof(1, -0.145), v), u));
  p.face(Y, rail(-0.945, 1), rail(-0.87, 1), [0.868, 0.79, -0.87], rail(-0.87, 0.74));
  p.line(K, 0.003, ...points(24, (u) => deck(0.404 + 0.198 * u, -2.13 + 1.18 * u)));
  p.line(K, 0.003, ...points(10, (u) => deck(0.404 * u, -2.13)));
  const hood = (u, v) => xyz(deck(u * (0.267 + 0.133 * v), -2.054 + 0.665 * v), [0, 0.005, 0]);
  p.patch(B, 14, 17, hood);
  p.patch(K, 12, 12, (u, v) => xyz(hood(0.88 * u, 0.093 + 0.759 * v), [0, 0.003, 0]));
  for (const v of [0.21, 0.36, 0.51, 0.66, 0.81])
    p.line(M.trim, 0.009, ...points(8, (u) => xyz(hood(0.884 * u, v), [0, 0.008, 0])));
  p.line(M.carbon, 0.011, hood(0.055, 0.03), hood(0.065, 0.97));
  p.face(
    B,
    ...[
      [0, -2.177],
      [0.093, -2.248],
      [0.084, -2.211],
      [0.019, -2.151],
    ].map(([x, z]) => xyz(deck(x, z), [0, 0.003, 0])),
  );
  p.line(
    M.alloy,
    0.003,
    ...points(7, (u) => xyz(deck(0.088 * u, -2.177 - 0.067 * u), [0, 0.005, 0])),
  );
}
function doorside(p, M, root, s) {
  const { paint: Y, piano: B, gap: K } = M;
  const A = [0.942, 0.6, -0.87],
    door = part(root, s < 0 ? 'Door_L' : 'Door_R', [s * A[0], A[1], A[2]]),
    d = new Panels(door, s, A);
  side(d, M, -0.868, 0.466, 25);
  for (const b of d.map.values())
    for (let i = 0; i < b.p.length; i += 3)
      b.p[i + 2] -=
        0.017 * clamp((b.p[i + 2] - 1.174) / 0.162) * clamp((b.p[i + 1] - 0.124) / 0.092);
  for (const z of [-0.87, 0.47]) {
    const r = rail(z, 0);
    d.line(K, 0.004, [r[0] - 0.044, 0.164, z], r, ...points(16, (u) => rail(z, u)));
    d.patch(B, 16, 1, (u, v) => xyz(rail(z, u), [-0.122 * v, 0, 0]));
    d.box(B, r[0] - 0.076, 0.25, z, 0.094, 0.17, 0.016);
  }
  const a = [0.868, 0.79, -0.87],
    b = [0.639, 1.185, -0.145],
    c = [0.639, 1.184, 0.49],
    e = [0.868, 0.818, 0.47];
  d.patch(M.glass, 15, 9, (u, v) => mix(mix(a, e, u * 0.985), mix(b, c, u * 0.985), v));
  d.line(B, 0.013, a, b, c, e, a);
  d.patch(B, 3, 18, (u, v) => mix(mix(a, e, v), rail(-0.87 + 1.34 * v, 1), u));
  d.line(B, 0.019, [0.889, 0.754, -0.622], [1.021, 0.84, -0.69]);
  const mirror = [
    [0.976, 0.825, -0.613],
    [0.991, 0.907, -0.613],
    [1.117, 0.921, -0.613],
    [1.157, 0.886, -0.613],
    [1.127, 0.83, -0.613],
  ];
  d.solid(B, mirror, [-0.018, 0.004, -0.111], Y);
  d.face(M.mirror, ...mirror.map((v) => xyz(mix(v, [1.057, 0.865, -0.613], 0.15), [0, 0, 0.001])));
  d.line(M.amber[s > 0 ? 1 : 0], 0.006, [1.027, 0.874, -0.726], [1.121, 0.879, -0.726]);
  // The blade extends forward across the door. Its vertical return follows
  // the leading edge of the air opening, not the full door skin.
  const blade = (u, v) => [0.93 + 0.05 * u, 0.754 - 0.047 * u + 0.046 * v * u, -0.227 + 0.697 * u];
  d.patch(B, 24, 4, blade);
  d.patch(B, 16, 4, (u, v) => [0.969 + 0.012 * v, 0.71 - 0.369 * u, 0.361 + 0.109 * v + 0.085 * u]);
  d.line(
    Y,
    0.009,
    ...points(18, (t) => [0.926 + 0.036 * t, 0.256 + 0.067 * t, -0.527 + 0.976 * t]),
  );
  const mouth = (u, v) => [
    0.983 + 0.04 * u - 0.034 * (1 - v) * u,
    0.335 + 0.152 * u + (0.423 - 0.092 * u) * v,
    0.47 + 0.349 * u + 0.051 * v * u,
  ];
  p.patch(K, 14, 8, mouth);
  p.patch(B, 16, 3, (u, v) => xyz(mouth(u, 1), [0.002, 0.025 * v * (1 - u), 0]));
  for (let k = 1; k < 9; k++) p.line(M.trim, 0.004, mouth(k / 9, 0.035), mouth(k / 9, 0.943));
  p.solid(
    B,
    [
      [0.83, 0.132, -1.01],
      [0.97, 0.132, -1.013],
      [0.995, 0.132, 0.986],
      [0.812, 0.132, 0.984],
    ],
    [0, 0.044, 0],
  );
  p.solid(
    B,
    [
      [0.992, 0.138, 0.485],
      [0.992, 0.14, 0.989],
      [0.992, 0.367, 0.966],
    ],
    [-0.032, 0, 0],
  );
  d.bake();
  return door;
}
function fascia(p, M, side, front) {
  const { paint: Y, piano: B, gap: K, trim: T } = M;
  const z = front ? -2.36 : 2.32,
    dir = front ? -1 : 1;
  const edge = (u) => (u < 0.78 ? deck((0.75 * u) / 0.78, z) : rail(z, 1 - (u - 0.78) / 0.22));
  const at = (x, y, d = 0) => [x, y, bend(x, z) + d * dir];
  const on = (d, a) => a.map(([x, y]) => at(x, y, d));
  const band = (m, d, r, a) => p.line(m, r, ...on(d, a));
  const panel = (m, d, a) => {
    // Work in XY and tessellate before wrapping around the bumper corners.
    for (const f of THREE.ShapeUtils.triangulateShape(
      a.map((v) => new THREE.Vector2(...v)),
      [],
    )) {
      const [A, C, D] = f.map((i) => a[i]);
      p.patch(m, 6, 6, (u, v) => at(...mix(mix(A, C, u), D, v), d));
    }
  };
  p.patch(Y, 48, 6, (u, v) => {
    const [x, y] = edge(u),
      xx = x - 0.044 * v * v * clamp((u - 0.78) / 0.22);
    return at(xx, y * (1 - v) + 0.164 * v, 0.014 * sin(v * PI) * (1 - u));
  });
  if (front) {
    const lens = [
      [0.444, 0.501, -2.219],
      [0.662, 0.532, -2.183],
      [0.779, 0.589, -2.128],
      [0.91, 0.742, -1.852],
      [0.737, 0.69, -1.949],
    ];
    for (const v of lens) {
      v[1] += 0.022;
      v[2] -= 0.043;
    }
    p.solid(M.tint, lens, [0, -0.058, 0.049]);
    p.line(B, 0.013, ...lens, lens[0]);
    p.line(M.front, 0.011, ...lens.slice(0, 4).map((t) => xyz(t, [0, 0.005, -0.009])));
    p.line(M.amber[side > 0 ? 1 : 0], 0.008, [0.892, 0.701, -1.979], [0.936, 0.694, -1.861]);
    for (const k of [0.6, 0.69, 0.765]) {
      const v = (k - 0.6) / 0.165;
      const center = [k, 0.586 + 0.063 * v, -2.186 + 0.097 * v];
      p.rod(M.alloy, center, xyz(center, [0, 0.025, -0.024]), 0.031, 12);
      p.rod(
        k > 0.61 ? M.low : M.high,
        xyz(center, [0, 0.024, -0.023]),
        xyz(center, [0, 0.029, -0.027]),
        0.025,
        12,
      );
    }
    const grille = [
      [0, 0.379],
      [0.33, 0.375],
      [0.436, 0.421],
      [0.785, 0.447],
      [0.851, 0.303],
      [0.803, 0.15],
      [0, 0.15],
    ];
    panel(K, 0.047, grille);
    band(B, 0.053, 0.018, grille);
    for (let i = 0; i < 26; i++) {
      const x = 0.017 + 0.031 * i;
      const hi = x > 0.397 ? 0.398 : 0.355;
      p.line(T, 0.003, at(x, 0.165, 0.051), at(x, hi, 0.051));
    }
    for (let i = 0; i < 6; i++)
      p.line(B, 0.005, ...points(21, (u) => at(0.798 * u, 0.184 + 0.029 * i, 0.054)));
    band(Y, 0.077, 0.023, [
      [0.392, 0.405],
      [0.523, 0.248],
      [0.651, 0.185],
    ]);
    band(B, 0.079, 0.026, [
      [0.55, 0.4],
      [0.6, 0.315],
      [0.835, 0.248],
    ]);
    const lip = [
      at(0, 0.143, 0.047),
      at(0.413, 0.143, 0.081),
      at(0.892, 0.143, 0.084),
      [0.97, 0.143, -1.878],
      [0.941, 0.143, -1.76],
      [0, 0.143, -1.8],
    ];
    p.solid(B, lip, [0, -0.043, 0]);
    p.solid(
      B,
      [
        [0.891, 0.143, -2.238],
        [0.976, 0.144, -1.821],
        [0.956, 0.288, -1.83],
      ],
      [-0.042, 0, 0],
    );
    p.solid(
      B,
      [
        [0.806, 0.374, -2.26],
        [0.942, 0.36, -2.017],
        [0.954, 0.284, -2.035],
      ],
      [0, -0.014, 0],
    );
    for (let k = 0; k < 4; k++) {
      const zz = -1.558 + k * 0.079;
      p.line(B, 0.018, rail(zz, 0.729), rail(zz + 0.019, 0.928));
    }
  } else {
    panel(B, 0.042, [
      [0, 0.163],
      [0, 0.501],
      [0.432, 0.49],
      [0.551, 0.577],
      [0.87, 0.56],
      [0.895, 0.26],
      [0.839, 0.158],
    ]);
    panel(K, 0.049, [
      [0.481, 0.481],
      [0.555, 0.553],
      [0.861, 0.535],
      [0.83, 0.272],
      [0.697, 0.232],
    ]);
    for (let i = 0; i < 10; i++) {
      const x = 0.56 + i * 0.029;
      p.line(T, 0.003, at(x, 0.49, 0.057), at(x, 0.39 - 0.011 * i, 0.057));
    }
    band(Y, 0.065, 0.029, [
      [0.196, 0.289],
      [0.464, 0.318],
      [0.701, 0.225],
      [0.89, 0.276],
    ]);
    band(T, 0.073, 0.017, [
      [0, 0.145],
      [0.34, 0.145],
      [0.753, 0.177],
      [0.903, 0.253],
    ]);
    for (const x of [0.318, 0.474, 0.639, 0.769]) {
      const zz = bend(x, z);
      p.solid(
        B,
        [
          [x, 0.111, zz + 0.114],
          [x, 0.256, zz + 0.058],
          [x, 0.124, zz - 0.49],
        ],
        [-0.018, 0, 0],
      );
    }
    for (const x of [0.065, 0.192]) {
      const pt = (a, d, r) => [x + r * cos(a), 0.243 + r * sin(a), 2.32 + d];
      p.patch(M.alloy, 30, 1, (u, v) => pt(TAU * u, 0.113 * v - 0.02, 0.061));
      p.patch(K, 30, 1, (u, v) => pt(TAU * u, 0.094 * v, 0.055));
      p.patch(M.steel, 30, 1, (u, v) => pt(TAU * u, 0.094, 0.055 + 0.006 * v));
      p.rod(K, pt(0, 0.056, 0), pt(0, 0.077, 0), 0.055, 22);
    }
    panel(K, 0.048, [
      [0, 0.304],
      [0.225, 0.304],
      [0.225, 0.492],
      [0, 0.492],
    ]);
    panel(T, 0.054, [
      [0, 0.334],
      [0.159, 0.334],
      [0.159, 0.473],
      [0, 0.473],
    ]);
    band(M.piano, 0.026, 0.005, [
      [0.394, 0.571],
      [0.541, 0.595],
      [0.883, 0.606],
    ]);
    const cluster = [
      [0.267, 0.795],
      [0.874, 0.813],
      [0.916, 0.731],
      [0.852, 0.628],
      [0.481, 0.621],
      [0.317, 0.685],
    ];
    panel(B, 0.028, cluster);
    for (let i = 0; i < 2; i++) {
      const x = 0.307 + 0.272 * i,
        y = 0.758 + i * 0.014;
      const lamp = [
        [x, y],
        [x + 0.204, y + 0.011],
        [x + 0.224, y - 0.022],
        [x + 0.179, y - 0.086],
        [x + 0.066, y - 0.08],
        [x, y],
      ];
      panel(M.tint, 0.043, lamp.slice(0, -1));
      band(M.tail, 0.051, 0.012, lamp);
      band(M.stop, 0.054, 0.009, [
        [x + 0.048, y - 0.024],
        [x + 0.186, y - 0.018],
      ]);
      band(i ? M.amber[side > 0 ? 1 : 0] : M.reverse, 0.056, 0.009, [
        [x + 0.084, y - 0.051],
        [x + 0.17, y - 0.047],
      ]);
    }
    band(M.stop, 0.025, 0.009, [
      [0, 0.871],
      [0.235, 0.871],
    ]);
    band(M.tail, 0.061, 0.006, [
      [0.655, 0.422],
      [0.834, 0.438],
    ]);
  }
}
function highWing(p, M) {
  const B = M.piano;
  p.solid(
    B,
    [
      [0.512, 0.876, 1.999],
      [0.512, 1.128, 2.15],
      [0.512, 1.164, 2.264],
      [0.512, 0.901, 2.184],
    ],
    [-0.036, 0, 0],
  );
  p.solid(
    B,
    [
      [0.426, 0.912, 1.977],
      [0.567, 0.912, 2.003],
      [0.564, 0.926, 2.205],
      [0.428, 0.926, 2.19],
    ],
    [0, 0.019, 0],
  );
  const foil = (u, v) => [
    0.958 * u,
    1.126 + 0.038 * u * u + 0.049 * v * v,
    2.055 + 0.114 * u * u + 0.246 * v,
  ];
  p.patch(B, 26, 10, foil);
  p.patch(B, 26, 10, (u, v) => xyz(foil(u, v), [0, -0.012 - 0.018 * sin(PI * v), 0]));
  for (const i of [0, 1]) p.patch(B, 26, 1, (u, v) => xyz(foil(u, i), [0, -0.013 * v, 0]));
  p.solid(
    B,
    [
      [0.956, 1.104, 2.122],
      [0.956, 1.184, 2.171],
      [0.956, 1.243, 2.425],
      [0.956, 1.12, 2.417],
    ],
    [-0.022, 0, 0],
  );
}
function lettering(p, M) {
  const strokes = [
    '20000222',
    '0002222000',
    '02002021011122',
    '001220',
    '20000222 0111',
    '0020 1012',
    '0020 1012',
    '20000222 0111',
  ];
  for (let i = 0; i < 8; i++) {
    const x = i * 0.059 - 0.222;
    for (const s of strokes[i].split(' ')) {
      for (let j = 0; j < s.length - 2; j += 2) {
        const a = (k) => [x + 0.018 * Number(s[k]), 0.619 - 0.019 * Number(s[k + 1]), 2.331];
        p.line(M.piano, 0.004, a(j), a(j + 2));
      }
    }
  }
}
export function createZR1() {
  const root = new THREE.Group();
  root.name = 'Corvette ZR1';
  const M = withBeams(palette()),
    shell = part(root, 'Body'),
    p = new Panels(shell),
    wheels = [],
    doors = [];
  const windshield = part(root, 'Windshield'),
    glass = new Panels(windshield);
  const wing = part(root, 'Carbon aero'),
    wp = new Panels(wing),
    badges = part(root, 'Wordmark'),
    bp = new Panels(badges);
  lettering(bp, M);
  bp.bake();
  // A narrower spine under each axle keeps the floor outside the tyre sweep.
  p.box(M.gap, 0, 0.155, 0, 1.0, 0.042, 3.97);
  p.box(M.gap, 0, 0.158, 0, 1.67, 0.042, 1.902);
  p.box(M.gap, 0, 0.347, -1.547, 1.055, 0.308, 1.171);
  p.box(M.gap, 0, 0.418, 1.423, 1.202, 0.515, 1.557);
  for (const s of [-1, 1]) {
    wp.side = p.side = s;
    for (const [a, b] of [
      [-2.36, -1.726],
      [-0.996, -0.87],
      [0.47, 0.98],
      [1.742, 2.32],
    ])
      side(p, M, a, b);
    fender(p, M, 1);
    fender(p, M, -1);
    canopy(p, M, glass);
    fascia(p, M, s, true);
    fascia(p, M, s, false);
    highWing(wp, M);
    doors.push(doorside(p, M, root, s));
    wheels.push(wheel(root, M, s, true), wheel(root, M, s, false));
  }
  for (const b of p.map.values())
    for (let i = 0; i < b.p.length; i += 3) {
      const [x, y, z] = [b.p[i], b.p[i + 1], b.p[i + 2]];
      const end = clamp((abs(z) - 1.745) / 0.47),
        edge = clamp((abs(x) - 0.514) / 0.348);
      b.p[i + 2] -= Math.sign(z) * end * edge * edge * (0.049 + 0.055 * clamp((0.468 - y) / 0.318));
    }
  p.bake();
  glass.bake();
  wp.bake();
  const update = (state = {}) => {
    const { steer = 0, spin = 0 } = state;

    const rearSteer = 0;
    for (const w of wheels) {
      const contact = state.wheels?.[w.index];
      w.knuckle.rotation.y = -(w.front
        ? steer * (1 + ((contact?.x || 0) * steer) / 2.722)
        : rearSteer);
      w.spin.rotation.x = -(contact?.spin ?? spin * (w.front ? 1 : 0.9534));
    }
    for (let i = 0; i < 2; i++) {
      const d = clamp(i ? state.doorR || 0 : state.doorL || 0);
      doors[i].rotation.y = (i ? 1 : -1) * d * 1.1;
    }

    updateLamps(M, state);
    windshield.visible = !state.cockpit;
    badges.visible = state.badges !== false;
  };
  update();
  return { root, update, windshield, doors, wheels, wing, badges, paint: M.paint };
}

export { Panels, part, mix, xyz, smooth, color, palette, wheel, clamp, points };
