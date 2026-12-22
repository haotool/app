import { makePlane } from './plane';
import * as T from 'three';
import { makeEnemy, makeTower } from './actors';
import { createIsland } from './island';
import { getMap, region } from './maps';
import { range, type Game, type Fx } from './engine';

const colors = { bolt: 0x62ffd6, ice: 0x65ddff, bomb: 0xff9935 };
type Figure = ReturnType<typeof makeEnemy> & { angle: number; pulse: number; key: string };
interface Effect {
  age: number;
  life: number;
  run: (p: number) => void;
  node: T.Object3D;
}
const up = new T.Vector3(0, 1, 0);
const temporary = new T.Vector3();
function release(scene: T.Object3D) {
  const materials = new Set<T.Material>(),
    geometries = new Set<T.BufferGeometry>();
  scene.traverse((obj) => {
    if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
      if (obj.geometry instanceof T.BufferGeometry)
        geometries.add(obj.geometry as T.BufferGeometry);
      const m = obj.material as T.Material | T.Material[];
      if (Array.isArray(m)) m.forEach((a) => materials.add(a));
      else materials.add(m);
      if (obj instanceof T.InstancedMesh) obj.dispose();
    }
  });
  for (const m of materials) {
    if ('map' in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  }
  for (const g of geometries) g.dispose();
}
export class Battlefield {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera(-10, 10, 5, -5, 0.1, 120);
  private animate = (time: number) => {
    void time;
  };
  private elapsed = 0;
  private id = 0;
  private figures = new Map<string, Figure>();
  private bars = new Map<number, T.Sprite>();
  private effects: Effect[] = [];
  private yaw = 0;
  private zoom = 1;
  private tilt = 0.88;
  private width = 1;
  private height = 1;
  private radius = new T.Group();
  private meshes = new Map<string, T.Mesh>();
  private buttons: HTMLButtonElement[] = [];
  private active = -1;
  private pads: HTMLElement;
  private pool = new Map<string, Figure[]>();

  constructor(canvas: HTMLCanvasElement, pads: HTMLElement) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'low-power',
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
    this.pads = pads;
  }
  load(id: number) {
    this.clear();
    this.id = id;
    const { path, pads } = getMap(id);
    this.animate = createIsland(this.scene, region(id), path, pads);
    const ring = new T.Mesh(
      new T.RingGeometry(0.987, 1, 80),
      new T.MeshBasicMaterial({ color: 0xfff6b6, side: T.DoubleSide }),
    );
    const disk = new T.Mesh(
      new T.CircleGeometry(1, 80),
      new T.MeshBasicMaterial({
        color: 0xfff28a,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    );
    this.radius = new T.Group();
    this.radius.add(ring, disk);
    this.radius.rotation.x = -Math.PI / 2;
    this.scene.add(this.radius);
    const stone = new T.CylinderGeometry(0.68, 0.76, 0.2, 10),
      gold = new T.CylinderGeometry(0.58, 0.61, 0.12, 10);
    const border = new T.MeshStandardMaterial({ color: 0xf6c577, flatShading: true });
    const inner = new T.MeshStandardMaterial({ color: 0x416d75, flatShading: true });
    pads.forEach(([x, z], i) => {
      const pad = new T.Mesh(stone, border);
      pad.position.set(x, 0.095, z);
      const top = new T.Mesh(gold, inner);
      top.position.y = 0.1;
      pad.add(top);
      this.scene.add(pad);
      const b = document.createElement('button');
      b.className = 'pad';
      b.dataset.pad = String(i);
      b.setAttribute('aria-label', '地基 ' + (i + 1));
      this.pads.append(b);
      this.buttons.push(b);
    });
    this.reset();
  }
  clear() {
    for (const figure of this.figures.values()) figure.dispose();
    for (const arr of this.pool.values()) for (const f of arr) f.dispose();
    for (const mesh of this.meshes.values()) this.scene.add(mesh);
    release(this.scene);
    if (this.scene.background instanceof T.Texture) this.scene.background.dispose();
    this.scene = new T.Scene();
    this.figures.clear();
    this.bars.clear();
    this.pool.clear();
    this.meshes.clear();
    this.effects = [];
    this.pads.replaceChildren();
    this.buttons = [];
    this.active = -1;
    this.elapsed = 0;
  }
  reset() {
    this.yaw = 0;
    this.zoom = 1;
    this.tilt = 0.88;
    this.resize();
  }
  orbit(dx: number, dy: number, scale = 1) {
    this.yaw += dx * 0.007;
    this.tilt = T.MathUtils.clamp(this.tilt + dy * 0.004, 0.51, 1.34);
    this.zoom = T.MathUtils.clamp(this.zoom * scale, 0.84, 1.7);
    this.resize();
  }
  resize() {
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    if (this.width !== w || this.height !== h) {
      this.width = w;
      this.height = h;
      this.renderer.setSize(w, h, false);
    }
    const aspect = w / h,
      cos = Math.abs(Math.cos(this.yaw)),
      sin = Math.abs(Math.sin(this.yaw));
    const view =
      Math.max(
        (19.25 * cos + 10 * sin) / aspect,
        (10 * cos + 18.5 * sin) * Math.sin(this.tilt) + 2.5 * Math.cos(this.tilt) + 1.35,
      ) / this.zoom;
    const c = this.camera;
    c.left = (-view * aspect) / 2;
    c.right = -c.left;
    c.top = view / 2;
    c.bottom = -c.top;
    c.position.set(
      32 * Math.cos(this.tilt) * Math.sin(this.yaw),
      32 * Math.sin(this.tilt),
      32 * Math.cos(this.tilt) * Math.cos(this.yaw),
    );
    c.lookAt(0, 0.28, 0);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    this.placeButtons();
  }
  private placeButtons() {
    getMap(this.id).pads.forEach(([x, z], i) => {
      const b = this.buttons[i];
      if (!b) return;
      const occupied = this.figures.has('t' + i);
      const v = temporary.set(x, occupied ? 0.93 : 0.27, z).project(this.camera);
      b.style.left = (v.x + 1) * 50 + '%';
      b.style.top = (1 - v.y) * 50 + '%';
      b.classList.toggle('occupied', occupied);
      b.classList.toggle('chosen', i === this.active);
      const label = (occupied ? '防禦塔 ' : '地基 ') + (i + 1);
      if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
    });
  }
  private effectShape(key: string, geo: () => T.BufferGeometry, color: number) {
    let mesh = this.meshes.get(key);
    if (!mesh) {
      mesh = new T.Mesh(
        geo(),
        new T.MeshBasicMaterial({
          color,
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        }),
      );
      this.meshes.set(key, mesh);
    }
    return mesh.clone();
  }
  private fx(node: T.Object3D, life: number, run: (p: number) => void) {
    this.scene.add(node);
    this.effects.push({ node, life, age: 0, run });
    run(0);
  }
  private burst(at: T.Vector3, color: number, size: number) {
    const wave = this.effectShape('ring' + color, () => new T.RingGeometry(0.87, 1, 28), color);
    wave.rotation.x = -Math.PI / 2;
    wave.position.copy(at);
    wave.position.y = 0.32;
    this.fx(wave, 0.34, (p) => wave.scale.setScalar(size * (p + 0.08)));
    for (let i = 0; i < 7; i++) {
      const spark = this.effectShape(
        'bit' + color + (i % 2),
        () => new T.OctahedronGeometry(0.13),
        i % 2 ? color : 0xffef94,
      );
      const a = i * 2.4;
      this.fx(spark, 0.38 + i * 0.022, (p) => {
        spark.position.copy(at);
        spark.position.x += size * Math.sin(a) * p;
        spark.position.z += size * Math.cos(a) * p;
        spark.position.y += Math.sin(p * Math.PI) * size * (0.55 + i * 0.1) - p * 0.32;
        spark.rotation.z = a + 7 * p;
        spark.scale.setScalar((1 - p) * size);
      });
    }
  }
  fire(events: Fx[]) {
    for (const e of events) {
      const at = new T.Vector3(e.x, 0.65, e.z);
      if (e.type === 'shot' && e.kind && e.pad !== undefined) {
        const kind = e.kind;
        const [x, z] = getMap(this.id).pads[e.pad];
        const tower = this.figures.get('t' + e.pad);
        if (tower) {
          tower.angle = Math.atan2(e.x - x, e.z - z);
          tower.pulse = 1;
        }
        const target = this.figures.get('e' + e.id);
        if (target) target.pulse = 1;
        const from = new T.Vector3(x, 1.55, z),
          dir = at.clone().sub(from);
        const ball = kind === 'bomb';
        const shot = this.effectShape(
          kind,
          () =>
            ball
              ? new T.IcosahedronGeometry(0.205, 1)
              : new T.CylinderGeometry(0.055, 0.095, 0.86, 6),
          colors[kind],
        );
        shot.quaternion.setFromUnitVectors(up, dir.normalize());
        this.fx(shot, ball ? 0.29 : 0.13, (p) => {
          shot.position.lerpVectors(from, at, p);
          if (ball) shot.position.y += Math.sin(p * Math.PI) * 1.4;
          if (p === 1 && kind !== 'bolt') this.burst(at, colors[kind], ball ? 1.42 : 0.6);
        });
      } else if (e.type === 'kill' || e.type === 'leak') {
        if (e.gold) this.prize(e.x, e.z, e.gold);
        this.burst(at, e.type === 'kill' ? 0xffc544 : 0xff4343, 0.8);
      } else if (e.type === 'strike') {
        const beam = this.effectShape(
          'beam',
          () => new T.CylinderGeometry(0.06, 0.2, 9, 8),
          0xfff6b2,
        );
        beam.position.copy(at);
        beam.position.y = 4.5;
        this.fx(beam, 0.48, (p) => beam.scale.set(1 - p, 1, 1 - p));
        this.burst(at, 0xff7b31, 1.7);
      }
    }
  }
  flyover() {
    const { root: plane, tick } = makePlane();
    plane.scale.setScalar(1.12);
    this.fx(plane, 1.42, (p) => {
      plane.position.set(-14 + 28 * p, 2.5 + Math.sin(p * Math.PI) * 1.3, 3 - p * 5);
      plane.rotation.set(Math.sin(6 * p) * 0.52, 0.19, 0.09 * Math.cos(p * 6));
      tick(p * 1.42);
      if (p === 1) release(plane);
    });
  }
  private prize(x: number, z: number, gold: number) {
    if (this.pads.querySelectorAll('.prize').length >= 8) return;
    const v = temporary.set(x, 1.1, z).project(this.camera);
    const item = document.createElement('span');
    item.className = 'prize';
    item.textContent = '+' + gold;
    item.style.left = (v.x + 1) * 50 + '%';
    item.style.top = (1 - v.y) * 50 + '%';
    this.pads.append(item);
    window.setTimeout(() => item.remove(), 800);
  }
  private sync(g: Game) {
    const ids = new Set<string>();
    let changed = false;
    for (const t of g.towers) {
      const id = 't' + t.pad,
        key = t.kind + t.level;
      ids.add(id);
      let f = this.figures.get(id);
      if (f?.key !== key) {
        if (f) {
          this.scene.remove(f.root);
          f.dispose();
        }
        f = { ...makeTower(t.kind, t.level), angle: 0, pulse: 0, key };
        const [x, z] = getMap(g.map).pads[t.pad];
        f.root.scale.setScalar(1.13);
        f.root.position.set(x, 0.23, z);
        this.scene.add(f.root);
        this.figures.set(id, f);
        changed = true;
        this.buttons[t.pad].dataset.level = String(t.level);
      }
    }
    for (const e of g.enemies) {
      const id = 'e' + e.id;
      ids.add(id);
      let f = this.figures.get(id);
      if (!f) {
        f = this.pool.get(e.kind)?.pop() ?? {
          ...makeEnemy(e.kind),
          angle: 0,
          pulse: 0,
          key: e.kind,
        };
        f.root.scale.setScalar(1.17);
        f.root.position.set(e.x, 0, e.z);
        f.pulse = 0;
        this.scene.add(f.root);
        this.figures.set(id, f);
        const bar = new T.Sprite(new T.SpriteMaterial({ color: 0x88fa65, depthTest: false }));
        bar.renderOrder = 5;
        this.bars.set(e.id, bar);
        this.scene.add(bar);
      }
      const pos = f.root.position;
      if (pos.x !== e.x || pos.z !== e.z) f.angle = Math.atan2(e.x - pos.x, e.z - pos.z);
      pos.set(e.x, 0.04, e.z);
      const bar = this.bars.get(e.id);
      if (!bar) continue;
      bar.position.set(e.x, e.kind === 'boss' ? 2.5 : 1.55, e.z);
      bar.scale.set(((e.kind === 'boss' ? 1.8 : 0.93) * e.hp) / e.maxHp, 0.085, 1);
      bar.material.color.set(e.slow > 0 ? 0x52edff : e.hp / e.maxHp < 0.35 ? 0xff574c : 0x90ff58);
    }
    for (const [id, f] of this.figures)
      if (!ids.has(id)) {
        this.scene.remove(f.root);
        this.figures.delete(id);
        if (id.startsWith('t')) {
          changed = true;
          f.dispose();
        } else {
          const arr = this.pool.get(f.key) ?? [];
          arr.push(f);
          this.pool.set(f.key, arr);
          const bar = this.bars.get(+id.slice(1));
          if (bar) {
            this.scene.remove(bar);
            bar.material.dispose();
            this.bars.delete(+id.slice(1));
          }
        }
      }
    if (changed) this.placeButtons();
  }
  draw(g: Game, dt: number, selected: number) {
    this.elapsed += dt;
    this.animate(this.elapsed);
    this.sync(g);
    if (this.active !== selected) {
      this.active = selected;
      this.placeButtons();
    }
    this.radius.visible = selected >= 0;
    if (selected >= 0) {
      const [x, z] = getMap(g.map).pads[selected];
      const t = g.towers.find((t) => t.pad === selected);
      this.radius.position.set(x, 0.11, z);
      this.radius.scale.setScalar(t ? range(t) : 0.92);
    }
    for (const f of this.figures.values()) {
      f.pulse = Math.max(0, f.pulse - dt * 4);
      f.tick(this.elapsed, f.angle, f.pulse);
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const a = this.effects[i];
      a.age += dt;
      a.run(Math.min(1, a.age / a.life));
      if (a.age >= a.life) {
        this.scene.remove(a.node);
        this.effects.splice(i, 1);
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
}
