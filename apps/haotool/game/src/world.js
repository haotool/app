/* global document */
import { tw21Track } from './tw21.js';
import { tw21Scenery } from './tw21Scenery.js';
import { aliTrack, aliScenery } from './ali.js';
import { eastTrack, eastZone, archStart, archEnd } from './east11.js';
import { capeTrack, capeScenery } from './cape.js';
import { hehuanTrack, alpineScenery } from './hehuan.js';
import { beiyiTrack, passScenery } from './beiyi.js';
import { westTrack, westScenery, bayStart, bayEnd } from './west.js';
import { sprintRoad, stripScenery } from './sprint.js';
import * as THREE from 'three';
import { taiwanTrack, taiwanScenery } from './taiwan.js';

// Every course is sampled by distance. The same points drive scenery, physics,
// recovery and opponents, including open stages with a lead-in and runout.
const ROAD_WIDTH = 13;
const BARRIER = 7.35;
const LENGTH = 4680;
const COUNT = LENGTH / 2.5;
const AXES = [
  [0, 0, 0],
  [0, 0, -175],
  [0, 1, -315],
  [12, 3, -387],
  [71, 6, -470],
  [165, 11, -511],
  [270, 15, -521],
  [385, 22, -583],
  [534, 32, -701],
  [609, 36, -716],
  [715, 40, -674],
  [785, 42, -575],
  [879, 46, -437],
  [954, 50, -392],
  [1044, 54, -408],
  [1120, 56, -389],
  [1153, 58, -324],
  [1141, 61, -275],
  [1052, 63, -222],
  [923, 63, -222],
  [857, 62, -163],
  [864, 59, -63],
  [969, 54, 40],
  [1090, 49, 89],
  [1191, 45, 168],
  [1201, 43, 253],
  [1158, 41, 354],
  [1177, 39, 465],
  [1132, 36, 549],
  [1028, 34, 592],
  [891, 31, 538],
  [772, 27, 545],
  [681, 22, 625],
  [565, 17, 677],
  [406, 11, 651],
  [302, 8, 573],
  [251, 6, 487],
  [183, 4, 448],
  [76, 2, 430],
  [4, 0, 352],
  [0, 0, 188],
];

export function trackData(id) {
  if (id === 'tw21') return tw21Track();
  if (id === 'ali') return aliTrack();
  if (id === 'east') return eastTrack();
  if (id === 'cape') return capeTrack();
  if (id === 'hehuan') return hehuanTrack();
  if (id === 'beiyi') return beiyiTrack();
  if (id === 'west') return westTrack();
  if (id === 'speed') return sprintRoad();
  if (id === 'taiwan' || id === 'freeway') return taiwanTrack(id);
  // Two passes of corner cutting prevent a short-radius steering spike at
  // control points. The final spline is re-parameterized in metres.
  let c = AXES.map((v) => new THREE.Vector3(...v));
  for (let j = 0; j < 2; j++) {
    const cut = [];
    for (let i = 0; i < c.length; i++) {
      const a = c[i],
        b = c[(i + 1) % c.length];
      cut.push(a.clone().lerp(b, 0.25), a.clone().lerp(b, 0.75));
    }
    c = cut;
  }
  const path = new THREE.CatmullRomCurve3(c, true, 'centripetal');
  path.arcLengthDivisions = COUNT * 6;
  const k = LENGTH / path.getLength();
  const points = Array.from({ length: COUNT }, (_, i) =>
    path.getPointAt(i / COUNT).multiplyScalar(k),
  );
  let start = 0;
  for (let i = 1; i < COUNT; i++) if (points[i].lengthSq() < points[start].lengthSq()) start = i;
  points.push(...points.splice(0, start));
  const shift = points[0].clone();
  points.forEach((p) => p.sub(shift));
  return { points, width: ROAD_WIDTH, barrier: BARRIER, length: LENGTH };
}

const V = THREE.Vector3;
const col = (c) => new THREE.Color(c);
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const lerp = (x, y, a) => x + (y - x) * a;
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const sin = Math.sin,
  cos = Math.cos,
  tau = 2 * Math.PI;
const T0 = 500,
  T1 = 620;

function randomSequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function hash(i, j) {
  let v = Math.imul(i, 15731) ^ Math.imul(j, 789221) ^ 1376312589;
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    a = smooth(x - i),
    b = smooth(z - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
function prepare(scene, id) {
  const data = trackData(id);
  const { points, open = false } = data;
  const COUNT = points.length,
    taiwan = id === 'taiwan' || id === 'freeway';
  const wrap = open ? (i) => clamp(i, 0, COUNT - 1) : (i) => ((i % COUNT) + COUNT) % COUNT;
  const right = points.map((p, i) => {
    const h = points[wrap(i + 1)].clone().sub(points[wrap(i - 1)]);
    return new V(-h.z, 0, h.x).normalize();
  });

  const at = (idx, x = 0, y = 0) => {
    const d = wrap(idx),
      i = Math.floor(d),
      j = wrap(i + 1),
      f = d - i;
    const a = points[i],
      b = points[j],
      n = right[i],
      m = right[j];
    return new V(
      lerp(a.x + n.x * x, b.x + m.x * x, f),
      lerp(a.y, b.y, f) + y,
      lerp(a.z + n.z * x, b.z + m.z * x, f),
    );
  };
  const near =
    open ||
    taiwan ||
    id === 'ali' ||
    id === 'east' ||
    id === 'cape' ||
    id === 'hehuan' ||
    id === 'beiyi' ||
    id === 'west' ||
    id === 'speed'
      ? () => 0
      : (i) => smooth((i - T0 + 7) / 9) * smooth((T1 - i + 7) / 9);
  const group = new THREE.Group();
  group.name =
    id === 'tw21'
      ? '台21線 · 天冷至長流 · 21 km'
      : id === 'taiwan'
        ? '臺灣環島 · 9.600 km'
        : id === 'freeway'
          ? '北部雙國道 · 6.000 km'
          : 'Riviera · 4.680 km';
  scene.add(group);
  return { ...data, data, group, id, taiwan, open, right, at, near, wrap };
}

// Batching keeps guardrail posts, kerbs and landscape details inexpensive.
class Batch {
  constructor(uv = false) {
    this.p = [];
    this.i = [];
    this.c = [];
    this.uv = uv ? [] : null;
  }
  put(v, color, u = 0, t = 0) {
    if (typeof color === 'number') color = col(color);
    const n = this.p.length / 3;
    this.p.push(v.x, v.y, v.z);
    this.c.push(color.r, color.g, color.b);
    if (this.uv) this.uv.push(u, t);
    return n;
  }
  faces(a, b, c, d) {
    this.i.push(a, b, c, a, c, d);
  }
  quad(a, b, c, d, color) {
    this.faces(
      this.put(a, color, 0, 0),
      this.put(b, color, 1, 0),
      this.put(c, color, 1, 1),
      this.put(d, color, 0, 1),
    );
  }
  add(group, name, material) {
    if (!this.p.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(
      g,
      material || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    );
    m.name = name;
    group.add(m);
    this.p = [];
    this.i = [];
    this.c = [];
    this.uv = null;
    return m;
  }
}
// Ribbon vertices are shared in the longitudinal direction. A constant step
// count ensures UV and surface sample continuity at all progress indices.
function strip(w, pack, l, r, ya, yb, color, repeat = 1, i0 = 0, i1 = w.points.length, step = 1) {
  let a, b;
  for (let i = i0; i <= i1; i += step) {
    const c = typeof color === 'function' ? color(i) : color;
    const e = pack.put(w.at(i, l, ya), c, 0, i / repeat),
      f = pack.put(w.at(i, r, yb), c, 1, i / repeat);
    if (i > i0) pack.faces(a, b, f, e);
    a = e;
    b = f;
  }
}
function paintTexture(width, height, fn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  fn(ctx, width, height);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// Retain only reusable CPU canvases. Course switches dispose the active GPU
// textures and use new wrappers instead of repainting leaves and tyre grain.
const asphaltSource = [];
let forestSource;
function asphaltTexture(divided = false) {
  const key = Number(divided);
  if (asphaltSource[key]) return asphaltSource[key].clone();
  const texture = paintTexture(1024, 1024, (ctx, w, h) => {
    const rand = randomSequence(49719);
    const image = ctx.createImageData(w, h),
      pixels = image.data;
    const tile = (x, y, k) => {
      const u = (x * k) / w,
        v = (y * k) / h,
        i = u | 0,
        j = v | 0,
        a = smooth(u - i),
        b = smooth(v - j);
      return (
        lerp(
          lerp(hash(i, j), hash((i + 1) % k, j), a),
          lerp(hash(i, (j + 1) % k), hash((i + 1) % k, (j + 1) % k), a),
          b,
        ) - 0.5
      );
    };
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const lane = Math.abs(x / w - 0.5);
        const ruts = divided
          ? Math.abs(Math.min(lane, Math.abs(lane - 4 / 13)) - 0.068)
          : Math.abs(Math.abs(lane - 0.265) - 0.073);
        const value =
          (divided ? 82 : 94) +
          tile(x, y, 8) * 8 +
          tile(x, y, 32) * 8 +
          tile(x, y, 127) * 14 +
          (rand() - 0.5) * 42 +
          (rand() < 0.018 ? rand() * 48 : 0) -
          11 * clamp(1 - ruts / 0.061) -
          15 * smooth((lane - 0.43) / 0.07);
        const k = (x + y * w) * 4;
        pixels[k] = value * 0.95;
        pixels[k + 1] = value * 0.98;
        pixels[k + 2] = value;
        pixels[k + 3] = 255;
      }
    ctx.putImageData(image, 0, 0);
    for (let i = 0; i < 1100; i++) {
      const x = rand() * w,
        y = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,216,.022)' : 'rgba(18,18,20,.035)';
      ctx.fillRect(x, y, 1 + rand() * 4, 10 + rand() * 110);
    }
    for (let j = 0; j < 8; j++) {
      let x = rand() * w,
        y = rand() * h;
      ctx.strokeStyle = 'rgba(19,20,24,.37)';
      ctx.lineWidth = 0.48 + rand() * 0.66;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let i = 0; i < 16; i++) {
        x += (rand() - 0.45) * 18;
        y += rand() * 8;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
  if (texture) asphaltSource[key] = texture;
  return texture;
}
function laneMaterial() {
  return new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}
function checkers(w, paint, index) {
  const cell = (w.width - 1) / 32;
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 32; j++) {
      const l = (j - 16) * cell,
        r = l + cell;
      paint.quad(
        w.at(index + (row * cell) / 2.5, l, 0.017),
        w.at(index + (row * cell) / 2.5, r, 0.017),
        w.at(index + ((row + 1) * cell) / 2.5, r, 0.017),
        w.at(index + ((row + 1) * cell) / 2.5, l, 0.017),
        (row + j) % 2 ? 0x202329 : 0xfaeed6,
      );
    }
}
function doubleYellow(w, paint, lo, hi) {
  for (const x of [-0.16, 0.16])
    strip(w, paint, x - 0.073, x + 0.073, 0.014, 0.014, 0xffc52b, 1, lo, hi);
}

function openRoad(w, roadMat, group, lo, hi, gates, shade) {
  const road = new Batch(true),
    paint = new Batch(),
    half = w.width / 2;
  strip(w, road, -half, half, 0, 0, shade, 8, lo, hi);
  doubleYellow(w, paint, lo, hi);
  for (const x of [0.52 - half, half - 0.52])
    strip(w, paint, x - 0.078, x + 0.078, 0.012, 0.012, 0xfaf5e3, 1, lo, hi);
  for (const i of gates) if (i >= lo && i < hi) checkers(w, paint, i);
  road.add(group, 'Racing surface', roadMat).receiveShadow = true;
  paint.add(group, 'Lane paint and timing lines', w.laneMaterial).receiveShadow = true;
}

function motorway(w) {
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTexture(w.taiwan),
    color: typeof document === 'undefined' ? 0x575859 : 0xffffff,
    vertexColors: true,
    roughness: 0.9,
  });
  if (w.open) {
    w.laneMaterial = laneMaterial();
    return roadMat;
  }
  const COUNT = w.points.length;
  const road = new Batch(true),
    paint = new Batch(),
    land = new Batch();
  const shade = (i) =>
    col(0xffffff).multiplyScalar(
      (1 - 0.81 * w.near(i)) * (0.95 + 0.05 * sin((i * tau * 11) / COUNT)),
    );
  const white = (i) => col(0xfaf5e3).multiplyScalar(1 - 0.72 * w.near(i));
  strip(w, road, -6.5, 6.5, 0, 0, shade, 8);
  if (w.taiwan) {
    // Both carriageways share asphalt and rain. The raised median remains the race limit.
    const sections =
      w.id === 'freeway'
        ? [[0, COUNT]]
        : [
            [0, 1628],
            [3744, COUNT],
          ];
    for (const [lo, hi] of sections) {
      strip(w, road, -21.5, -8.5, 0, 0, shade, 8, lo, hi);
      for (const x of [-21, -9])
        strip(w, paint, x - 0.085, x + 0.085, 0.014, 0.014, x === -9 ? 0xf1b536 : white, 1, lo, hi);
      for (let i = lo; i < hi; i += 4)
        for (const x of [-17, -13])
          paint.quad(
            w.at(i, x - 0.072, 0.014),
            w.at(i, x + 0.072, 0.014),
            w.at(i + 1.6, x + 0.072, 0.014),
            w.at(i + 1.6, x - 0.072, 0.014),
            white(i),
          );
    }
  }
  const asphalt = road.add(w.group, 'Racing surface', roadMat);
  asphalt.receiveShadow = true;
  for (const s of [-1, 1]) {
    const x = s * 5.98;
    strip(
      w,
      paint,
      x - 0.078,
      x + 0.078,
      0.012,
      0.012,
      (w.taiwan || w.id === 'west') && s < 0 ? 0xf6c141 : white,
    );
    if (!w.taiwan)
      strip(w, land, s * 6.49, s * 7.6, -0.02, -0.025, (i) =>
        col(0x74716b).multiplyScalar(0.8 - 0.6 * w.near(i)),
      );
    // The water crossing has a deck in place of the usual soil embankment.
    const banks =
      w.id === 'east'
        ? [
            [0, archStart],
            [archEnd, COUNT],
          ]
        : w.id === 'west'
          ? [
              [0, bayStart],
              [bayEnd, COUNT],
            ]
          : [[0, COUNT]];
    for (const [from, to] of banks) {
      strip(
        w,
        land,
        s * 7.59,
        s * 12.5,
        -0.04,
        -0.36,
        (i) => col(0x92825d).multiplyScalar(0.74 + 0.26 * sin(i * 0.04)),
        1,
        from,
        to,
        w.taiwan ? 4 : 1,
      );
      strip(w, land, s * 12.5, s * 25, -0.36, -2.5, 0x7b7855, 1, from, to, w.taiwan ? 4 : 1);
    }
    if (
      !w.taiwan &&
      w.id !== 'east' &&
      w.id !== 'cape' &&
      w.id !== 'ali' &&
      w.id !== 'hehuan' &&
      w.id !== 'beiyi' &&
      w.id !== 'west'
    )
      for (let i = 0; i < COUNT; i += 2) {
        const curvature = w.right[(i + 7) % COUNT]
          .clone()
          .sub(w.right[w.wrap(i - 7)])
          .length();
        const x1 = s * 6.14,
          x2 = s * 6.91;
        if (curvature > 0.15 && !w.near(i)) {
          const a = w.at(i, x1, 0.023),
            b = w.at(i, x2, 0.064),
            c = w.at(i + 2, x2, 0.064),
            d = w.at(i + 2, x1, 0.023);
          paint.quad(a, b, c, d, i % 4 ? 0xf8efda : 0xc63521);
        }
      }
  }
  if (
    w.id === 'ali' ||
    w.id === 'east' ||
    w.id === 'cape' ||
    w.id === 'hehuan' ||
    w.id === 'beiyi'
  ) {
    doubleYellow(w, paint, 1, COUNT);
  } else
    for (let i = 0; i < COUNT; i += 4) {
      if (!w.taiwan && (i > COUNT - 25 || i < 10)) continue;
      const lanes =
        w.id === 'freeway' || (w.id === 'taiwan' && (i < 1627 || i > 3746)) ? [-2, 2] : [0];
      for (const x of lanes)
        paint.quad(
          w.at(i, x - 0.067, 0.012),
          w.at(i, x + 0.067, 0.012),
          w.at(i + 1.65, x + 0.067, 0.012),
          w.at(i + 1.65, x - 0.067, 0.012),
          white(i),
        );
    }
  if (!w.taiwan) checkers(w, paint, 0);
  if (!w.taiwan)
    for (let i = 0; i < 14; i++) {
      const x = i % 2 ? -2.85 : 2.85,
        k = -2.2 - i * 1.75;
      const line = (a, b, u, v) =>
        paint.quad(
          w.at(a, u, 0.015),
          w.at(a, v, 0.015),
          w.at(b, v, 0.015),
          w.at(b, u, 0.015),
          0xe3dfc8,
        );
      line(k - 0.05, k, x - 1.35, x + 1.35);
      line(k - 0.36, k, x - 1.35, x - 1.23);
      line(k - 0.36, k, x + 1.23, x + 1.35);
    }
  land.add(w.group, 'Gravel verges');
  const lines = paint.add(w.group, 'Lane paint, start and rumble strips', laneMaterial());
  lines.receiveShadow = true;
  if (w.id === 'hehuan') w.laneMaterial = lines.material;
  return roadMat;
}

export function createWorld(scene, id, stage) {
  const w = prepare(scene, id);
  const updates = [];
  const road = motorway(w);
  if (id === 'tw21')
    tw21Scenery(
      w,
      updates,
      {
        buildRoad: openRoad.bind(null, w, road),
        Batch,
        strip,
        box,
        paintTexture,
        forestAtlas,
        treeCards,
        randomSequence,
      },
      stage,
    );
  else if (id === 'cape' || id === 'east')
    capeScenery(
      w,
      updates,
      { Batch, strip, box, paintTexture, forestAtlas, treeCards, randomSequence, bakeTreeShade },
      id === 'east' ? eastZone : null,
    );
  else if (id === 'hehuan')
    alpineScenery(w, updates, {
      Batch,
      strip,
      box,
      paintTexture,
      forestAtlas,
      treeCards,
      randomSequence,
    });
  else if (id === 'ali')
    aliScenery(w, updates, {
      Batch,
      strip,
      box,
      paintTexture,
      forestAtlas,
      treeCards,
      randomSequence,
      bakeTreeShade,
    });
  else if (id === 'beiyi')
    passScenery(w, updates, {
      Batch,
      strip,
      box,
      paintTexture,
      forestAtlas,
      treeCards,
      randomSequence,
      bakeTreeShade,
    });
  else if (id === 'west')
    westScenery(w, updates, {
      Batch,
      strip,
      box,
      paintTexture,
      forestAtlas,
      treeCards,
      randomSequence,
      bakeTreeShade,
    });
  else if (id === 'speed') stripScenery(w, { Batch, strip, paintTexture });
  else if (w.taiwan)
    taiwanScenery(w, updates, {
      Batch,
      strip,
      box,
      paintTexture,
      forestAtlas,
      treeCards,
      randomSequence,
      noise,
      bakeTreeShade,
    });
  else {
    buildPass(w, updates);
    scenery(w, updates);
  }
  atmosphere(w, updates);
  let lastWet;
  return {
    // Keep all physics metadata in sync with the fallback renderer.
    ...w.data,
    id: w.id,
    root: w.group,
    update(s = {}) {
      if (lastWet !== !!s.wet) {
        lastWet = !!s.wet;
        road.roughness = lastWet ? (w.laneMaterial ? 0.55 : 0.34) : 0.89;
        road.color.setScalar(lastWet ? 0.64 : 1);
      }
      if (w.laneMaterial)
        w.laneMaterial.color.setScalar(1 + (s.night || 0) * (lastWet ? 2.1 : 1.2));
      for (const f of updates) f(s);
    },
  };
}

function atmosphere(w, updates) {
  const uniforms = { twilight: { value: 0 }, clock: { value: 0 } };
  const vertexShader = `
  varying vec3 ray;
  void main(){
   vec4 wp=modelMatrix*vec4(position,1.);
   ray=wp.xyz-cameraPosition;
   gl_Position=projectionMatrix*viewMatrix*wp;
  }`;
  const noiseShader = `
   float rnd(vec2 p) {
    vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
   }
   float vn(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);
   }
   float field(vec2 p){
    return .53*vn(p)+.26*vn(p*2.1)+.14*vn(p*4.07)+.07*vn(p*8.3);
   }
   vec3 sunDir(){return normalize(vec3(-.68,mix(.355,.044,twilight),-1.));}
   vec3 horiz(){return mix(vec3(.76,.836,.895),vec3(.28,.186,.239),twilight);}
 `;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2020, 40, 24),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader,
      toneMapped: false,
      fragmentShader: `
   varying vec3 ray;
   uniform float twilight,clock;
   ${noiseShader}
   void main(){
    vec3 d=normalize(ray);
    vec3 sd=sunDir();
    float h=max(0.,d.y),toward=max(0.,dot(d,sd)),a=length(d-sd);
    vec3 zenith=mix(vec3(.056,.24,.525),vec3(.006,.014,.060),twilight);
    vec3 sky=mix(horiz(),zenith,1.-exp(-4.8*h));
    sky+=vec3(.25,.085,.021)*twilight*exp(-12.*h);
    vec2 p=d.xz/(max(h,.001)+.053)+clock*.002;
    p*=vec2(1.1,2.7);
    float cum=field(p*.62)*.81+.19*vn(p*6.);
    float wisps=smoothstep(.45,.775,cum)*smoothstep(.025,.19,h);
    vec3 clouds=mix(vec3(.93,.915,.87),vec3(.47,.286,.235),twilight);
    sky=mix(sky,clouds,wisps*.91);
    sky+=mix(vec3(.25,.235,.18),vec3(.65,.188,.05),twilight)*pow(toward,5.);
    sky+=vec3(1.,.77,.42)*(.68*exp(-a*9.)+1.65*exp(-a*53.)+4.*(1.-smoothstep(.013,.016,a)));
    // Irregular, desaturated silhouettes of the distant mainland.
    vec2 az=normalize(d.xz+vec2(.00001));
    float rise=${w.id === 'tw21' ? '1.22-.32*smoothstep(-.5,.86,az.y)' : w.id === 'ali' ? '1.26-.78*smoothstep(-.82,.83,az.x)' : w.id === 'hehuan' ? '1.24-.53*smoothstep(-.8,.8,az.x)' : w.id === 'beiyi' ? '1.35-1.22*smoothstep(.22,.94,az.x)' : w.id === 'west' ? '.045+.25*smoothstep(-.12,.81,az.x)' : w.id === 'east' ? '.02+1.3*smoothstep(-.11,.68,-az.x+.18*az.y)' : w.id === 'cape' ? '0.06+1.13*smoothstep(-.35,.5,-az.x+.54*az.y)' : w.id === 'taiwan' ? '.07+.6*smoothstep(.15,.79,-az.x)' : '.25+.75*smoothstep(-.87,-.1,az.x)'};
    float b0=rise*(.057+.29*field(az*4.)+.044*field(az*39.)+.016*vn(az*133.))-.04;
    float b1=rise*(.026+.21*field(az*6.+7.)+.035*field(az*21.)+.013*vn(az*113.));
    vec3 haze=mix(vec3(.42,.551,.667),vec3(.077,.088,.163),twilight);
    float art=.72+.19*field(az*18.+h*5.);
    vec3 range=haze*art+vec3(.1,.06,.01)*pow(toward,9.);
    sky=mix(sky,range,1.-smoothstep(b0-.0015,b0+.0004,h));
    sky=mix(sky,haze*art*.76,1.-smoothstep(b1-.0009,b1+.0002,h));
    sky=mix(sky,horiz()*.76,.25*(1.-smoothstep(0.,.12,h)));
    ${
      w.id === 'tw21'
        ? `
    // Forested foothills extend below the horizon, even in a steep descent.
    float foothill=.19*field(az*5.7)+.034*field(az*53.)-.062;
    float canopy=field(az*59.+d.y*27.);
    vec3 fir=mix(vec3(.056,.14,.102),vec3(.022,.03,.059),twilight);
    vec3 valley=mix(fir,haze,.29*smoothstep(-.18,.09,d.y));
    sky=mix(sky,valley*(.78+.47*canopy),1.-smoothstep(foothill-.002,foothill,d.y));`
        : ''
    }
    // Only the timed pass uses twilight above the regular dusk setting.
    sky=mix(sky,sky*vec3(.115,.23,.45),smoothstep(.85,.94,twilight));
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`,
    }),
  );
  sky.name = 'Alpenglow · layered sky';
  sky.renderOrder = 10;
  sky.frustumCulled = false;
  w.group.add(sky);
  updates.push(({ time = 0, night = 0, position }) => {
    uniforms.twilight.value = clamp(+night);
    uniforms.clock.value = time;
    if (position) sky.position.copy(position);
  });
  if (w.id === 'tw21') return;
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(4300, 4300),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      toneMapped: false,
      fragmentShader: `
   varying vec3 ray;uniform float twilight,clock;
   ${noiseShader}
   void main(){
    float dist=length(ray);
    vec3 d=normalize(ray);
    vec2 p=(ray.xz+cameraPosition.xz)*vec2(.14,.76);
    float waves=vn(p+clock*.47)+.5*vn(p*2.31-clock*.69)+.22*vn(p*5.1+clock*.6);
    float fade=smoothstep(120.,910.,dist);
    vec3 blue=mix(vec3(.013,.25,.323),vec3(.009,.032,.087),twilight);
    vec3 farsea=mix(vec3(.182,.363,.509),vec3(.054,.077,.142),twilight);
    vec3 finalColor=mix(blue,farsea,smoothstep(0.,500.,dist))*(.78+.29*waves);
    vec3 reflected=reflect(d,normalize(vec3((waves-.86)*.048,1.,(waves-.86)*.067)));
    float shine=pow(max(0.,dot(reflected,sunDir())),132.);
    finalColor+=vec3(1.,.77,.43)*shine*(.5+smoothstep(.78,1.5,waves)*2.4);
    finalColor=mix(finalColor,horiz()*.60,fade*.62);
    ${
      w.id === 'ali' || w.id === 'hehuan'
        ? `
    float billow=field((ray.xz+cameraPosition.xz)*.011+clock*.012);
    vec3 cloud=mix(vec3(.74,.81,.88),vec3(.24,.17,.22),twilight);
    finalColor=mix(cloud*(.72+.52*billow),horiz()*.67,fade);`
        : ''
    }
    finalColor*=mix(vec3(1.),vec3(.14,.27,.51),smoothstep(.85,.94,twilight));
    gl_FragColor=vec4(finalColor,1.);
    #include <colorspace_fragment>
   }`,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = w.id === 'east' || w.id === 'west' || w.id === 'cape' ? -5 : -16;
  sea.name =
    w.id === 'east'
      ? '太平洋'
      : w.id === 'cape'
        ? '東北角海岸'
        : w.taiwan
          ? 'Pacific Ocean & Taiwan Strait'
          : 'Ligurian Sea';
  if (w.id === 'ali' || w.id === 'hehuan') sea.name = '高山雲海';
  w.group.add(sea);
  updates.push(({ position }) => {
    if (position) sea.position.set(position.x, sea.position.y, position.z);
  });
}

// Local ground cells use the closest centreline height. The island falls
// into the sea at its west and south edges, while the east ridge rises inland.
function terrain(w) {
  const land = new Batch(),
    rng = randomSequence(16385),
    step = 8;
  const nx = 235,
    nz = 254;
  const base = new Float32Array(nx * nz);
  const moor = new THREE.Color(0x90955a),
    brown = new THREE.Color(0x97856c),
    ridge = new THREE.Color(0x626f4b);
  const lim = COUNT;
  for (let iz = 0; iz < nz; iz++)
    for (let ix = 0; ix < nx; ix++) {
      const x = (ix - 32) * step,
        z = (iz - 128) * step;
      let best = Infinity,
        k = 0;
      for (let j = 0; j < lim; j += 2) {
        const p = w.points[j],
          dx = x - p.x,
          dz = z - p.z,
          dd = dx * dx + dz * dz;
        if (dd < best) {
          k = j;
          best = dd;
        }
      }
      const pt = w.points[k],
        n = w.right[k],
        sg = (x - pt.x) * n.x + (z - pt.z) * n.z;
      const d = Math.sqrt(best),
        a = clamp((d - 16) / 45);
      const m = noise(x * 0.0052, z * 0.0052),
        rock = noise(x * 0.018, z * 0.018),
        jag = noise(x * 0.055, z * 0.055);
      const inner = sg > 0;
      const mountain = inner ? 1 : smooth((x - 340) / 430) * smooth((580 - z) / 350);
      const relief = 0.37 + 0.77 * m + 0.37 * rock + 0.15 * jag;
      const high = clamp((d - 16) / 245) * 212 * relief;
      const low = -(d - 14) * (0.55 + 0.32 * rock);
      const y = pt.y - 1.7 + a * lerp(low, high, mountain) - Math.max(0, 17 - d) * 0.17;
      base[iz * nx + ix] = y;
      const tint = moor
        .clone()
        .lerp(ridge, clamp(0.25 + rock * 0.72 - m * 0.45))
        .lerp(brown, clamp((y - 58) / 96 + 0.52 * rock));
      tint.multiplyScalar(0.71 + 0.22 * jag + 0.18 * rng());
      const i = land.put(new V(x, y, z), tint);
      if (ix && iz && Math.max(y, base[i - 1], base[i - nx], base[i - nx - 1]) >= -16)
        land.faces(i - nx - 1, i - 1, i, i - nx);
    }
  land.add(
    w.group,
    'Island relief',
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  return (x, z) => {
    const a = x / step + 32,
      b = z / step + 128,
      i = Math.floor(a),
      j = Math.floor(b);
    if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return -50;
    const k = j * nx + i;
    return lerp(
      lerp(base[k], base[k + 1], a - i),
      lerp(base[k + nx], base[k + nx + 1], a - i),
      b - j,
    );
  };
}

function scenery(w, updates) {
  const height = terrain(w);
  populate(w, height, updates);
}

// A rigid box aligned to the local tangent, including sloped road verges.
function box(w, b, i, x, y, sx, sy, sz, color, skipTop = false) {
  const dx = sx * 0.5,
    di = sz * 0.2,
    m = y + sy;
  const a = w.at(i - di, x - dx, y),
    c = w.at(i + di, x + dx, y);
  const p = w.at(i - di, x + dx, y),
    q = w.at(i + di, x - dx, y);
  const A = w.at(i - di, x - dx, m),
    C = w.at(i + di, x + dx, m);
  const P = w.at(i - di, x + dx, m),
    Q = w.at(i + di, x - dx, m);
  b.quad(a, p, P, A, color);
  b.quad(p, c, C, P, color);
  b.quad(c, q, Q, C, color);
  b.quad(q, a, A, Q, color);
  if (!skipTop) b.quad(A, P, C, Q, color);
}
function panelTexture(w, i, x, y, sx, sy, map, label) {
  const b = new Batch(true);
  b.quad(
    w.at(i, x - sx * 0.5, y),
    w.at(i, x + sx * 0.5, y),
    w.at(i, x + sx * 0.5, y + sy),
    w.at(i, x - sx * 0.5, y + sy),
    0xffffff,
  );
  return b.add(
    w.group,
    label,
    new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false }),
  );
}
function ink(ctx, text, x, y, fs, color, italic = false) {
  ctx.fillStyle = color;
  ctx.font = (italic ? 'italic ' : '') + '900 ' + fs + 'px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
function signTexture(text, arrow = 0) {
  return paintTexture(256, 192, (c, X, Y) => {
    c.fillStyle = '#182330';
    c.fillRect(0, 0, X, Y);
    if (arrow) {
      c.fillStyle = '#fbbb3f';
      if (arrow < 0) {
        c.translate(X, 0);
        c.scale(-1, 1);
      }
      for (const b of [-26, 100]) {
        c.beginPath();
        c.moveTo(b, -4);
        c.lineTo(b + 65, -4);
        c.lineTo(b + 149, 96);
        c.lineTo(b + 65, 196);
        c.lineTo(b, 196);
        c.lineTo(b + 84, 96);
        c.fill();
      }
    } else {
      c.fillStyle = '#f3f0e8';
      c.fillRect(7, 7, 242, 178);
      c.fillStyle = '#e74623';
      c.fillRect(7, 155, 242, 30);
      ink(c, text, 128, 90, text.length === 3 ? 116 : 126, '#15202b');
    }
  });
}
function gateTexture() {
  return paintTexture(2048, 256, (c, X, Y) => {
    c.fillStyle = '#111b25';
    c.fillRect(0, 0, X, Y);
    c.fillStyle = '#f95f22';
    c.fillRect(0, Y - 11, X, 11);
    c.fillStyle = '#eaece6';
    c.fillRect(0, 0, X, 5);
    for (const x of [18, 1642]) {
      for (let k = 0; k < 9; k++) {
        c.fillStyle = k % 2 ? '#f6f1e4' : '#ff6127';
        c.beginPath();
        const p = x + k * 37;
        c.moveTo(p, 194);
        c.lineTo(p + 22, 194);
        c.lineTo(p + 89, 47);
        c.lineTo(p + 67, 47);
        c.fill();
      }
    }
    ink(c, 'RIVIERA', 805, 135, 170, '#f8f7f3', true);
    ink(c, 'CORSA', 1388, 135, 162, '#ff7437', true);
  });
}
function buildPass(w, updates) {
  const walls = new Batch(),
    fixtures = new Batch(),
    reflectors = new Batch(),
    truss = new Batch();
  for (const s of [-1, 1]) {
    // Folded galvanized steel with separate upper and lower edges.
    const profile = [
      [7.53, 0.38, 0x525c62],
      [7.35, 0.47, 0xadb6b9],
      [7.35, 0.55, 0x778288],
      [7.45, 0.64, 0x515d65],
      [7.35, 0.72, 0xadb6b9],
      [7.35, 0.8, 0x939aa0],
      [7.52, 0.87, 0xe7e6df],
    ];
    for (let j = 0; j < profile.length - 1; j++) {
      const [x, y] = profile[j],
        [X, Y, c] = profile[j + 1];
      for (const [a, b] of [
        [0, T0],
        [T1, COUNT],
      ])
        strip(w, walls, s * x, s * X, y, Y, c, 1, a, b, 2);
    }
    for (let i = 0; i < COUNT; i += 2) {
      if (i >= T0 && i < T1) continue;
      box(w, fixtures, i, s * 7.56, -0.12, 0.125, 1.02, 0.18, 0x5a6164, true);
      if (i % 8 === 0) {
        box(w, fixtures, i, s * 7.55, 0.83, 0.19, 0.44, 0.13, 0xeee8d9);
        box(w, fixtures, i, s * 7.55, 1, 0.2, 0.2, 0.14, 0x323635);
        const x = s * 7.55;
        reflectors.quad(
          w.at(i - 0.03, x - 0.057, 1.025),
          w.at(i - 0.03, x + 0.057, 1.025),
          w.at(i - 0.03, x + 0.057, 1.155),
          w.at(i - 0.03, x - 0.057, 1.155),
          s > 0 ? 0xf74121 : 0xfff6ce,
        );
      }
    }
  }
  walls.add(
    w.group,
    'Folded steel guardrails',
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  reflectors.add(
    w.group,
    'Cats eyes',
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  const chevron = [signTexture('', -1), signTexture('', 1)],
    boards = [new Batch(true), new Batch(true)];
  const distances = ['150', '100', '50'].map((t) => [signTexture(t), new Batch(true)]);
  // Curve direction is evaluated from the route, never from a duplicate path.
  const apexes = [
    149, 185, 260, 410, 479, 626, 702, 742, 854, 1070, 1143, 1201, 1258, 1368, 1459, 1631, 1715,
  ];
  apexes.forEach((i) => {
    const A = w.points[i - 14],
      B = w.points[i],
      C = w.points[i + 14];
    const s = B.clone().sub(A).cross(C.clone().sub(B)).y < 0 ? 1 : -1;
    for (let j = -9; j <= 12; j += 7) {
      const k = i + j;
      if (k > T0 - 8 && k < T1 + 3) continue;
      const x = -s * 8.05,
        y = 1.15;
      box(w, fixtures, k, x, -0.08, 0.09, 1.8, 0.09, 0x93989c);
      boards[s > 0 ? 1 : 0].quad(
        w.at(k, x - 0.8, y),
        w.at(k, x + 0.8, y),
        w.at(k, x + 0.8, y + 1.2),
        w.at(k, x - 0.8, y + 1.2),
        0xffffff,
      );
    }
    if (![149, 410, 702, 854, 1070, 1201, 1368, 1631, 1715].includes(i)) return;
    for (let j = 0; j < 3; j++) {
      const k = i - 60 + 20 * j;
      const x = -s * 8.1;
      box(w, fixtures, k, x, -0.1, 0.105, 1.45, 0.1, 0x878d91);
      distances[j][1].quad(
        w.at(k, x - 0.75, 1.22),
        w.at(k, x + 0.75, 1.22),
        w.at(k, x + 0.75, 2.35),
        w.at(k, x - 0.75, 2.35),
        0xffffff,
      );
    }
  });
  const frontSigns = ([map, b], label) =>
    b.add(
      w.group,
      label,
      new THREE.MeshBasicMaterial({ map, toneMapped: false, side: THREE.DoubleSide }),
    );
  boards.forEach((b, j) => frontSigns([chevron[j], b], 'Curve arrows'));
  distances.forEach((pair) => frontSigns(pair, 'Braking distance'));
  const gate = gateTexture();
  for (const i of [24, 650, 1250]) {
    for (const s of [-1, 1]) {
      box(w, truss, i, 8.25 * s, -0.18, 0.72, 7.88, 1.36, 0x21262d);
      box(w, truss, i, 8.25 * s, 0.08, 0.97, 2, 1.52, 0xd85527);
      for (let j = 0; j < 3; j++)
        box(w, truss, i, 8.25 * s, 2.6 + j * 0.31, 0.76, 0.135, 1.46, 0xced1cb);
    }
    box(w, truss, i, 0, 5.55, 17.22, 2.15, 1.47, 0x14181c);
    panelTexture(w, i - 0.32, 0, 5.55, 17.23, 2.15, gate, 'Riviera Corsa timing bridge');
  }
  truss.add(w.group, 'Timing gantries').castShadow = true;
  fixtures.add(w.group, 'Steel fencing posts');
  tunnel(w, updates);
}
function tunnel(w) {
  const shell = new Batch(),
    lights = new Batch(),
    facade = new Batch(),
    detail = new Batch();
  // A continuous vault, structural ribs, traffic-yellow guide line and
  // emergency markers. Its entrances stay open from both directions.
  const arch = [
    [-7.58, -0.18],
    [-7.58, 1.05],
    [-7.58, 3.72],
    [-7.04, 5.27],
    [-5.98, 6.64],
    [-4.48, 7.51],
    [-2, 8.12],
    [0, 8.23],
    [2, 8.12],
    [4.48, 7.51],
    [5.98, 6.64],
    [7.04, 5.27],
    [7.58, 3.72],
    [7.58, 1.05],
    [7.58, -0.18],
  ];
  const tone = [0x383b40, 0x827c72, 0x646666, 0x444747, 0x3c3937, 0x312e2c, 0x25282d];
  for (let j = 0; j < arch.length - 1; j++) {
    const [x, y] = arch[j],
      [X, Y] = arch[j + 1];
    const shade = (i) =>
      col(tone[Math.min(j, arch.length - 2 - j)]).multiplyScalar(
        0.75 + 0.49 * Math.cos(i * 1.57 - 1.57) ** 2,
      );
    strip(w, shell, x, X, y, Y, shade, 1, T0, T1);
    for (let k = T0; k <= T1; k += 6) {
      detail.quad(
        w.at(k - 0.05, x * 0.992, y * 0.992),
        w.at(k - 0.05, X * 0.992, Y * 0.992),
        w.at(k + 0.05, X * 0.992, Y * 0.992),
        w.at(k + 0.05, x * 0.992, y * 0.992),
        0x2f3438,
      );
    }
    for (const k of [T0, T1]) {
      const a = w.at(k, x, y),
        b = w.at(k, X, Y),
        c = w.at(k, X * 1.42, Y * 1.42),
        d = w.at(k, x * 1.42, y * 1.42);
      facade.quad(a, b, c, d, 0x9b9b8d);
      const f = k + (k === T0 ? -0.032 : 0.032);
      facade.quad(
        w.at(f, x * 1.03, y * 1.03),
        w.at(f, X * 1.03, Y * 1.03),
        w.at(f, X * 1.1, Y * 1.1),
        w.at(f, x * 1.1, y * 1.1),
        0xf4b849,
      );
      facade.quad(
        w.at(f, x * 1.13, y * 1.13),
        w.at(f, X * 1.13, Y * 1.13),
        w.at(f, X * 1.17, Y * 1.17),
        w.at(f, x * 1.17, y * 1.17),
        0x414749,
      );
    }
    strip(w, facade, x * 1.42, X * 1.42, y * 1.42, Y * 1.42, 0x77776c, 1, T0, T1);
  }
  for (const s of [-1, 1]) {
    strip(w, shell, 7.35 * s, 7.35 * s, -0.06, 0.82, 0x676a65, 1, T0, T1);
    strip(w, shell, 7.35 * s, 7.59 * s, 0.82, 0.82, 0xb9b29e, 1, T0, T1);
    strip(w, lights, 7.54 * s, 7.54 * s, 1.22, 1.39, 0xfcae4d, 1, T0, T1);
    strip(w, detail, 3.4 * s, 3.87 * s, 7.53, 7.44, 0x282828, 1, T0, T1);
    for (let i = T0; i < T1; i += 4) {
      strip(w, lights, 3.43 * s, 3.8 * s, 7.48, 7.39, 0xffefc5, 1, i, i + 2);
      strip(w, lights, 7.29 * s, 7.29 * s, 0.47, 0.66, 0xffce75, 1, i, i + 0.75, 0.75);
    }
    for (let i = T0 + 10; i < T1; i += 20) {
      box(w, detail, i, 7.49 * s, 0.84, 0.12, 2.45, 1.65, 0x304d47);
      box(w, lights, i, 7.48 * s, 3.46, 0.17, 0.32, 1.84, 0x3affac);
    }
  }
  // A continuous bank down to grade on both sides of the arch. Use the
  // same edge vertices for the cut faces to avoid a rim of sky at the portals.
  const roof = (k, x) =>
    w.at(k, x, 12.5 + sin(((k - T0) * Math.PI) / (T1 - T0)) * 24 + 4 * noise(k * 0.33, x * 0.23));
  for (let i = T0; i < T1; i++) {
    for (let x = -18; x < 18; x += 3) {
      facade.quad(roof(i, x), roof(i, x + 3), roof(i + 1, x + 3), roof(i + 1, x), 0x555c3d);
    }
    for (const s of [-1, 1]) {
      facade.quad(
        roof(i, s * 18),
        roof(i + 1, s * 18),
        w.at(i + 1, s * 28, -4),
        w.at(i, s * 28, -4),
        0x555c3d,
      );
    }
  }
  for (const k of [T0, T1]) {
    const t = k + (k === T0 ? 0.2 : -0.2);
    for (let x = -18; x < 18; x += 3) {
      const q = col(0x74634f).multiplyScalar(0.76 + hash(k, x) * 0.48);
      facade.quad(roof(k, x), roof(k, x + 3), w.at(t, x + 3, 9), w.at(t, x, 9), q);
    }
    for (const s of [-1, 1]) {
      facade.quad(
        w.at(t, s * 9, 9),
        w.at(t, s * 18, 9),
        w.at(t, s * 18, -1),
        w.at(t, s * 9, -1),
        0x675b4a,
      );
      facade.quad(
        roof(k, 18 * s),
        w.at(k, s * 28, -4),
        w.at(t, s * 18, -1),
        w.at(t, s * 18, 9),
        0x756a51,
      );
    }
  }
  facade.add(w.group, 'Galleria · entrance stone');
  shell.add(w.group, 'Galleria · arched vault');
  detail.add(w.group, 'Galleria · ribs and exits');
  lights.add(
    w.group,
    'Galleria · sodium luminaires',
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }),
  );
}

// Hand-grown foliage silhouettes. Each of the eight UV cells contains a
// different species/seed. Two intersecting leaf walls give close trees depth;
// whole stands share one alpha-tested atlas and one buffer.
function forestAtlas() {
  if (forestSource) return forestSource.clone();
  const texture = paintTexture(2048, 1024, (ctx) => {
    const rnd = randomSequence(967);
    const palette = [
      ['#142d26', '#263b2a', '#384e2d', '#4d693b', '#668042'],
      ['#273323', '#3b4827', '#50613a', '#71814a', '#8d9649'],
      ['#1e3527', '#283828', '#425532', '#617242', '#758642'],
      ['#14261e', '#263327', '#394326', '#474f2b', '#616038'],
    ];
    for (let cell = 0; cell < 8; cell++) {
      ctx.save();
      ctx.translate((cell % 4) * 512, Math.floor(cell / 4) * 512);
      ctx.beginPath();
      ctx.rect(3, 3, 506, 506);
      ctx.clip();
      const pal = palette[cell % 4];
      const limb = (x1, y1, x2, y2, thick, tone) => {
        ctx.strokeStyle = tone;
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      };
      const tuft = (x, y, r, ry, contrast, density) => {
        for (let k = 0; k < density; k++) {
          const a = tau * rnd(),
            z = Math.sqrt(rnd());
          const X = x + cos(a) * r * z,
            Y = y + sin(a) * ry * z;
          const value = Math.floor(
            clamp(contrast + 0.3 - (1.04 * (Y - y)) / ry - 1.08 * rnd(), 0, 4),
          );
          ctx.fillStyle = pal[value];
          ctx.beginPath();
          ctx.ellipse(X, Y, 2 + rnd() * 5, 1 + rnd() * 4, rnd() * 2, 0, tau);
          ctx.fill();
        }
      };
      const spine = (x, y, Y, r) => {
        for (let k = 0; k < 17; k++) {
          const f = k / 17,
            f2 = (k + 1) / 17;
          limb(
            256 + (x - 256) * f,
            lerp(Y, y, f),
            256 + (x - 256) * f2,
            lerp(Y, y, f2),
            r * (1 - f * 0.84),
            '#473828',
          );
          limb(
            256 + (x - 256) * f - r * 0.25 * (1 - f),
            lerp(Y, y, f),
            256 + (x - 256) * f2 - r * 0.25 * (1 - f2),
            lerp(Y, y, f2),
            r * 0.26 * (1 - f),
            '#7d6846',
          );
        }
      };
      if (cell === 0 || cell === 1) {
        // Broad, flattened crown of a stone pine.
        const x = 217 + 80 * rnd();
        spine(x, 140, 509, 19);
        const heads = [];
        for (let j = 0; j < 26; j++) {
          const X = 52 + rnd() * 378,
            Y = 58 + rnd() * 98 + Math.abs(X - 244) * 0.29;
          limb(260, 245 + rnd() * 100, X, Y, 5 + rnd() * 4, '#4d3d2c');
          heads.push([X, Y, 33 + rnd() * 31, 29 + rnd() * 29]);
        }
        heads.sort((a, b) => b[1] - a[1]);
        heads.forEach(([X, Y, r, l]) => tuft(X, Y, r, l, 2.9 - (Y - 70) / 125, 265));
      } else if (cell === 2 || cell === 3) {
        // Tapered Alpine conifers with articulated branch tiers.
        spine(260, 12, 509, 19);
        for (let i = 40; i >= 0; i--) {
          const f = i / 40,
            y = 18 + f * 364;
          for (const sign of [-1, 1]) {
            const width = (f * 158 + 13) * (0.62 + rnd() * 0.5);
            const drop = width * (0.13 + rnd() * 0.32);
            limb(255, y, 255 + sign * width, y + drop, 3, '#35402a');
            for (let k = 0; k < 6; k++)
              tuft(
                255 + sign * (k / 5) * width,
                y + (drop * k) / 5,
                width * 0.18 + 3,
                9 + rnd() * 7,
                2.75 - 0.5 * f + 0.8 * rnd(),
                41,
              );
          }
        }
      } else if (cell === 4 || cell === 5) {
        spine(254, 9, 509, 29);
        for (let i = 56; i >= 0; i--) {
          const f = i / 57;
          const wid = 85 * Math.sqrt(f) * (2 - f) * (1 - 0.63 * Math.pow(f, 8));
          tuft(256 + 19 * sin(f * 6), 24 + 411 * f, wid + 5, 16 + rnd() * 12, 2 + rnd(), 230);
        }
      } else {
        for (let j = 0; j < 36; j++) {
          const X = 55 + rnd() * 396;
          const Y = 425 - rnd() * 243 + Math.abs(X - 254) * 0.23;
          limb(245, 509, X, Y, 4, '#685632');
          tuft(X, Y, 38 + rnd() * 33, 51 + rnd() * 61, 1.5 + (442 - Y) / 115, 367);
        }
      }
      ctx.restore();
    }
  });
  if (texture) forestSource = texture;
  return texture;
}
function treeCards(batch, p, cell, ht, width, seed, brightness, full = true) {
  const u = (cell % 4) / 4,
    v = cell < 4 ? 0.5 : 0;
  const base = col(0x919193).multiplyScalar(brightness),
    top = col(0xffffff).multiplyScalar(brightness);
  for (let k = 0; k < (full ? 2 : 1); k++) {
    const a = seed + Math.PI * 0.5 * k,
      dx = width * 0.5 * cos(a),
      dz = width * 0.5 * sin(a);
    const L = p.clone().add(new V(-dx, 0, -dz)),
      R = p.clone().add(new V(dx, 0, dz));
    batch.faces(
      batch.put(L, base, u + 0.001, v + 0.003),
      batch.put(R, base, u + 0.249, v + 0.003),
      batch.put(R.add(new V(0, ht, 0)), top, u + 0.249, v + 0.498),
      batch.put(L.add(new V(0, ht, 0)), top, u + 0.001, v + 0.498),
    );
  }
}
function populate(w, height, updates) {
  const rnd = randomSequence(72303),
    plants = [];
  const tints = [0x85775f, 0x887761, 0x706b5f, 0x736a59, 0xa0947c, 0x8e8368];
  const wall = new Batch(),
    trees = new Batch(true),
    groundCover = new Batch(true);
  // Broad stretches of exposed stone with strata sloping around the curves.
  for (const [i0, i1, S, hmax] of [
    [97, 223, 1, 18],
    [284, 378, 1, 12],
    [391, 501, 1, 23],
    [466, 501, -1, 19],
    [619, 711, -1, 18],
    [619, 663, 1, 13],
    [778, 875, 1, 12],
    [886, 1002, -1, 16],
    [1067, 1139, 1, 15],
    [1385, 1485, 1, 12],
    [1534, 1608, 1, 8],
    [1674, 1758, 1, 15],
  ]) {
    const N = 5,
      rows = [];
    for (let i = i0; i <= i1; i++) {
      const ease = smooth((i - i0) / 11) * smooth((i1 - i) / 13);
      const h = hmax * (0.41 + 0.52 * noise(i * 0.048, hmax) + 0.36 * noise(i * 0.16, 4)) * ease;
      const offset = 9.8 + 1.7 * sin(i * 0.143) + 0.7 * noise(i * 0.8, 7);
      const row = [];
      for (let j = 0; j <= N; j++) {
        const frac = j / N;
        const x = offset + frac * 7.8 + (rnd() - 0.35) * 1.4;
        const y = j === 0 ? -1.7 : h * (frac + 0.09 * sin(i * 0.17 + j) + rnd() * 0.108);
        row.push(w.at(i, S * x, y));
      }
      row.push(w.at(i, S * (offset + 14), -0.8));
      if (i > i0) {
        for (let j = 0; j <= N; j++) {
          const c = col(tints[Math.floor(noise(i * 0.18, j * 6) * tints.length)]).multiplyScalar(
            0.69 + 0.37 * rnd(),
          );
          if (j === N) c.set(0x626839);
          wall.quad(rows.at(-1)[j], rows.at(-1)[j + 1], row[j + 1], row[j], c);
        }
      }
      if (h > 3 && rnd() < 0.55) {
        const pt = row[N].clone();
        pt.y -= 0.84;
        const size = 4 + 6 * rnd();
        treeCards(trees, pt, 2 + (i % 2), size, size * 0.85, rnd() * tau, 0.8 + rnd() * 0.39);
      }
      rows.push(row);
    }
  }
  wall.add(
    w.group,
    'Cut limestone strata',
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      flatShading: true,
    }),
  );
  // Forests on mountain slopes. Exclude the road and tunnel from all patches.
  for (let i = 0; i < 4650; i++) {
    const x = -120 + 1580 * rnd(),
      z = -845 + 1690 * rnd(),
      y = height(x, z);
    if (y < 0 || noise(x * 0.009, z * 0.009) < 0.32) continue;
    let d = 1e6;
    for (let k = 0; k < COUNT; k += 4) {
      const m = w.points[k],
        dx = x - m.x,
        dz = z - m.z;
      d = Math.min(d, dx * dx + dz * dz);
    }
    if (d < 29 * 29) continue;
    const ht = 8 + 19 * rnd();
    treeCards(
      trees,
      new V(x, y - 3.4, z),
      2 + (i % 2),
      ht,
      ht * (0.58 + 0.28 * rnd()),
      rnd() * tau,
      0.79 + 0.57 * rnd(),
    );
  }
  for (let i = 0; i < COUNT; i++) {
    if (i >= T0 - 4 && i < T1 + 3) continue;
    for (const s of [-1, 1]) {
      const nearPit = s === 1 && (i > COUNT - 46 || i < 62);
      if (nearPit) continue;
      if (rnd() < 0.82) {
        const h = 0.65 + 3.45 * Math.pow(rnd(), 2);
        treeCards(
          groundCover,
          w.at(i + rnd(), s * (8.9 + 7 * rnd()), -0.67),
          6 + (i % 2),
          h,
          h * 1.72,
          rnd() * tau,
          0.68 + rnd() * 0.58,
        );
      }
      if (i % 3 !== 0) continue;
      const seaward = s < 0 && (i < 380 || i > 1240);
      if (seaward && ((i > 115 && i < 245) || (i > 1300 && i < 1630) || rnd() < 0.72)) continue;
      const factor = rnd(),
        cypress = factor < 0.39;
      const kind = cypress ? 4 + (i % 2) : i > 375 && i < 1200 ? 2 + (i % 2) : i % 2;
      const x = s * (11.2 + 5 * rnd()),
        h = 6.5 + 9.5 * rnd();
      const a = w.at(i, x, -1.15);
      treeCards(trees, a, kind, h, cypress ? h * 0.62 : h * 0.88, rnd() * tau, 0.75 + 0.48 * rnd());
      plants.push({ i, x, h, kind });
    }
  }
  const atlas = forestAtlas();
  const material = new THREE.MeshBasicMaterial({
    map: atlas,
    alphaTest: 0.51,
    vertexColors: true,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  if (atlas) {
    bakeTreeShade(w, atlas, plants, updates);
    trees.add(w.group, 'Cypress, stone pine and fir', material);
    groundCover.add(w.group, 'Sage and brush', material);
    updates.push(({ night = 0 }) =>
      material.color.setRGB(1 - 0.7 * night, 1 - 0.66 * night, 1 - 0.55 * night),
    );
  }
  village(w, height, updates);
}

// Trackside paddock, lookout village and marina. No image or model downloads.
function village(w, height, updates) {
  const architectural = new Batch(),
    glass = new Batch(),
    rails = new Batch(),
    lighting = new Batch(),
    houses = new Batch(),
    ribbons = new Batch();
  const rnd = randomSequence(91271);
  const wall = (i, x, y, sx, sy, sz, c) => box(w, architectural, i, x, y, sx, sy, sz, c);
  const pane = (i, x, y, sx, sy, sz, c) => box(w, glass, i, x, y, sx, sy, sz, c);
  const lit = (i, x, y, sx, sy, sz, c) => box(w, lighting, i, x, y, sx, sy, sz, c);
  // Cantilevered paddock roof with a shaded lower service floor.
  for (let j = 0; j < 16; j++) {
    const i = -20 + j * 3.2;
    wall(i, 21, -2, 14, 6.36, 8.1, 0x888985);
    wall(i, 17.7, 4.15, 16.9, 0.65, 8.12, 0xf0eee7);
    wall(i, 17.7, 4.03, 16.92, 0.17, 8.1, 0x25292d);
    wall(i, 16, 4.59, 6, 0.48, 8.06, 0xbdbab5);
    wall(i, 12.32, -0.32, 0.49, 4.57, 0.56, 0x45464b);
    wall(i, 13.91, 0, 0.33, 3.62, 6.68, 0x25282b);
    wall(i, 13.81, 0.12, 0.35, 3.23, 6.4, 0x414853);
    for (let k = 1; k < 10; k++) wall(i, 13.62, 0.12 + k * 0.31, 0.065, 0.038, 6.4, 0x292e33);
    wall(i, 13.58, 3.48, 0.12, 0.42, 6.46, 0xea571e);
    pane(i, 17.5, 5, 6, 2.7, 8.05, 0x3c5669);
    for (let q = 0; q < 4; q++) wall(i - 1.6 + 0.8 * q, 14.43, 5, 0.14, 2.7, 0.11, 0x272c30);
    wall(i, 17.3, 7.7, 12.2, 0.36, 8.1, 0xe1dfd7);
    wall(i, 17.3, 7.61, 12.25, 0.13, 8.1, 0x313338);
    lit(i, 13.42, 3.83, 0.18, 0.05, 5, 0xffe9ca);
    for (const y of [5.26, 5.69, 5.98]) wall(i, 10.55, y, 0.061, 0.06, 8.15, 0x5d6972);
    for (let m = 0; m < 4; m++) wall(i - 1.2 + 0.8 * m, 10.55, 4.77, 0.07, 1.23, 0.07, 0x5d6972);
    if (j % 2 === 0) {
      const x = 11.9,
        l = 6 + rnd() * 0.6;
      wall(i, x, 8, 0.072, l, 0.072, 0x4c535a);
      const a = w.at(i, x, 7.95 + l),
        b = w.at(i - 0.33, x + 0.08, 7.87 + l),
        c = w.at(i - 0.71, x - 0.14, 7.86 + l);
      const d = w.at(i - 1, x + 0.21, 7.82 + l);
      for (const [q, r] of [
        [a, b],
        [b, c],
        [c, d],
      ]) {
        ribbons.quad(
          q,
          r,
          r.clone().add(new V(0, -1.27, 0)),
          q.clone().add(new V(0, -1.27, 0)),
          j % 4 ? 0xff6b2a : 0x24323a,
        );
      }
    }
  }
  for (let i = 0; i < COUNT; i += 14) {
    if (
      (i >= T0 - 8 && i < T1 + 9) ||
      (i > 99 && i < 440) ||
      (i > 780 && i < 1070) ||
      (i > 1262 && i < 1578)
    )
      continue;
    const s = i % 28 ? 1 : -1;
    const x = s * 8.72;
    box(w, rails, i, x, -0.4, 0.122, 8.14, 0.122, 0x454e55);
    box(w, rails, i, x, 0.04, 0.24, 1.5, 0.24, 0x6e706e);
    box(w, rails, i, s * 7.3, 7.66, 3.04, 0.16, 0.17, 0x454e55);
    box(w, rails, i, s * 5.84, 7.58, 1.15, 0.21, 0.48, 0x373d45);
    lit(i, s * 5.84, 7.53, 0.99, 0.06, 0.42, 0xffe5af);
  }
  // Small coastal hamlets. The building bases follow the sampled island.
  for (const [cx, cz] of [
    [267, -396],
    [510, 545],
    [804, 381],
    [1044, 196],
    [137, 289],
    [625, -362],
  ]) {
    for (let j = -4; j <= 4; j++)
      for (let k = -3; k <= 3; k++) {
        if (rnd() < 0.45) continue;
        const x = cx + j * 21 + rnd() * 3,
          z = cz + k * 19 + rnd() * 3;
        let dist = Infinity;
        for (let n = 0; n < COUNT; n += 4) {
          const p = w.points[n],
            d = (p.x - x) ** 2 + (p.z - z) ** 2;
          dist = Math.min(dist, d);
        }
        if (dist < 1600) continue;
        const ground = height(x, z);
        if (ground < -6) continue;
        const a = 4 + rnd() * 3,
          b = 4 + rnd() * 2;
        const H = ground + 5 + Math.floor(rnd() * 3) * 3.3;
        const v = (u, q, h) => new V(x + u, h, z + q);
        const mat = [0xd0af7c, 0xe6d8b7, 0xb86f48, 0xd99c6f, 0xd4c39f][Math.floor(rnd() * 5)];
        const roof = col(0xb66140).multiplyScalar(0.62 + rnd() * 0.51);
        for (const s of [-1, 1]) {
          const c0 = v(-a, s * b, H),
            c1 = v(a, s * b, H);
          houses.quad(v(-a, s * b, ground - 8), v(a, s * b, ground - 8), c1, c0, mat);
          houses.quad(
            v(s * a, -b, ground - 8),
            v(s * a, b, ground - 8),
            v(s * a, b, H),
            v(s * a, -b, H),
            mat,
          );
          houses.quad(c0, c1, v(a * 0.91, 0, H + 2.2), v(-a * 0.91, 0, H + 2.2), roof);
          houses.quad(
            v(s * a, -b, H),
            v(s * a, b, H),
            v(s * a * 0.91, 0.04, H + 2.2),
            v(s * a * 0.91, -0.04, H + 2.2),
            roof,
          );
          for (let q = -1; q <= 1; q++) {
            const X = q * 2.57,
              Z = q * 2.34;
            const tx = s * (a + 0.06),
              tz = s * (b + 0.06),
              h = H - 2.4;
            houses.quad(
              v(X - 0.56, tz, h),
              v(X + 0.56, tz, h),
              v(X + 0.56, tz, h + 1.49),
              v(X - 0.56, tz, h + 1.49),
              0x363b3b,
            );
            houses.quad(
              v(tx, Z - 0.56, h),
              v(tx, Z + 0.56, h),
              v(tx, Z + 0.56, h + 1.49),
              v(tx, Z - 0.56, h + 1.49),
              0x374142,
            );
          }
        }
      }
  }
  // Distant sailboats establish scale on the seaward straight.
  for (let i = 0; i < 45; i++) {
    const x = -118 - rnd() * 525,
      z = 1180 * rnd() - 590;
    const y = -15.6,
      h = 7 + rnd() * 10,
      offset = rnd() * 1.4;
    const p = (u, t) => new V(x + u * offset, y + t * h, z + u * h);
    houses.quad(p(-0.37, -0.04), p(0.4, -0.04), p(0.53, 0.049), p(-0.47, 0.049), 0xf8f0da);
    houses.quad(p(0.01, 0.09), p(0.44, 0.12), p(0.023, 0.94), p(0.01, 0.96), 0xf0edda);
    houses.quad(
      p(-0.39, 0.1),
      p(-0.01, 0.09),
      p(-0.01, 0.95),
      p(-0.018, 0.94),
      i % 3 ? 0xd9d7d0 : 0xbd482d,
    );
  }
  const sh = architectural.add(w.group, 'Pit lane · paddock');
  sh.castShadow = true;
  sh.receiveShadow = true;
  glass.add(
    w.group,
    'Paddock · glazing',
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.53, roughness: 0.19 }),
  );
  houses.add(w.group, 'Tyrrhenian coast · villages and marina');
  rails.add(w.group, 'Dusk street lights');
  ribbons.add(w.group, 'Race flags');
  const lum = lighting.add(
    w.group,
    'Pit and road luminaires',
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }),
  );
  updates.push(({ night = 0 }) => lum.material.color.setScalar(0.58 + 1.6 * night));
}

// Bake the sun-facing foliage once in route coordinates. A shadow texture
// covering 4.68 km fits in one atlas under 2048², even on mobile hardware.
// The visible mesh shares the road's exact sub-segments so it follows hills.
function bakeTreeShade(w, atlas, plants, updates, gates = [24, 650, 1250]) {
  const lanes =
      w.id === 'ali'
        ? 22
        : w.id === 'taiwan'
          ? 24
          : w.id === 'beiyi'
            ? 20
            : w.id === 'west'
              ? 18
              : 16,
    span = w.points.length / lanes,
    line = w.taiwan ? 12 : 16;
  const scale = line / 2.5,
    H = span * line,
    pitch = w.id === 'ali' ? 90 : w.taiwan ? 84 : w.id === 'beiyi' ? 100 : 104,
    W = pitch * lanes;
  const shadow = paintTexture(W, H, (c) => {
    const cast = (i) => {
      const n = w.right[w.wrap(i)];
      const sx = 18 / 14,
        sz = 23 / 14;
      return [sx * n.x + sz * n.z, sx * n.z - sz * n.x];
    };
    for (let j = 0; j < lanes; j++) {
      c.save();
      const x0 = (j + 0.5) * pitch;
      c.beginPath();
      c.rect(x0 - pitch * 0.48, 0, pitch * 0.96, H);
      c.clip();
      c.fillStyle = '#101421';
      const start = j * span;
      // Narrow strip of shadow beneath each steel barrier.
      for (let i = start; i < start + span; i++) {
        if (
          !w.taiwan &&
          w.id !== 'east' &&
          w.id !== 'cape' &&
          w.id !== 'ali' &&
          w.id !== 'hehuan' &&
          w.id !== 'beiyi' &&
          w.id !== 'west' &&
          i >= T0 &&
          i <= T1
        )
          continue;
        const y = (i - start) * line;
        const [dx] = cast(i, 0),
          s = -Math.sign(dx);
        c.fillRect(x0 + s * 7.31 * scale, y, dx * 0.91 * scale, line);
      }
      if (w.taiwan) {
        c.save();
        c.strokeStyle = '#161f2f';
        c.lineWidth = 1.25;
        for (let k = -12; k < span + 12; k++) {
          const i = w.wrap(k + start);
          if (i % 16 || !w.masts.has(i)) continue;
          const [dx, dy] = cast(i, 0),
            sgn = -1;
          c.beginPath();
          c.moveTo(x0 + 8 * sgn * scale, k * line);
          c.lineTo(x0 + (7.7 * sgn + dx * 9) * scale, k * line + dy * 9 * scale);
          c.lineTo(x0 + (4 * sgn + dx * 10) * scale, k * line + dy * 10 * scale);
          c.stroke();
        }
        c.fillStyle = '#0a1020';
        for (const [i, angle, spanM] of w.flyovers) {
          const k = w.wrap(i - start + 22) - 22;
          if (k > span + 22) continue;
          const [dx, dy] = cast(i, 0);
          const p = (x, d) => [
            x0 + (x + dx * 7.4) * scale,
            k * line + (angle * x + dy * 7.4 + d) * scale,
          ];
          c.beginPath();
          c.moveTo(...p(-34, 0));
          c.lineTo(...p(34, 0));
          c.lineTo(...p(34, spanM));
          c.lineTo(...p(-34, spanM));
          c.fill();
        }
        // Road-relative projections for the sound walls and elevated lanes.
        // All spans use the existing shadow atlas, including the wrap at the grid.
        c.fillStyle = '#172335';
        const spanShadow = (i, x, X, h, H) => {
          const k = w.wrap(i - start + 19) - 19;
          if (k > span + 19) return;
          const pt = (j, u, y) => {
            const [dx, dy] = cast(w.wrap(i + j), 0);
            return [x0 + (u + dx * y) * scale, (k + j) * line + dy * y * scale];
          };
          c.beginPath();
          c.moveTo(...pt(0, x, h));
          c.lineTo(...pt(0, X, H));
          c.lineTo(...pt(1, X, H));
          c.lineTo(...pt(1, x, h));
          c.fill();
        };
        for (const [a, b] of w.noiseWalls)
          for (let i = a; i < b; i++) spanShadow(i, 8.35, 8.35, 0, 4.37);
        for (const [a, b, s] of w.elevated)
          for (let i = a; i < b; i++) {
            const x = (s > 0 ? 14.3 : 29.5) + Math.max(0, 22 - Math.min(i - a, b - i)) ** 2 * 0.054;
            spanShadow(i, s * (x - 5.5), s * (x + 5.5), 13.2, 13.2);
          }
        c.restore();
      }
      for (const plant of plants) {
        const { i, x, h, kind } = plant;
        const k = w.wrap(i - start + 24) - 24;
        if (k > span + 23) continue;
        const [dx, dy] = cast(i, x);
        if (dx * x > 0 || Math.abs(dx) * h < Math.abs(x) - 9) continue;
        const size = (scale * h * (kind >= 4 ? 0.62 : 0.88)) / Math.hypot(dx, dy);
        c.save();
        c.translate(x0 + x * scale, k * line);
        c.transform(size * dy, -size * dx, -dx * h * scale, -dy * h * scale, 0, 0);
        c.drawImage(
          atlas.image,
          (kind % 4) * 512,
          Math.floor(kind / 4) * 512,
          512,
          512,
          -0.5,
          -1,
          1,
          1,
        );
        c.restore();
      }
      for (const i of gates) {
        const k = w.wrap(i - start + 8) - 8;
        if (k > span + 8) continue;
        const [dx, dy] = cast(i, 0);
        const at = (x, h) => [x0 + (x + dx * h) * scale, k * line + h * dy * scale];
        c.beginPath();
        c.moveTo(...at(-8.55, 5.55));
        c.lineTo(...at(8.55, 5.55));
        c.lineTo(...at(8.55, 7.7));
        c.lineTo(...at(-8.55, 7.7));
        c.fill();
        for (const s of [-1, 1]) {
          c.beginPath();
          c.moveTo(...at(8 * s, 0));
          c.lineTo(...at(8.75 * s, 0));
          c.lineTo(...at(8.75 * s, 7.55));
          c.lineTo(...at(8 * s, 7.55));
          c.fill();
        }
      }
      c.restore();
    }
  });
  const b = new Batch(true);
  for (let j = 0; j < lanes; j++) {
    const U = (j + 0.5) * pitch;
    let a, d;
    for (let k = 0; k <= span; k++) {
      const i = j * span + k,
        v = 1 - k / span;
      const e = b.put(w.at(i, -6.5, 0.014), 0xffffff, (U - 6.5 * scale) / W, v);
      const f = b.put(w.at(i, 6.5, 0.014), 0xffffff, (U + 6.5 * scale) / W, v);
      if (k) b.faces(a, d, f, e);
      a = e;
      d = f;
    }
  }
  shadow.wrapT = THREE.ClampToEdgeWrapping;
  const shade = new THREE.MeshBasicMaterial({
    map: shadow,
    transparent: true,
    opacity: 0.39,
    color: 0x253c5b,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetUnits: -1,
    polygonOffsetFactor: -0.5,
    toneMapped: false,
  });
  const baked = b.add(w.group, 'Pines · baked tarmac shadows', shade);
  baked.renderOrder = -2;
  updates.push(
    ({ night = 0, wet = false }) => (shade.opacity = (wet ? 0.26 : 0.39) * (1 - 0.88 * night)),
  );
}
