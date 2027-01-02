/* global document */
// CPU fallback. Render the same interior meshes and UVs into static layers once
// per camera. Between camera switches only the instruments and rim are composited.
import * as T from 'three';
import { createCockpit } from './cockpit.js';
import { createCar } from './car.js';

// Allocate once per device. The reference projection stays at 2:1 so
// changing phone orientation never invalidates the dashboard layers.
let width = 1440,
  viewHeight = 720;
const frames = {
  2: [[-0.36, 0.951, 0.221], [-0.36, 0.817, -0.779], 57],
  4: [[0, 0.89, 0.506], [0, 0.465, -0.36], 55],
  5: [[0.037, 0.704, -0.34], [0.354, 0.632, -0.513], 17.5, -0.255],
  6: [[-0.23, 0.594, -0.007], [0, 0.452, -0.135], 30],
  7: [[0.079, 0.962, 0.179], [0.271, 0.796, 0.328], 39.6, -0.833],
};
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
        if (separation > 0.0027 && separation < 0.095) occlusion += 0.072 * (1 - separation * 10.3);
      }
      const fade = Math.min(1, (x - 12) / 18, (y - 14) / 18, (w - 18 - x) / 18, (h - 16 - y) / 18);
      const k = 1 - occlusion * fade;
      data[i * 4] *= k;
      data[i * 4 + 1] *= k;
      data[i * 4 + 2] *= k;
    }
  }
}
function focus(canvas, id) {
  const settings = { 5: [700, 380, 277, 2.5], 6: [597, 361, 107, 7.5], 7: [365, 151, 160, 4] };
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
  let camera = new T.PerspectiveCamera(fov, 2, 0.024, 200);
  camera.position.fromArray(eye);
  camera.lookAt(new T.Vector3().fromArray(at));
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
    frustum = new T.Frustum();
  const mat = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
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
    const nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
    const p = new T.Vector3(),
      n = new T.Vector3(),
      pos = new T.Vector4();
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
  const cabin = createCockpit(),
    body = createCar(),
    root = new T.Group();
  body.update({ cockpit: true });
  root.add(cabin.root, body.root);
  const wheel = cabin.root.getObjectByName('SteeringWheel');
  const screens = ['Cluster', 'Center', 'Passenger'].map((k) =>
    cabin.root.getObjectByName('Screen_' + k),
  );
  cabin.innerMirror.color.set(0x27323a);
  const ticks = wheel.getObjectByName('DialIndex');
  model = { cabin, root, wheel, screens, body, ticks };
}
function prepare(id, s) {
  const { root, wheel, screens, body, ticks } = model;
  const driving = id === 2;
  const view = frames[id];
  const position = wheel.rotation.z;
  wheel.rotation.z = 0;
  wheel.visible = !driving;
  body.root.visible = id === 4 || driving;
  if (body.root.visible) body.update({ ...s, cockpit: true });
  root.updateMatrixWorld(true);
  const { canvas, camera } = bake(root, view);
  focus(canvas, id);
  const project = (p) => {
    p.project(camera);
    return [(p.x + 1) * width * 0.5, (1 - p.y) * viewHeight * 0.5];
  };
  const piv = project(wheel.getWorldPosition(new T.Vector3()));
  wheel.visible = true;
  // Bake the rim in a square around its axis. This avoids keeping an
  // extra full-width canvas for a part covering only a fraction of the frame.
  const radius = Math.ceil(width * 0.201),
    x0 = Math.floor(piv[0] - radius),
    y0 = Math.floor(piv[1] - radius);
  ticks.visible = !driving;
  const rim = driving ? bake(wheel, view, [x0, y0, radius * 2, radius * 2]).canvas : null;
  ticks.visible = true;
  let tickVersion = -1;
  const tickBuffer = ticks.geometry.attributes.position;
  const points = Array.from({ length: 16 }, () => new T.Vector3());
  function drawIndices(ctx) {
    if (tickVersion !== tickBuffer.version) {
      for (let i = 0; i < 16; i++) {
        const p = points[i]
          .fromBufferAttribute(tickBuffer, i)
          .applyMatrix4(ticks.matrixWorld)
          .project(camera);
        p.x = (p.x + 1) * width * 0.5 - piv[0];
        p.y = (1 - p.y) * viewHeight * 0.5 - piv[1];
      }
      tickVersion = tickBuffer.version;
    }
    ctx.fillStyle = '#ffe5b5';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const p = points[i];
      if (i % 4 === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
      if (i % 4 === 3) ctx.closePath();
    }
    ctx.fill();
  }
  wheel.rotation.z = position;
  const displays = driving
    ? screens.map((mesh) => {
        const pt = (i) =>
          project(
            new T.Vector3()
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
        return { tex, small, painter, version: -1, transform: [r - x, v - y, a - x, b - y, x, y] };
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
  return { canvas, rim, piv, displays, x0, y0, drawIndices };
}

export function drawDash(ctx, W, H, s, game) {
  const garage = game.phase === 'garage',
    id = garage ? Number(game.preset) : 2;
  if (!frames[id]) return;
  if (!model) initialise(W, H);
  const cover = Number(s.cover > 0.5);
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
        id === 6 || id === 4 ? cover : 0,
        +(s.doorL > 0.5),
        +(s.doorR > 0.5),
      ].join('-')
    : 'drive';
  let active = layers.get(id);
  if (!garage || !active || active.key !== key) {
    // Garage cameras are baked. Show the selected signal without rebaking every half-second.
    model.cabin.update(garage && s.signal ? { ...s, signalStart: s.time } : s);
    if (garage) {
      model.cabin.root.getObjectByName('IgnitionCover').rotation.x = -1.16 * cover;
    }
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
  // Keep the D-rim round on wide iPhones. Anchor the crop near the horizon.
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
    ctx.rotate((s.steer || 0) * 11.7);
    ctx.drawImage(active.rim, active.x0 - cx, active.y0 - cy);
    active.drawIndices(ctx);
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
}
