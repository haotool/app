import { clamp, wrap } from './road.js';

// The regular traffic challenge has a fixed field. Free drives instead sample
// the field just once and keep every vehicle, even when it is outside the view.
const paint = [0xfafaf4, 0x434857, 0x6d90ad, 0x9a3031, 0xe8ebec, 0x3e678a, 0xb6bfc6];
const lanes = {
  freeway: [106, 93, 81],
  taiwan: [93, 79],
  ridge: [73, 62],
  west: [87, 72],
  beiyi: [-50, 58],
  hehuan: [-55, 65],
  cape: [-59, 68],
  east: [-56, 66],
  ali: [-47, 56],
};
const signed = (s, L) => (s > L * 0.5 ? s - L : s < -L * 0.5 ? s + L : s);
const carLength = (o) => (o.kind === 2 ? 6 : 4.8);
export class Cruise {
  constructor(road, id, density, random = Math.random) {
    this.road = road;
    this.id = id;
    this.list = [];
    this.passes = this.contacts = 0;
    this.alert = '';
    this.following = false;
    const speeds = lanes[id],
      L = road.length;
    this.twoWay = speeds[0] < 0;
    this.startLane = this.center(0);
    speeds.forEach((kmh, lane) => {
      const count = Math.max(4, Math.round(L / (density === 2 ? 230 : 530)));
      const first = this.list.length,
        sign = Math.sign(kmh);
      const base = this.startLane ? (lane ? 1 : -1) : lane - 1;
      for (let i = 0; i < count; i++) {
        // Jitter within non-overlapping cells. Keep the start and finish clear.
        const pos =
          i === 0 ? 52 + random() * 54 + lane * 9 : ((i + 0.17 + random() * 0.55) * L) / count;
        const kind = lane === speeds.length - 1 && random() < 0.19 ? 2 : random() < 0.44 ? 1 : 0;
        const color =
          kind === 0 && random() < 0.25 ? 0xffb30c : paint[Math.floor(random() * paint.length)];
        const cruise = ((Math.abs(kmh) - 3 + random() * 7) * (kind === 2 ? 0.9 : 1)) / 3.6;
        const next = first + wrap(i + sign, count);
        this.list.push({
          id: first + i,
          next,
          sign,
          base,
          kind,
          paint: color,
          cruise,
          v: cruise,
          pos,
          x: base * this.centerAt(pos),
          wait: 0,
          prev: signed(pos, L),
          a: 0,
        });
      }
    });
  }
  center(index) {
    if (this.id === 'freeway') return 0;
    if (this.id !== 'taiwan') return 3;
    // Ease between the two outer lanes of the expressway and coastal sections.
    return 3 + clamp(Math.max(1643 - index, index - 3730) / 32);
  }
  centerAt(pos) {
    return this.center(pos / this.road.spacing) || 4;
  }
  recover(index) {
    const { n, spacing, length } = this.road;
    // Do not respawn directly into a queue. Move back to the nearest clear gap.
    for (let i = 0; i < Math.min(160, n); i++) {
      const pos = wrap(index - i, n) * spacing;
      const lane = this.centerAt(pos);
      if (!this.list.some((o) => o.base === 1 && Math.abs(signed(o.pos - pos, length)) < 14))
        return { index: index - i, lane };
    }
    return { index, lane: this.startLane };
  }
  near(c, time, positions) {
    const { length: L, spacing } = this.road,
      m = wrap(c.index * spacing, L),
      out = [];
    for (const o of this.list) {
      const pos = positions ? positions[o.id] : o.pos;
      if (Math.abs(signed(pos - m, L)) > 320) continue;
      const index = pos / spacing,
        q = this.road.at(index, o.base * this.centerAt(pos));
      if (o.sign < 0) {
        q.a += Math.PI;
        q.h = -q.h;
      }
      out.push({ ...q, index, kind: o.kind, paint: o.paint, traffic: true, oncoming: o.sign < 0 });
    }
    return out;
  }
  // Speed cap from relative braking distance plus a time headway. Do not
  // auto-steer around traffic, take away manual brake, or follow opposing cars.
  follow(c, u) {
    this.following = false;
    if (u.drift || c.g < 1 || c.v < 1) return u;
    const { length: L, spacing } = this.road,
      m = wrap(c.index * spacing, L);
    let safe = Infinity;
    for (const o of this.list) {
      if (o.sign < 0 || Math.abs(c.offset - o.x) > 2.4) continue;
      const d = signed(o.pos - m, L);
      if (d < 0 || d > 360) continue;
      const gap = d - carLength(o) - 4 - 0.72 * o.v;
      safe = Math.min(
        safe,
        o.v + Math.min(gap * 0.45, Math.sqrt(Math.max(0, (c.wet ? 6 : 9) * gap))),
      );
    }
    if (safe >= c.v + 3) return u;
    this.following = true;
    return {
      ...u,
      gas: Math.min(u.gas, clamp((safe - c.v + 0.24) * 0.32)),
      brake: Math.max(u.brake, clamp((c.v - safe) * 0.43)),
    };
  }
  step(c, time) {
    const road = this.road,
      L = road.length,
      m = wrap(c.index * road.spacing, L);
    const dt = time - (this.previousTime || 0);
    if (dt <= 0) return;
    this.previousTime = time;
    c.cruiseCenter = this.center(wrap(c.index, road.n));
    // Calculate accelerations at 10 Hz from a single snapshot. Integrate and
    // check collisions at the same fixed 120 Hz as the player's car.
    if (!this.think || time >= this.think) {
      this.think = time + 0.0999;
      for (const o of this.list) {
        const next = this.list[o.next];
        let room = wrap((next.pos - o.pos) * o.sign, L),
          v = next.v;
        const gap = signed(m - o.pos, L);
        if (o.sign > 0 && gap > 4 && gap < room && Math.abs(c.offset - o.x) < 2.3) {
          room = gap;
          v = Math.max(c.v, 0);
        }
        const path =
          road.guide[wrap(Math.floor((o.pos + o.sign * o.v * 0.65) / road.spacing), road.n)];
        const target = Math.min(o.cruise * (c.wet ? 0.9 : 1), path * 0.79);
        const free = room - carLength(o) - 3;
        const desired = Math.max(0, Math.min(target, v + (free - o.v * 1.2) * 0.41));
        o.a = clamp((desired - o.v) * 1.45, -7.5, o.kind === 2 ? 1.4 : 2.2);
        o.room = room - carLength(o) - 1;
      }
    }
    let closest = Infinity,
      hit = false;
    for (const o of this.list) {
      o.v = Math.max(0, o.v + o.a * dt);
      const dist = Math.min(o.v * dt, Math.max(0, o.room));
      if (dist < o.v * dt) o.v = dist / dt;
      o.room -= dist;
      o.pos += dist * o.sign;
      if (o.pos >= L) o.pos -= L;
      if (o.pos < 0) o.pos += L;
      o.x = o.base * this.centerAt(o.pos);
      const gap = signed(o.pos - m, L),
        side = c.offset - o.x,
        limit = carLength(o);
      if (Math.abs(side) < (o.kind === 2 ? 2.14 : 1.96)) {
        const closing = c.v - o.sign * o.v;
        if (Math.abs(gap) < limit) {
          if (time > o.wait) {
            this.contacts++;
            c.impact = 0.91;
            if (gap > 0 && closing > 0) c.v = Math.max(0, o.sign * o.v - 0.15 * closing);
          }
          o.wait = time + 1;
          c.side += Math.sign(side || 1) * 0.14;
        } else if (gap > 0 && closing > 0) closest = Math.min(closest, (gap - limit) / closing);
      }
      // Credit only once the rear has cleared. A double-yellow section
      // rewards keeping right through a meeting, never a wrong-way overtake.
      if (o.prev > -limit && gap <= -limit && gap > -limit - 3 && time > o.wait) {
        if (this.twoWay ? o.sign < 0 && c.offset > 1.3 && c.v > 1 : c.v > o.v) this.passes++;
      }
      if (o.wait > time) hit = true;
      o.prev = gap;
    }
    this.alert = hit
      ? '碰撞減速'
      : this.twoWay && c.offset < 0.4
        ? '對向車道 · 靠右'
        : closest < 1.55
          ? '前車接近 · 減速'
          : '';
  }
}
