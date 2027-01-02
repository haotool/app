import { withBeams, updateLamps } from './bodyLamps.js';
// 2024 Revuelto. Lofted panels from IMG_7428–7436 and brochure pp.2,10,11,36.
// Metres. Nose points -Z. Batch fixed elements by finish within each movable part.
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
    color: 0xff6007,
    metalness: 0.41,
    roughness: 0.286,
    clearcoat: 1,
    clearcoatRoughness: 0.115,
    envMapIntensity: 0.46,
    side: THREE.DoubleSide,
  });
  paint.name = 'Arancio';
  // Use a narrow overcoat and a broad metallic layer. Sampled strip lights
  // are evaluated from the reflection vector, never painted onto the mesh.
  const fill = { value: 1 },
    dusk = { value: 0 };
  paint.onBeforeRender = (_, scene) => {
    studio.value = scene.fog?.density === 0 ? 1 : 0;
    fill.value = scene.environmentIntensity ?? 1;
    dusk.value = scene.fog?.density > 0.025 ? 1 : 0;
    paint.envMap = scene.environment;
    paint.envMapIntensity = (studio.value ? 0.093 : 0.335) * fill.value;
  };
  const lamp = (name, tone, power) =>
    color(
      name,
      name === 'DRL' ? 0xafafa9 : name === 'Tail_Y' || name === 'Brake' ? 0x610410 : 0x272326,
      0.22,
      0.21,
      { emissive: tone, emissiveIntensity: power, toneMapped: false },
    );
  const glass = color('Smoked glass', 0x0d1016, 0.45, 0.117, {
    transparent: true,
    depthWrite: false,
    opacity: 0.76,
  });
  glass.forceSinglePass = true;
  glass.onBeforeRender = (_, scene) => {
    glass.envMap = scene.environment;
    glass.envMapIntensity =
      (scene.fog?.density === 0 ? 0.17 : 0.33) * (scene.environmentIntensity ?? 1);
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
      diffuseColor.rgb *= mix(vec3(1.,1.17,.81),vec3(.86,.41,.23),flop);`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      // Keep the softbox wider than a pixel even at a shallow angle.
      float band=r.y-.17+r.z*.22-.10*r.x;
      float aa=min(.095,fwidth(band));
      float belt=1.-smoothstep(.008,.048+aa,abs(band));
      float rim=1.-smoothstep(.0,.24,abs(r.y-.25));
      float strip=1.-smoothstep(.006,.052,abs(r.y-.40-.27*r.z));
      float roof=1.-smoothstep(.011,.062,abs(r.y-.745+.29*r.x));
      if(studioLights>0.0){
        // An overhead flag gives a continuous gradient across the scuttle.
        float back=smoothstep(-1.7,.85,vSurface.z);
        // Warm strip reflected by the rear fascia below the lamp panel.
        float sill=smoothstep(2.07,2.37,vSurface.z)*(1.-smoothstep(.53,.86,vSurface.y));
        float bounceRear=1.-smoothstep(.0,.23,abs(r.y-.21-.18*r.x));
        float soft=1.-smoothstep(.2,.94,abs(r.x+.21));
        float bounce=smoothstep(-.2,.72,r.x)*smoothstep(.54,.98,vSurface.y);
        float sidelight=1.-smoothstep(.22,.95,abs(vSurface.y-.745));
        float hood=1.-smoothstep(.51,1.03,vSurface.y);
        float mask=(.485+.29*hood+.24*back)*(.63+.37*smoothstep(.12,.47,vSurface.y));
        outgoingLight*=mask*vec3(1.,.94,.68);
        // Low grazing bounce from the neutral studio ground keeps the
        // lower fascia orange even when facing away from the strip.
        float wrapFill=1.-smoothstep(.32,.89,abs(r.y+.17));
        outgoingLight+=diffuseColor.rgb*(.052+.10*back+.045*wrapFill);
        outgoingLight+=belt*(.014+.18*flop)*vec3(1.,.82,.61);
        outgoingLight+=smoothstep(.24,.96,r.y)*diffuseColor.rgb*.091;
        outgoingLight+=sill*(diffuseColor.rgb*(.55+.32*bounceRear)+vec3(.061,.015,.005)*bounceRear);
        float shoulder=1.-smoothstep(.02,.48,abs(abs(vSurface.x)-1.));
        float panel=1.-smoothstep(.06,.61,abs(r.x+.63));
        outgoingLight+=diffuseColor.rgb*(.018+.157*back*shoulder*sidelight+.03*panel*rim+.21*bounce+.043*soft);
        outgoingLight+=vec3(1.,.67,.46)*(.053+.235*shoulder+.23*flop)
           *(strip*(1.-smoothstep(.41,.91,abs(r.z)))+.38*roof*max(0.,r.z)+.022*rim);
        vec3 barOffset=vec3(max(0.,abs(vSurface.x)-.42),vSurface.y-1.05,vSurface.z-.68);
        outgoingLight*=1.-.052*brakeLight*back;
        outgoingLight+=brakeLight*vec3(.15,.006,.002)*exp2(-dot(barOffset,barOffset)*102.);
      }else{
        outgoingLight+=fillLight*(diffuseColor.rgb*(.07+.073*rim)+vec3(.066,.065,.064)*(strip+belt*(.35+flop)));
        if(dusk>0.)outgoingLight=outgoingLight*vec3(.73,.99,1.28)+vec3(.005,.011,.022);

      }
      #include <opaque_fragment>`,
        );
  };
  const tint = color('Lamp housings', 0x09090b, 0.76, 0.182);
  const carbon = color('Carbon', 0x1d1d21, 0.48, 0.34);
  const tail = lamp('Tail_Y', 0xff0812, 1.4),
    front = lamp('DRL', 0xfff7e7, 1.5),
    stop = lamp('Brake', 0xfb0a0c, 0.05);
  // Soft spill behind the third stop light on the carbon engine bridge.
  const piano = color('Piano black', 0x121318, 0.6, 0.185);
  piano.onBeforeCompile = (shader) => {
    varying(shader, 'position');
    shader.uniforms.brakeLight = {
      get value() {
        return stop.emissiveIntensity;
      },
    };
    shader.fragmentShader =
      'uniform float brakeLight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      outgoingLight*=.72;
      if(vSurface.y>.87&&vSurface.z>.60){
        vec3 d=vec3(max(0.,abs(vSurface.x)-.42),vSurface.y-1.048,vSurface.z-.68);
        outgoingLight+=vec3(.31,.007,.002)*brakeLight*exp2(-179.*dot(d,d));
      }
      #include <opaque_fragment>`,
      );
  };
  // Specular cores brighten when braking. The red housing stays visible.
  stop.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      outgoingLight+=vec3(.081,.128,.047)*totalEmissiveRadiance.r;
      #include <opaque_fragment>`,
    );
  };
  // A restrained local halo around the light guides. No full-screen bloom,
  // auxiliary render targets, textures or camera-facing billboards.
  tint.onBeforeCompile = (shader) => {
    varying(shader, 'position');
    shader.uniforms.head = {
      get value() {
        return front.emissiveIntensity;
      },
    };
    shader.uniforms.brakeLight = {
      get value() {
        return tail.emissiveIntensity;
      },
    };
    shader.fragmentShader =
      `uniform float head,brakeLight;
      float lineDist(vec3 v,vec3 a,vec3 b){
        vec3 d=b-a, h=v-a;
        vec3 c=h-d*clamp(dot(h,d)/dot(d,d),0.,1.);
        return dot(c,c);
      }
     ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 p=vec3(abs(vSurface.x),vSurface.yz);
      if(p.z<-1.75){
        vec3 a=vec3(.813,.451,-2.236);
        float d=min(lineDist(p,a,vec3(.869,.641,-1.874)),lineDist(p,a,vec3(.486,.414,-2.365)));
        outgoingLight=outgoingLight*.172+head*vec3(.129,.081,.039)*exp2(-d*1380.);
      }else if(p.z>2.){
        vec3 a=vec3(.745,.777,2.329);
        float d=min(lineDist(p,a,vec3(.426,.778,2.401)),min(lineDist(p,a,vec3(.891,.839,2.108)),lineDist(p,a,vec3(.87,.692,2.156))));
        outgoingLight=outgoingLight*.40+brakeLight*vec3(.335,.002,.005)*exp2(-d*2540.);
      }
      #include <opaque_fragment>`,
      );
  };
  carbon.onBeforeCompile = (shader) => {
    varying(shader, 'position');
    shader.uniforms.engineLight = {
      get value() {
        return stop.emissiveIntensity;
      },
    };
    shader.fragmentShader =
      'uniform float engineLight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Twill repeat in local space fades to its mean at driving distance.
      vec2 fibre=vec2(vSurface.x+vSurface.z,vSurface.x-vSurface.z+vSurface.y)*137.;
      vec2 px=fwidth(fibre);
      float visible=1.-smoothstep(.24,.81,max(px.x,px.y));
      float weave=sin(fibre.x*6.283)*sin(fibre.y*6.283);
      outgoingLight*=.66+.32*visible*weave;
      if(vSurface.z>.58&&vSurface.z<2.025&&vSurface.y>.88){
        float edge=1.-smoothstep(.16,.34,abs(vSurface.x));
        outgoingLight+=vec3(.032,.0005,.0005)*engineLight*edge;
      }
      #include <opaque_fragment>`,
      );
  };
  return {
    paint,
    glass,
    gap: color('Deep cavities', 0x060709, 0, 0.89),
    rubber: color('Tyre', 0x18191b, 0.015, 0.69),
    trim: color('Satin charcoal', 0x212228, 0.45, 0.345),
    piano,
    alloy: color('Machined alloy', 0x96969b, 0.75, 0.265),
    carbon,
    tint,
    steel: color('Ceramic brake', 0x807b75, 0.49, 0.58),
    gold: color('Satin gold', 0xecac46, 0.68, 0.29),
    block: color('V12 cover', 0x393538, 0.53, 0.39),
    mirror: color('Mirror', 0xb6ccdd, 0.96, 0.048),
    orange: color('Interior leather', 0xd65418, 0.12, 0.62),
    tail,
    stop,
    front,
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
      if (m.name === 'Arancio') reconcileTangents(pos, normal);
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
  const r = front ? 0.34675 : 0.3702,
    w = front ? 0.1325 : 0.1725,
    rz = front ? 0.254 : 0.2667;
  const n = (front ? 'F' : 'R') + (s < 0 ? 'L' : 'R');
  const suspension = part(root, 'Suspension_' + n, [
    s * (front ? 0.86 : 0.8505),
    r,
    front ? -1.3895 : 1.3895,
  ]);
  const knuckle = part(suspension, 'Knuckle_' + n),
    spin = part(knuckle, 'Spin_' + n);
  const offset = [front ? 0 : 0.0065, 0, 0];
  const p = new Panels(spin, s, offset),
    k = new Panels(knuckle, s, offset);
  // A 6.5 mm rear dish offset keeps the 345 mm section inside the fender.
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
  const disc = front ? 0.205 : 0.195,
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
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5,
      f = (rho, ang, depth = 0) => pt(lip - depth, rho, a + ang);
    // Five recessed bifurcated Y spokes. Dish is deeper on the rear axle.
    const d = front ? 0.022 : 0.031;
    const A = [
      f(0.033, -0.47, d),
      f(0.033, 0.47, d),
      f(0.132, 0.124, 0.006),
      f(rz - 0.003, 0.36),
      f(rz, 0.266),
      f(0.152, 0.01, 0.004),
      f(0.152, -0.01, 0.004),
      f(rz, -0.266),
      f(rz, -0.36),
      f(0.132, -0.124, 0.006),
    ];
    p.solid(M.carbon, A, [-0.024, 0, 0], M.piano);
    for (let b of [-1, 1]) {
      p.line(
        M.alloy,
        0.0015,
        f(0.042, b * 0.381, d - 0.004),
        f(0.132, b * 0.125, 0.005),
        f(rz - 0.006, b * 0.35, -0.001),
      );
      p.solid(
        M.trim,
        [
          f(0.139, b * 0.121, 0.006),
          f(0.16, b * 0.039, 0.003),
          f(rz - 0.021, b * 0.249, 0.0005),
          f(rz - 0.021, b * 0.302, 0.001),
        ],
        [-0.006, 0, 0],
      );
      p.face(
        M.steel,
        f(0.228, b * 0.249, 0.001),
        f(rz - 0.013, b * 0.288, -0.0002),
        f(rz - 0.013, b * 0.323, -0.0002),
      );
      p.line(M.piano, 0.003, f(0.049, b * 0.12, d - 0.007), f(0.133, b * 0.042, 0.004));
    }
    p.rod(M.alloy, f(0.042, 0.63, 0.024), f(0.042, 0.63, 0.012), 0.009);
    p.rod(M.trim, f(0.042, 0.63, 0.012), f(0.042, 0.63, 0.009), 0.005, 6);
  }
  p.rod(M.trim, [dx, 0, 0], [lip - 0.019, 0, 0], 0.053, 24);
  p.rod(M.gold, [lip - 0.019, 0, 0], [lip - 0.016, 0, 0], 0.03, 20);
  p.rod(M.gap, [lip - 0.016, 0, 0], [lip - 0.012, 0, 0], 0.027, 20);
  p.face(
    M.gold,
    ...[
      [0.015, -0.013],
      [0.015, 0.013],
      [-0.006, 0.011],
      [-0.017, 0],
      [-0.006, -0.011],
    ].map(([y, z]) => [lip - 0.011, y, z]),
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
// Sheet-metal rail over each wheel. The flare shares the hood/deck boundary.
function crown(z, front) {
  const d = (z - (front ? -1.3895 : 1.3895)) / (front ? 0.38 : 0.404);
  return front
    ? [0.96 - 0.019 * d * d, 0.766 + 0.032 * d - 0.069 * d * d, z]
    : [0.995 - 0.012 * d * d, 0.878 - 0.024 * d - 0.045 * d * d, z];
}
function arch(p, M, front) {
  const r = front ? 0.38 : 0.404,
    zc = front ? -1.3895 : 1.3895,
    yc = front ? 0.34675 : 0.3702;
  const at = (u) => {
    const a = u * PI,
      z = zc - r * cos(a),
      y = yc + r * sin(a),
      top = crown(z, front);
    const X = (front ? 0.991 : 1.0165) - 0.032 * cos(a) ** 2;
    return { x: X, y, z, top };
  };
  const arc = (u, t) => {
    const { x, y, z, top } = at(u);
    return mix([x, y, z], top, t);
  };
  // Rounded return into a recessed liner. Retain the wheel clearance near
  // the crown, then flare gradually into the vertical part of the body.
  const roll = (u) => {
    const a = u * PI,
      dy = sin(a),
      dz = -cos(a);
    const { x, y, z, top } = at(u);
    const radius = min(0.019, (top[1] - y) * 0.56, abs(dz) > 0.81 ? 0.009 : 0.019);
    return [x, y + dy * radius, z + dz * radius * dy];
  };
  p.patch(M.paint, 40, 5, (u, t) => {
    const a = mix(roll(u), arc(u, 1), t);
    a[0] += 0.012 * sin(t * PI) * (1 - 0.69 * sin(u * PI));
    a[1] += 0.006 * sin(t * PI) * sin(u * PI);
    return a;
  });
  p.patch(M.paint, 40, 3, (u, t) => {
    const a = mix(arc(u, 0), roll(u), t);
    a[0] -= 0.005 * (1 - t) ** 2;
    return a;
  });
  p.patch(M.paint, 40, 1, (u, t) => xyz(arc(u, 0), [-0.005 - 0.021 * t, 0.005 * t, 0]));
  p.patch(M.gap, 40, 1, (u, t) => xyz(arc(u, 0), [-0.38 * t, 0.006, 0]));
  for (const u of [0, 1]) {
    const a = xyz(arc(u, 0), [-0.005, 0, 0]),
      b = arc(u, 1),
      z = a[2] + (u ? 1 : -1) * 0.025;
    const c = [a[0] - 0.03, !front && u ? 0.312 : 0.16, z];
    p.face(M.paint, b, a, c);
    p.face(M.gap, a, c, xyz(c, [-0.32, 0, 0]), xyz(a, [-0.32, 0, 0]));
  }
}
function nose(p, M, s) {
  const { paint, gap, piano, carbon, front, tint } = M;
  // Concave front lid and blade-like upper brow. Outboard tip wraps back around the lamp.
  const edge = [
    [0, 0.407, -2.445],
    [0.23, 0.413, -2.432],
    [0.358, 0.426, -2.41],
    [0.557, 0.521, -2.254],
    [0.783, 0.635, -1.964],
    [0.91, 0.674, -1.793],
    crown(-1.7695, true),
  ];
  const end = [
    [0, 0.548, -2.128],
    [0.24, 0.551, -2.101],
    [0.394, 0.559, -2.065],
    [0.486, 0.597, -2.012],
    [0.771, 0.654, -1.865],
    [0.876, 0.667, -1.798],
    crown(-1.7695, true),
  ];
  const ridge = [0, 0.239, 0.406, 0.498, 0.779, 0.887, 0.941];
  const row = (u, z) => {
    const d = (z + 1.7695) / 0.76,
      top = crown(z, true);
    const mid = 0.673 + 0.123 * d - 0.044 * d * d,
      shoulder = top[1] + 0.054;
    const heights = [
      mid,
      mid - 0.004,
      mid - 0.016,
      mid + 0.053,
      shoulder - 0.014,
      shoulder,
      top[1],
    ];
    return [u === 6 ? top[0] : ridge[u] + (u === 3 || u === 2 ? 0.083 * d : 0), heights[u], z];
  };
  const stops = [-1.7695, -1.51617, -1.26283, -1.0095];
  const strip = [edge, end, ...stops.map((z) => [0, 1, 2, 3, 4, 5, 6].map((col) => row(col, z)))];
  for (let i = 0; i < 6; i++) {
    const point = (u, v) => {
      const a = smooth(
        strip.map((line) => mix(line[i], line[i + 1], u)),
        v,
      );
      a[1] +=
        [0.0015, -0.0041, -0.0053, 0.0048, 0.004, 0.0075][i] * sin(u * PI) * sin(v * PI * 0.85);
      return a;
    };
    p.patch(paint, 5, 26, point);
    // Scribed opening line, running from the headlamp corner to the cowl.
    if (i === 3) {
      const fold = (t) => point(0.32 + 0.42 * t, t);
      const steps = Array.from({ length: 27 }, (_, j) => fold(j / 26));
      p.patch(gap, 26, 1, (u, v) => xyz(steps[Math.round(26 * u)], [0.0022 * v, 0.0029, 0]));
    }
    if (i === 4) {
      const seam = Array.from({ length: 9 }, (_, j) =>
        xyz(point(1, 0.28 + j * 0.088), [0, 0.0005, 0]),
      );
      p.line(gap, 0.0017, ...seam);
    }
  }
  const cowl = strip[strip.length - 1].slice(0, 5);
  p.seam(
    piano,
    cowl,
    cowl.map(([x]) => [x, 0.681, -0.813]),
  );
  p.line(gap, 0.003, ...cowl);
  p.face(
    piano,
    [0.524, 0.739, -1.24],
    [0.755, 0.742, -1.104],
    [0.804, 0.738, -0.971],
    [0.497, 0.713, -0.951],
  );
  p.patch(piano, 12, 2, (u, v) => {
    const x = 0.747 * u;
    return [x, 0.715 + 0.015 * v + 0.009 * u * u, -1.264 + 0.161 * u * u + 0.311 * v];
  });
  p.face(piano, cowl[4], [0.759, 0.741, -1.13], [0.74, 0.742, -0.91], [0.808, 0.744, -0.91]);
  p.face(paint, cowl[4], [0.779, 0.756, -0.914], [0.815, 0.746, -0.908], [0.891, 0.784, -1.0095]);
  // Central shield and folded splitter.
  const chin = [
    [0, 0.146, -2.41],
    [0.282, 0.145, -2.405],
    [0.44, 0.108, -2.391],
    [0.849, 0.113, -2.236],
    [0.957, 0.116, -2.067],
    [0.958, 0.121, -1.793],
  ];
  p.solid(carbon, [...chin, [0.754, 0.119, -1.71], [0, 0.12, -1.71]], [0, -0.018, 0]);
  const b0 = [0, 0.161, -2.397],
    b1 = [0.282, 0.167, -2.393],
    b2 = [0.418, 0.136, -2.368],
    b3 = [0.838, 0.142, -2.226],
    b4 = [0.941, 0.14, -2.066];
  p.seam(piano, chin.slice(0, 2), [b0, b1]);
  p.seam(piano, chin.slice(1, 3), [b1, b2]);
  p.seam(paint, chin.slice(2, 5), [b2, b3, b4]);
  p.face(piano, edge[0], edge[1], b1, b0);
  for (let j = 0; j < 3; j++)
    p.rod(
      carbon,
      [0, 0.18 + 0.082 * j, -2.409 - 0.009 * j],
      [0.248, 0.184 + 0.082 * j, -2.4 - 0.009 * j],
      0.005,
    );
  p.rod(M.trim, [0.268, 0.339, -2.4], [0.266, 0.339, -2.422], 0.022, 12);
  p.rod(tint, [0.266, 0.339, -2.422], [0.265, 0.339, -2.424], 0.017, 12);
  p.face(gap, edge[1], edge[2], [0.306, 0.196, -2.38], b1);
  const iris = [0.813, 0.451, -2.236],
    outer = [0.862, 0.286, -2.093],
    high = [0.869, 0.641, -1.874],
    inner = [0.486, 0.414, -2.365];
  const lamp = [[0.375, 0.429, -2.394], edge[3], edge[4], edge[5], high, iris, inner];
  p.face(tint, ...lamp);
  p.face(tint, edge[2], lamp[0], inner);
  p.face(tint, edge[2], edge[3], lamp[0]);
  const hole = [
    edge[2],
    inner,
    iris,
    outer,
    [0.8, 0.168, -2.18],
    [0.431, 0.156, -2.35],
    [0.313, 0.234, -2.376],
  ];
  const inset = hole.map((a) => xyz(mix(a, [0.577, 0.289, -2.222], 0.11), [0, 0, 0.08]));
  p.seam(piano, hole, inset, true);
  p.face(gap, ...inset);
  const vane = [
    [0.312, 0.235, -2.376],
    [0.454, 0.153, -2.354],
    [0.555, 0.156, -2.321],
    [0.379, 0.257, -2.386],
  ];
  p.solid(carbon, vane, [0, 0.016, 0.02]);
  p.solid(
    paint,
    [
      [0.306, 0.246, -2.399],
      [0.425, 0.133, -2.38],
      [0.504, 0.14, -2.363],
      [0.36, 0.245, -2.397],
    ],
    [0, 0.012, 0.012],
  );
  p.face(
    piano,
    [0.354, 0.259, -2.394],
    [0.493, 0.16, -2.365],
    [0.536, 0.163, -2.346],
    [0.38, 0.262, -2.393],
  );
  // Cooler fins behind the inlet and a deep angled inner deflector.
  // Slats follow the inlet plane. A shallow top return catches sky light.
  for (let i = 0; i < 10; i++) {
    const h = 0.193 + i * 0.0192;
    const z = -2.288 - (0.028 * i) / 9;
    p.face(
      M.piano,
      [0.432, h, z - 0.007],
      [0.758, h, z + 0.129],
      [0.758, h + 0.003, z + 0.13],
      [0.432, h + 0.003, z - 0.006],
    );
    p.face(
      carbon,
      [0.432, h + 0.003, z - 0.006],
      [0.758, h + 0.003, z + 0.13],
      [0.758, h + 0.005, z + 0.136],
      [0.432, h + 0.005, z],
    );
  }

  for (let j = 0; j < 10; j++) {
    const u = j / 10;
    p.rod(
      M.trim,
      [0.45 + u * 0.34, 0.195, -2.265 + 0.129 * u],
      [0.45 + u * 0.34, 0.37, -2.275 + 0.113 * u],
      0.0034,
      4,
    );
  }
  p.face(gap, b1, [0.313, 0.234, -2.376], hole[5], b2);
  p.face(gap, b1, hole[6], edge[2]);
  p.face(paint, hole[5], hole[4], b3, b2);
  p.face(paint, hole[4], outer, b4, b3);
  p.solid(
    carbon,
    [outer, [0.8, 0.168, -2.18], [0.738, 0.158, -2.219], [0.847, 0.283, -2.113]],
    [0, 0.008, 0.021],
  );
  const a = crown(-1.7695, true),
    l = [0.954, 0.34675, -1.7695],
    d = [0.93, 0.16, -1.7945];
  p.patch(paint, 8, 4, (u, v) => {
    const x = mix(mix(b4, d, u), mix(outer, l, u), v);
    x[0] -= 0.011 * sin(PI * v) * (1 - u);
    x[2] -= 0.016 * sin(PI * u) * sin(PI * v);
    return x;
  });
  p.patch(paint, 10, 9, (u, v) => {
    const pt = mix(mix(outer, l, u), mix(iris, a, u), v);
    pt[0] += 0.026 * sin(PI * u) * sin(PI * v);
    return pt;
  });
  p.patch(paint, 8, 5, (u, v) => {
    const x = mix(mix(iris, a, u), mix(high, edge[5], u), v);
    x[0] += 0.019 * sin(PI * v) * sin(PI * u);
    return x;
  });
  p.rod(paint, l, a, 0.0037, 6);
  p.face(carbon, d, b4, chin[4], chin[5]);
  p.face(gap, b1, [0.313, 0.234, -2.376], edge[2]);
  // Three independent illuminated guides meet in an inset black frame.
  const white = ([x, y, z]) => [
    x + (z === iris[2] ? -0.002 : z === outer[2] ? 0.019 : 0.011),
    y + 0.006,
    z - 0.015,
  ];
  for (const pt of [high, outer, inner]) {
    p.rod(piano, white(iris), white(pt), 0.016, 8, 0.011);
    p.rod(
      M.trim,
      xyz(white(iris), [0.004, 0.005, -0.012]),
      xyz(white(pt), [0.004, 0.005, -0.01]),
      0.011,
      8,
      0.007,
    );
    p.rod(
      front,
      xyz(white(iris), [0.005, 0.005, -0.018]),
      xyz(white(pt), [0.004, 0.005, -0.016]),
      0.0101,
      8,
      0.0068,
    );
  }
  p.rod(M.amber[s === 1 ? 1 : 0], [0.524, 0.46, -2.345], [0.792, 0.503, -2.115], 0.007);
  p.rod(piano, [0.95, 0.433, -1.802], [0.931, 0.442, -1.97], 0.008);
  // Projectors are set in one wing-shaped well, not surface-mounted.
  p.solid(
    tint,
    [
      [0.532, 0.486, -2.322],
      [0.616, 0.544, -2.207],
      [0.818, 0.635, -1.968],
      [0.81, 0.546, -2.104],
      [0.709, 0.506, -2.213],
    ],
    [-0.006, -0.004, 0.018],
  );
  // Inner bevel and a black visor over the two recessed projectors.
  p.seam(
    piano,
    [
      [0.542, 0.486, -2.321],
      [0.616, 0.537, -2.217],
      [0.815, 0.631, -1.974],
    ],
    [
      [0.551, 0.477, -2.323],
      [0.616, 0.52, -2.222],
      [0.811, 0.614, -1.991],
    ],
  );
  p.line(M.trim, 0.004, [0.526, 0.478, -2.33], [0.712, 0.509, -2.217], [0.806, 0.55, -2.112]);
  for (let j = 0; j < 2; j++) {
    const x = 0.692 + j * 0.068,
      z = -2.19 + 0.073 * j,
      y = 0.54 + 0.023 * j;
    p.rod(M.trim, [x, y, z + 0.017], [x + 0.003, y - 0.002, z - 0.008], 0.026, 10);
    p.rod(tint, [x + 0.003, y - 0.002, z - 0.008], [x + 0.003, y - 0.002, z - 0.011], 0.021, 10);
    p.rod(M.piano, [x + 0.004, y, z - 0.011], [x + 0.005, y, z - 0.014], 0.012, 8);
    p.rod(j ? M.low : M.high, [x + 0.005, y, z - 0.014], [x + 0.005, y, z - 0.018], 0.018, 12);
  }
  p.line(gap, 0.0021, edge[2], edge[3], edge[4], edge[5], a);
}
function flank(p, M, root, s) {
  const { paint, piano, gap, carbon } = M;
  const a = crown(-1.0095, true),
    b = crown(0.9855, false);
  const front = [0.951, 0.555, -1.0095],
    frFoot = [0.934, 0.16, -0.966],
    back = [0.9795, 0.3702, 0.9855],
    rearFoot = [0.956, 0.17, 0.958];
  const seam = [0.814, 0.756, -0.91],
    lip = [0.931, 0.555, -0.972],
    cut = [0.918, 0.192, -0.679],
    sole = [0.899, 0.159, 0.139],
    inlet = [0.903, 0.336, 0.407],
    catchPt = [0.898, 0.706, 0.335],
    high = [0.807, 0.879, 0.318],
    peak = [0.842, 0.891, 0.834],
    beak = [0.957, 0.771, 0.344],
    tip = [0.952, 0.424, 0.609];
  p.solid(
    carbon,
    [
      [0.715, 0.173, -1.0],
      [0.963, 0.145, -0.975],
      [0.959, 0.14, 0.94],
      [0.726, 0.24, 0.94],
    ],
    [0, -0.047, 0],
  );
  p.face(paint, a, front, lip, seam);
  p.face(paint, front, [0.954, 0.34675, -1.0095], a);
  p.face(paint, a, [0.779, 0.77, -1.0095], [0.788, 0.747, -0.883], seam);
  p.face(paint, front, frFoot, cut, lip);
  p.face(paint, frFoot, [0.954, 0.34675, -1.0095], front);
  p.line(gap, 0.003, seam, lip, cut, sole, inlet, catchPt, high);
  p.face(paint, frFoot, cut, sole, rearFoot);
  p.patch(paint, 10, 4, (u, v) => {
    const underside = mix(xyz(sole, [0, 0, 0.001]), rearFoot, u);
    const sill = mix(xyz(inlet, [0, 0, 0.001]), back, u);
    sill[1] += 0.071 * sin(u * PI);
    const q = mix(underside, sill, v);
    q[0] += 0.032 * sin(v * PI) * sin(u * PI);
    return q;
  });
  p.face(paint, inlet, tip, back);
  p.line(paint, 0.012, tip, [0.965, 0.397, 0.786], back);
  p.face(paint, inlet, [0.938, 0.421, 0.689], back);
  p.solid(
    carbon,
    [
      [0.956, 0.18, 0.258],
      [0.961, 0.192, 0.472],
      [0.972, 0.209, 0.902],
      [0.972, 0.185, 0.963],
    ],
    [-0.033, -0.029, 0],
  );
  p.solid(
    piano,
    [
      [0.824, 0.409, 0.368],
      [0.89, 0.351, 0.412],
      [0.933, 0.431, 0.597],
      [0.889, 0.583, 0.413],
    ],
    [0, -0.019, 0],
  );
  p.patch(paint, 10, 9, (u, v) => {
    const a = mix(mix(tip, back, u), mix(beak, b, u), v);
    a[0] += 0.018 * sin(u * PI) * sin(v * PI);
    return a;
  });
  p.rod(paint, beak, b, 0.005, 6, 0.001);
  p.face(paint, back, rearFoot, [0.9495, 0.16, 0.9605]);
  p.patch(paint, 7, 4, (u, v) => {
    const a = mix(mix(beak, b, u), mix(peak, [0.871, 0.935, 0.9855], u), v);
    a[0] += 0.009 * sin(v * PI) * sin(u * PI);
    return a;
  });
  p.rod(paint, back, b, 0.0037, 6);
  p.face(paint, peak, [0.871, 0.935, 0.9855], [0.689, 0.99, 0.9855], [0.732, 0.976, 0.736]);
  p.face(M.piano, [0.628, 1.076, 0.631], [0.781, 0.934, 0.616], [0.841, 0.891, 0.832]);
  p.face(paint, peak, beak, catchPt, high);
  p.face(M.piano, [0.805, 0.881, 0.317], [0.843, 0.892, 0.834], [0.82, 0.909, 0.754]);
  p.face(carbon, [0.806, 0.887, 0.31], [0.937, 0.783, 0.34], [0.835, 0.879, 0.782]);
  const voids = [inlet, tip, beak, catchPt, [0.924, 0.694, 0.092]];
  const wall = voids.map((x) => xyz(x, [-0.138, -0.016, 0.081]));
  p.seam(gap, voids, wall, true);
  p.face(gap, ...wall);
  for (let j = 0; j < 7; j++) {
    const a = j / 7;
    p.rod(
      M.trim,
      mix([0.791, 0.4, 0.4], [0.826, 0.46, 0.583], a),
      mix([0.794, 0.684, 0.244], [0.838, 0.706, 0.429], a),
      0.004,
      4,
    );
  }
  p.line(carbon, 0.012, tip, beak, [0.929, 0.695, 0.1]);
  p.solid(
    carbon,
    [
      [0.968, 0.144, 0.04],
      [0.989, 0.171, 0.87],
      [0.952, 0.176, 0.945],
      [0.864, 0.172, 0.8],
    ],
    [-0.018, -0.036, 0],
  );
  // Closed-door geometry is built in body coordinates and moved to its hinge.
  const pivot = [0.824, 0.66, -0.938],
    door = part(root, 'Door_' + (s < 0 ? 'L' : 'R'), [s * pivot[0], pivot[1], pivot[2]]);
  const d = new Panels(door, s, pivot),
    belt = [0.923, 0.694, 0.092];
  d.loft(
    paint,
    [
      [seam, [0.824, 0.757, -0.48], [0.81, 0.804, -0.04], high],
      [
        [0.885, 0.665, -0.936],
        [0.906, 0.702, -0.53],
        [0.904, 0.739, -0.078],
        [0.898, 0.79, 0.332],
      ],
      [lip, [0.921, 0.614, -0.534], belt, catchPt],
    ],
    20,
    8,
  );
  d.loft(
    paint,
    [
      [lip, [0.921, 0.614, -0.534], belt],
      [
        [0.915, 0.381, -0.836],
        [0.843, 0.378, -0.298],
        [0.803, 0.417, 0.254],
      ],
      [[0.919, 0.238, -0.708], [0.915, 0.267, -0.126], inlet],
    ],
    24,
    14,
  );
  d.seam(
    paint,
    [[0.919, 0.238, -0.708], [0.915, 0.267, -0.126], inlet],
    [cut, [0.908, 0.189, -0.173], sole],
  );
  const outline = [seam, lip, cut, sole, inlet, belt, catchPt, high],
    inside = outline.map(([, y, z]) => [0.752, y, z]);
  d.seam(piano, outline, inside, true);
  // Independent sill, striker, kick plate and pivot carrier remain on the tub.
  const shut = [
    [0.785, 0.747, -0.918],
    [0.779, 0.568, -0.933],
    [0.779, 0.214, -0.662],
    [0.78, 0.174, 0.118],
    [0.769, 0.317, 0.401],
    [0.771, 0.72, 0.353],
    [0.77, 0.88, 0.341],
  ];
  p.seam(
    carbon,
    shut,
    shut.map(([, y, z]) => [0.694, y, z]),
  );
  p.line(piano, 0.011, ...shut);
  p.solid(
    carbon,
    [
      [0.769, 0.189, -0.708],
      [0.885, 0.177, -0.7],
      [0.864, 0.17, 0.121],
      [0.769, 0.193, 0.147],
    ],
    [0, -0.042, 0],
  );
  p.rod(M.orange, [0.883, 0.18, -0.602], [0.88, 0.169, 0.063], 0.004);
  p.rod(M.alloy, [0.843, 0.183, -0.453], [0.839, 0.18, -0.082], 0.007, 5);
  p.rod(M.alloy, [0.798, 0.48, 0.398], [0.802, 0.522, 0.385], 0.009);
  p.rod(M.trim, [0.76, 0.656, -0.921], [0.86, 0.656, -0.921], 0.049, 9);
  p.rod(M.alloy, [0.82, 0.656, -0.921], [0.902, 0.656, -0.921], 0.028, 9);
  d.line(M.trim, 0.025, [0.818, 0.654, -0.938], [0.861, 0.649, -0.913], [0.854, 0.614, -0.844]);
  d.rod(M.alloy, [0.822, 0.623, -0.911], [0.875, 0.642, -0.869], 0.014);
  d.solid(
    carbon,
    [
      [0.889, 0.774, 0.173],
      [0.883, 0.79, 0.311],
      [0.887, 0.773, 0.307],
      [0.89, 0.753, 0.163],
    ],
    [0.012, 0, 0],
  );
  d.line(paint, 0.006, [0.904, 0.77, 0.176], [0.901, 0.781, 0.292]);
  d.face(M.trim, ...inside);
  d.solid(
    M.trim,
    [
      [0.75, 0.72, -0.832],
      [0.75, 0.767, 0.233],
      [0.75, 0.633, 0.237],
      [0.75, 0.566, -0.615],
    ],
    [-0.027, 0, 0],
  );
  d.line(M.orange, 0.008, [0.72, 0.679, -0.809], [0.72, 0.702, -0.323], [0.72, 0.763, 0.211]);
  d.line(M.carbon, 0.033, [0.719, 0.482, 0.245], [0.715, 0.456, -0.334], [0.723, 0.588, -0.587]);
  d.line(M.orange, 0.005, [0.684, 0.482, 0.245], [0.68, 0.456, -0.334], [0.692, 0.588, -0.587]);
  d.rod(M.alloy, [0.708, 0.616, -0.382], [0.711, 0.666, -0.244], 0.016, 6);
  const top = [0.688, 1.085, -0.33],
    backTop = [0.671, 1.081, 0.339],
    c = [0.819, 0.756, -0.898];
  d.loft(
    M.glass,
    [
      [c, [0.786, 0.764, -0.525], [0.78, 0.81, -0.015], high],
      [mix(c, top, 0.55), [0.723, 0.956, -0.46], [0.725, 0.976, -0.024], mix(high, backTop, 0.53)],
      [top, [0.67, 1.091, -0.189], [0.675, 1.09, 0.045], backTop],
    ],
    18,
    5,
  );
  d.line(piano, 0.016, c, [0.786, 0.764, -0.525], [0.78, 0.81, -0.015], high, backTop);
  d.line(piano, 0.013, top, [0.67, 1.091, -0.189], [0.675, 1.09, 0.045], backTop);
  d.face(piano, c, seam, [0.829, 0.769, -0.453], [0.778, 0.77, -0.495]);
  d.line(piano, 0.016, [0.78, 0.81, -0.015], high, backTop);
  d.line(piano, 0.009, [0.776, 0.828, 0.171], [0.662, 1.081, 0.17]);
  d.face(
    piano,
    [0.818, 0.755, -0.89],
    [0.76, 0.793, -1.028],
    [0.756, 0.87, -0.887],
    [0.783, 0.763, -0.682],
  );
  const pedestal = [0.997, 0.842, -0.773];
  const plate = new Panels(part(door, s < 0 ? 'Mirror_L' : 'Mirror_R'), s, pivot);
  plate.rod(piano, [0.828, 0.735, -0.72], pedestal, 0.029, 6, 0.022);
  const mirror = [
    [0.908, 0.864, -0.72],
    [0.955, 0.907, -0.72],
    [1.094, 0.9, -0.732],
    [1.133, 0.865, -0.751],
    [1.096, 0.829, -0.741],
    [0.957, 0.829, -0.721],
  ];
  const shoulder = mirror.map((x) => xyz(mix(x, pedestal, 0.09), [0, 0.006, -0.07]));
  const cap = shoulder.map((x) => xyz(mix(x, pedestal, 0.29), [0, 0.008, -0.03]));
  plate.seam(piano, mirror, shoulder, true);
  plate.seam(carbon, shoulder, cap, true);
  plate.rod(carbon, shoulder[2], shoulder[3], 0.005, 8);
  plate.rod(M.mirror, shoulder[4], shoulder[5], 0.002, 6);
  plate.face(piano, ...cap);
  plate.face(piano, ...mirror);
  plate.face(M.mirror, ...mirror.map((x) => xyz(mix(x, pedestal, 0.095), [0, 0, 0.005])));
  plate.bake();
  d.bake();
  return door;
}
function canopy(root, p, M) {
  const { paint, piano, gap } = M;
  const rail = (u, v) => {
    const x = 2 * u - 1;
    return [
      x * (0.775 - 0.14 * v),
      0.741 + 0.376 * v + 0.034 * sin(PI * v) - 0.024 * x * x,
      -1.292 + 0.942 * v + 0.184 * x * x * (1 - v),
    ];
  };
  const glass = new Panels(part(root, 'Windshield'));
  glass.patch(M.glass, 24, 12, rail);
  glass.bake();
  p.patch(paint, 30, 3, (u, v) => {
    const x = 2 * u - 1;
    return mix(
      xyz(rail(u, 1), [0, 0.001, -0.012]),
      [x * 0.635, 1.131 - 0.016 * x * x - 0.021 * x ** 8, -0.35],
      v,
    );
  });
  // The black frit borders, cowl and wipers follow the screen rake.
  p.patch(piano, 28, 3, (u, v) => xyz(rail(u, 0.122 * v), [0, -0.004, 0.002]));
  p.patch(piano, 24, 2, (u, v) => xyz(rail(u, 1 - 0.057 * v), [0, -0.006, 0.002]));
  for (const side of [0, 1]) {
    const aim = side ? 0.907 : 0.516,
      arm = side ? 0.621 : 0.149;
    p.rod(M.trim, rail(arm, 0.04), rail(aim - 0.142, 0.081), 0.004, 6);
    p.rod(piano, rail(aim - 0.307, 0.069), rail(aim, 0.094), 0.005, 6);
  }
  p.patch(paint, 28, 20, (u, v) => {
    const x = 2 * u - 1;
    const flute =
      0.024 * Math.exp(-(((abs(x) - 0.53) * 6) ** 2)) - 0.008 * Math.exp(-((x * 3.3) ** 2));
    return [
      x * (0.635 + 0.013 * sin(v * PI)),
      1.131 +
        0.03091 * sin(v * PI) -
        0.016 * x * x -
        0.021 * x ** 8 -
        0.039 * v * v +
        sin(v * PI) * flute * 0.85,
      -0.35 + 0.993 * v,
    ];
  });
  for (let side of [0, 1]) {
    const s = side ? 1 : -1;
    p.patch(piano, 8, 12, (u, v) =>
      xyz(rail(side, v), [0.034 * cos(u * TAU), 0.032 * sin(u * TAU), 0]),
    );
    p.patch(paint, 10, 12, (u, v) => {
      const z = rail(side, v);
      return [
        z[0] + s * (0.025 + 0.026 * cos(u * TAU)),
        z[1] + 0.016 + 0.022 * sin(u * TAU),
        z[2] - 0.008,
      ];
    });
    const topRail = [
      [0.635 * s, 1.103, -0.346],
      [0.65 * s, 1.12, 0.061],
      [0.649 * s, 1.107, 0.421],
      [0.636 * s, 1.071, 0.65],
    ];
    p.patch(paint, 10, 12, (u, v) =>
      xyz(smooth(topRail, v), [0.023 * cos(u * TAU), 0.022 * sin(u * TAU), 0]),
    );
    p.face(
      paint,
      [0.635 * s, 1.096, -0.373],
      [0.661 * s, 1.111, -0.367],
      [0.641 * s, 1.133, -0.353],
      [0.616 * s, 1.112, -0.343],
    );
    p.face(
      paint,
      [0.636 * s, 1.071, 0.65],
      [0.64 * s, 1.095, 0.392],
      [0.72 * s, 0.984, 0.591],
      [0.843 * s, 0.893, 0.834],
    );
    p.line(
      paint,
      0.013,
      [0.634 * s, 1.092, 0.358],
      [0.714 * s, 1.009, 0.561],
      [0.843 * s, 0.891, 0.834],
    );
    p.line(
      paint,
      0.009,
      [0.615 * s, 1.085, 0.641],
      [0.49 * s, 1.086, 0.64],
      [0.426 * s, 1.072, 0.652],
    );
    p.face(
      M.tint,
      [0.634 * s, 1.092, 0.358],
      [0.791 * s, 0.886, 0.317],
      [0.765 * s, 0.924, 0.646],
      [0.632 * s, 1.074, 0.621],
    );
    p.face(
      M.tint,
      [0.793 * s, 0.886, 0.317],
      [0.819 * s, 0.908, 0.762],
      [0.633 * s, 1.077, 0.619],
      [0.761 * s, 0.924, 0.648],
    );
    p.line(
      piano,
      0.021,
      [0.634 * s, 1.092, 0.358],
      [0.791 * s, 0.886, 0.317],
      [0.756 * s, 0.925, 0.648],
      [0.632 * s, 1.074, 0.621],
    );
    p.rod(piano, [0.74 * s, 0.743, -1.119], [0.813 * s, 0.746, -0.819], 0.029);
  }
  for (const v of [0, 1])
    for (let i = 0; i < 16; i++) p.rod(piano, rail(i / 16, v), rail((i + 1) / 16, v), 0.009, 6);
  p.face(
    gap,
    [-0.748, 0.115, 0.633],
    [0.748, 0.115, 0.633],
    [0.748, 0.91, 0.655],
    [-0.748, 0.91, 0.655],
  );
  p.face(
    M.glass,
    [-0.748, 0.91, 0.655],
    [0.748, 0.91, 0.655],
    [0.625, 1.08, 0.639],
    [-0.625, 1.08, 0.639],
  );
  p.box(gap, 0, 0.148, -0.079, 1.52, 0.069, 1.809);
  return glass.group.children[0];
}
function stern(p, M, s) {
  const { gap, paint, trim, alloy, piano, carbon, tail } = M;
  const edge = [
    [0.429, 1.077, 0.642],
    [0.63, 1.07, 0.642],
    [0.732, 0.976, 0.736],
    [0.842, 0.891, 0.834],
  ];
  const end = [
    [0.448, 0.91, 2.018],
    [0.665, 0.917, 2.013],
    [0.821, 0.896, 1.98],
    [0.968, 0.808, 1.829],
  ];
  const rows = [edge];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8,
      z = 0.9855 + 0.808 * t;
    rows.push([
      [0.453 + 0.044 * sin(PI * t), 1.02 - 0.094 * t, z],
      [0.689, 0.99 - 0.067 * t, z],
      [0.871, 0.935 - 0.037 * t, z],
      crown(z, false),
    ]);
  }
  rows.push(end);
  p.loft(paint, rows, 13, 27);
  // Lay the cooling ducts on the actual deck curve so the rims follow its
  // sweep over the rear wheels even at grazing viewing angles.
  const ventPoint = (u, v) => {
    const q = 0.472 + 0.209 * u + 0.106 * v,
      t = 0.031 + 0.428 * v + 0.033 * u;
    const a = smooth(
      rows.map((r) => smooth(r, q)),
      t,
    );
    a[1] += 0.005 + 0.0027 * sin(u * PI);
    return a;
  };
  p.patch(M.piano, 4, 8, ventPoint);
  p.line(paint, 0.008, ...Array.from({ length: 8 }, (_, i) => ventPoint(0.018, i / 7)));
  p.line(M.trim, 0.004, ...Array.from({ length: 8 }, (_, i) => ventPoint(0.86, i / 7)));
  // Recessed vanes follow the longitudinal sweep of the shoulder.
  for (const t of [0.23, 0.49, 0.75]) {
    const vane = (u, v) =>
      xyz(ventPoint(0.08 + 0.85 * u, t + 0.055 * v - 0.029 * u), [0, 0.008 * v + 0.003, 0]);
    p.patch(M.carbon, 6, 2, vane);
    p.line(M.trim, 0.003, ...Array.from({ length: 7 }, (_, i) => vane(i / 6, 1)));
  }
  const lower = [0.9485, 0.312, 1.8185],
    top = crown(1.7935, false),
    outer = [0.918, 0.858, 2.016],
    corner = [0.915, 0.667, 2.165];
  const archEnd = [0.9795, 0.3702, 1.7935],
    skirt = [0.891, 0.434, 2.124];
  p.patch(paint, 8, 8, (u, v) => {
    const x = mix(mix(archEnd, skirt, u), mix(top, corner, u), v);
    x[0] += 0.024 * sin(u * PI) * sin(v * PI);
    return x;
  });
  p.patch(paint, 7, 5, (u, v) => {
    const x = mix(mix(top, corner, u), mix(end[3], outer, u), v);
    x[0] += 0.008 * sin(PI * v);
    return x;
  });
  p.face(paint, end[2], end[3], outer);
  p.face(paint, archEnd, lower, [0.939, 0.321, 1.832], skirt);
  p.rod(paint, archEnd, top, 0.0037, 6);
  p.face(carbon, lower, [0.809, 0.265, 1.842], [0.824, 0.205, 2.134], skirt);
  p.face(
    carbon,
    [0.939, 0.321, 1.832],
    [0.89, 0.431, 2.125],
    [0.821, 0.165, 2.139],
    [0.828, 0.145, 1.836],
  );
  const deck = [end[0], [0.636, 0.9, 2.347], [0.765, 0.904, 2.285], outer];
  p.seam(paint, end.slice(0, 2), deck.slice(0, 2));
  p.face(paint, end[1], deck[1], deck[2]);
  p.face(paint, end[2], deck[2], outer);
  p.face(paint, deck[0], deck[1], [0.42, 0.882, 2.412], [0.266, 0.903, 2.036]);
  p.face(paint, end[1], end[2], deck[2]);
  const a = [0.395, 0.817, 2.394],
    b = [0.749, 0.821, 2.324],
    c = [0.914, 0.876, 2.066],
    d = [0.927, 0.701, 2.097],
    e = [0.856, 0.669, 2.17],
    f = [0.735, 0.736, 2.321],
    g = [0.406, 0.739, 2.397];
  p.patch(paint, 9, 4, (u, v) => {
    const x = mix(mix(a, b, u), mix(deck[1], deck[2], u), v);
    x[2] += 0.013 * sin(v * PI);
    return x;
  });
  // Rounded light brow, following the chord without a diagonal crease.
  p.patch(paint, 5, 3, (u, v) => {
    const a = mix(mix(b, c, u), mix(deck[2], outer, u), v);
    a[1] += 0.007 * sin(PI * v) * sin(PI * u);
    return a;
  });
  p.face(paint, a, deck[1], [0.42, 0.882, 2.412], [0.29, 0.871, 2.437]);
  p.face(paint, c, outer, corner);
  p.face(paint, d, corner, e);
  p.face(paint, c, d, corner);
  // The smoked lamp wraps over the corner in two planes. Join the
  // two halves at the actual light-guide junction, with raised lenses.
  const ledFace = [a, b, c, d, e, f, g];
  const LED = [0.745, 0.777, 2.329],
    arms = [
      [0.426, 0.778, 2.401],
      [0.891, 0.839, 2.108],
      [0.87, 0.692, 2.156],
    ];
  for (let i = 0; i < ledFace.length; i++)
    p.face(M.tint, ledFace[i], ledFace[(i + 1) % ledFace.length], LED);
  p.seam(
    piano,
    ledFace,
    ledFace.map((x) => xyz(x, [-0.019, 0, -0.049])),
    true,
  );
  for (const [i, arm] of arms.entries()) {
    const start = xyz(LED, [0.004, 0.001, 0.012]),
      out = xyz(arm, [i ? 0.008 : 0, 0.001, 0.01]);
    p.rod(M.trim, start, out, 0.014, 7, 0.01);
    const dz = i ? 0.017 : 0.015;
    p.rod(
      tail,
      xyz(start, [0.012, 0, dz]),
      xyz(out, [i ? 0.012 : 0, 0.001, dz]),
      0.0055,
      8,
      0.0048,
    );
    p.rod(
      tail,
      xyz(start, [0.012, -0.005, dz]),
      xyz(out, [i ? 0.012 : 0, -0.005, dz]),
      0.003,
      5,
      0.002,
    );
  }
  p.line(piano, 0.006, a, b, c, d, e, f, g);
  // A satin upper edge traces the receding rear lens.
  p.line(
    trim,
    0.0028,
    xyz(a, [0, 0.002, 0.004]),
    xyz(b, [0.002, 0.002, 0.004]),
    xyz(c, [0.004, 0.002, 0.002]),
  );
  p.rod(M.amber[s > 0 ? 1 : 0], [0.44, 0.767, 2.411], [0.735, 0.766, 2.36], 0.008);
  p.face(gap, e, f, g, [0.343, 0.652, 2.418]);
  // Thin return through the underlamp air curtain. The black slot lives
  // immediately below the Y rather than down in the painted bumper.
  const waist = [
    [0, 0.635, 2.438],
    [0.286, 0.634, 2.414],
    [0.402, 0.668, 2.387],
    [0.838, 0.652, 2.194],
    corner,
  ];
  const low = [
    [0, 0.562, 2.394],
    [0.246, 0.541, 2.379],
    [0.399, 0.487, 2.328],
    [0.819, 0.437, 2.154],
    skirt,
  ];
  for (let j = 0; j < 4; j++) {
    p.patch(paint, 5, 5, (u, v) => {
      const x = mix(mix(waist[j], waist[j + 1], u), mix(low[j], low[j + 1], u), v);
      const relief = j === 2 ? 0.019 : j === 1 ? 0.014 : 0.006;
      const scallop = j === 2 ? 0.027 * sin(PI * u) * sin(PI * v) * sin(PI * v) : 0;
      x[2] += (0.012 + relief * sin(PI * u) * (0.8 - v)) * sin(PI * v) - scallop;
      return x;
    });
  }
  p.face(paint, e, corner, waist[3]);
  p.face(paint, waist[2], waist[3], e, f, g);
  p.face(paint, g, [0.343, 0.652, 2.418], waist[1], waist[2]);
  p.face(paint, [0.343, 0.652, 2.418], [0, 0.654, 2.441], waist[0], waist[1]);
  p.line(paint, 0.007, g, f, e);
  const vent = [
    [0.452, 0.681, 2.392],
    [0.799, 0.665, 2.259],
    [0.722, 0.709, 2.313],
    [0.486, 0.714, 2.388],
  ];
  p.solid(piano, vent, [0, 0, -0.033]);
  p.line(trim, 0.003, vent[3], vent[2], vent[1]);
  // Rolled lip and recessed fins in the underlamp slot.
  const slot = (u, v) => mix(mix(vent[0], vent[1], u), mix(vent[3], vent[2], u), v);
  p.patch(trim, 6, 1, (u, v) => xyz(slot(u, 0.39 + 0.085 * v), [0, 0, 0.009 - 0.004 * v]));
  // Two short ribs in the exit ramp.
  for (const u of [0.19, 0.44, 0.69])
    p.patch(carbon, 1, 1, (x, y) =>
      xyz(slot(u + 0.016 * x - 0.057 * y, 0.05 + 0.89 * y), [0, 0, 0.006]),
    );
  p.patch(paint, 8, 2, (u, v) => xyz(slot(u, 0), [0, -0.009 * v, 0.004 + 0.003 * sin(v * PI)]));
  p.face(carbon, [0, 0.634, 2.44], [0.104, 0.631, 2.429], [0.158, 0.573, 2.428], [0, 0.574, 2.447]);
  // Raised parcel shelf wraps the number plate. The centre mesh is
  // recessed, with a thin rim following the side of the exit ramp.
  const shelf = [
    [0, 0.561, 2.47],
    [0.267, 0.542, 2.451],
    [0.404, 0.469, 2.439],
    [0.805, 0.415, 2.272],
    [0.886, 0.427, 2.168],
  ];
  const lip = shelf.map(([x, y, z]) => [x, y - 0.033, z - 0.002]);
  const band = [
    [0, 0.285, 2.43],
    [0.303, 0.292, 2.411],
    [0.42, 0.309, 2.393],
    [0.8, 0.304, 2.235],
    [0.861, 0.326, 2.132],
  ];
  p.seam(carbon, low, shelf);
  p.seam(trim, shelf, lip);
  p.seam(piano, lip.slice(0, 3), band.slice(0, 3));
  p.seam(carbon, lip.slice(2), band.slice(2));
  p.solid(
    gap,
    [
      [0.221, 0.49, 2.453],
      [0.359, 0.454, 2.442],
      [0.398, 0.376, 2.437],
      [0.342, 0.318, 2.43],
      [0.219, 0.313, 2.439],
    ],
    [0, 0, -0.022],
  );
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 6; i++) {
      const x = 0.25 + i * 0.022 + (j % 2) * 0.011,
        y = 0.325 + j * 0.019;
      if (x > 0.355 + 0.039 * (1 - abs(y - 0.38) * 12)) continue;
      p.face(
        trim,
        ...Array.from({ length: 6 }, (_, k) => [
          x + 0.0102 * sin((k * PI) / 3),
          y + 0.0102 * cos((k * PI) / 3),
          2.447 - (x - 0.25) * 0.042,
        ]),
      );
    }
  p.line(
    trim,
    0.005,
    [0, 0.297, 2.442],
    [0.331, 0.311, 2.429],
    [0.407, 0.372, 2.436],
    [0.375, 0.448, 2.439],
    [0.245, 0.502, 2.455],
  );
  p.rod(M.reverse, [0.141, 0.533, 2.464], [0.207, 0.528, 2.461], 0.006);
  p.rod(M.stop, [0.475, 0.349, 2.408], [0.636, 0.343, 2.349], 0.012);
  // Recess the reflector between two chamfered carbon ribs.
  for (const step of [-1, 1]) {
    const A = [0.451, 0.349 + 0.023 * step, 2.419],
      B = [0.645, 0.343 + 0.023 * step, 2.341];
    p.seam(
      carbon,
      [A, B],
      [A, B].map((q) => xyz(q, [0, 0.012 * step, -0.026])),
    );
    p.rod(trim, A, B, 0.003);
  }
  for (const [x, y, z] of [
    [0.286, 0.512, 2.453],
    [0.748, 0.374, 2.293],
  ]) {
    p.rod(trim, [x, y, z - 0.016], [x, y, z], 0.015, 10);
    p.rod(piano, [x, y, z], [x, y, z + 0.002], 0.011, 10);
  }
  // Two narrow strakes on top of the shelf, swept vanes underneath.
  for (const [x, y, z] of [
    [0.431, 0.471, 2.425],
    [0.659, 0.44, 2.343],
  ]) {
    p.solid(
      carbon,
      [
        [x - 0.013, y - 0.015, z - 0.161],
        [x - 0.012, y + 0.081, z - 0.098],
        [x, y, z],
        [x, y - 0.01, z],
      ],
      [0.012, 0, 0],
    );
    p.rod(trim, [x - 0.007, y + 0.081, z - 0.098], [x + 0.006, y, z], 0.004);
  }
  const floor = [
    [0, 0.098, 2.481],
    [0.309, 0.107, 2.452],
    [0.406, 0.115, 2.406],
    [0.752, 0.184, 2.189],
    [0.817, 0.215, 2.117],
  ];
  p.solid(carbon, [...floor, [0.789, 0.105, 1.858], [0, 0.087, 1.855]], [0, -0.013, 0]);
  const diffuser = band.map(([x, y, z]) => [x, y - 0.037, z - 0.105]);
  p.seam(trim, band, diffuser);
  p.seam(
    gap,
    diffuser,
    floor.map(([x, y, z]) => [x, y + 0.01, z - 0.087]),
  );
  p.seam(
    piano,
    floor,
    floor.map(([x, y, z]) => [x, y + 0.021, z + 0.002]),
  );
  p.seam(trim, band.slice(0, 3), floor.slice(0, 3));
  p.seam(
    carbon,
    band.slice(0, 3),
    band.slice(0, 3).map(([x, y, z]) => [x, y - 0.015, z + 0.004]),
  );
  for (const [x, y, z] of [
    [0.406, 0.115, 2.383],
    [0.659, 0.133, 2.294],
    [0.834, 0.204, 2.158],
  ]) {
    p.solid(
      carbon,
      [
        [x, y, 1.869],
        [x, 0.353, z - 0.046],
        [x, 0.383, z + 0.048],
        [x - 0.003, 0.323, z + 0.099],
        [x - 0.029, y + 0.008, z + 0.045],
        [x - 0.029, y, z - 0.066],
      ],
      [0.018, 0, 0],
    );
    p.line(
      trim,
      0.004,
      [x + 0.01, 0.383, z + 0.048],
      [x + 0.006, 0.323, z + 0.099],
      [x - 0.021, y + 0.008, z + 0.045],
    );
  }
  p.solid(
    piano,
    [
      [0, 0.111, 2.48],
      [0, 0.208, 2.468],
      [0.29, 0.237, 2.45],
      [0.329, 0.128, 2.453],
    ],
    [0, 0, -0.026],
  );
  p.line(carbon, 0.008, [0, 0.204, 2.494], [0.237, 0.216, 2.472], [0.299, 0.235, 2.457]);
  // Pressed hexagonal metal caps. Round only the corners of each
  // polygon and keep long flats along the top and the bottom.
  const corners = [
    [0.027, 0.772],
    [0.095, 0.863],
    [0.269, 0.869],
    [0.382, 0.777],
    [0.309, 0.69],
    [0.095, 0.684],
  ];
  const out = [];
  corners.forEach((v, i) => {
    const a = mix(v, corners[(i + 5) % 6], 0.241),
      b = mix(v, corners[(i + 1) % 6], 0.241);
    for (const t of [0, 0.333, 0.667, 1]) {
      const [x, y] = mix(mix(a, v, t), mix(v, b, t), t);
      out.push([x, y, 2.485 - x * 0.119]);
    }
  });
  const bandAt = (t, z = 0) => out.map((a) => xyz(mix(a, [0.197, 0.775, 2.461], t), [0, 0, z]));
  const metal = bandAt(0.043, 0.005),
    rim = bandAt(0.093, 0.002);
  p.seam(trim, out, bandAt(-0.065, -0.076), true);
  p.seam(alloy, out, metal, true);
  p.seam(M.steel, metal, rim, true);
  const inner = bandAt(0.126, -0.082);
  p.seam(piano, rim, inner, true);
  p.face(gap, ...inner);
  for (const x of [0.134, 0.256]) {
    // Turned pipe, rolled bevel and a darker bore behind the finisher.
    const ring = (r, z) =>
      Array.from({ length: 20 }, (_, i) => [
        x + r * sin((i * TAU) / 20),
        0.775 + r * cos((i * TAU) / 20),
        z,
      ]);
    const z = 2.437 - 0.11 * x;
    p.seam(trim, ring(0.06, z - 0.025), ring(0.06, z), true);
    p.seam(M.steel, ring(0.06, z), ring(0.057, z + 0.003), true);
    p.seam(trim, ring(0.057, z + 0.003), ring(0.054, z + 0.003), true);
    p.seam(piano, ring(0.054, z + 0.003), ring(0.051, z - 0.043), true);
    p.face(gap, ...ring(0.051, z - 0.043));
  }
  // Stationary under-wing shelf and silver hinge rails.
  p.face(
    carbon,
    [0, 0.889, 1.979],
    [0.451, 0.905, 2.023],
    [0.568, 0.868, 2.345],
    [0.325, 0.887, 2.415],
    [0, 0.882, 2.413],
  );
  // Fixed ledge below the wing above the high-mounted finishers.
  p.patch(piano, 10, 2, (u, v) => [
    0.41 * u,
    0.87 + 0.016 * v + 0.007 * u * u,
    2.412 - 0.055 * u * u + 0.014 * sin(v * PI),
  ]);
  p.face(
    gap,
    [0, 0.661, 2.415],
    [0, 0.904, 2.41],
    [0.263, 0.906, 2.4],
    [0.421, 0.812, 2.389],
    [0.414, 0.651, 2.371],
  );
}
function engine(p, M) {
  p.box(M.gap, 0.244, 0.686, 1.364, 0.489, 0.198, 1.438);
  const rail = [
    [0.428, 1.081, 0.643],
    [0.457, 1.021, 0.984],
    [0.504, 0.97, 1.43],
    [0.45, 0.922, 1.799],
    [0.45, 0.915, 2.025],
  ];
  const bridge = [
    [0.248, 1.042, 0.69],
    [0.281, 0.984, 0.97],
    [0.29, 0.96, 1.34],
    [0.194, 0.925, 1.631],
    [0.19, 0.903, 2.021],
  ];
  const outside = rail.map(([x, y, z]) => [x + 0.003, y + 0.003, z]);
  const ledge = bridge.map(([x, y, z]) => [x + 0.029, y + 0.002, z]);
  p.seam(M.carbon, outside, ledge);
  p.seam(M.piano, ledge, bridge);
  const wells = bridge.map(([x, , z]) => [x - 0.018, 0.783, z]);
  p.seam(M.trim, bridge, wells);
  p.line(M.piano, 0.009, ...outside);
  p.line(M.piano, 0.012, ...bridge);
  p.line(M.steel, 0.003, ...bridge.map((v) => xyz(v, [0, 0.012, -0.001])));
  p.line(M.piano, 0.008, ...ledge);
  for (let j = 0; j < 28; j++) {
    const t = j / 28,
      one = t < 0.5 ? 0 : 1;
    const v = t * 2 - one,
      a = mix(bridge[one], bridge[one + 1], v);
    p.face(
      M.steel,
      [a[0] - 0.004, a[1] - 0.026, a[2]],
      [a[0] - 0.004, a[1] - 0.026, a[2] + 0.008],
      [a[0] - 0.015, a[1] - 0.102, a[2] + 0.01],
      [a[0] - 0.015, a[1] - 0.102, a[2]],
    );
  }
  const corner = [
    [0.315, 1.049, 0.702],
    [0.423, 1.057, 0.71],
    [0.457, 0.99, 1.244],
    [0.355, 0.978, 1.288],
  ];
  p.solid(M.gap, corner, [0, -0.055, 0], M.piano);
  const lid = [
    [0.224, 0.925, 1.644],
    [0.279, 0.943, 1.422],
    [0.473, 0.955, 1.426],
    [0.447, 0.923, 2.02],
    [0.225, 0.911, 2.02],
  ];
  p.solid(M.carbon, lid, [0, -0.061, 0], M.piano);
  p.line(M.trim, 0.005, lid[0], lid[1], lid[2]);
  const tray = [
    [0.289, 0.968, 1.411],
    [0.454, 0.978, 1.38],
    [0.434, 0.932, 1.961],
    [0.246, 0.923, 1.96],
    [0.248, 0.939, 1.661],
  ];
  p.solid(M.piano, tray, [0, -0.032, 0]);
  p.line(M.trim, 0.005, ...tray, tray[0]);
  for (let i = 0; i < 20; i++) {
    const t = (i + 0.3) / 20;
    const a = mix(tray[0], tray[3], t),
      b = mix(tray[1], tray[2], t);
    p.face(
      M.carbon,
      xyz(a, [0.009, 0.002, 0]),
      xyz(b, [-0.012, 0.002, 0]),
      xyz(b, [-0.012, 0.002, 0.012]),
      xyz(a, [0.009, 0.002, 0.012]),
    );
  }
  p.rod(M.piano, [0.258, 0.956, 1.444], [0.35, 0.997, 1.304], 0.013);
  p.rod(M.steel, [0.238, 0.939, 1.459], [0.271, 0.948, 1.402], 0.014);
  for (let i = 0; i < 6; i++) {
    const z = 0.979 + i * 0.106;
    p.rod(M.carbon, [0.252, 0.899, z], [0.212, 0.927, z + 0.021], 0.023, 5, 0.014);
    p.rod(M.alloy, [0.202, 0.909, z], [0.202, 0.926, z], 0.0055, 6);
  }
  for (let j = 0; j < 2; j++) {
    const z = 1.708 + 0.158 * j;
    p.box(M.gap, 0.079, 0.917 - 0.014 * j, z, 0.162, 0.015, 0.154);
    p.box(M.carbon, 0.099, 0.94 - 0.012 * j, z, 0.2, 0.022, 0.029);
    p.box(M.trim, 0.098, 0.949 - 0.012 * j, z + 0.012, 0.198, 0.01, 0.006);
    p.rod(M.piano, [0.184, 0.94 - 0.013 * j, z], [0.185, 0.931 - 0.013 * j, z + 0.158], 0.009);
  }
  p.solid(
    M.block,
    [
      [0.034, 0.917, 0.907],
      [0.203, 0.91, 0.918],
      [0.223, 0.911, 1.576],
      [0.161, 0.906, 1.712],
      [0.046, 0.904, 1.663],
    ],
    [0, -0.131, 0],
    M.trim,
  );
  p.solid(
    M.carbon,
    [
      [0.076, 0.932, 0.946],
      [0.155, 0.934, 0.946],
      [0.161, 0.931, 1.435],
      [0.125, 0.93, 1.586],
      [0.076, 0.93, 1.573],
    ],
    [0, -0.032, 0],
  );
  p.rod(M.steel, [0.067, 0.928, 0.948], [0.067, 0.923, 1.564], 0.004);
  p.rod(M.steel, [0.16, 0.928, 0.948], [0.173, 0.923, 1.49], 0.004);
  p.rod(M.trim, [0.023, 0.856, 0.946], [0.023, 0.85, 1.66], 0.012);
  p.rod(M.alloy, [0.128, 0.923, 1.61], [0.128, 0.924, 1.633], 0.007);
  p.solid(
    M.carbon,
    [
      [0.27, 0.904, 0.982],
      [0.329, 0.904, 0.964],
      [0.329, 0.906, 1.717],
      [0.18, 0.906, 1.738],
      [0.176, 0.902, 1.602],
      [0.274, 0.904, 1.421],
    ],
    [0, -0.085, 0],
  );
  for (let i = 0; i < 6; i++) {
    const z = 0.971 + 0.115 * i;
    p.rod(M.steel, [0.192, 0.876, z], [0.328, 0.804, z], 0.047, 6);
    p.box(M.steel, 0.193, 0.917, z, 0.043, 0.007, 0.019);
    p.box(M.trim, 0.197, 0.918, z + 0.02, 0.044, 0.007, 0.012);
    p.rod(M.trim, [0.026, 0.858, z], [0.058, 0.868, z], 0.016, 5);
    p.rod(M.alloy, [0.015, 0.864, z], [0.025, 0.881, z], 0.008, 6);
    if (i === 0 || i === 5)
      for (let j = -1; j < 2; j++)
        p.box(M.alloy, 0.121 + j * 0.019, 0.937, z + 0.019, 0.006, 0.006, 0.058);
  }
  p.box(M.carbon, 0.293, 0.846, 1.305, 0.064, 0.138, 1.165);
  p.rod(M.carbon, [0.051, 0.931, 1.657], [0.187, 0.915, 1.662], 0.013);
  p.rod(M.steel, [0.033, 0.889, 1.579], [0.033, 0.881, 1.645], 0.012);
  p.box(M.gap, 0.143, 0.954, 0.815, 0.277, 0.095, 0.128);
  p.rod(M.carbon, [0.22, 0.946, 0.876], [0.183, 0.919, 0.97], 0.022);
  p.rod(M.trim, [0.203, 0.924, 0.918], [0.195, 0.95, 0.917], 0.021, 8);
  p.rod(M.alloy, [0.204, 0.95, 0.918], [0.197, 0.953, 0.917], 0.017, 8);
  p.rod(M.steel, [0.012, 0.879, 0.993], [0.012, 0.873, 1.584], 0.006, 6);
  for (let i = 0; i < 4; i++) {
    const y = 1.066 - 0.021 * i,
      z = 0.765 + i * 0.14;
    const x = 0.431 + 0.011 * i;
    p.solid(
      M.piano,
      [
        [0.328 + 0.008 * i, y, z],
        [x, y + 0.005, z],
        [x + 0.005, y - 0.014, z + 0.107],
        [0.34, y - 0.033, z + 0.089],
      ],
      [0, -0.014, 0],
    );
    p.rod(M.trim, [0.328 + 0.008 * i, y + 0.002, z], [x, y + 0.008, z], 0.004, 5);
  }
}
function movingWing(root, M) {
  const W = part(root, 'Wing', [0, 0.889, 2.135]);
  const p = new Panels(W);
  const sec = (u, v) => {
    const x = 2 * u - 1;
    // A shallow, double-humped trailing edge clears the two exhausts.
    const crown = 0.022 * sin((PI * abs(x)) / 0.67) ** 2 * (1 - x * x);
    return [
      x * (0.44 + 0.205 * v),
      0.044 + 0.013 * v + 0.009 * x * x - 0.005 * sin(PI * v) + crown * v * v,
      -0.122 + 0.44 * v - 0.096 * x * x * v,
    ];
  };
  p.patch(M.paint, 22, 7, sec);
  // Rolled trailing edge returns into the wing underside. Use one
  // curved surface so the highlighted crease also moves with the aero.
  p.patch(M.paint, 22, 4, (u, v) => xyz(sec(u, 1), [0, -0.019 * v, 0.008 * sin(PI * v)]));
  p.patch(M.carbon, 22, 5, (u, v) => xyz(sec(u, v), [0, -0.019, 0]));
  for (let side of [0, 1]) {
    if (!side) p.patch(M.paint, 22, 1, (u, v) => xyz(sec(u, side), [0, -0.019 * v, 0]));
    p.patch(M.paint, 10, 1, (u, v) => xyz(sec(side, u), [0, -0.019 * v, 0]));
  }
  for (const side of [-1, 1]) {
    p.solid(
      M.piano,
      [
        [side * 0.276, 0.028, 0.061],
        [side * 0.276, -0.139, 0.091],
        [side * 0.276, -0.146, 0.201],
        [side * 0.276, 0.031, 0.19],
      ],
      [side * 0.017, 0, 0],
    );
  }
  p.bake();
  return W;
}
export function createCar() {
  const root = new THREE.Group();
  root.name = 'Revuelto';
  const M = withBeams(palette()),
    shell = part(root, 'Body'),
    p = new Panels(shell),
    wheels = [],
    doors = [];
  const windshield = canopy(root, p, M);
  p.box(M.gap, 0, 0.328, -1.501, 0.994, 0.343, 1.053);
  p.box(M.gap, 0, 0.423, 1.414, 1.14, 0.566, 1.557);
  p.box(M.trim, 0, 0.252, -2.416, 0.412, 0.126, 0.017);
  p.box(M.piano, 0, 0.252, -2.427, 0.399, 0.116, 0.01);
  p.box(M.trim, 0, 0.412, 2.431, 0.491, 0.137, 0.028);
  p.box(M.piano, 0, 0.412, 2.447, 0.469, 0.121, 0.011);
  p.rod(M.carbon, [-0.4, 0.982, 0.872], [0.4, 0.982, 0.872], 0.018, 10);
  for (let i = 0; i < 3; i++)
    p.box(M.piano, 0, 0.902 - i * 0.013, 1.724 + i * 0.102, 0.376, 0.042, 0.061);
  const bar = [
    [-0.428, 1.072, 0.666],
    [-0.315, 1.075, 0.679],
    [-0.201, 1.033, 0.687],
    [0.201, 1.033, 0.687],
    [0.315, 1.075, 0.679],
    [0.428, 1.072, 0.666],
  ];
  p.line(M.piano, 0.021, ...bar.map((x) => xyz(x, [0, -0.007, -0.011])));
  p.line(M.stop, 0.01, ...bar.map((x) => xyz(x, [0, 0.004, 0.008])));
  p.seam(
    M.piano,
    bar,
    bar.map(([x]) => [x, 1.095 - 0.021 * x * x, 0.612]),
  );
  p.seam(
    M.carbon,
    bar,
    bar.map(([x, y, z]) => [x, y - 0.041, z + 0.006]),
  );
  p.line(M.trim, 0.004, ...bar.map((x) => xyz(x, [0, -0.036, 0.009])));
  p.box(M.gap, 0, 0.943, 0.724, 0.846, 0.132, 0.061);
  p.box(M.carbon, 0, 0.962, 0.756, 0.169, 0.11, 0.026);
  for (let j = 0; j < 4; j++) p.box(M.steel, 0, 0.928 + 0.019 * j, 0.772, 0.092, 0.004, 0.001);
  p.rod(M.piano, [-0.268, 0.988, 0.883], [0.268, 0.988, 0.883], 0.026, 8);
  p.rod(M.trim, [-0.256, 1.009, 0.882], [0.256, 1.009, 0.882], 0.006, 6);
  const wing = movingWing(root, M),
    badges = emblems(root, M);
  for (const s of [-1, 1]) {
    p.side = s;
    arch(p, M, true);
    arch(p, M, false);
    nose(p, M, s);
    stern(p, M, s);
    engine(p, M, s);
    doors.push(flank(p, M, root, s));
    wheels.push(wheel(root, M, s, true), wheel(root, M, s, false));
  }
  p.bake();
  const update = (state = {}) => {
    const { steer = 0, spin = 0 } = state;
    const velocity = Math.hypot(state.v || 0, state.side || 0);
    const rearSteer = steer * max(-0.115, min(0.082, (velocity - 16) * 0.009));
    for (const w of wheels) {
      const contact = state.wheels?.[w.index];
      const delta = w.front ? steer * (1 + ((contact?.x || 0) * steer) / 2.779) : rearSteer;
      w.knuckle.rotation.y = -delta;
      w.spin.rotation.x = -(contact?.spin ?? spin * (w.front ? 1 : 0.93665));
    }
    for (let i = 0; i < 2; i++) {
      const d = clamp(i ? state.doorR || 0 : state.doorL || 0);
      doors[i].rotation.set(-d * 1.295, (i ? 1 : -1) * d * 0.217, (i ? -1 : 1) * d * 0.087, 'YXZ');
      doors[i].position.x = (i ? 1 : -1) * (0.824 + 0.145 * Math.sqrt(d));
    }
    wing.rotation.x = -(state.wing || 0) * 0.245;
    wing.position.y = 0.889 + (state.wing || 0) * 0.073;
    updateLamps(M, state);
    windshield.visible = !state.cockpit;
    badges.visible = state.badges !== false;
  };
  update();
  return { root, update, windshield, doors, wheels, wing, badges, paint: M.paint };
}

// Embossed, removable maker's marks. Geometry keeps labels crisp in close-ups
// and lets the same model run without network fonts, Canvas or an image atlas.
function emblems(root, M) {
  const label = part(root, 'Badges'),
    p = new Panels(label);
  const ink = color('Plate | argent', 0xddd8cf, 0.38, 0.27);
  const glyphs = {
    R: '00 01 81 96 85 05 53 90',
    E: '91 01 00 90/05 75',
    V: '01 40 91',
    U: '01 02 20 70 92 91',
    L: '01 00 90',
    T: '01 91/51 50',
    O: '20 02 08 21 71 98 92 70 20',
    a: '76 45 22 30 53 76 60 93',
    m: '00 26 14 56 32 76 60 93',
    b: '01 22 26 64 71 50 20 92',
    o: '83 75 46 12 20 50 83 93',
    r: '00 26 23 55 85',
    g: '77 36 21 40 75 76 6-3 4-4 3-3 52 93',
    h: '01 00 35 66 70 93',
    i: '35 21 30 84/38 39',
    n: '00 26 23 56 75 60 93',
  };
  const lettering = (name, w, h, weight, map) => {
    const col = w / name.length;
    for (let i = 0; i < name.length; i++)
      for (const path of glyphs[name[i]].split('/')) {
        const a = path.split(' ').map((q) => {
          const x = q[0] * 0.096,
            t = q.slice(1) === '1' ? 1 : Number(q.slice(1)) * 0.1;
          return [(x + i + 0.29 * t) * col - 0.5 * w, t * h - 0.5 * h];
        });
        for (let k = 1; k < a.length; k++) {
          const [x, y] = a[k - 1],
            [e, f] = a[k];
          const r = (weight * 0.5) / max(0.0001, Math.hypot(e - x, f - y)),
            u = (e - x) * r,
            v = (f - y) * r;
          p.face(
            ink,
            map(x - v - u, y + u - v),
            map(x + v - u, y - u - v),
            map(e + v + u, f - u + v),
            map(e - v + u, f + u + v),
          );
        }
      }
  };
  const stripes = [color('Plate | verde', 0x009950), ink, color('Plate | rosso', 0xd21d29)];
  for (const s of [-1, 1]) {
    const y = s < 0 ? 0.254 : 0.417,
      z = s < 0 ? -2.436 : 2.456;
    lettering('REVUELTO', s < 0 ? 0.32 : 0.375, 0.034, 0.0053, (x, v) => [x * s, y + v, z]);
    const w = s < 0 ? 0.198 : 0.232;
    p.line(
      M.steel,
      0.0017,
      [-w, y - 0.058, z],
      [-w, y + 0.055, z],
      [w, y + 0.055, z],
      [w, y - 0.058, z],
      [-w, y - 0.058, z],
    );
    for (let i = 0; i < 3; i++)
      p.box(stripes[i], s * (i - 1) * 0.078, y - 0.033, z, 0.078, 0.005, 0.0015);
  }
  lettering('Lamborghini', 0.259, 0.033, 0.0028, (x, y) => [x, 0.605 + y, 2.446 - 0.071 * abs(x)]);
  for (const s of [-1, 1])
    lettering('Lamborghini', 0.381, 0.042, 0.0034, (x, y) => [
      s * (0.119 + y),
      0.937,
      1.275 + s * x,
    ]);
  const shield = [
    [0, 0.99],
    [0.72, 0.9],
    [1, 0.78],
    [0.93, -0.11],
    [0.56, -0.63],
    [0, -1],
    [-0.56, -0.63],
    [-0.93, -0.11],
    [-1, 0.78],
    [-0.72, 0.9],
  ];
  const crest = (x, y, o) => [x * 0.037, 0.457 + 0.021 * y + o, -2.347 + 0.047 * y];
  p.face(M.gold, ...shield.map(([x, y]) => crest(x, y, 0.002)));
  p.face(M.piano, ...shield.map(([x, y]) => crest(0.91 * x, 0.92 * y, 0.003)));
  // Raised crest derived from the small shield on the bonnet.
  const bull = [
    [-0.54, -0.12],
    [-0.4, 0.01],
    [-0.42, 0.18],
    [-0.28, 0.34],
    [-0.09, 0.36],
    [0.13, 0.21],
    [0.28, 0.24],
    [0.42, 0.15],
    [0.63, 0.21],
    [0.52, 0.07],
    [0.41, 0.05],
    [0.51, -0.19],
    [0.39, -0.23],
    [0.27, -0.14],
    [0.19, -0.14],
    [0.08, -0.04],
    [0.03, -0.12],
    [0.18, -0.37],
    [0.08, -0.42],
    [-0.08, -0.23],
    [-0.16, -0.1],
    [-0.24, -0.31],
    [-0.36, -0.38],
    [-0.32, -0.11],
    [-0.42, -0.15],
  ];
  p.face(M.gold, ...bull.map(([x, y]) => crest(x, y, 0.004)));
  for (let k = -4; k <= 4; k++)
    p.face(
      M.gold,
      ...[
        [-0.036, -0.04],
        [0.036, -0.04],
        [0.036, 0.04],
        [-0.036, 0.04],
      ].map(([x, y]) => crest(x + k * 0.131, y + 0.675 - 0.005 * k * k, 0.004)),
    );
  p.line(
    M.gold,
    0.00062,
    crest(-0.41, 0.11, 0.004),
    crest(-0.63, 0.27, 0.004),
    crest(-0.43, 0.44, 0.004),
    crest(-0.11, 0.49, 0.004),
  );
  p.bake();
  return label;
}
