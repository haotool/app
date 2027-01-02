import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, wrap } from './road.js';
const paints = [0xfafaf4, 0x434857, 0xffb30c, 0x6d90ad, 0x9a3031, 0xe8ebec, 0x3e678a, 0xb6bfc6];
export class Traffic {
  constructor(road) {
    this.road = road;
    this.passes = this.contacts = 0;
    this.alert = '';
    // Cars cruise by lane. Distance lost while yielding carries over into replays.
    this.list = Array.from({ length: 48 }, (_, i) => {
      const l = i % 3,
        j = Math.floor(i / 3);
      const kind = l === 2 && j % 2 === 0 ? 2 : (j + l) % 2;
      const start =
        ([98, 54, 28][l] + (j * road.length) / 16 + (j ? 81 * Math.sin(i * 3.3) : 0)) % road.length;
      return {
        id: i,
        delay: 0,
        l,
        start,
        kind,
        paint: paints[(i * 3 + 5) % 8],
        v: [109, 94, 79][l] / 3.6,
        x: (l - 1) * 4,
        wait: 0,
        prev: start,
      };
    });
  }
  near(c, time, delays) {
    const a = [],
      road = this.road,
      m = c.index * road.spacing;
    for (const o of this.list) {
      const index = (o.start + time * o.v - (delays ? delays[o.id] : o.delay)) / road.spacing;
      const gap =
        wrap(index * road.spacing - m + road.length * 0.5, road.length) - road.length * 0.5;
      if (Math.abs(gap) > 320) continue;
      a.push({ ...road.at(index, o.x), index, kind: o.kind, paint: o.paint, traffic: true });
    }
    return a;
  }
  // Use closing speed and clear distance to trim throttle before contact.
  // Keep the driver responsible for choosing the next lane.
  follow(c, u, time) {
    if (u.drift || c.g < 1 || c.v < 1) return u;
    let safe = Infinity;
    for (const o of this.list) {
      if (Math.abs(c.offset - o.x) > 2.2) continue;
      const d = wrap(
        o.start + time * o.v - o.delay - c.index * this.road.spacing,
        this.road.length,
      );
      const gap = d - (o.kind === 2 ? 6 : 5) - 8;
      if (d > 180) continue;
      safe = Math.min(
        safe,
        o.v + Math.min(gap * 0.39, Math.sqrt(Math.max(0, (c.wet ? 7 : 10) * gap))),
      );
    }
    if (safe < c.v + 3) {
      this.following = true;
      return {
        ...u,
        gas: Math.min(u.gas, clamp((safe - c.v + 0.28) * 0.36)),
        brake: Math.max(u.brake, clamp((c.v - safe) * 0.42)),
      };
    }
    this.following = false;
    return u;
  }
  step(c, time) {
    let closest = Infinity;
    const L = this.road.length;
    // Yield from behind. Cap progress against the player's and the next
    // vehicle's previous position. Never reverse, warp or exempt collisions.
    const step = Math.max(0, time - (this.lastTime ?? 0));
    this.lastTime = time;
    const m = c.index * this.road.spacing;
    for (const o of this.list) {
      const pos = o.start + time * o.v - o.delay;
      const next = this.list[(o.id + 3) % this.list.length];
      const room = wrap(next.start + time * next.v - next.delay - pos, L) - 14;
      const gap = wrap(m - pos + L * 0.5, L) - L * 0.5;
      const clearance = o.kind === 2 ? 12 : 10;
      const behind = gap > clearance - 3 && Math.abs(c.offset - o.x) < 2.2;
      const loss = Math.max(0, -room, behind ? clearance - gap : 0);
      o.delay += Math.min(loss, o.v * step);
    }
    for (const o of this.list) {
      const gap = wrap(o.start + time * o.v - o.delay - m + L * 0.5, L) - L * 0.5;
      const side = c.offset - o.x,
        limit = o.kind === 2 ? 5.86 : 4.66;
      if (Math.abs(side) < (o.kind === 2 ? 2.12 : 1.94)) {
        if (Math.abs(gap) < limit) {
          if (time > o.wait) {
            this.contacts++;
            c.impact = 0.91;
          }
          o.wait = time + 1;
          if (gap > 0 && c.v > o.v) c.v = Math.max(0, o.v - (c.v - o.v) * 0.15);
          if (gap < 0 && c.v < o.v) c.v = Math.max(c.v, o.v * 0.82);
          c.side += Math.sign(side || 1) * 0.14;
        } else if (gap > 0 && c.v > o.v) closest = Math.min(closest, (gap - limit) / (c.v - o.v));
      }
      if (o.prev > 0 && gap <= 0 && gap > -3 && time > o.wait && c.v > o.v) this.passes++;
      o.prev = gap;
    }
    this.alert =
      closest < 1.3 ? '前車接近  請換道' : this.list.some((o) => o.wait > time) ? '碰撞減速' : '';
  }
}
function commuter({ kind, paint }) {
  const parts = [],
    glass = 0x243848,
    rubber = 0x15181b,
    red = 0xef2021,
    alloy = 0x989fa9;
  const part = (shape, x, y, z, color, angle = 0) => {
    const g = shape.toNonIndexed();
    g.rotateX(angle);
    g.translate(x, y, z);
    const a = new Float32Array(g.attributes.position.count * 3),
      q = new T.Color(color);
    for (let i = 0; i < a.length; i += 3) q.toArray(a, i);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    parts.push(g);
  };
  const box = (x, y, z, w, h, d, c, a) => part(new T.BoxGeometry(w, h, d), x, y, z, c, a);
  const truck = kind === 2,
    suv = kind === 1,
    l = truck ? 3.38 : 2.28,
    w = truck ? 1.11 : 0.924;
  box(0, 0.37, 0, 2 * w, 0.24, 2 * l, rubber);
  if (truck) {
    box(0, 1.96, 0.78, 2.28, 2.52, 5.26, 0xeceadc);
    box(0, 1.22, -2.65, 2.15, 1.64, 1.68, 0x307abc);
    box(0, 1.94, -2.68, 2.16, 0.78, 1.61, glass);
    box(0, 2.42, -2.68, 2.2, 0.2, 1.73, 0x549ddb);
    for (let i = -3; i <= 3; i++)
      box(i * 0.34, 1.96, 3.42, 0.046, 2.48, 0.05, i % 3 ? alloy : 0x343840);
    box(0, 0.74, 3.46, 2.28, 0.095, 0.04, red);
  } else {
    box(0, 0.71, 0, 1.84, 0.62, 4.49, paint);
    box(0, 1.05, 0.26, 1.71, 0.24, 3.14, paint);
    const ht = suv ? 1.7 : 1.51;
    box(0, (ht + 1.04) / 2, 0.21, 1.68, ht - 1.04, 1.74, glass);
    box(0, ht, 0.21, 1.67, 0.08, 1.88, paint);
    box(0, ht / 2 + 0.524, -0.99, 1.66, 0.068, 1.02, glass, suv ? -0.74 : -0.52);
    box(0, ht / 2 + 0.537, 1.37, 1.67, 0.064, 0.97, glass, suv ? 0.84 : 0.52);
    if (paint === 0xffb30c) box(0, ht + 0.12, 0.22, 0.45, 0.16, 0.24, 0xffec84);
    for (let s of [-1, 1]) {
      box(s * 0.847, 1.31, 0.16, 0.036, ht - 1.02, 0.082, rubber);
      box(s * 0.82, 1.27, 1.37, 0.09, 0.09, 0.92, paint, suv ? 0.84 : 0.52);
      box(s * 0.959, 1.116, -0.82, 0.2, 0.114, 0.14, paint);
    }
    box(0, 0.83, 2.255, 1.73, 0.07, 0.049, 0x481e20);
  }
  for (let s of [-1, 1]) {
    for (let d of [-1, 1]) {
      const z = d * (l - 0.81);
      for (const [r, dep, c] of [
        [0.35, 0.24, rubber],
        [0.21, 0.258, alloy],
        [0.13, 0.268, 0x434950],
      ]) {
        part(new T.CylinderGeometry(r, r, dep, 12).rotateZ(Math.PI / 2), s * (w - 0.1), 0.35, z, c);
      }
      box(
        s * w * 0.72,
        truck ? 0.55 : 0.85,
        d * (l + (truck && d < 0 ? 0.11 : 0.025)),
        0.469,
        0.129,
        0.073,
        d > 0 ? red : 0xffffe1,
      );
    }
    box(s * w * 0.87, 0.42, l + 0.03, 0.125, 0.043, 0.044, 0xff3321);
  }
  box(0, 0.62, l + 0.044, 0.41, 0.19, 0.044, 0xffffff);
  box(0, 0.62, l + 0.073, 0.28, 0.058, 0.01, 0x333b40);
  box(0, 0.021, 0, 2 * w + 0.12, 0.01, l * 2 + 0.25, 0x242325);
  const node = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.43, metalness: 0.23 }),
  );
  node.name = ['Sedan', 'Crossover', 'Delivery'][kind];
  return node;
}
export function showTraffic(scene) {
  const fleet = new Map();
  return (cars) => {
    for (const obj of fleet.values()) obj.visible = false;
    for (const o of cars || []) {
      let id = o.kind + '-' + o.paint;
      while (fleet.get(id)?.visible) id += '+';
      if (!fleet.has(id)) {
        const obj = commuter(o);
        scene.add(obj);
        fleet.set(id, obj);
      }
      const obj = fleet.get(id);
      obj.visible = true;
      obj.position.set(o.x, o.y + 0.01, o.z);
      obj.rotation.set(o.h, -o.a, 0, 'YXZ');
    }
  };
}
export function drawTraffic(g, x, y, k, o, ahead) {
  if (o.oncoming) ahead = !ahead;
  const truck = o.kind === 2,
    w = truck ? 1.13 : 0.93,
    h = [1.5, 1.7, 3.12][o.kind];
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, -y, w, h);
  };
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  const color = '#' + o.paint.toString(16).padStart(6, '0');
  rect(-w - 0.1, 0.13, 2 * w + 0.2, 0.14, '#13161b99');
  for (let s of [-1, 1]) rect(s * (w - 0.15) - 0.11, 0.51, 0.22, 0.51, '#171620');
  rect(-w, 0.99, w * 2, 0.76, truck ? '#acb4bf' : color);
  rect(-w + 0.09, h, 2 * w - 0.18, h - 0.95, truck ? '#dee2da' : color);
  rect(-w + 0.15, h - 0.08, 2 * w - 0.3, h - 1.08, truck && ahead ? '#b4b6be' : '#263749');
  if (!truck && o.paint === 0xffb30c) rect(-0.23, h + 0.14, 0.46, 0.16, '#ffec84');
  if (truck && ahead) rect(-0.03, h, 0.06, h - 0.86, '#666f75');
  rect(-w, 0.39, 2 * w, 0.12, '#28292a');
  rect(-0.225, 0.71, 0.45, 0.185, '#f1f2ed');
  rect(-0.15, 0.64, 0.3, 0.055, '#46484a');
  for (let s of [-1, 1])
    rect(s * (w - 0.25) - 0.2, 0.88, 0.4, 0.135, ahead ? '#f31917' : '#fff4df');
  g.restore();
}
