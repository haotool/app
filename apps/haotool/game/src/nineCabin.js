/* global document */
import { turnArrows, beamIcon, telltales } from './dashLights.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Left-hand drive. Metres. Front -Z, up +Y.
const { PI, sin, cos } = Math;
const V = THREE.Vector3;
const clamp = (x) => Math.max(0, Math.min(1, x));
import { createNine } from './nine.js';
const white = '#fff';

function poly(ctx, pts, fill, line, width = 1, close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function word(ctx, str, x, y, size, color = white, weight = 600) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function surface(w, h, artist) {
  if (typeof document === 'undefined') return { ctx: null, tex: null };
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const ctx = el.getContext('2d');
  if (artist) artist(ctx);
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { ctx, tex };
}
function weave(kind) {
  return surface(256, 256, (c) => {
    let seed = 192812;
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    if (kind === 'carbon') {
      c.fillStyle = '#141518';
      c.fillRect(0, 0, 256, 256);
      for (let ix = -10; ix < 27; ix++)
        for (let iy = -10; iy < 27; iy++) {
          c.save();
          c.translate(128, 128);
          c.rotate(PI / 4);
          c.translate((ix - 8) * 11.3137, (iy - 8) * 11.3137);
          if (((ix + iy) & 3) > 1) c.rotate(PI / 2);
          for (let l = -5; l <= 5; l++) {
            const v = 31 + Math.floor(8 * rnd() + 23 * cos(l * 0.45));
            c.fillStyle = 'rgb(' + v + ',' + (v + 1) + ',' + (v + 4) + ')';
            c.fillRect(l - 0.5, -5.8, 1, 11.6);
          }
          c.restore();
        }
    } else {
      c.fillStyle = kind === 'seat' ? '#232327' : '#dadada';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 30000; i++) {
        c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
        c.fillRect(rnd() * 256, rnd() * 256, 1, 1.5);
      }
    }
  }).tex;
}
function batch(group) {
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert(),
    buckets = new Map();
  const visit = (o) => {
    if (o !== group && (o.userData.active || o.name)) return;
    if (o.isMesh) {
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      buckets.get(o.material).push(o);
    }
    o.children.forEach(visit);
  };
  visit(group);
  for (const [mat, list] of buckets) {
    if (list.length < 2) continue;
    const gs = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
      return g;
    });
    const geo = mergeGeometries(gs);
    if (!geo) continue;
    list.forEach((o) => {
      o.removeFromParent();
      o.geometry.dispose();
    });
    gs.forEach((g) => g.dispose());
    group.add(new THREE.Mesh(geo, mat));
  }
}
// The five nested rings share one canvas. Telemetry comes from the same
// frame as the car controller, including neutral, reverse and manual shifts.
const nickel = '#c8bca8',
  red = '#fc433f';
function arc(c, x, y, r, a, b, col, l) {
  c.beginPath();
  c.arc(x, y, r, a, b);
  c.strokeStyle = col;
  c.lineWidth = l;
  c.stroke();
}
function dial(c, x, y, r, q, legend, value, major = 6, multiplier = 1) {
  const a = PI * 0.735,
    b = 1.53 * PI;
  const xy = (t, p) => [x + cos(a + t * b) * p * r, y + sin(a + t * b) * p * r];
  const shade = c.createRadialGradient(x, y, 0, x, y, r);
  shade.addColorStop(0, r > 116 ? '#493f37' : '#15161b');
  shade.addColorStop(1, '#07080b');
  c.beginPath();
  c.arc(x, y, r, 0, 2 * PI);
  c.fillStyle = shade;
  c.fill();
  arc(c, x, y, r, 0, PI * 2, nickel, r > 116 ? 5 : 2);
  for (let i = 0; i <= major * 5; i++) {
    const t = i / (major * 5),
      col = t > 0.875 && r > 116 ? red : white;
    poly(c, [xy(t, 0.935), xy(t, i % 5 ? 0.88 : 0.82)], null, col, i % 5 ? 1.5 : 3, false);
    if (!(i % 5) && r >= 100 && (r > 116 || i < major * 5))
      word(c, String((i / 5) * multiplier), ...xy(t, 0.7), r * 0.16, col);
  }
  if (r > 116) arc(c, x, y, r * 0.955, a + (b * 7500) / 8000, a + b, red, 8);
  const t = clamp(q);
  poly(c, [xy(t - 0.022, 0.36), xy(t, 0.95), xy(t + 0.022, 0.36)], red);
  word(c, legend, x, y - r * 0.16, r * 0.126, nickel);
  word(c, value, x, y + r * 0.105, r * 0.31);
}
function cluster(c, s) {
  c.fillStyle = '#050609';
  c.fillRect(0, 0, 960, 384);
  const velocity = Math.round(s.speed || 0),
    rpm = s.rpm || 0;
  const mode = String(s.mode || 'Normal').toUpperCase();
  dial(c, 96, 201, 84, s.soc ?? 1, 'E-POWER', Math.round((s.soc ?? 1) * 100) + '%');
  dial(c, 864, 201, 84, s.throttle || 0, 'PEDAL', Math.round((s.throttle || 0) * 100) + '%');
  dial(c, 242, 193, 110, velocity / 360, 'km/h', velocity, 6, 60);
  dial(c, 718, 193, 110, (s.power || 0) / 100, 'kW', Math.round(s.power || 0), 5, 20);
  dial(c, 480, 186, 158, rpm / 8000, '1/min × 1000', velocity, 8);
  word(c, 'km/h', 480, 238, 16, nickel);
  word(c, (s.gear > 0 ? (s.manual ? 'M ' : 'D ') : '') + (s.gear ?? 'P'), 480, 279, 39);
  word(c, mode, 248, 258, 18, nickel);
  word(c, 'turbo S', 718, 256, 20, nickel, 'italic 700');
  beamIcon(c, s, 480, 125);
  turnArrows(c, s, 331, 629, 266);
  if (s.absActive || s.tcsActive) word(c, s.absActive ? 'ABS' : 'TC', 802, 55, 21, '#ffb911');
  if (rpm > 5000)
    for (let i = 0; i < 6; i++) {
      c.fillStyle = rpm < 5000 + i * 400 ? '#4d4141' : i < 3 ? '#fcc028' : red;
      c.fillRect(421 + i * 20, 7, 16, 10);
    }
}
function pcm(c, s) {
  const bg = c.createLinearGradient(0, 0, 0, 300);
  bg.addColorStop(0, '#1a1d23');
  bg.addColorStop(1, '#08090e');
  c.fillStyle = bg;
  c.fillRect(0, 0, 640, 300);
  word(c, 'Vehicle', 96, 30, 24);
  word(c, 'T-HYBRID', 535, 30, 19, nickel);
  c.fillStyle = '#535459';
  c.fillRect(27, 55, 588, 2);
  c.fillStyle = red;
  c.fillRect(36, 54, 120, 4);
  // A native vector side profile leaves space for live energy / mode data.
  c.save();
  c.translate(47, 74);
  c.scale(0.97, 0.97);
  const silver = c.createLinearGradient(0, 3, 0, 115);
  ['#ffffff', '#858389', '#dad9d5', '#575963', '#d9dce2'].forEach((k, i) =>
    silver.addColorStop(i / 4, k),
  );
  c.beginPath();
  c.moveTo(7, 95);
  c.quadraticCurveTo(-2, 61, 99, 51);
  c.bezierCurveTo(211, -41, 268, 57, 317, 49);
  c.lineTo(327, 60);
  c.lineTo(323, 96);
  c.lineTo(7, 95);
  c.fillStyle = silver;
  c.fill();
  c.beginPath();
  c.moveTo(110, 52);
  c.quadraticCurveTo(174, -7, 257, 47);
  c.fillStyle = '#141820';
  c.fill();
  c.fillStyle = nickel;
  c.fillRect(177, 25, 4, 25);
  c.fillStyle = red;
  c.fillRect(304, 56, 21, 4);
  for (const x of [62, 267]) {
    arc(c, x, 85, 17, 0, 2 * PI, '#101113', 17);
    arc(c, x, 85, 17, 0, 2 * PI, nickel, 2);
    for (let i = 0; i < 10; i++)
      poly(
        c,
        [
          [x, 85],
          [x + 16 * cos((i * PI) / 5), 85 + 16 * sin((i * PI) / 5)],
        ],
        null,
        nickel,
        1.5,
      );
  }
  c.restore();
  word(c, String(s.mode || 'Normal').toUpperCase(), 492, 122, 25);
  word(c, s.manual ? 'MANUAL' : 'PDK', 492, 157, 16, nickel);
  for (const [i, [name, val, color]] of [
    ['Charge', s.soc ?? 1, '#78dfbd'],
    ['Throttle', s.throttle || 0, nickel],
    ['Brake', s.brake || 0, red],
  ].entries()) {
    const x = 37 + 195 * i;
    word(c, name, x + 76, 231, 20);
    c.fillStyle = '#42454d';
    c.fillRect(x, 258, 157, 8);
    c.fillStyle = color;
    c.fillRect(x, 258, 157 * clamp(val), 8);
  }
}
function stopwatch(c, s) {
  c.fillStyle = '#101115';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const a = (PI * i) / 30,
      r = i % 5 ? 111 : 103;
    poly(
      c,
      [
        [128 + sin(a) * r, 128 - cos(a) * r],
        [128 + sin(a) * 118, 128 - cos(a) * 118],
      ],
      null,
      nickel,
      i % 5 ? 2 : 4,
      false,
    );
    if (!(i % 5)) word(c, String(i || 60), 128 + sin(a) * 86, 128 - cos(a) * 86, 19);
  }
  const secs = (s.time || 0) % 60;
  word(c, 'PORSCHE', 128, 85, 14, nickel);
  word(c, String(Math.floor(secs)).padStart(2, '0'), 128, 168, 24);
  const a = (PI * secs) / 30;
  poly(
    c,
    [
      [128 - sin(a) * 21, 128 + cos(a) * 21],
      [128 + sin(a) * 111, 128 - cos(a) * 111],
    ],
    null,
    red,
    4,
    false,
  );
  arc(c, 128, 128, 6, 0, PI * 2, white, 5);
}
function crest(c) {
  const outline = [
    [10, 23],
    [128, 10],
    [246, 23],
    [242, 143],
    [212, 202],
    [128, 252],
    [44, 202],
    [14, 143],
  ];
  poly(c, outline, '#101013', nickel, 10);
  c.clip();
  word(c, 'PORSCHE', 128, 43, 38, nickel);
  c.fillStyle = nickel;
  for (let j = 0; j < 4; j++) {
    const x = (j % 2) * 118 + 10,
      y = j > 1 ? 155 : 65;
    if (j === 0 || j === 3) {
      for (let i = 0; i < 3; i++) {
        for (let k = 0; k < 5; k++)
          poly(
            c,
            [
              [x + 19 + k * 15, y + 21 + i * 28],
              [x + 25 + k * 15, y + 8 + i * 28],
            ],
            null,
            nickel,
            4,
          );
        c.fillRect(x + 12, y + 20 + i * 28, 82, 4);
      }
    } else for (let i = 0; i < 3; i++) c.fillRect(x, y + i * 33, 119, 16);
  }
  poly(
    c,
    [
      [85, 89],
      [171, 89],
      [169, 161],
      [128, 185],
      [86, 161],
    ],
    nickel,
    '#111',
    5,
  );
  poly(
    c,
    [
      [111, 164],
      [135, 143],
      [109, 121],
      [99, 133],
      [104, 112],
      [126, 110],
      [122, 117],
      [142, 130],
      [148, 105],
      [155, 147],
      [136, 151],
      [128, 168],
    ],
    '#121212',
  );
}
export function createNineCabin() {
  const root = new THREE.Group();
  root.name = 'Cockpit';
  const eye = new V(-0.36, 1.055, 0.18);
  const pbr = (color, roughness = 0.6, metalness = 0, map = null) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      map,
      envMapIntensity: 0.19 + metalness * 0.37,
    });
  const face = (map, alpha = false) =>
    new THREE.MeshBasicMaterial({
      map,
      toneMapped: false,
      fog: false,
      ...(alpha ? { alphaTest: 0.4 } : {}),
    });
  const black = pbr(0x08090b, 0.91),
    rubber = pbr(0x191a1d, 0.64),
    nickelM = pbr(0xad9f91, 0.31, 0.62),
    satin = pbr(0x67615e, 0.37, 0.48),
    button = pbr(0xbb0818, 0.28, 0.32),
    piano = pbr(0x0c0c0e, 0.18, 0.07),
    stitch = pbr(0xa59278, 0.57, 0.04),
    hide = pbr(0x353338, 0.62, 0.04, weave('leather')),
    carbon = pbr(0xefdeca, 0.37, 0.29, weave('carbon')),
    badge = face(surface(256, 256, crest).tex, true);
  for (const [mat, n, m] of [
    [hide, 6, 5],
    [carbon, 5, 1.5],
  ]) {
    if (mat.map) {
      mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping;
      mat.map.repeat.set(n, m);
    }
    mat.bumpMap = mat.map;
    mat.bumpScale = 0.00012;
  }
  function put(parent, obj, x, y, z, a = 0, b = 0, c = 0) {
    obj.position.set(x, y, z);
    obj.rotation.set(a, b, c);
    parent.add(obj);
    return obj;
  }
  const box = (g, m, x, y, z, w, h, d, r = 0, ...a) =>
    put(
      g,
      new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), m),
      x,
      y,
      z,
      ...a,
    );
  const plane = (g, m, x, y, z, w, h, ...a) =>
    put(g, new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, ...a);
  const joint = (parent, name, ...args) => {
    const g = put(parent, new THREE.Group(), ...args);
    g.name = name;
    return g;
  };
  const disk = (g, m, x, y, z, r, h) =>
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m), x, y, z, PI / 2);
  function panel(g, m, x, y, z, pts, d = 0.012, r = 0.002, ...rot) {
    const shape = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: 2,
      bevelEnabled: r > 0,
    });
    return put(g, new THREE.Mesh(geo, m), x, y, z, ...rot);
  }
  const tube = (g, m, pts, r, loop = false, detail = 28, edges = 7) => {
    const path = new THREE.CatmullRomCurve3(
      pts.map((a) => new V(...a)),
      loop,
    );
    const o = new THREE.Mesh(new THREE.TubeGeometry(path, detail, r, edges, loop), m);
    g.add(o);
    return o;
  };
  // Cross-sections for a continuous shoulder and lumbar bolster. Width and
  // depth vary independently so the side of each cushion can wrap forward.
  function bolster(g, side, sections) {
    const pos = [],
      uv = [],
      front = [],
      rear = [],
      n = 24,
      rows = 34;
    const axis = new THREE.CatmullRomCurve3(sections.map(([x, y, z]) => new V(x, y, z)));
    const size = new THREE.CatmullRomCurve3(sections.map(([, , , r, d]) => new V(r, d, 0)));
    const sq = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.72);
    const piping = [];
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        p = axis.getPoint(t),
        r = size.getPoint(t);
      const locus = (a) => [side * (p.x + sq(cos(a)) * r.x), p.y, p.z + sq(sin(a)) * r.y];
      for (let i = 0; i <= n; i++) {
        pos.push(...locus((i / n) * 2 * PI));
        uv.push(i / n, t);
        const v = j * (n + 1) + i,
          w = v + n + 1;
        const idx = i < 16 || i > 20 ? rear : front;
        if (i < n && j < rows)
          idx.push(...(side > 0 ? [v, w, w + 1, v, w + 1, v + 1] : [v, w + 1, w, v, v + 1, w + 1]));
      }
      piping.push(locus((-2 * PI) / 3));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex([...front, ...rear]);
    geo.computeVertexNormals();
    const shell = geo.clone();
    shell.setIndex(rear);
    geo.setIndex(front);
    g.add(new THREE.Mesh(geo, hide), new THREE.Mesh(shell, hide));
    tube(g, stitch, piping, 0.00125, false, 40, 6);
  }
  // One shared glyph sheet permits batching button labels on each moving assembly.
  const atlas = surface(1024, 1024),
    printed = face(atlas.tex, true);
  let label = 0;
  const text = (g, txt, x, y, z, w, h, col = white, a = 0) => {
    const tileX = label % 4,
      tileY = Math.floor(label / 4);
    const px = 256 * tileX,
      py = 96 * tileY;
    if (atlas.ctx)
      word(atlas.ctx, txt, px + 128, py + 51, Math.min(75, 340 / txt.length), col, 700);
    const o = plane(g, printed, x, y, z, w, h, a),
      uv = o.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (px + uv.getX(i) * 256) / 1024, 1 - (py + (1 - uv.getY(i)) * 96) / 1024);
    label++;
    return o;
  };
  const panels = [surface(960, 384), surface(640, 300), surface(256, 256)];
  const screens = panels.map((p) => {
    if (p.tex) {
      p.tex.generateMipmaps = false;
      p.tex.minFilter = THREE.LinearFilter;
      p.tex.anisotropy = 1;
    }
    return face(p.tex);
  });
  // Leather dashtop with continuous belt line and a narrow metallic divider.
  box(root, black, 0, 0.451, -0.813, 1.46, 0.505, 0.394, 0.06);
  box(root, hide, 0, 0.686, -0.761, 1.46, 0.193, 0.405, 0.049);
  box(root, rubber, 0, 0.762, -0.732, 1.478, 0.063, 0.466, 0.022);
  tube(
    root,
    stitch,
    [
      [-0.712, 0.778, -0.511],
      [-0.28, 0.779, -0.508],
      [0.31, 0.779, -0.508],
      [0.713, 0.777, -0.511],
    ],
    0.00093,
  );
  box(root, piano, 0, 0.688, -0.552, 1.45, 0.157, 0.081, 0.021);
  box(root, nickelM, 0, 0.601, -0.527, 1.435, 0.013, 0.051, 0.004);
  box(root, hide, 0.421, 0.5, -0.586, 0.515, 0.188, 0.154, 0.025);
  box(root, carbon, 0.363, 0.638, -0.517, 0.454, 0.051, 0.023, 0.005);
  box(root, stitch, 0.363, 0.615, -0.505, 0.446, 0.0025, 0.003);
  box(root, hide, 0.363, 0.709, -0.528, 0.443, 0.087, 0.035, 0.008);
  const logotype = face(
    surface(512, 128, (c) => {
      c.shadowOffsetY = 4;
      c.shadowColor = 'black';
      word(c, 'turbo S', 256, 59, 112, '#bbac9c', 'italic 700');
    }).tex,
    true,
  );
  plane(root, logotype, 0.338, 0.639, -0.504, 0.106, 0.0265);
  const vent = (x, y, z, w, h) => {
    box(root, black, x, y, z, w, h, 0.026, 0.01);
    for (let i = -2; i <= 2; i++)
      box(root, rubber, x, y + i * h * 0.175, z + 0.013, w - 0.012, 0.005, 0.014, 0.0015, -0.12);
    for (const u of [-1, 1])
      box(root, rubber, x + u * w * 0.3, y, z + 0.013, 0.003, h - 0.012, 0.009);
    box(root, nickelM, x, y, z + 0.024, w * 0.34, 0.006, 0.007, 0.002);
  };
  for (const j of [-1, 1]) {
    vent(0.644 * j, 0.684, -0.505, 0.137, 0.132);
    vent(0.067 * j, 0.525, -0.488, 0.13, 0.066);
  }
  box(root, black, 0, 0.794, -0.875, 1.04, 0.005, 0.054, 0.002);
  for (let i = 0; i < 4; i++) box(root, rubber, 0, 0.797, -0.887 + 0.009 * i, 1.02, 0.002, 0.003);
  tube(
    root,
    stitch,
    [
      [-0.651, 0.795, -0.613],
      [-0.353, 0.795, -0.624],
      [-0.107, 0.795, -0.595],
      [0.221, 0.795, -0.592],
      [0.64, 0.795, -0.641],
    ],
    0.00086,
  );
  box(root, piano, 0.001, 0.794, -0.661, 0.177, 0.02, 0.162, 0.009);
  box(root, piano, 0.401, 0.561, -0.506, 0.086, 0.017, 0.011, 0.004);
  box(root, satin, 0.401, 0.56, -0.498, 0.072, 0.008, 0.004, 0.002);
  const meters = joint(root, '', -0.36, 0.78, -0.507, -0.18);
  box(meters, rubber, 0, 0, -0.031, 0.394, 0.178, 0.103, 0.035);
  box(meters, piano, 0, 0, 0.022, 0.369, 0.159, 0.02, 0.01);
  plane(meters, screens[0], 0, 0, 0.0326, 0.355, 0.142).name = 'Screen_Cluster';
  const peak = [
    [-0.196, 0.007, 0.022],
    [-0.168, 0.072, 0.023],
    [-0.087, 0.094, 0.027],
    [0, 0.106, 0.032],
    [0.087, 0.094, 0.027],
    [0.168, 0.072, 0.023],
    [0.196, 0.007, 0.022],
  ];
  tube(meters, hide, peak, 0.013, false, 40, 10);
  tube(
    meters,
    stitch,
    peak.map(([x, y, z]) => [x, y + 0.003, z + 0.0127]),
    0.00089,
    false,
    40,
  );
  const center = joint(root, '', 0, 0.686, -0.494, -0.1, -0.03);
  box(center, piano, 0, 0, -0.017, 0.293, 0.153, 0.043, 0.013);
  plane(center, screens[1], 0, 0, 0.005, 0.26, 0.122).name = 'Screen_Center';
  const chrono = joint(root, '', 0, 0.829, -0.633, -0.17, -0.15);
  disk(chrono, rubber, 0, 0, -0.044, 0.058, 0.114);
  disk(chrono, nickelM, 0, 0, 0.012, 0.047, 0.006);
  // Recess the face between the two rings of the Sport Chrono bezel.
  disk(chrono, satin, 0, 0, 0.007, 0.052, 0.006);
  tube(
    chrono,
    nickelM,
    Array.from({ length: 32 }, (_, j) => [
      0.049 * cos((j * PI) / 16),
      0.049 * sin((j * PI) / 16),
      0.011,
    ]),
    0.0014,
    true,
    48,
    5,
  );
  disk(chrono, black, 0, 0, 0.015, 0.045, 0.004);
  const dialFace = plane(chrono, screens[2], 0, 0, 0.0175, 0.086, 0.086);
  dialFace.name = 'Screen_Chrono';
  // Alpha mask lets the polished clock surround remain visible at oblique angles.
  const mask = surface(128, 128, (c) => {
    c.fillStyle = 'white';
    c.beginPath();
    c.arc(64, 64, 64, 0, PI * 2);
    c.fill();
  });
  screens[2].alphaMap = mask.tex;
  screens[2].alphaTest = 0.5;
  box(root, piano, 0, 0.577, -0.501, 0.313, 0.045, 0.038, 0.014);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.054;
    box(root, i ? nickelM : button, x, 0.578, -0.479, 0.034, 0.017, 0.019, 0.005, 0.3);
    text(root, ['ESC', 'PASM', '△', 'PSM', 'SPORT'][i + 2], x, 0.578, -0.468, 0.025, 0.011);
  }
  const starter = joint(root, '', -0.61, 0.578, -0.471, -0.15, 0.09);
  disk(starter, satin, 0, 0, -0.018, 0.028, 0.053);
  disk(starter, piano, 0, 0, 0.01, 0.024, 0.008);
  text(starter, 'START', 0, 0.004, 0.015, 0.033, 0.011);
  text(starter, 'STOP', 0, -0.005, 0.015, 0.026, 0.008, nickel);

  // 3-spoke sports wheel. Offset hub, open lower spoke and column stalks.
  const axle = joint(root, '', -0.36, 0.719, -0.321, -0.23);
  disk(axle, rubber, 0, 0, -0.134, 0.056, 0.24);
  const wheel = joint(axle, 'SteeringWheel', 0, 0, 0);
  const loop = (radius, z) =>
    Array.from({ length: 32 }, (_, i) => [
      sin((i * PI) / 16) * radius,
      cos((i * PI) / 16) * radius,
      z,
    ]);
  tube(wheel, hide, loop(0.168, 0), 0.0188, true, 112, 16);
  tube(wheel, stitch, loop(0.154, 0.01265), 0.00084, true, 100);
  tube(wheel, stitch, loop(0.156, 0.0148), 0.00058, true, 100);
  const paddles = [];
  for (const j of [-1, 1]) {
    tube(
      axle,
      rubber,
      [
        [j * 0.041, -0.008, -0.118],
        [j * 0.12, 0.011, -0.113],
        [j * 0.169, 0.02, -0.106],
      ],
      0.0065,
      false,
      9,
    );
    box(axle, rubber, j * 0.169, 0.021, -0.106, 0.044, 0.017, 0.022, 0.008, 0, 0, 0.18 * j);
    const paddle = joint(wheel, 'Paddle' + j, j * 0.102, 0.012, -0.046);
    paddles.push(paddle);
    box(paddle, nickelM, 0, 0, 0, 0.026, 0.117, 0.009, 0.004, -0.065, 0.12 * j, 0.085 * j);
    text(paddle, j < 0 ? '−' : '+', -0.004 * j, 0.048, 0.005, 0.02, 0.013, '#171619');
    box(wheel, rubber, j * 0.151, 0.066, 0, 0.034, 0.055, 0.033, 0.014, 0, 0, 0.42 * j);
    const arm = [
      [0.034, 0.039],
      [0.133, 0.042],
      [0.157, 0.028],
      [0.156, -0.016],
      [0.061, -0.021],
      [0.032, -0.037],
    ];
    const flap = (m, scale, z, d) =>
      panel(
        wheel,
        m,
        0,
        0,
        z,
        arm.map(([x, y]) => [j * (0.1 + scale * (x - 0.1)), 0.011 + scale * (y - 0.011)]),
        d,
        0.002,
      );
    flap(hide, 1.08, -0.018, 0.033);
    flap(nickelM, 1, 0.014, 0.006);
    flap(piano, 0.9, 0.019, 0.004);
    for (const [k, legend] of (j > 0 ? ['‹', '▤', '›'] : ['✧', '−', '+']).entries()) {
      const x = j * (0.079 + k * 0.023);
      if (k === 1) {
        box(wheel, rubber, x, 0.011, 0.025, 0.018, 0.025, 0.008, 0.004);
        for (let i = -3; i <= 3; i++)
          box(wheel, satin, x, 0.011 + i * 0.003, 0.029, 0.014, 0.0009, 0.002);
      } else text(wheel, legend, x, 0.012, 0.026, 0.028, 0.018);
    }
    tube(
      wheel,
      rubber,
      [
        [0.036 * j, -0.033, 0.002],
        [0.026 * j, -0.096, -0.005],
        [0.018 * j, -0.155, 0.002],
      ],
      0.012,
      false,
      10,
    );
    tube(
      wheel,
      nickelM,
      [
        [0.035 * j, -0.053, 0.012],
        [0.026 * j, -0.105, 0.008],
        [0.018 * j, -0.16, 0.013],
      ],
      0.004,
      false,
      10,
    );
  }
  box(wheel, nickelM, 0, -0.151, 0.013, 0.039, 0.018, 0.009, 0.004);
  text(wheel, '911', 0, -0.151, 0.018, 0.029, 0.013, '#141416');
  disk(wheel, rubber, 0, 0, 0.005, 0.071, 0.051);
  disk(wheel, nickelM, 0, 0, 0.031, 0.064, 0.0035);
  disk(wheel, hide, 0, 0, 0.034, 0.0615, 0.005);
  tube(wheel, hide, loop(0.057, 0.036), 0.004, true, 72);
  plane(wheel, badge, 0, 0.003, 0.038, 0.034, 0.039);
  const mode = joint(wheel, 'ModeSelector', 0.096, -0.052, -0.003);
  disk(mode, rubber, 0, 0, 0, 0.021, 0.028);
  disk(mode, satin, 0, 0, 0.016, 0.018, 0.005);
  disk(mode, button, 0, 0, 0.02, 0.0115, 0.006);
  box(mode, stitch, 0, 0.015, 0.021, 0.003, 0.006, 0.001);
  text(mode, 'SPORT', 0, 0, 0.0236, 0.018, 0.008);
  batch(wheel);

  // Climate panel, compact PDK selector and paired drink holder / armrest.
  box(root, black, 0, 0.312, -0.085, 0.245, 0.232, 1.097, 0.038);
  box(root, hide, 0, 0.398, -0.012, 0.232, 0.062, 0.834, 0.023);
  box(root, carbon, 0, 0.425, -0.147, 0.204, 0.009, 0.514, 0.004);
  for (const j of [-1, 1]) {
    box(root, nickelM, j * 0.104, 0.421, -0.177, 0.007, 0.014, 0.6, 0.003);
    box(root, piano, j * 0.076, 0.431, -0.175, 0.043, 0.012, 0.305, 0.004);
    for (let i = 0; i < 4; i++) {
      box(root, rubber, j * 0.076, 0.44, -0.237 + i * 0.049, 0.036, 0.008, 0.04, 0.003);
      text(
        root,
        (j < 0 ? ['P', 'M', 'R', 'N'] : ['A/C', 'AUTO', 'MAX', 'OFF'])[i],
        j * 0.076,
        0.4446,
        -0.237 + i * 0.049,
        0.03,
        0.013,
        nickel,
        -PI / 2,
      );
    }
  }
  const hvac = joint(root, '', 0, 0.458, -0.404, -0.805);
  box(hvac, piano, 0, 0, -0.022, 0.226, 0.15, 0.041, 0.015);
  for (const j of [-1, 1]) {
    text(hvac, '21.0°', j * 0.064, 0.024, 0, 0.053, 0.027);
    for (let i = 0; i < 3; i++)
      box(
        hvac,
        i === 0 ? nickelM : rubber,
        j * (0.037 + i * 0.03),
        -0.017,
        0,
        0.026,
        0.024,
        0.016,
        0.005,
      );
  }
  box(root, nickelM, 0, 0.43, -0.145, 0.081, 0.009, 0.155, 0.004);
  box(root, piano, 0, 0.434, -0.145, 0.075, 0.012, 0.149, 0.006);
  box(root, black, 0, 0.439, -0.145, 0.033, 0.006, 0.115, 0.003);
  const pdk = joint(root, 'PDK', 0, 0.442, -0.145);
  box(pdk, satin, 0, 0.024, 0, 0.018, 0.065, 0.029, 0.009);
  box(pdk, nickelM, 0, 0.05, 0, 0.024, 0.032, 0.072, 0.012, 0.12);
  box(pdk, rubber, 0, 0.056, 0, 0.026, 0.025, 0.062, 0.01, 0.12);
  text(pdk, 'PDK', 0, 0.069, 0, 0.022, 0.01, white, -1.45);
  for (const [i, label] of ['R', 'N', 'D'].entries())
    text(root, label, -0.027, 0.441, -0.177 + i * 0.033, 0.014, 0.013, white, -PI / 2);
  const cup = joint(root, '', 0, 0.435, 0.035, -PI / 2);
  disk(cup, nickelM, 0, 0, 0, 0.055, 0.012);
  disk(cup, black, 0, 0, 0.007, 0.052, 0.004);
  box(root, hide, 0, 0.439, 0.299, 0.216, 0.111, 0.372, 0.037);
  const pedals = [];
  for (let i = 0; i < 2; i++) {
    const ped = joint(root, 'Pedal' + i, -0.378 + i * 0.106, 0.33, -0.844, -0.4);
    box(ped, satin, 0, 0, 0, i ? 0.053 : 0.102, i ? 0.136 : 0.074, 0.014, 0.005);
    for (let k = -2; k <= 2; k++)
      box(ped, black, 0, k * (i ? 0.023 : 0.012), 0.008, i ? 0.044 : 0.091, 0.005, 0.003);
    pedals.push(ped);
  }

  // Two-seat coupe, luggage shelf and perforated roof liner.
  box(root, black, 0, 0.169, 0.11, 1.54, 0.044, 2.29, 0.021);
  box(root, rubber, 0, 0.47, 0.913, 1.42, 0.58, 0.788, 0.04);
  box(root, black, 0, 0.765, 0.959, 1.36, 0.041, 0.815, 0.019);
  box(root, rubber, 0, 1.213, 0.082, 1.09, 0.032, 0.814, 0.014);
  const doors = [];
  for (const j of [-1, 1]) {
    tube(
      root,
      rubber,
      [
        [j * 0.723, 0.759, -0.929],
        [j * 0.683, 0.946, -0.716],
        [j * 0.574, 1.195, -0.347],
        [j * 0.565, 1.19, 0.163],
        [j * 0.567, 1.194, 0.564],
      ],
      0.033,
      false,
      30,
      9,
    );
    tube(
      root,
      black,
      [
        [j * 0.735, 0.735, -0.94],
        [j * 0.709, 0.946, -0.716],
        [j * 0.576, 1.195, -0.347],
        [j * 0.579, 1.194, 0.163],
        [j * 0.574, 1.194, 0.564],
      ],
      0.018,
    );
    const card = joint(root, 'DoorCard' + j, 0.799 * j, 0.735, -0.795);
    doors.push(card);
    const door = joint(card, '', -0.057 * j, -0.217, 0.686, 0, (-j * PI) / 2);
    box(door, rubber, 0, 0, 0, 1.337, 0.529, 0.044, 0.019);
    box(door, hide, 0, 0.212, 0.022, 1.336, 0.108, 0.059, 0.028);
    box(door, carbon, 0, 0.133, 0.033, 1.315, 0.063, 0.035, 0.009);
    box(door, nickelM, 0, 0.099, 0.042, 1.271, 0.008, 0.014, 0.004);
    box(door, hide, -0.038 * j, -0.052, 0.065, 0.818, 0.068, 0.112, 0.027);
    tube(
      door,
      satin,
      [
        [-0.052 * j, -0.058, 0.087],
        [-0.116 * j, 0.054, 0.105],
        [-0.215 * j, 0.132, 0.087],
        [-0.331 * j, 0.156, 0.06],
      ],
      0.016,
    );
    box(door, piano, -0.372 * j, 0.13, 0.058, 0.114, 0.042, 0.017, 0.008);
    box(door, nickelM, -0.373 * j, 0.135, 0.071, 0.089, 0.012, 0.015, 0.005);
    disk(door, black, -0.455 * j, -0.098, 0.024, 0.112, 0.017);
    disk(door, carbon, -0.455 * j, -0.098, 0.034, 0.106, 0.009);
    tube(
      door,
      satin,
      loop(0.107, 0.039).map(([x, y, z]) => [x - 0.455 * j, y - 0.098, z]),
      0.003,
      true,
      36,
    );
    batch(card);
    box(root, black, j * 0.7, 0.56, 0.922, 0.117, 0.563, 0.658, 0.045);
    tube(
      root,
      satin,
      [
        [j * 0.651, 0.306, 0.175],
        [j * 0.658, 0.656, 0.455],
        [j * 0.663, 0.96, 0.53],
        [j * 0.674, 0.756, 0.635],
      ],
      0.015,
    );
    const seat = joint(root, 'SportSeat' + j, j * 0.36, 0, 0);
    box(seat, rubber, 0, 0.279, 0.096, 0.466, 0.131, 0.525, 0.054);
    box(seat, hide, 0, 0.364, 0.088, 0.455, 0.119, 0.546, 0.054, 0.082);
    box(seat, rubber, 0, 0.66, 0.389, 0.416, 0.65, 0.104, 0.045, 0.19);
    for (let i = 0; i < 5; i++) {
      box(seat, hide, 0, 0.384 - i * 0.013, -0.133 + 0.086 * i, 0.267, 0.084, 0.086, 0.025, 0.128);
      box(seat, hide, 0, 0.468 + i * 0.095, 0.281 + i * 0.021, 0.271, 0.1, 0.094, 0.029, 0.222);
    }
    for (const k of [-1, 1]) {
      bolster(seat, k, [
        [0.163, 0.315, 0.219, 0.018, 0.036],
        [0.179, 0.41, 0.211, 0.055, 0.118],
        [0.177, 0.585, 0.252, 0.056, 0.119],
        [0.182, 0.773, 0.285, 0.061, 0.105],
        [0.147, 0.904, 0.352, 0.058, 0.076],
        [0.081, 0.992, 0.4, 0.012, 0.015],
      ]);
      box(seat, hide, k * 0.18, 0.411, 0.049, 0.101, 0.124, 0.445, 0.048, 0.085);
      tube(
        seat,
        stitch,
        [
          [k * 0.136, 0.435, 0.225],
          [k * 0.136, 0.641, 0.265],
          [k * 0.137, 0.83, 0.305],
          [k * 0.131, 0.908, 0.338],
        ],
        0.001,
      );
    }
    box(seat, hide, 0, 1.031, 0.399, 0.281, 0.254, 0.145, 0.067, 0.129);
    plane(seat, logotype, 0, 1.064, 0.329, 0.139, 0.035, 0.129, PI);
    box(seat, button, -j * 0.216, 0.421, 0.14, 0.033, 0.049, 0.064, 0.009, 0.18);
    batch(seat);
  }
  const mirror = joint(root, '', -0.016, 1.146, -0.389, -0.072, -0.3);
  box(mirror, rubber, 0, 0, 0, 0.229, 0.063, 0.024, 0.011);
  tube(
    mirror,
    black,
    [
      [0, 0, -0.016],
      [0, 0.064, -0.03],
      [0, 0.094, 0.036],
    ],
    0.01,
  );
  const innerMirror = new THREE.MeshBasicMaterial({
    color: 0x939ca6,
    toneMapped: false,
    fog: false,
  });
  plane(mirror, innerMirror, 0, 0, 0.013, 0.216, 0.051).name = 'Mirror_Interior';
  batch(root);
  const illumination = (shader) => cabinBounce(shader, root.matrixWorld);
  root.traverse((o) => {
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      o.receiveShadow = true;
      o.material.onBeforeCompile = illumination;
    }
  });
  let lastGear = '',
    lastShift = -1,
    side = 0,
    previous = -1,
    key = '';
  const artists = [cluster, pcm, stopwatch],
    refresh = [1 / 24, 1 / 9, 1 / 10];
  const painted = [-Infinity, -Infinity, -Infinity];
  let prevLights = -1;
  function update(s = {}) {
    const t = s.time || 0;
    wheel.rotation.z = -(s.steer || 0) * 11.7;
    mode.rotation.z = (1.5 - (s.modeIndex ?? 1)) * 0.59;
    pdk.rotation.x = s.gear === 'R' ? -0.35 : s.gear > 0 ? 0.29 : 0;
    if (lastGear !== s.gear) {
      lastShift = lastGear > 0 && s.gear > 0 ? t : -1;
      side = s.gear * 1 < lastGear * 1 ? 0 : 1;
      lastGear = s.gear;
    }
    for (let i = 0; i < 2; i++) {
      paddles[i].rotation.x = i === side ? 0.18 * sin(PI * clamp((t - lastShift) * 6.4)) : 0;
      pedals[i].rotation.x = -0.4 + 0.3 * ((i ? s.throttle : s.brake) || 0);
      // Apply the exterior hinge to the original door-card coordinate frame.
      const turn = 1.12 * clamp((i ? s.doorR : s.doorL) || 0),
        sign = i ? 1 : -1;
      doors[i].rotation.y = sign * turn;
      doors[i].position.x = sign * (0.799 + 0.1 * (1 - Math.cos(turn)));
      doors[i].position.z = -0.795 + 0.1 * Math.sin(turn);
    }
    if (!panels[0].ctx) return;
    const lamps = telltales(s),
      changedLights = lamps !== prevLights;
    prevLights = lamps;
    const next = [s.mode, s.gear, s.manual, s.ready].join('|');
    for (let i = 0; i < 3; i++) {
      if (
        (i === 0 && changedLights) ||
        t < previous ||
        next !== key ||
        t - painted[i] >= refresh[i]
      ) {
        artists[i](panels[i].ctx, s);
        panels[i].tex.needsUpdate = true;
        painted[i] = t;
      }
    }
    previous = t;
    key = next;
  }
  update();
  return { root, eye, innerMirror, update };
}

// Allocate once per device. The reference projection stays at 2:1 so
// changing phone orientation never invalidates the dashboard layers.
const frames = {
  2: [[-0.36, 1.055, 0.18], [-0.36, 0.921, -0.82], 57],
  4: [[0, 0.99, 0.465], [0, 0.598, -0.444], 61],
  5: [[0.024, 0.86, 0.211], [0.34, 0.655, -0.52], 27],
  6: [[-0.36, 0.91, 0.218], [-0.36, 0.718, -0.32], 43],
  7: [[-0.36, 0.923, -0.065], [-0.36, 0.791, -0.485], 24],
};
export const drawNineDash = cachedCabin(createNineCabin, createNine, frames);
export function cachedCabin(makeCabin, makeBody, frames, ratio = 11.7, integratedDash = false) {
  let width = 1440,
    viewHeight = 720;
  let model;
  const layers = new Map();
  // Bake a soft contact term using the linear eye depth already computed by
  // the triangle pass. The metre thresholds apply to the interior geometry.
  function contact(data, depth, w, h) {
    const offsets = [
      -w * 6,
      4 - 4 * w,
      8,
      6 + 6 * w,
      8 * w,
      -5 + 5 * w,
      -6,
      -7 - 7 * w,
      -12 - 13 * w,
      18 - 8 * w,
      -4 + 16 * w,
    ];
    for (let y = 14; y < h - 16; y++) {
      for (let x = 12; x < w - 18; x++) {
        const i = y * w + x,
          d = depth[i];
        if (d > 2.5) continue;
        let occlusion = 0;
        for (let j = 0; j < offsets.length; j++) {
          const separation = d - depth[i + offsets[j]];
          if (separation > 0.0027 && separation < 0.095)
            occlusion += 0.072 * (1 - separation * 10.3);
        }
        const fade = Math.min(
          1,
          (x - 12) / 18,
          (y - 14) / 18,
          (w - 18 - x) / 18,
          (h - 16 - y) / 18,
        );
        const k = 1 - occlusion * fade;
        data[i * 4] *= k;
        data[i * 4 + 1] *= k;
        data[i * 4 + 2] *= k;
      }
    }
  }
  function focus(canvas, id) {
    const settings = { 5: [700, 380, 277, 2.5], 6: [720, 361, 315, 2], 7: [720, 360, 485, 1.5] };
    if (!settings[id]) return;
    const [x, y, r, b] = settings[id].map((v) => (v * width) / 1440),
      ctx = canvas.getContext('2d');
    if (!('filter' in ctx)) return;
    const soft = document.createElement('canvas');
    soft.width = width;
    soft.height = viewHeight;
    const layer = soft.getContext('2d');
    layer.filter = 'blur(' + b + 'px)';
    layer.drawImage(canvas, 0, 0);
    layer.filter = 'none';
    const mask = layer.createRadialGradient(x, y, r, x, y, r + width * 0.285);
    mask.addColorStop(0, 'rgba(0,0,0,0)');
    mask.addColorStop(0.62, 'rgba(0,0,0,.82)');
    mask.addColorStop(1, 'black');
    layer.globalCompositeOperation = 'destination-in';
    layer.fillStyle = mask;
    layer.fillRect(0, 0, width, viewHeight);
    ctx.drawImage(soft, 0, 0);
  }
  function bake(root, [eye, at, fov, roll = 0], crop = null) {
    const full = viewHeight * 2;
    const [offsetX, offsetY, width, height] = crop || [0, 0, full, viewHeight];
    let camera = new THREE.PerspectiveCamera(fov, 2, 0.024, 200);
    camera.position.fromArray(eye);
    camera.lookAt(new THREE.Vector3().fromArray(at));
    camera.rotateZ(roll);
    camera.updateMatrixWorld(true);
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    const pixels = ctx.getImageData(0, 0, width, height),
      data = pixels.data,
      zBuff = new Float32Array(width * height).fill(500);
    const cache = new Map(),
      frustum = new THREE.Frustum();
    const mat = new THREE.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    frustum.setFromProjectionMatrix(mat);
    root.traverseVisible((o) => {
      if (
        !o.isMesh ||
        o.material.transparent ||
        o.name.startsWith('RearFeed_') ||
        !frustum.intersectsObject(o)
      )
        return;
      const geom = o.geometry,
        post = geom.attributes.position,
        norm = geom.attributes.normal,
        uv = geom.attributes.uv;
      let m = o.material,
        tex = m.map,
        texdata = null,
        tw,
        th;
      if (tex && tex.image && tex.image.getContext) {
        if (!cache.has(tex))
          cache.set(
            tex,
            tex.image.getContext('2d').getImageData(0, 0, tex.image.width, tex.image.height).data,
          );
        texdata = cache.get(tex);
        tw = tex.image.width;
        th = tex.image.height;
      }
      const verts = [],
        vp = mat.clone().multiply(o.matrixWorld);
      let c = m.color.clone().convertLinearToSRGB();
      const nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
      const p = new THREE.Vector3(),
        n = new THREE.Vector3(),
        pos = new THREE.Vector4();
      for (let i = 0; i < post.count; i++) {
        p.fromBufferAttribute(post, i);
        if (norm) n.fromBufferAttribute(norm, i).applyMatrix3(nm).normalize();
        pos.set(p.x, p.y, p.z, 1).applyMatrix4(vp);
        const world = p.applyMatrix4(o.matrixWorld);
        const footwell = world.y < 0.34 ? 0.52 : 1;
        const shoulder = world.z > 0.18 ? 1 : 0.0;
        const shade = world.y < 0.67 && world.z > 0.13 ? 0.54 : 1;
        const edge = Math.max(0, n.y * 0.65 + n.z * 0.55 + n.x * 0.24);
        let light = m.isMeshBasicMaterial
          ? 1
          : footwell *
            (0.42 +
              0.24 * Math.max(0, n.y) +
              0.31 * Math.max(0, -n.x * 0.68 + n.y * 0.51 + n.z * 0.46) +
              edge * 0.39);
        const glint = m.isMeshBasicMaterial
          ? 0
          : footwell *
            shade *
            ((35 + 98 * (m.metalness || 0)) *
              Math.pow(Math.max(0, -n.x * 0.325 + n.y * 0.65 + n.z * 0.685), 12) +
              9 * Math.pow(Math.max(0, n.y), 8) +
              shoulder * 7 * Math.max(0, -n.x * 0.29 + n.y * 0.63 - n.z * 0.36));
        if (!m.isMeshBasicMaterial) light *= shade;
        const inv = 1 / pos.w;
        verts.push([
          full * 0.5 * (1 + pos.x * inv) - offsetX,
          viewHeight * 0.5 * (1 - pos.y * inv) - offsetY,
          inv,
          light,
          (uv?.getX(i) || 0) * inv,
          (uv?.getY(i) || 0) * inv,
          glint,
        ]);
      }
      let id = geom.index?.array,
        count = id ? id.length : post.count;
      for (let i = 0; i < count; i += 3) {
        let a = verts[id ? id[i] : i],
          b = verts[id ? id[i + 1] : i + 1],
          f = verts[id ? id[i + 2] : i + 2];
        if (a[2] < 0 || b[2] < 0 || f[2] < 0) {
          if (a[2] < 0 && b[2] < 0 && f[2] < 0) continue;
          const out = [];
          const clipv = (p, q) => {
            const t = (0.024 - 1 / p[2]) / (1 / q[2] - 1 / p[2]);
            return p.map((v, i) =>
              i === 2
                ? 1 / 0.024
                : i === 3 || i === 6
                  ? v + t * (q[i] - v)
                  : (((1 - t) * v) / p[2] + (t * q[i]) / q[2]) / 0.024,
            );
          };
          for (const [p, q] of [
            [a, b],
            [b, f],
            [f, a],
          ]) {
            if (p[2] > 0) out.push(p);
            if (p[2] > 0 !== q[2] > 0) out.push(clipv(p, q));
          }
          if (out.length === 4) paint(out[0], out[2], out[3]);
          [a, b, f] = out;
        }
        paint(a, b, f);
        function paint(a, b, f) {
          let [ax, ay, az] = a,
            [bx, by, bz] = b,
            [fx, fy, fz] = f;
          let div = (by - fy) * (ax - fx) + (fx - bx) * (ay - fy);
          if (!div || (m.side === 0 && div > 0)) return;
          let xmin = Math.max(0, Math.floor(Math.min(ax, bx, fx))),
            xmax = Math.min(width - 1, Math.ceil(Math.max(ax, bx, fx))),
            ymin = Math.max(0, Math.floor(Math.min(ay, by, fy))),
            ymax = Math.min(height - 1, Math.ceil(Math.max(ay, by, fy)));
          for (let y = ymin; y <= ymax; y++)
            for (let x = xmin; x <= xmax; x++) {
              let u = ((by - fy) * (x - fx) + (fx - bx) * (y - fy)) / div,
                v = ((fy - ay) * (x - fx) + (ax - fx) * (y - fy)) / div,
                w = 1 - u - v;
              if (u < 0 || v < 0 || w < 0) continue;
              let z = 1 / (u * az + v * bz + w * fz),
                k = y * width + x;
              if (z < 0.02 || z > zBuff[k]) continue;
              let ai = 255,
                bi = 255,
                ci = 255;
              if (texdata) {
                let tx = (u * a[4] + v * b[4] + w * f[4]) * z * tex.repeat.x,
                  ty = 1 - (u * a[5] + v * b[5] + w * f[5]) * z * tex.repeat.y;
                let q =
                  4 *
                  (Math.floor((tx - Math.floor(tx)) * tw) +
                    Math.floor((ty - Math.floor(ty)) * th) * tw);
                if (texdata[q + 3] < 100) continue;
                ai = texdata[q];
                bi = texdata[q + 1];
                ci = texdata[q + 2];
              }
              zBuff[k] = z;
              let l = u * a[3] + v * b[3] + w * f[3];
              const gloss = u * a[6] + v * b[6] + w * f[6];
              data[k * 4] = c.r * ai * l + gloss;
              data[k * 4 + 1] = c.g * bi * l + gloss * 0.9;
              data[k * 4 + 2] = c.b * ci * l + gloss * 0.8;
              data[k * 4 + 3] = 255;
            }
        }
      }
    });
    contact(data, zBuff, width, height);
    ctx.putImageData(pixels, 0, 0);
    return { canvas: out, camera };
  }

  function initialise(W, H) {
    width = Math.min(1440, Math.max(960, Math.ceil((Math.max(W, H) * 1.15) / 32) * 32));
    viewHeight = width / 2;
    const cabin = makeCabin(),
      body = makeBody(),
      root = new THREE.Group();
    body.update({ cockpit: true });
    root.add(cabin.root, body.root);
    const wheel = cabin.root.getObjectByName('SteeringWheel');
    const screens = ['Cluster', 'Center', 'Chrono']
      .map((k) => cabin.root.getObjectByName('Screen_' + k))
      .filter(Boolean);
    cabin.innerMirror.color.set(0x27323a);
    model = { cabin, root, wheel, screens, body };
  }
  function prepare(id, s) {
    const { root, wheel, screens, body } = model;
    const driving = id === 2;
    const view = frames[id];
    const position = wheel.rotation.z;
    wheel.rotation.z = 0;
    wheel.visible = !driving;
    body.root.visible = integratedDash || id === 4 || driving;
    if (body.root.visible) body.update({ ...s, cockpit: true });
    root.updateMatrixWorld(true);
    const { canvas, camera } = bake(root, view);
    focus(canvas, id);
    const project = (p) => {
      p.project(camera);
      return [(p.x + 1) * width * 0.5, (1 - p.y) * viewHeight * 0.5];
    };
    const piv = project(wheel.getWorldPosition(new THREE.Vector3()));
    wheel.visible = true;
    // Bake the rim in a square around its axis. This avoids keeping an
    // extra full-width canvas for a part covering only a fraction of the frame.
    const radius = Math.ceil(width * 0.201),
      x0 = Math.floor(piv[0] - radius),
      y0 = Math.floor(piv[1] - radius);

    const rim = driving ? bake(wheel, view, [x0, y0, radius * 2, radius * 2]).canvas : null;
    wheel.rotation.z = position;
    const displays = driving
      ? screens.map((mesh) => {
          const pt = (i) =>
            project(
              new THREE.Vector3()
                .fromBufferAttribute(mesh.geometry.attributes.position, i)
                .applyMatrix4(mesh.matrixWorld),
            );
          const [x, y] = pt(0),
            [r, v] = pt(1),
            [a, b] = pt(2);
          // Reduce each instrument once per texture update, preserving fine
          // lettering and the shift dots when the display is tilted.
          const tex = mesh.material.map,
            small = document.createElement('canvas');
          small.width = Math.round(Math.hypot(r - x, v - y) * 1.4);
          small.height = Math.round(Math.hypot(a - x, b - y) * 1.4);
          const painter = small.getContext('2d');
          painter.imageSmoothingQuality = 'high';
          return {
            tex,
            small,
            painter,
            version: -1,
            transform: [r - x, v - y, a - x, b - y, x, y],
          };
        })
      : [];
    if (driving) {
      // Tint only the transparent road opening. Do this once, behind all
      // opaque geometry, so the instruments retain full contrast.
      const c = canvas.getContext('2d');
      const film = c.createLinearGradient(0, 0, 0, viewHeight * 0.57);
      film.addColorStop(0, 'rgba(26,40,52,.32)');
      film.addColorStop(0.25, 'rgba(66,109,129,.07)');
      film.addColorStop(0.54, 'rgba(123,182,206,.013)');
      film.addColorStop(1, 'rgba(243,211,163,.05)');
      c.save();
      c.globalCompositeOperation = 'destination-over';
      c.fillStyle = film;
      c.fillRect(0, 0, width, viewHeight * 0.57);
      c.restore();
    }
    return { canvas, rim, piv, displays, x0, y0 };
  }

  return function drawDash(ctx, W, H, s, game) {
    const garage = game.phase === 'garage',
      id = garage ? Number(game.preset) : 2;
    if (!frames[id]) return;
    if (!model) initialise(W, H);

    const key = garage
      ? [
          id,
          s.parking,
          s.lights,
          s.high,
          s.signal,
          s.ready,
          s.mode,
          s.energy,
          s.gear,
          s.damp,
          s.aero,
          +(s.doorL > 0.5),
          +(s.doorR > 0.5),
        ].join('-')
      : 'drive';
    let active = layers.get(id);
    if (!garage || !active || active.key !== key) {
      // Garage cameras are baked. Show the selected signal without rebaking every half-second.
      model.cabin.update(garage && s.signal ? { ...s, signalStart: s.time } : s);
    }
    if (!active || active.key !== key) {
      active = prepare(id, s);
      active.key = key;
      layers.set(id, active);
      // Retain the live dash when inspecting another view, limit the extra
      // snapshots on phones to two to avoid hoarding full-resolution canvases.
      if (layers.size > 3)
        for (const older of layers.keys())
          if (older !== 2 && older !== id) {
            layers.delete(older);
            break;
          }
    }
    ctx.save();
    if (garage) {
      const light = ctx.createLinearGradient(0, 0, 0, H);
      light.addColorStop(0, '#3a2b25');
      light.addColorStop(0.4, '#141214');
      light.addColorStop(1, '#0b0c0e');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, W, H);
    }
    // Keep the rim round on wide iPhones. Anchor the crop near the horizon.
    const scale = garage && W < H ? W / width : Math.max(W / width, H / viewHeight);
    ctx.translate((W - width * scale) / 2, (H - viewHeight * scale) * (garage ? 0.5 : 0.46));
    ctx.scale(scale, scale);
    ctx.drawImage(active.canvas, 0, 0);
    if (active.rim) {
      for (const d of active.displays) {
        if (d.version !== d.tex.version) {
          d.painter.drawImage(d.tex.image, 0, 0, d.small.width, d.small.height);
          d.version = d.tex.version;
        }
        ctx.save();
        ctx.transform(...d.transform);
        ctx.drawImage(d.small, 0, 0, 1, 1);
        ctx.restore();
      }
      const [cx, cy] = active.piv;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((s.steer || 0) * ratio);
      ctx.drawImage(active.rim, active.x0 - cx, active.y0 - cy);
      ctx.restore();
    }
    const shade = ctx.createRadialGradient(
      width / 2,
      viewHeight * 0.46,
      width * 0.089,
      width / 2,
      viewHeight * 0.46,
      width * 0.58,
    );
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(0.65, 'rgba(0,0,0,0.035)');
    shade.addColorStop(1, 'rgba(0,0,0,.45)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, viewHeight);
    ctx.restore();
  };
}

export { surface, batch, weave, word, cabinBounce };
function cabinBounce(shader, frame) {
  shader.uniforms.cabinFrame = { value: frame };
  shader.vertexShader =
    'uniform mat4 cabinFrame; varying vec3 vTrim;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    #include <project_vertex>
    vTrim = ((modelMatrix*vec4(transformed,1.)).xyz - cabinFrame[3].xyz) * mat3(cabinFrame);`,
    );
  shader.fragmentShader =
    'uniform mat4 cabinFrame; varying vec3 vTrim;\n' +
    shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `
    #include <aomap_fragment>
    mat3 cabinView=mat3(viewMatrix)*mat3(cabinFrame);
    vec3 N=normal*cabinView;
    vec3 R=reflect(-normalize(vViewPosition),normal)*cabinView;
    float key=.42;
    #if defined(USE_FOG) && defined(FOG_EXP2)
      key=mix(1.0,.08,smoothstep(.0,.00206,fogDensity));
    #endif
    float top=smoothstep(.33,.62,vTrim.y);
    float tunnelLight=(1.-smoothstep(.09,.13,abs(vTrim.x))) * smoothstep(.38,.425,vTrim.y);
    float openSky=mix(.18,1.,max(top,tunnelLight));
    float edgeLight=max(dot(N,vec3(-.57,.78,.26)),0.);
    float across=max(dot(N,vec3(.63,.52,.57)),0.);
    float pool=max(0.,1.-dot(vTrim.xz,vTrim.xz)*.78);
    float rim=1.-abs(dot(normal,normalize(vViewPosition)));
    float sky=pow(max(0.,dot(R,vec3(-.28,.915,.29))),4.);
    float streak=abs(R.y-.48+.16*R.x);
    float strip=1.-smoothstep(.034,.06+.3*roughness,streak);
    float headrest=smoothstep(.185,.255,vTrim.z);
    float shade=key*openSky*mix(1.,.69,headrest);
    float wheel=(1.-smoothstep(.05,.12,abs(vTrim.z+.32)))*(1.-smoothstep(.155,.217,abs(vTrim.x+.36)));
    float band=1.-smoothstep(.008,.14,abs(vTrim.y+.326*vTrim.x-.793));
    float rays=(.3+.7*max(across,N.y))*(.35+sky*1.2+strip*.65+rim*rim*.7);
    float glint=.23+.77*metalness;
    reflectedLight.indirectDiffuse*=openSky*.61;
    reflectedLight.indirectSpecular*=openSky*(.58+.17*metalness);
    reflectedLight.directDiffuse*=openSky*(.36+.41*wheel);
    reflectedLight.directSpecular*=openSky*(.41+.42*metalness);
    reflectedLight.indirectDiffuse+=shade*(.22+.18*band+across*.61)*material.diffuseColor*vec3(1.,.91,.82);
    reflectedLight.indirectSpecular+=shade*vec3(1.,.88,.76)*(
        (.065+.17*wheel+.046*headrest)*glint*rays
        +.024*strip*(.34+.66*wheel)+.02*headrest*band
        +(.11*sky+.16*strip)*metalness
    );
  `,
    );
}
