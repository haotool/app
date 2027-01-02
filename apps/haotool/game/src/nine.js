import { withBeams, updateLamps } from './bodyLamps.js';
// 2026 Turbo S Coupé. Units in metres, +Y up, nose along -Z.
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
    color: 0xd9dde3,
    metalness: 0.57,
    roughness: 0.282,
    clearcoat: 1,
    clearcoatRoughness: 0.115,
    envMapIntensity: 0.46,
    side: THREE.DoubleSide,
  });
  paint.name = 'GT Silver';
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
      name === 'DRL' ? 0xafafa9 : name === 'Lightbar' || name === 'Brake' ? 0x610410 : 0x272326,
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
  const varying = (shader, value) => {
    shader.vertexShader =
      'varying vec3 vSurface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSurface=' + value + ';',
      );
    shader.fragmentShader = 'varying vec3 vSurface;\n' + shader.fragmentShader;
  };
  paint.onBeforeCompile = (shader) => {
    shader.uniforms.studioLights = studio;
    shader.uniforms.fillLight = fill;
    shader.uniforms.dusk = dusk;
    shader.uniforms.brakeLight = {
      get value() {
        return stop.emissiveIntensity;
      },
    };
    varying(shader, '(modelMatrix*vec4(position,1.)).xyz');
    shader.fragmentShader =
      'uniform float studioLights,fillLight,dusk,brakeLight;\n' +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
      float bodyNV=min(1.0,abs(dot(normal,normalize(vViewPosition))));
      float flop=pow(1.0-bodyNV,2.0);
      diffuseColor.rgb *= mix(vec3(.95,1.,1.09),vec3(.65,.69,.77),flop);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float rim=1.-smoothstep(.0,.24,abs(r.y-.25));
      float strip=1.-smoothstep(.006,.052,abs(r.y-.40-.27*r.z));
      float roof=1.-smoothstep(.011,.062,abs(r.y-.745+.29*r.x));
      if(studioLights>0.0){
        // An overhead flag gives a continuous gradient across the scuttle.
        float back=smoothstep(-1.7,.85,vSurface.z);
        float soft=1.-smoothstep(.2,.94,abs(r.x+.21));
        float bounce=smoothstep(-.2,.72,r.x)*smoothstep(.54,.98,vSurface.y);
        float sidelight=1.-smoothstep(.22,.95,abs(vSurface.y-.745));
        float hood=1.-smoothstep(.51,1.03,vSurface.y);
        float mask=(.63+.29*hood+.24*back)*(.63+.37*smoothstep(.12,.47,vSurface.y));
        outgoingLight*=mask*vec3(.97,.98,1.04);
        float shoulder=1.-smoothstep(.02,.48,abs(abs(vSurface.x)-1.));
        float panel=1.-smoothstep(.06,.61,abs(r.x+.63));
        outgoingLight+=diffuseColor.rgb*(.018+.157*back*shoulder*sidelight+.03*panel*rim+.238*bounce+.043*soft);
        outgoingLight+=vec3(1.,.95,.92)*(.02+.146*shoulder+.16*flop)
           *(strip*(1.-smoothstep(.41,.91,abs(r.z)))+.38*roof*max(0.,r.z)+.022*rim);
        vec3 barOffset=vec3(max(0.,abs(vSurface.x)-.42),vSurface.y-.968,vSurface.z-1.63);
        outgoingLight*=1.-.052*brakeLight*back;
        outgoingLight+=brakeLight*vec3(.15,.006,.002)*exp2(-dot(barOffset,barOffset)*102.);
      }else{
        outgoingLight+=fillLight*(diffuseColor.rgb*(.07+.073*rim)+vec3(.035,.034,.033)*strip);
        if(dusk>0.)outgoingLight=outgoingLight*vec3(.73,.99,1.28)+vec3(.005,.011,.022);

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
    alloy: color('Titanium', 0xb9b6af, 0.73, 0.255),
    carbon: color('Turbonite', 0x635e5a, 0.69, 0.27),
    tint: color('Lamp housings', 0x08090b, 0.62, 0.168),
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
      if (m.name === 'GT Silver') reconcileTangents(pos, normal);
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
function wheel(root, M, s, front) {
  const r = front ? 0.34325 : 0.3642,
    w = front ? 0.1275 : 0.1625,
    rz = front ? 0.254 : 0.2667;
  const n = (front ? 'F' : 'R') + (s < 0 ? 'L' : 'R');
  const suspension = part(root, 'Suspension_' + n, [
    s * (front ? 0.7915 : 0.794),
    r,
    front ? -1.225 : 1.225,
  ]);
  const knuckle = part(suspension, 'Knuckle_' + n),
    spin = part(knuckle, 'Spin_' + n);
  const offset = [front ? 0 : 0.0065, 0, 0];
  const p = new Panels(spin, s, offset),
    k = new Panels(knuckle, s, offset);
  // A 6.5 mm rear dish offset keeps the 325 mm section inside the fender.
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
  const disc = front ? 0.21 : 0.205,
    dx = lip - 0.062;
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
  // Ten paired, tapered blades machined back to the edge of a centre-lock hub.
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10,
      f = (rho, ang, depth = 0) => pt(lip - depth, rho, a + ang);
    const d = front ? 0.025 : 0.035;
    for (let b of [-1, 1]) {
      const face = [
        f(0.052, b * 0.05, d),
        f(0.052, b * 0.19, d),
        f(0.157, b * 0.103, 0.003),
        f(rz, b * 0.192),
        f(rz, b * 0.117),
        f(0.164, b * 0.026, 0.003),
      ];
      p.solid(M.carbon, face, [-0.015, 0, 0], M.piano);
      p.line(
        M.alloy,
        0.0017,
        f(0.054, b * 0.182, d - 0.001),
        f(0.157, b * 0.1, 0.002),
        f(rz, b * 0.19, -0.001),
      );
    }
    p.solid(
      M.trim,
      [f(0.208, 0.219, 0.003), f(rz, 0.171), f(rz, 0.45), f(0.208, 0.412, 0.003)],
      [-0.014, 0, 0],
    );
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
  const sign = front ? 1 : -1;
  k.solid(
    M.piano,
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
// Stations along the body. Each row describes the centre deck line, wing
// crown and widest point of the side wall, in addition to its Z position.
const profile = [
  [-2.23, 0.519, 0.519, 0.785],
  [-2.16, 0.566, 0.561, 0.83],
  [-1.99, 0.605, 0.666, 0.878],
  [-1.75, 0.656, 0.782, 0.898],
  [-1.38, 0.715, 0.841, 0.917],
  [-1.05, 0.781, 0.826, 0.914],
  [-0.795, 0.79, 0.796, 0.89],
  [-0.24, 0.797, 0.799, 0.87],
  [0.27, 0.816, 0.828, 0.873],
  [0.6, 0.836, 0.876, 0.898],
  [0.9, 0.853, 0.927, 0.933],
  [1.225, 0.884, 0.935, 0.944],
  [1.48, 0.898, 0.922, 0.945],
  [1.86, 0.868, 0.867, 0.923],
  [2.13, 0.823, 0.821, 0.879],
  [2.23, 0.79, 0.796, 0.813],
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
const arc = (z) => Math.sqrt(max(0, (z > 0 ? 0.386 : 0.367) ** 2 - (abs(z) - 1.225) ** 2));
const bend = (x, z) =>
  z + x * x * (0.235 * clamp((-z - 1.65) / 0.58) - 0.21 * clamp((z - 1.72) / 0.51));
const points = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
function rail(z, t) {
  const [, h, c, w] = row(z),
    r = arc(z),
    base = (z > 0 ? 0.3642 : 0.34325) + r;
  const outer = min(0.95, w + (0.0048 * r) / 0.386);
  const f = clamp(1 - abs(z + 1.44) / 0.84) * clamp((-z - 1.04) / 0.22);
  const [x, y] = smooth(
    [
      [outer, base],
      [w - 0.002, base + 0.42 * (c - base)],
      [w - 0.018, c - min(0.092, (c - base) * 0.31)],
      [w - 0.064, c - min(0.024, (c - base) * 0.09)],
      [0.75, h + (c - h) * 0.934 * f],
    ],
    t,
  );
  // The 911's convex rear haunch fades into a narrower door skin.
  const waist = sin(PI * clamp((z + 0.855) / 1.687)) ** 2;
  const hollow = waist * (0.026 * cos(t * PI * 1.64) + 0.012) * cos((t * PI) / 2) ** 2;
  return [x - hollow, y, bend(x, z)];
}
function side(p, M, z0, z1, n = 12) {
  const [start, end] = [z0, z1];
  const z = (u) => start + (end - start) * u;
  p.patch(M.paint, n, 12, (u, v) => rail(z(u), v));
  p.patch(M.paint, n, 6, (u, v) => {
    const [x, y] = rail(z(u), 0),
      roll = sin(PI * clamp((z(u) + 0.855) / 1.687)) ** 2;
    const X = x - 0.044 * v * v + roll * (0.032 * v + 0.018 * v * v - 0.016 * sin(PI * v));
    return [X, y * (1 - v) + 0.164 * v, bend(X, z(u))];
  });
  p.patch(M.trim, n, 1, (u, v) => {
    const x = row(z(u))[3] - 0.035 - v * 0.022;
    return [x, 0.166 - 0.043 * v, bend(x, z(u))];
  });
}
function fender(p, M, s) {
  const z = (u) => s * 1.225 - (s > 0 ? 0.386 : 0.367) * cos(u * PI);
  p.patch(M.paint, 36, 12, (u, v) => rail(z(u), v));
  p.patch(M.paint, 36, 1, (u, v) => xyz(rail(z(u), 0), [-0.019 * v, -0.004 * v, 0]));
  p.patch(M.gap, 36, 1, (u, v) => xyz(rail(z(u), 0), [-0.019 - 0.339 * v, 0, 0]));
  for (const i of [0, 1]) {
    const [x, y, d] = rail(z(i), 0);
    p.face(M.gap, [x, y, d], [x - 0.329, y, d], [x - 0.329, 0.133, d], [x - 0.044, 0.133, d]);
  }
}
function upper(p, M, windshield) {
  // Convex deck with two raised fenders and a narrow bonnet shut line.
  const deck = (x, z) => {
    const [, h, c] = row(z),
      a = abs(x) / 0.75;
    const y =
      h +
      0.008 * (1 - a * a) +
      (c - h) * 0.934 * clamp(1 - abs(z + 1.44) / 0.84) * clamp((-z - 1.04) / 0.22) * a ** 6;
    return [x, y, bend(x, z)];
  };
  for (const [a, b] of [
    [-2.23, -1.04],
    [1.48, 2.23],
  ])
    p.patch(M.paint, 18, 24, (u, v) => deck(u * 0.75, a + (b - a) * v));
  p.line(M.gap, 0.0026, ...points(19, (u) => deck(0.423 + 0.119 * u, -2.13 + 1.09 * u)));
  p.line(M.gap, 0.0026, ...points(9, (u) => deck(0.423 * u, -2.13 - 0.023 * (1 - u * u))));
  const roof = (u, z) => [
    0.604 * u,
    1.305 - 0.013 * u * u - 0.027 * u ** 6 - 0.136 * (z - 0.073) ** 2,
    z + 0.14 * (z - 0.073) * (1 - u * u),
  ];
  p.patch(M.paint, 12, 18, (u, v) => roof(u, -0.36 + 0.87 * v));
  for (const front of [true, false]) {
    const Z = front ? -1.04 : 1.48,
      E = front ? -0.36 : 0.51;
    const pane = (u, v) => {
      let [x, y, z] = mix(deck(0.75 * u, Z), roof(u, E), v);
      const f = v * (1 - v);
      return [
        x,
        y + f * (front ? 0.183 : 0.115) * (1 - 0.63 * u * u),
        z + f * (front ? -0.11 : 0.032) * (1 - u * u),
      ];
    };
    const side = (u, v) => pane(0.913 * u, 0.045 + 0.907 * v);
    const q = front ? windshield : p;
    q.side = p.side;
    q.patch(M.glass, 12, 14, side);
    for (const edge of [0, 1]) {
      p.patch(M.piano, 12, 1, (u, v) => mix(side(u, edge), pane(0.913 * u, edge), v));
    }
    p.patch(M.piano, 1, 14, (u, v) => pane(0.913 + 0.027 * u, v));
    p.patch(M.paint, 3, 14, (u, v) => pane(0.94 + 0.06 * u, v));
    if (front) {
      p.line(M.piano, 0.006, [0.12, 0.836, -0.975], [0.552, 0.846, -0.93]);
      p.line(M.trim, 0.006, [0.492, 0.799, -1.038], [0.31, 0.834, -0.952]);
    } else {
      for (let k = 1; k < 9; k++)
        p.line(M.tint, 0.00048, ...points(9, (u) => xyz(side(u, k / 9), [0, 0.0006, 0.0006])));
    }
  }
}
function flank(p, M, root, s) {
  // Virtual hinge runs outboard of the leading skin so the door clears the wing.
  const A = [0.899, 0.735, -0.795],
    door = part(root, s < 0 ? 'Door_L' : 'Door_R', [s * A[0], A[1], A[2]]);
  const d = new Panels(door, s, A);
  side(d, M, -0.795, 0.6, 24);
  for (const z of [-0.795, 0.6]) {
    const [x] = rail(z, 0),
      path = [[x - 0.044, 0.165, z], ...points(12, (t) => rail(z, t))];
    d.seam(
      M.trim,
      path,
      path.map(([, y]) => [0.755, y, z]),
    );
    p.line(M.gap, 0.0033, ...path);
    p.face(
      M.trim,
      [0.754, 0.163, z],
      [0.754, row(z)[1], z],
      [0.648, row(z)[1], z],
      [0.648, 0.163, z],
    );
  }
  d.patch(M.trim, 2, 12, (u, v) => [
    0.755 + 0.012 * u,
    0.164 + (row(-0.795 + 1.395 * v)[1] - 0.164) * u,
    -0.795 + 1.395 * v,
  ]);
  const pull = (u, t, dx = 0) => [
    0.889 + 0.012 * u + dx,
    0.665 + 0.018 * t,
    0.006 * u * u * t + 0.412 + 0.084 * u,
  ];
  d.patch(M.gap, 18, 3, (u, v) => pull(2 * u - 1, (2 * v - 1) * sin(PI * u) ** 0.42));
  d.patch(M.paint, 16, 3, (u, v) =>
    pull((2 * u - 1) * 0.91, (2 * v - 1) * 0.68 * sin(PI * u) ** 0.42, 0.004),
  );
  // Slender kick plate follows the lower door curvature.
  d.patch(M.paint, 24, 4, (u, v) => {
    const z = -0.795 + 1.395 * u;
    return [
      rail(z, 0)[0] -
        0.044 +
        0.049 * sin(PI * clamp((z + 0.855) / 1.687)) ** 2 +
        0.016 * sin(PI * v),
      0.164 + 0.076 * v,
      z,
    ];
  });

  // Frameless door glazing and the curved fixed quarter window.
  const top = (z) => {
    if (z < -0.36) {
      let t = (z + 1.04) / 0.68;
      return [0.75 - 0.146 * t, 0.781 + 0.4585 * t + 0.068 * t * (1 - t), z];
    }
    if (z > 0.51) {
      let t = (z - 0.51) / 0.97;
      return [0.604 + 0.146 * t, 1.239 - 0.341 * t + 0.043 * t * (1 - t), z];
    }
    return [0.604, 1.265 - 0.136 * (z - 0.073) ** 2, z];
  };
  const lo = (z) => [0.75, row(z)[1], z];
  const glazing = (q, z0, z1, n, quarter) => {
    const at = (u, v) => {
      const z = z0 + (z1 - z0) * u;
      return mix(lo(z), top(z), v);
    };
    const glass = (u, v) => {
      const z = z0 + (z1 - z0) * (0.02 + u * 0.96);
      // Lift the sill towards the C-pillar and round both edges at
      // the fixed glass tip. Keep the glass on the body section.
      const bottom = quarter ? 0.046 + 0.084 * u * u + 0.18 * u ** 9 : 0.046;
      const end = quarter ? 0.901 - 0.108 * u * u - 0.321 * u ** 8 : 0.901;
      return mix(lo(z), top(z), bottom + (end - bottom) * v);
    };
    q.patch(M.glass, n, 4, glass);
    for (const i of [0, 1]) {
      q.patch(M.piano, n, 1, (u, v) => mix(at(u, i), glass(u, i), v));
      q.patch(M.piano, 1, 5, (u, v) => mix(at(i, v), glass(i, v), u));
      q.line(M.carbon, 0.004, ...points(n, (u) => at(u, i)));
    }
  };
  p.patch(M.paint, 6, 2, (u, v) => mix(lo(-1.04 + 0.245 * u), top(-1.04 + 0.245 * u), v));
  glazing(d, -0.795, 0.394, 22, false);
  glazing(p, 0.394, 1.148, 14, true);
  p.patch(M.paint, 10, 5, (u, v) => mix(lo(1.148 + 0.332 * u), top(1.148 + 0.332 * u), v));
  // Side inlet, split vane and moulded lip.
  const opening = points(18, (u) =>
    smooth(
      [
        [0.923, 0.74, 0.755],
        [0.938, 0.75, 0.818],
        [0.941, 0.711, 0.832],
        [0.93, 0.61, 0.794],
        [0.917, 0.5, 0.718],
        [0.907, 0.468, 0.644],
        [0.905, 0.482, 0.624],
        [0.912, 0.554, 0.651],
        [0.923, 0.688, 0.716],
        [0.923, 0.74, 0.755],
      ],
      u,
    ),
  ).slice(0, -1);
  p.solid(M.piano, opening, [-0.039, 0, 0], M.trim);
  p.line(M.carbon, 0.008, ...opening, opening[0]);
  p.line(M.trim, 0.006, [0.913, 0.508, 0.679], [0.926, 0.61, 0.738], [0.937, 0.722, 0.793]);
  // Mirror pod uses the same hinge transform as the door.
  const mirror = part(door, 'Mirror_' + (s < 0 ? 'L' : 'R')),
    m = new Panels(mirror, s, A);
  m.rod(M.piano, [0.815, 0.777, -0.601], [0.913, 0.858, -0.542], 0.023, 9, 0.017);
  const pod = (u, t) => [
    0.918 + 0.0985 * cos(u * TAU) * t,
    0.884 + 0.054 * sin(u * TAU) * t + 0.012 * cos(u * TAU) * t,
    -0.479,
  ];
  m.patch(M.paint, 24, 8, (u, t) =>
    xyz(pod(u, sin((t * PI) / 2)), [0, 0, -0.139 * cos((t * PI) / 2)]),
  );
  m.patch(M.trim, 24, 1, (u, t) => pod(u, 0.86 + 0.14 * t));
  m.patch(M.mirror, 24, 1, (u, t) => pod(u, 0.86 * t));
  // A shallow taper at the latch gives the top seal sweep clearance.
  for (const batch of d.map.values())
    for (let i = 0; i < batch.p.length; i += 3) {
      const t = clamp((batch.p[i + 2] + A[2] - 0.5) / 0.1);
      batch.p[i + 2] -= 0.007 * t;
    }
  m.bake();
  d.bake();
  return door;
}
// Fascias are generated on the same cylindrical sections as the side panels.
function fascia(p, M, front) {
  const z = front ? -2.23 : 2.23,
    m = front ? 0.785 : 0.813,
    h = front ? 0.519 : 0.79;
  const base = front ? 0.34325 : 0.3642,
    n = front ? -1 : 1;
  const at = (x, y, d = 0) => [x, y, bend(x, z) + d * n];
  p.patch(M.paint, 18, 12, (u, v) => {
    const [x, y] = rail(z, v);
    return at(x * u, base + (h + 0.008 - base) * v * (1 - u) + (y - base) * u);
  });
  p.patch(M.paint, 18, 6, (u, v) => at((m - 0.044 * v * v) * u, base * (1 - v) + 0.164 * v));
  const vent = (m, poly, depth = 0.009) => {
    const avg = poly.reduce(([a, b], [x, y]) => [a + x / poly.length, b + y / poly.length], [0, 0]);

    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length];
      p.patch(m, 4, 6, (u, v) => at(...mix(mix(a, b, u), avg, v), depth));
      p.patch(M.trim, 4, 1, (u, v) => at(...mix(a, b, u), depth * v));
    }
  };
  const strip = (m, r, x0, x1, y, d) =>
    p.line(m, r, ...points(12, (u) => at(x0 + u * (x1 - x0), y, d)));
  if (front) {
    vent(M.gap, [
      [0, 0.173],
      [0.381, 0.173],
      [0.356, 0.324],
      [0, 0.369],
    ]);
    for (let k = 0; k < 3; k++) strip(M.trim, 0.006, 0, 0.36, 0.194 + k * 0.044, 0.012);
    vent(M.gap, [
      [0.386, 0.445],
      [0.597, 0.439],
      [0.746, 0.41],
      [0.756, 0.365],
      [0.712, 0.181],
      [0.423, 0.18],
      [0.389, 0.211],
      [0.368, 0.36],
    ]);
    for (let i = 0; i < 5; i++) {
      const x = 0.416 + i * 0.065,
        y = 0.427 - 0.005 * i;
      const blade = [
        at(x + 0.011, 0.196, 0.011),
        at(x - 0.007, y, 0.011),
        at(x + 0.011, y, 0.018),
        at(x + 0.035, 0.2, 0.019),
      ];
      p.solid(M.trim, blade, [0, 0, 0.019], M.piano);
      p.line(M.carbon, 0.0026, blade[3], blade[2]);
    }
    strip(M.piano, 0.007, 0.37, 0.727, 0.446, 0.013);
    strip(M.amber[p.side < 0 ? 0 : 1], 0.004, 0.393, 0.68, 0.446, 0.02);
    p.line(M.amber[p.side < 0 ? 0 : 1], 0.005, [0.85, 0.477, -1.91], [0.898, 0.484, -1.735]);
    p.patch(M.trim, 18, 3, (u, v) =>
      at((0.741 - 0.004 * v) * u, 0.166 - v * 0.062, 0.009 + v * 0.014),
    );
    p.face(
      M.trim,
      at(0.737, 0.104, 0.023),
      at(0.741, 0.166, 0.009),
      [0.847, 0.164, -1.836],
      [0.845, 0.123, -1.836],
    );
    strip(M.carbon, 0.005, 0, 0.735, 0.104, 0.02);
    p.box(M.piano, 0.113, 0.366, -2.245, 0.226, 0.105, 0.018);
  } else {
    // Tail lamp with separate smoked surround, pearl matrix and red light pipe.
    vent(
      M.tint,
      [
        [0, 0.666],
        [0.282, 0.666],
        [0.489, 0.69],
        [0.707, 0.707],
        [0.804, 0.758],
        [0.796, 0.79],
        [0, 0.779],
      ],
      0.017,
    );
    const guide = (u) => [0.823 * u, 0.754 + 0.011 * u * u, bend(0.823 * u, 2.23) + 0.026];
    p.line(M.tail, 0.0105, ...points(28, guide));
    p.line(M.stop, 0.0038, ...points(14, (u) => xyz(guide(0.53 + 0.47 * u), [0, -0.009, 0.006])));
    p.line(M.tail, 0.009, guide(1), [0.863, 0.775, 2.068], [0.91, 0.787, 1.958]);
    p.line(M.tint, 0.025, [0.794, 0.749, 2.106], [0.848, 0.756, 2.063], [0.891, 0.773, 1.958]);
    p.line(
      M.amber[p.side < 0 ? 0 : 1],
      0.007,
      ...points(9, (u) => at(0.471 + 0.279 * u, 0.723 + 0.011 * u, 0.026)),
    );
    p.line(M.reverse, 0.004, ...points(4, (u) => at(0.316 + 0.137 * u, 0.701 + 0.013 * u, 0.024)));
    for (let i = 0; i < 33; i++) {
      const x = 0.017 + 0.0232 * i;
      p.face(M.trim, at(x - 0.009, 0.769, 0.021), at(x, 0.779, 0.022), at(x + 0.009, 0.77, 0.021));
    }
    // MY26 standard sports exhaust. Both rounded-rectangular tips
    // follow the bumper sweep. A recessed throat sits behind each lip.
    vent(M.piano, [
      [0.423, 0.409],
      [0.734, 0.468],
      [0.802, 0.454],
      [0.798, 0.334],
      [0.743, 0.171],
      [0.431, 0.162],
      [0.388, 0.202],
      [0.38, 0.34],
    ]);
    const reflector = (u) => at(0.453 + 0.332 * u, 0.407 + 0.021 * u, 0.028);
    p.line(M.trim, 0.018, ...points(7, reflector));
    p.line(M.stop, 0.009, ...points(7, (u) => xyz(reflector(u), [0, 0, 0.017])));
    vent(
      M.trim,
      [
        [0, 0.321],
        [0.412, 0.331],
        [0.555, 0.238],
        [0.735, 0.195],
        [0.728, 0.117],
        [0, 0.115],
      ],
      0.015,
    );
    vent(
      M.gap,
      [
        [0, 0.258],
        [0.362, 0.274],
        [0.416, 0.154],
        [0, 0.136],
      ],
      0.023,
    );
    for (const x of [0.067, 0.354])
      p.solid(
        M.piano,
        [at(x, 0.274, 0.022), at(x, 0.242, 0.039), at(x, 0.102, 0.041), at(x, 0.103, -0.19)],
        [0.019, 0, 0],
      );
    p.line(
      M.carbon,
      0.006,
      ...points(10, (u) => at(0.37 * u, 0.144 + 0.008 * u, 0.037)),
      at(0.442, 0.154, 0.036),
      at(0.729, 0.153, 0.032),
    );
    for (const x of [0.475, 0.599]) {
      const curve = (t) => Math.sign(t) * abs(t) ** 0.53;
      const contour = (size, d) =>
        points(20, (u) => {
          const h = curve(sin(u * TAU));
          return at(
            x + size * (0.059 * curve(cos(u * TAU)) + 0.008 * h),
            0.276 + 0.067 * size * h,
            d,
          );
        });
      const lip = contour(1, 0.064),
        inner = contour(0.866, 0.064),
        bore = contour(0.817, 0.026);
      p.seam(M.carbon, contour(1.05, 0.015), lip);
      p.seam(M.alloy, lip, inner);
      p.seam(M.trim, inner, bore);
      p.face(M.gap, ...bore.slice(1));
    }
    for (const x of [0.669, 0.698, 0.727, 0.756]) {
      p.solid(
        M.trim,
        [
          at(x, 0.228, 0.024),
          at(x + 0.009, 0.352, 0.026),
          at(x + 0.021, 0.352, 0.029),
          at(x + 0.01, 0.228, 0.027),
        ],
        [0, 0, -0.017],
      );
    }
    p.box(M.piano, 0.127, 0.437, 2.273, 0.254, 0.128, 0.022);
    p.box(M.trim, 0.122, 0.437, 2.285, 0.244, 0.111, 0.004);
  }
}
function headlight(p, M) {
  // The four corner DRLs sit inside the dark oval bezel. Each projector
  // has an independent barrel, reflective annulus and lens.
  const at = (x, y, d) => [
    0.647 + x,
    0.679 + y * 0.7 + d * 0.76,
    -1.966 + y * 0.713 + x * 0.204 - d * 0.66,
  ];
  const ring = (u, t, d) => at(0.134 * t * cos(u * TAU), 0.197 * t * sin(u * TAU), d);
  // Carry the high point of each lamp into the fender rather than ending
  // the housing abruptly at the rear face of the optical module.
  p.patch(M.paint, 40, 12, (u, v) => {
    const t = TAU * u,
      a = ring(u, 1, 0),
      r = max(0, sin(t));
    const b = [
      0.661 + 0.203 * cos(t),
      0.552 + 0.197 * r - 0.067 * (1 - r),
      -1.961 + 0.822 * r + 0.168 * min(0, sin(t)),
    ];
    const pos = mix(a, b, v);
    pos[1] += (0.118 + 0.125 * r) * v * (1 - v);
    return pos;
  });
  p.patch(M.piano, 40, 3, (u, v) => ring(u, 1 - v * 0.112, 0.016 * v));
  p.patch(M.carbon, 40, 1, (u, v) => ring(u, 0.89 + 0.018 * v, 0.017));
  p.patch(M.tint, 40, 5, (u, v) => ring(u, 0.889 * v, 0.017 + 0.006 * (1 - v * v)));
  const lens = (u, t, x, y, d) => at(x + 0.036 * cos(TAU * u) * t, y + 0.037 * sin(TAU * u) * t, d);
  for (const x of [-0.049, 0.049]) {
    p.patch(M.trim, 18, 1, (u, v) => lens(u, 1.19 - 0.19 * v, x, 0, 0.023 + 0.016 * v));
    p.patch(M.alloy, 18, 1, (u, v) => lens(u, 1 - 0.126 * v, x, 0, 0.04));
    p.patch(M.piano, 18, 4, (u, v) => lens(u, 0.872 * v, x, 0, 0.04 + 0.009 * (1 - v * v)));
    p.patch(x > 0 ? M.low : M.high, 18, 3, (u, v) =>
      lens(u, 0.714 * v, x, 0, 0.052 + 0.003 * (1 - v * v)),
    );
    for (const j of [-1, 1]) {
      const y = 0.078 * j;
      p.line(M.alloy, 0.011, at(x - 0.029, y, 0.024), at(x + 0.029, y, 0.024));
      p.line(M.front, 0.006, at(x - 0.027, y, 0.036), at(x + 0.027, y, 0.036));
      p.line(
        M.front,
        0.004,
        at(x - 0.014, y + j * 0.017, 0.034),
        at(x + 0.013, y + j * 0.017, 0.034),
      );
    }
  }
}
function aero(root, p, M) {
  const wing = part(root, 'Active_spoiler', [0, 0.92, 1.982]),
    b = new Panels(wing);
  // Taper the outer return down into the turned-over edge.
  const pt = (x, t, h = 0) => {
    const edge = (x / 0.843) ** 8;
    return [
      x,
      0.022 * x * x + 0.024 * t * t + h - 0.012 * edge,
      -0.132 + 0.296 * t - 0.117 * x * x + 0.063 * edge * (1 - 2 * t),
    ];
  };
  for (const side of [-1, 1]) {
    b.side = p.side = side;
    const deck = (x, t, d) => [
      x,
      0.913 - 0.033 * t - 0.005 * x * x + d,
      1.487 + 0.422 * t - 0.12 * x * x,
    ];
    p.patch(M.piano, 12, 6, (u, v) => deck(0.525 * u, v, 0));
    for (let i = 0; i < 11; i++) {
      const x = 0.03 + 0.0465 * i;
      p.line(M.carbon, 0.008, deck(x, 0.018, 0.007), deck(x, 0.98, 0.007));
      p.line(M.trim, 0.003, deck(x + 0.012, 0.018, 0.011), deck(x + 0.012, 0.98, 0.011));
    }
    p.line(M.stop, 0.009, deck(0.011, 0, 0.022), deck(0.011, 0.65, 0.022));
    b.solid(
      M.piano,
      [
        [0.401, -0.012, 0.049],
        [0.401, -0.016, -0.092],
        [0.401, -0.178, -0.121],
        [0.401, -0.172, 0.072],
      ],
      [0.043, 0, 0],
    );
    for (const h of [-0.031, 0]) {
      b.patch(h ? M.piano : M.paint, 20, 8, (u, v) => pt(0.843 * u, v, h));
    }
    for (const i of [0, 1])
      b.patch(i ? M.carbon : M.piano, 20, 1, (u, v) => pt(0.843 * u, i, -0.031 * v));
    b.patch(M.paint, 4, 8, (u, v) => xyz(pt(0.843, v, -0.031 * u), [0.011 * sin(u * PI), 0, 0]));
    b.patch(M.carbon, 2, 8, (u, v) =>
      pt(0.842 - 0.038 * u, v, -0.032 - 0.013 * sin(PI * v) * (1 - u)),
    );
    b.line(M.trim, 0.005, ...points(14, (u) => pt(0.844 * u, 1.017, -0.012)));
  }
  b.bake();
  // The upper ends move with the blade. Lock only the two lower mounting
  // edges to the sloping rear deck, in body space, through the entire lift.
  const geo = wing.children.find((m) => m.material === M.piano).geometry;
  const pos = geo.attributes.position,
    feet = [];
  for (let i = 0; i < pos.count; i++)
    if (pos.getY(i) < -0.14) {
      const z = pos.getZ(i) < 0 ? 1.902 : 2.035;
      // Invert the deck's longitudinal bend at this x to sample its crown.
      const x = pos.getX(i),
        k = (0.21 * x * x) / 0.51,
        station = (z - 1.72 * k) / (1 - k);
      const y = row(station)[1] + 0.008 * (1 - (x / 0.75) ** 2) + 0.0014;
      feet.push({ i, y, dz: z - wing.position.z });
    }
  let last;
  function deploy(f) {
    if (last === f) return;
    last = f;
    wing.rotation.x = -f * 0.172;
    wing.position.y = 0.92 + f * 0.097;
    const c = cos(wing.rotation.x),
      s = sin(wing.rotation.x);
    for (const { i, y, dz } of feet) {
      const dy = y - wing.position.y;
      pos.setXYZ(i, pos.getX(i), c * dy + s * dz, c * dz - s * dy);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return { wing, deploy };
}
function marks(root, M) {
  const badges = part(root, 'Badges'),
    p = new Panels(badges);
  const chars = {
    P: '00 09 89 98 96 85 05',
    O: '10 01 08 19 89 98 91 80 10',
    R: '00 09 89 98 96 85 05/55 81 90',
    S: '00 80 91 94 85 15 06 08 19 99',
    C: '90 10 01 08 19 99',
    H: '00 09/90 99/04 94',
    E: '99 09 00 90/05 85',
    9: '00 80 91 98 89 19 08 06 15 95',
    1: '27 69 60',
    t: '19 11 20 40 72/06 86',
    u: '06 01 10 30 66 61 70 92',
    r: '00 06 04 46 75',
    b: '09 01 20 50 75 66 36 02',
    o: '76 36 02 10 40 76 62 92',
  };
  function stroke(title, w, h, thick, fn, m = M.alloy, slant = 0) {
    for (let i = 0; i < title.length; i++) {
      const c = title[i];
      if (!chars[c]) continue;
      for (const seg of chars[c].split('/')) {
        const path = seg
          .split(' ')
          .map((s) =>
            fn(
              ((Number(s[0]) * 0.074 + i + 0.16) / title.length - 0.5) * w +
                Number(s[1]) * 0.111 * h * slant,
              (Number(s[1]) * 0.111 - 0.5) * h,
            ),
          );
        p.line(m, thick, ...path);
      }
    }
  }
  stroke('PORSCHE', 0.553, 0.035, 0.0032, (x, y) => [x, 0.708 + y, bend(x, 2.23) + 0.027]);
  stroke(
    'turbo S',
    0.253,
    0.045,
    0.0031,
    (x, y) => [x, 0.577 + y, bend(x, 2.23) + 0.007],
    M.trim,
    0.34,
  );
  stroke('911', 0.144, 0.046, 0.0034, (x, y) => [-x, 0.367 + y, -2.255]);
  stroke('911 turbo S', 0.333, 0.039, 0.0026, (x, y) => [x, 0.435 + y, 2.29], M.alloy, 0.19);
  const crest = (x, y, o) => [x * 0.035, 0.597 + y * 0.011 + o, -2.051 + y * 0.041];
  const shape = [
    [-1, 0.887],
    [0, 1],
    [1, 0.887],
    [0.94, -0.11],
    [0.65, -0.63],
    [0, -1],
    [-0.65, -0.63],
    [-0.94, -0.11],
  ];
  p.face(M.carbon, ...shape.map(([x, y]) => crest(x, y, 0.002)));
  p.face(M.piano, ...shape.map(([x, y]) => crest(0.87 * x, 0.89 * y, 0.004)));
  p.line(M.alloy, 0.0014, crest(-0.77, 0.46, 0.006), crest(0.77, 0.46, 0.006));
  for (let b = -1; b <= 1; b += 2)
    for (let k = 0; k < 3; k++)
      p.line(
        M.carbon,
        0.0017,
        crest(b * 0.12, b * 0.33 - k * 0.16, 0.007),
        crest(b * 0.632, b * 0.33 - k * 0.16, 0.007),
      );
  p.bake();
  return badges;
}
export function createNine() {
  const root = new THREE.Group();
  root.name = '911 Turbo S';
  const M = withBeams(palette()),
    shell = part(root, 'Body'),
    p = new Panels(shell),
    wheels = [],
    doors = [];
  const windshield = part(root, 'Windshield'),
    glass = new Panels(windshield);
  const { wing, deploy } = aero(root, p, M),
    badges = marks(root, M);
  // Relieve the centre tunnel at the rotating wheel envelopes.
  p.box(M.gap, 0, 0.135, 0, 0.992, 0.065, 4.16);
  for (const s of [-1, 1]) p.box(M.gap, s * 0.638, 0.135, 0, 0.284, 0.065, 1.622);
  p.box(M.gap, 0, 0.337, -1.513, 0.99, 0.312, 1.12);
  p.box(M.gap, 0, 0.393, 1.47, 1.193, 0.481, 1.268);
  for (const s of [-1, 1]) {
    p.side = s;
    for (const [a, b] of [
      [-2.23, -1.592],
      [-0.858, -0.795],
      [0.6, 0.839],
      [1.611, 2.23],
    ])
      side(p, M, a, b);
    fender(p, M, 1);
    fender(p, M, -1);
    upper(p, M, glass);
    fascia(p, M, true);
    fascia(p, M, false);
    headlight(p, M);
    doors.push(flank(p, M, root, s));
    wheels.push(wheel(root, M, s, true), wheel(root, M, s, false));
  }
  // Curve the lower bumpers into the wheel housings at each corner.
  for (const b of p.map.values())
    for (let i = 0; i < b.p.length; i += 3) {
      const x = b.p[i],
        y = b.p[i + 1],
        z = b.p[i + 2];
      const end = clamp((abs(z) - 1.67) / 0.43);
      const edge = clamp((abs(x) - 0.394) / 0.408);
      const k = clamp((0.48 - y) / 0.33);
      b.p[i + 2] -= Math.sign(z) * (edge * edge * end * (0.037 + 0.054 * k) + k * k * end * 0.041);
    }
  p.bake();
  glass.bake();
  const update = (state = {}) => {
    const { steer = 0, spin = 0 } = state;
    const velocity = Math.hypot(state.v || 0, state.side || 0);
    const rearSteer = steer * max(-0.096, min(0.068, (velocity - 16) * 0.007));
    for (const w of wheels) {
      const contact = state.wheels?.[w.index];
      w.knuckle.rotation.y = -(w.front
        ? steer * (1 + ((contact?.x || 0) * steer) / 2.45)
        : rearSteer);
      w.spin.rotation.x = -(contact?.spin ?? spin * (w.front ? 1 : 0.94247));
    }
    for (let i = 0; i < 2; i++) {
      const d = clamp(i ? state.doorR || 0 : state.doorL || 0);
      doors[i].rotation.y = (i ? 1 : -1) * d * 1.12;
    }
    deploy(clamp(state.wing || 0));
    updateLamps(M, state);
    windshield.visible = !state.cockpit;
    badges.visible = state.badges !== false;
  };
  update();
  return { root, update, windshield, doors, wheels, wing, badges, paint: M.paint };
}
