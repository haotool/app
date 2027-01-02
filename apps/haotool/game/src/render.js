/* global devicePixelRatio, document, innerHeight, innerWidth */
import { buildRivalKit } from './rivalMesh.js';
import { paceMesh } from './paceMesh.js';
import { setStance, orbitScale } from './stance.js';
import { optics } from './optics.js';
import { showTraffic } from './traffic.js';
import * as T from 'three';
import { vehicles } from './vehicles.js';
import { tyreMarks } from './rubber.js';
import { createWorld } from './world.js';
import { angle, clamp, wrap } from './road.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
function environment() {
  const w = 512,
    h = 256,
    pixels = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = i / w,
        v = j / h,
        y = Math.sin((v - 0.5) * Math.PI);
      const ridges =
        0.08 + 0.05 * Math.sin(34 * u) + 0.018 * Math.sin(101 * u) + 0.006 * Math.cos(501 * u);
      const outdoor = y > ridges;
      let c = outdoor
        ? [1.6 - y, 1.77 - 0.87 * y, 1.92 - 0.54 * y]
        : y > 0
          ? [0.12, 0.16, 0.13]
          : [0.24, 0.22, 0.205];
      const bands =
        (v > 0.655 && v < 0.68 && u < 0.32) ||
        (v > 0.565 && v < 0.622 && u > 0.49 && u < 0.695) ||
        (v > 0.748 && v < 0.79 && u > 0.78);
      if (bands) c = [4.8, 4.6, 4.25];
      if ((u - 0.16) ** 2 + (v - 0.645) ** 2 < 0.00085) c = [28, 21, 13];
      pixels.set([...c, 1], 4 * (j * w + i));
    }
  const texture = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.FloatType);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}
function makeShadow() {
  const can = document.createElement('canvas');
  can.width = 128;
  can.height = 256;
  const c = can.getContext('2d');
  c.filter = 'blur(7px)';
  c.fillStyle = '#000d';
  c.fillRect(14, 16, 100, 229);
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2.62, 5.35),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(can),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetUnits: -3,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.027;
  return mesh;
}
function studio() {
  const g = new T.Group();
  function block(x, y, z, w, h, d, color, roughness = 0.7, lit = false) {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      lit ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color, roughness }),
    );
    m.position.set(x, y, z);
    m.receiveShadow = true;
    g.add(m);
    return m;
  }
  const floor = block(0, -0.1, 0, 48, 0.2, 48, 0x65534b, 0.8);
  const tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  const ctx = tile.getContext('2d');
  const data = ctx.createImageData(512, 512);
  for (let i = 0; i < 512 ** 2; i++) {
    const x = i % 512,
      y = Math.floor(i / 512),
      v =
        x < 1 || y < 1
          ? 108
          : 204 +
            Math.sin(i * 709.84) * 11 +
            Math.cos(Math.sin(i * 167.7) * 1e5) * 17 +
            Math.sin(x * 0.112 + y * 0.18) * 3;
    data.data.set([v, v, v, 255], 4 * i);
  }
  ctx.putImageData(data, 0, 0);
  const tex = new T.CanvasTexture(tile);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(20, 20);
  tex.colorSpace = T.SRGBColorSpace;
  floor.material.map = tex;
  floor.material.bumpMap = tex;
  floor.material.bumpScale = 0.003;

  for (let i = 0; i < 4; i++) {
    const wall = new T.Group();
    wall.rotation.y = (i * Math.PI) / 2;
    g.add(wall);
    const add = (...args) => wall.add(block(...args));
    for (let j = -8; j <= 8; j++) {
      add(2.5 * j, 5, -12, 2.488, 10, 0.28, 0x383c40);
      add(2.5 * j, 1, -11.8, 2.49, 0.02, 0.02, 0xffb477, 0, true);
      if (j % 2 === 0) add(2.5 * j, 4, -11.7, 0.14, 8, 0.3, 0x25292a);
    }
    add(0, 6, -11.77, 40, 0.13, 0.08, 0xffefde, 0, true);
  }
  for (let i = -5; i < 6; i++) {
    const slat = block(i * 2, 5.1, 0, 0.84, 0.18, 24, 0x383938);
    slat.rotation.y = 0.45;
    slat.castShadow = true;
  }
  return g;
}
export const views = ['近距追車', '遠距追車', '左駕座艙', '前視', '前蓋', '前保桿'];
export const presets = [
  ['俯視', [5.648, 4.546, -7.067], [-0.09, 0.276, -0.452], 17.17],
  ['車尾', [2.472, 1.135, 7.926], [-0.1, 0.632, 0.637], 18.7],
  ['正面', [0.07, 0.654, -10.51], [0.019, 0.543, -1], 7.92],
  ['剪刀門', [-10.37, 1.43, 8.5], [0.006, 0.823, 0.04], 12.75],
  ['座艙', [0, 0.89, 0.506], [0, 0.465, -0.36], 55],
  ['副駕', [0.04141, 0.72142, -0.33046], [0.34815, 0.63092, -0.513], 16.276],
  ['啟動鍵', [-0.23, 0.594, -0.007], [0, 0.452, -0.135], 30],
  ['座椅', [0.079, 0.962, 0.179], [0.271, 0.796, 0.328], 39.6],
  ['引擎', [0, 2.74, 2.81], [0, 0.9, 1.295], 36],
];
export const ninePresets = [
  ['俯視', [5.5, 4.38, -6.42], [0, 0.44, 0], 20],
  ['車尾', [2.58, 1.35, 7.55], [0, 0.69, 0.52], 19],
  ['正面', [0, 0.813, -9.5], [0, 0.654, -1], 10.8],
  ['車門', [-8.46, 2.03, 6.9], [0, 0.71, 0], 15.5],
  ['座艙', [0, 0.99, 0.465], [0, 0.598, -0.444], 61],
  ['副駕', [0.024, 0.93, 0.42], [0.34, 0.655, -0.56], 32],
  ['方向盤', [-0.36, 0.974, 0.187], [-0.36, 0.733, -0.321], 46],
  ['儀表', [-0.36, 0.841, -0.339], [-0.36, 0.763, -0.507], 52],
  ['尾翼', [1.45, 2.53, 3.73], [0, 0.9, 1.41], 30],
];
import { zr1Frames } from './zr1Cabin.js';
const zrPresets = [
  ['俯視', [5.5, 4.38, -6.42], [0, 0.48, 0], 21],
  ['車尾', [3.65, 1.57, 7.55], [0, 0.67, 0.43], 19],
  ['正面', [0, 0.813, -9.5], [0, 0.624, -1], 10.9],
  ['車門', [-8.46, 2.03, 6.9], [0, 0.71, 0], 16.8],
  ...[4, 5, 6, 7].map((i) => ['', ...zr1Frames[i]]),
  ['尾翼', [1.45, 2.68, 3.95], [0, 0.9, 1.41], 33],
];
import { gtbFrames } from './gtbCabin.js';
const gtbPresets = [
  ...zrPresets.slice(0, 4),
  ...[4, 5, 6, 7].map((i) => ['', ...gtbFrames[i]]),
  ['引擎', [0.67, 3.63, 2.58], [0, 0.89, 1.24], 33],
];
import { nismoFrames } from './nismoCabin.js';
const nismoPresets = [
  ...zrPresets.slice(0, 4),
  ...[4, 5, 6, 7].map((i) => ['', ...nismoFrames[i]]),
  ['車尾', [0, 1.06, 5], [0, 0.68, 2], 26],
  ['引擎艙', [0, 2.05, -2.66], [0, 0.68, -1.408], 39],
];
import { emiraPresets } from './emiraCabin.js';
import { m2Presets } from './m2Cabin.js';
import { gr86Presets } from './gr86Cabin.js';
import { mxPresets } from './mxCabin.js';
import { horsePresets } from './horseCabin.js';
import { supraFrames } from './supraCabin.js';
const supraPresets = [
  ...zrPresets.slice(0, 4),
  ...[4, 5, 6, 7].map((i) => ['', ...supraFrames[i]]),
  ['鴨尾', [0.85, 1.38, 4.1], [0, 0.88, 1.96], 31],
  ['引擎艙', [0, 2.07, -2.76], [0, 0.69, -1.39], 39],
];
export class Graphics {
  constructor(view, course = 'ridge', vehicle = vehicles[0], stage) {
    this.vehicle = vehicle;
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas: view,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    }));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    const scene = (this.scene = new T.Scene());
    scene.background = new T.Color(0xa5cbeb);
    scene.fog = new T.FogExp2(0xb6cfe0, 0.00138);
    const sun = (this.sun = new T.DirectionalLight(0xffe0b5, 2.75));
    this.hemi = new T.HemisphereLight(0xe7f4ff, 0xb79d8b, 1.55);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -7,
      right: 7,
      top: 7,
      bottom: -7,
      near: 0.1,
      far: 85,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.00048;
    sun.shadow.normalBias = 0.013;
    scene.add(sun, sun.target, this.hemi);
    this.camera = new T.PerspectiveCamera(53, 1, 0.025, 3000);
    const env = environment(),
      pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromEquirectangular(env).texture;
    pm.dispose();
    env.dispose();
    this.traffic = showTraffic(scene);
    this.stage = stage;
    this.world = createWorld(scene, course, stage);
    this.course = course;
    this.marks = tyreMarks(scene);
    this.car = vehicle.exterior();
    this.cabin = vehicle.cockpit();
    this.base = new T.Group();
    this.rig = new T.Group();
    this.rig.add(this.car.root, this.cabin.root);
    this.base.add(this.rig, makeShadow());
    scene.add(this.base);
    this.car.root.traverse((m) => {
      if (m.isMesh && !m.material.transparent) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    this.pacer = paceMesh(this.car);
    scene.add(this.pacer.root);
    this.optics = optics(this.car.root);
    this.axles = new T.Group();
    for (const w of this.car.wheels || []) this.axles.add(w.suspension);
    this.base.add(this.axles);
    this.studio = studio();
    scene.add(this.studio);
    // Keep the emitters on the chassis, even with hidden body (bumper camera).
    // Approximate optical centres, not photometric factory data.
    const [x, y, z] = {
      revuelto: [0.78, 0.52, 2.51],
      911: [0.69, 0.69, 2.28],
      zr1: [0.77, 0.58, 2.38],
      gtb: [0.72, 0.55, 2.31],
      nismo: [0.65, 0.64, 2.23],
      supra: [0.69, 0.59, 2.25],
      horse: [0.73, 0.7, 2.42],
      emira: [0.661, 0.619, 1.889],
      m2: [0.675, 0.642, 2.14],
      gr86: [0.61, 0.587, 2.078],
      mx5: [0.515, 0.542, 1.93],
    }[vehicle.id] || [0.7, 0.61, 2.35];
    this.red = new T.PointLight(0xff2414, 0, 3, 1.6);
    this.red.position.set(
      0,
      0.44,
      vehicle.id === 'gr86' ? 2.38 : vehicle.id === 'mx5' ? 2.2 : 2.68,
    );
    this.base.add(this.red);
    this.beams = [-1, 1].map((side) => {
      const beam = new T.SpotLight(0xfff3dc, 0, 78, 0.39, 0.92, 0.72);
      beam.position.set(side * x, y, -z);
      this.base.add(beam, beam.target);
      return beam;
    });
    this.mirror = new T.WebGLRenderTarget(384, 112);
    this.rearCam = new T.PerspectiveCamera(32, 384 / 112, 0.4, 1800);
    if (this.cabin.innerMirror) {
      const mat = this.cabin.innerMirror;
      mat.map = this.mirror.texture;
      mat.map.repeat.x = -1;
      mat.map.offset.x = 1;
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
    }
    this.lastMirror = -1;
    this.ais = [];
    this.look = 0;
    this.incline = 0;
    this.zoom = 1;
    this.heading = 0;
    this.resize(innerWidth > 1100 ? '高' : '標準');
  }
  setCourse(id, stage) {
    if (id === this.course && stage === this.stage) return;
    const old = this.world.root,
      trash = new Set();
    old.removeFromParent();
    old.traverse((o) => {
      if (o.geometry) trash.add(o.geometry);
      if (o.material)
        for (const m of [o.material].flat()) {
          if (trash.has(m)) continue;
          trash.add(m);
          for (const key in m) if (m[key]?.isTexture) trash.add(m[key]);
        }
      if (o.isInstancedMesh) trash.add(o);
    });
    trash.forEach((item) => item.dispose());
    this.stage = stage;
    this.world = createWorld(this.scene, id, stage);
    this.course = id;
  }
  resize(quality) {
    this.quality = quality;
    const { renderer, camera } = this;
    const width = (this.displayWidth = renderer.domElement.clientWidth || innerWidth);
    const height = (this.displayHeight = renderer.domElement.clientHeight || innerHeight);
    renderer.shadowMap.enabled = quality === '高';
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        Math.sqrt(
          (quality === '高' ? 2400000 : quality === '標準' ? 1330000 : 540000) / (width * height),
        ),
      ),
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  addRival(index) {
    this.rivalKit ??= buildRivalKit(this.vehicle.exterior());
    const base = new T.Group();
    const model = this.rivalKit([0x0ea6ea, 0xeeeeee, 0xafe81d, 0xb9f3ff][index]);
    base.add(model.root, makeShadow());
    this.scene.add(base);
    this.ais.push({ model, base });
  }
  draw(s, game, elapsed) {
    const { renderer, scene, base, rig, sun, hemi, camera, car, cabin, world } = this;
    const { phase, cam, night = 0, preset = 0, others = [], t = 0 } = game;
    const garage = phase === 'garage',
      home = phase === 'home',
      photo = phase === 'photo',
      track = !garage && !home && !photo;
    const inside = garage ? preset >= 4 && preset <= 7 : track && cam === 2;
    const pose = game.pose || s;
    const a = garage ? 0 : pose.a;
    const ix = wrap(s.index, world.points.length),
      tunnel = garage || this.course !== 'ridge' ? 0 : clamp(Math.min(ix - 494, 626 - ix) / 12);
    this.traffic(game.traffic);
    this.marks(s, phase === 'run');
    base.position.set(garage ? 0 : pose.x, garage ? 0 : pose.y + 0.009, garage ? 0 : pose.z);
    base.rotation.set(garage ? 0 : s.h, -a, 0, 'YXZ');
    setStance(rig, s);
    this.axles.visible = rig.visible = !track || (cam !== 3 && cam !== 5);
    const braking = s.stopLight ?? s.brake > 0.06;
    this.red.color.setHex(s.reverse && !braking ? 0xfff6dd : 0xff2010);
    this.red.intensity =
      (braking ? 1.85 : s.reverse ? 1.25 : s.parking ? 0.14 : 0) * (s.wet ? 1.28 : 1);
    this.optics(s);
    car.update({
      ...s,
      cockpit: inside,
      detailedCabin: inside || home || garage || photo,
      reverse: s.reverse,
    });
    cabin.root.visible = inside || home || garage || photo;
    if (cabin.root.visible) cabin.update(s);
    const ghost = others[0]?.ghost ? others[0] : null;
    const distance = ghost ? Math.hypot(ghost.x - s.x, ghost.z - s.z) : Infinity;
    this.pacer.root.visible = track && distance < 160 && distance > 3.2;
    if (this.pacer.root.visible) this.pacer.update(ghost, distance);
    if (!ghost) for (let i = this.ais.length; i < Math.min(others.length, 4); i++) this.addRival(i);
    this.ais.forEach(({ base: b, model }, i) => {
      const o = others[i];
      b.visible =
        !ghost && !!o && !o.finished && !garage && !home && Math.hypot(o.x - s.x, o.z - s.z) < 400;
      if (!b.visible) return;
      b.position.set(o.x, o.y + 0.009, o.z);
      b.rotation.set(o.h, -o.a, 0, 'YXZ');
      model.update(o, night);
    });
    world.root.visible = !garage;
    this.studio.visible = garage;
    let n = garage ? 0 : home ? Math.max(0.57, night) : night;
    sun.position.copy(base.position).add(garage ? V(16, 17, -12) : V(-18, 14, -23));
    sun.color.set(home ? 0xffb377 : garage ? 0xffce97 : 0xffe0b5);
    sun.target.position.copy(base.position);
    sun.intensity = (garage ? 1.95 : 2.37) * (1 - n * 0.9) * (1 - tunnel * 0.99);
    hemi.intensity = (garage ? 0.87 : 1.43) * (1 - 0.68 * n) * (1 - 0.65 * tunnel) + 0.51 * tunnel;
    scene.environmentIntensity =
      (garage ? 0.65 : 0.83) * (1 - 0.59 * n) * (1 - 0.79 * tunnel) + 0.15 * tunnel;
    scene.fog.color.set(0xb6cfe0).lerp(new T.Color(0x213753), n);
    scene.fog.density = garage ? 0 : 0.00138 + n * 0.00047;
    const dusk = garage && preset === 1;
    // Rotate the existing studio strips across the rear haunches, without another light pass.
    scene.environmentRotation.y = dusk ? 0.19 : 0;
    this.studio.children[0].material.color.set(dusk ? 0x27364b : 0x65534b);
    hemi.color.set(dusk ? 0x99bdec : 0xe7f4ff);
    hemi.groundColor.set(dusk ? 0x385580 : 0xb79d8b);
    if (dusk) {
      sun.position.set(19, 6, -3);
      sun.color.set(0xffbc83);
      sun.intensity = 2.4;
      hemi.intensity = 0.75;
      scene.environmentIntensity = 0.49;
      scene.fog.color.set(0x2a374a);
      scene.fog.density = 0.032;
    }
    const main = s.high ?? game.high;
    for (const [i, lamp] of this.beams.entries()) {
      lamp.intensity = s.lights ? (main ? 108 : 48) : 0;
      lamp.distance = main ? 148 : 76;
      lamp.angle = main ? 0.344 : 0.39;
      lamp.target.position.set(i ? 1.5 : -0.68, main ? -1.05 : i ? -1 : -1.5, main ? -38 : -21);
    }
    base.updateMatrixWorld(true);
    const ar = camera.aspect;
    const look = this.look + (game.head || 0);
    const move = (from, to, fov, orbit = false, offset = 0) => {
      let pivot = V(...to),
        d = V(...from).sub(pivot);
      if (orbit) {
        const sp = new T.Spherical().setFromVector3(d);
        if (inside) {
          // Pan around a fixed eye, never orbit it through a seat or dashboard.
          const eye = pivot.clone().add(d);
          sp.theta += clamp(look, -0.62, 0.62);
          sp.phi = clamp(sp.phi - this.incline, 0.48, 2.22);
          d.setFromSpherical(sp);
          pivot.copy(eye).sub(d);
          fov = clamp(fov * this.zoom, 12, 98);
        } else {
          const close = garage && preset >= 8;
          sp.theta += close ? clamp(look, -0.66, 0.66) : look;
          sp.phi = clamp(
            sp.phi - (close ? clamp(this.incline, -0.24, 0.57) : this.incline),
            0.045,
            Math.PI * 0.51,
          );
          d.setFromSpherical(sp);
          d.multiplyScalar(close ? Math.max(this.zoom, 0.84) : orbitScale(d, pivot, this.zoom));
        }
      }
      camera.position.copy(base.localToWorld(d.add(pivot)));
      if (orbit) camera.position.y = Math.max(camera.position.y, base.position.y + 0.12);
      camera.lookAt(base.localToWorld(pivot));
      camera.fov = fov;
      camera.clearViewOffset();
      if (offset)
        camera.setViewOffset(
          this.displayWidth,
          this.displayHeight,
          -offset * this.displayWidth,
          0,
          this.displayWidth,
          this.displayHeight,
        );
      camera.updateProjectionMatrix();
    };
    if (home) {
      const distance = ar < 1 ? 1 / ar : 1;
      move(
        [4.75 * distance, 1.29 * distance, 6.63 * distance],
        [0, 0.61, 0],
        ar > 1 ? Math.max(24, 48 / ar) : 43,
        true,
        ar > 1.14 ? 0.18 : 0,
      );
    } else if (garage) {
      const [, from, to, fov] = (
        this.vehicle.id === 'emira'
          ? emiraPresets
          : s.m2
            ? m2Presets
            : s.gr86
              ? gr86Presets
              : s.mx5
                ? mxPresets
                : s.horse
                  ? horsePresets
                  : s.supra
                    ? supraPresets
                    : s.nismo
                      ? nismoPresets
                      : s.gtb
                        ? gtbPresets
                        : s.zr1
                          ? zrPresets
                          : s.turbo
                            ? ninePresets
                            : presets
      )[preset];
      move(from, to, Math.min(97, fov * Math.max(1, 1.778 / ar)), true);
      camera.rotateZ(
        this.vehicle.id === 'emira' ||
          s.m2 ||
          s.gr86 ||
          s.mx5 ||
          s.horse ||
          s.supra ||
          s.nismo ||
          s.gtb ||
          s.zr1 ||
          s.turbo
          ? 0
          : preset === 1
            ? 0.125
            : preset === 5
              ? -0.255
              : preset === 7
                ? -0.833
                : 0,
      );
    } else if (photo)
      move([3.8, 1.52, 5.05], [0, 0.53, 0], Math.min(95, Math.max(35, 42 / ar)), true);
    else if (cam < 2) {
      const r = cam === 1 ? 9.9 : 6.7,
        z = ar < 1 ? 1.17 : 1;
      this.heading = angle(
        this.heading +
          angle(a - (s.slipAngle || 0) * (s.drift || 0) * 0.72 - this.heading) *
            (1 - Math.exp(-elapsed * 11)),
      );
      const back = a - this.heading + look;
      move(
        [Math.sin(back) * r * z, cam === 1 ? 3.65 : 2.13, Math.cos(back) * r * z],
        [-Math.sin(look) * 2.55, 0.58, -Math.cos(look) * 2.55],
        (cam ? 53 : 49) + clamp(s.speed / 220) * 6 + (ar < 1 ? 11 : 0),
      );
    } else {
      const eye =
        cam === 2
          ? cabin.eye.toArray()
          : cam === 3
            ? [0, 1, -1.21]
            : cam === 4
              ? [0, 1.04, -0.92]
              : [0, 0.43, -2.514];
      move(
        eye,
        [
          eye[0] + Math.sin(look),
          eye[1] - (cam === 2 ? 0.134 : 0.083) + this.incline,
          eye[2] - Math.cos(look),
        ],
        cam === 2 ? 57 : 64,
      );
    }
    if (!garage) world.update({ time: t, night: n, wet: s.wet, position: camera.position });
    if (
      track &&
      cam === 2 &&
      Math.abs(t - this.lastMirror) >
        (this.quality === '高' ? 0.082 : this.quality === '低' ? 0.25 : 0.133)
    ) {
      this.lastMirror = t;
      this.rearCam.position.copy(base.localToWorld(V(0, 1.08, 2.21)));
      this.rearCam.lookAt(base.localToWorld(V(0, 0.62, 10)));
      base.visible = false;
      renderer.setRenderTarget(this.mirror);
      renderer.render(scene, this.rearCam);
      base.visible = true;
      renderer.setRenderTarget(null);
    }
    renderer.render(scene, camera);
  }
}
