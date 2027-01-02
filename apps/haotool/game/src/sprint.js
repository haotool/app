import * as T from 'three';
import { clamp } from './road.js';
// A stadium closes behind the timed strip, so reverse and projection wrap
// have continuous tangents. Stop timing before the 500 m overrun.
export const FINISH = 5000;
export function sprintRoad() {
  const R = 400 / Math.PI,
    length = 12000,
    points = [];
  for (let i = 0; i < length / 2.5; i++) {
    const s = (i * 2.5 + 100) % length;
    const q = s % 6000,
      a = Math.max(0, q - 5600) / R;
    const x = R * (1 - Math.cos(a)),
      z = 100 - Math.min(5600, q) - R * Math.sin(a);
    points.push(s < 6000 ? new T.Vector3(x, 0, z) : new T.Vector3(2 * R - x, 0, -5400 - z));
  }
  return { points, width: 13, length, barrier: 7.35 };
}
export class SpeedRun {
  constructor(c) {
    this.marks = [0, 0, 0];
    this.max = this.distance = this.time = 0;
    c.soc = 0.985;
    c.setMode(3);
    c.damp = true;
    c.aero = 1;
  }
  input(c, u) {
    if (
      !this.time &&
      c.speed < 0.3 &&
      c.g === 1 &&
      c.modeIndex === 3 &&
      c.energy === 'Performance' &&
      !c.hold
    ) {
      c.launch = true;
      if (u.gas < 0.15) return { ...u, brake: 1 };
    }
    return u;
  }
  step(c, d) {
    if (this.time || c.speed > 0.001) {
      const old = this.distance;
      this.distance = c.index * c.road.spacing;
      const stamp = (target, prev, current) =>
        this.time + d * clamp((target - prev) / (current - prev || 1));
      if (!this.marks[0] && c.speed >= 100) this.marks[0] = stamp(100, this.last || 0, c.speed);
      if (!this.marks[1] && c.speed >= 200) this.marks[1] = stamp(200, this.last || 0, c.speed);
      if (!this.marks[2] && this.distance >= 400) this.marks[2] = stamp(400, old, this.distance);
      this.last = c.speed;
      this.max = Math.max(this.max, c.speed);
      this.time += d;
      return this.distance >= FINISH;
    }
    return false;
  }
}
export function stripScenery(w, { Batch, strip, paintTexture }) {
  const mesh = new Batch(),
    stripe = new Batch(true);
  w.group.name = 'V MAX • 5000 m';
  for (const s of [-1, 1]) {
    strip(w, mesh, s * 7.22, s * 7.22, 0.02, 0.88, 0x9ea2a2, 1, 0, 4800, 8);
    strip(w, mesh, s * 7.22, s * 7.54, 0.88, 0.88, 0xc5c6c3, 1, 0, 4800, 8);
    strip(w, mesh, s * 7.54, s * 152, -0.4, -0.65, 0x839566, 1, 0, 2200, 8);
    strip(w, mesh, s * 4.1, s * 4.15, 0.021, 0.021, 0xdcb879, 1, 0, 2000, 4);
    for (let i = 0; i < 2120; i += 8) {
      const x = s * 7.2;
      mesh.quad(
        w.at(i, x, 0.34),
        w.at(i + 4, x, 0.34),
        w.at(i + 4, x, 0.58),
        w.at(i, x, 0.58),
        0xf65517,
      );
      if (i % 24 === 0) {
        mesh.quad(
          w.at(i, x, 0),
          w.at(i + 0.06, x, 0),
          w.at(i + 0.06, x, 7.6),
          w.at(i, x, 7.6),
          0x626876,
        );
        mesh.quad(
          w.at(i, x, 7.6),
          w.at(i + 0.3, x, 7.6),
          w.at(i + 0.3, x * 0.64, 7.6),
          w.at(i, x * 0.64, 7.6),
          0xe6e1da,
        );
      }
    }
  }
  for (let i = 16; i < 2110; i += 55) {
    const s = i % 2 ? -1 : 1,
      x = s * (42 + 25 * Math.sin(i * 2)),
      z = -2.5 * i;
    const v = (x, y) => new T.Vector3(x, y, z);
    mesh.quad(v(x - 1, -1), v(x + 1, -1), v(x + 0.38, 43), v(x - 0.38, 43), 0xf1ece4);
    for (let b = 0; b < 3; b++) {
      const t = i * 0.65 + (b * 2 * Math.PI) / 3;
      const pt = (r, off) =>
        v(x + r * Math.cos(t) - off * Math.sin(t), 43 + r * Math.sin(t) + off * Math.cos(t));
      mesh.quad(pt(0, -0.36), pt(8, -1), pt(22, 0.22), pt(5, 0.69), 0xe0e5eb);
    }
  }
  const atlas = paintTexture(1024, 1024, (g, W) => {
    for (let j = 0; j < 12; j++) {
      g.fillStyle = '#0b1d34';
      g.fillRect(0, j * 84, W, 84);
      g.fillStyle = '#ff7726';
      g.fillRect(0, j * 84 + 79, W, 5);
      g.fillRect(0, j * 84, 104, 79);
      g.fillStyle = '#fafbff';
      g.textAlign = 'center';
      g.font = 'italic bold 54px sans-serif';
      g.fillText(
        'V MAX     /     ' +
          (j === 0
            ? 'START'
            : j === 11
              ? 'FINISH   5000 M'
              : (j === 1 ? '400' : (j - 1) * 500) + ' M'),
        W / 2,
        j * 84 + 60,
      );
    }
  });
  for (let j = 0; j < 12; j++) {
    const i = j === 1 ? 160 : Math.max(0, j - 1) * 200;
    for (const x of [-7.04, 7.04]) {
      mesh.quad(
        w.at(i, x - 0.13, 0),
        w.at(i, x + 0.13, 0),
        w.at(i, x + 0.13, 7),
        w.at(i, x - 0.13, 7),
        0x313a47,
      );
    }
    const u = 1 - (j * 84) / 1024,
      v = u - 84 / 1024;
    stripe.faces(
      stripe.put(w.at(i, -7.2, 5.76), 0xffffff, 0, v),
      stripe.put(w.at(i, 7.2, 5.76), 0xffffff, 1, v),
      stripe.put(w.at(i, 7.2, 7), 0xffffff, 1, u),
      stripe.put(w.at(i, -7.2, 7), 0xffffff, 0, u),
    );
    if (j)
      mesh.quad(
        w.at(i, -6, 0.017),
        w.at(i, 6, 0.017),
        w.at(i + 0.12, 6, 0.017),
        w.at(i + 0.12, -6, 0.017),
        0xf6f6e8,
      );
  }
  mesh.add(w.group, 'Barriers and markers');
  stripe.add(w.group, 'Timing gates', new T.MeshBasicMaterial({ map: atlas, side: T.DoubleSide }));
}
