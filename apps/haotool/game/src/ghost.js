/* global localStorage */
// One timed transform every 100 ms for laps up to 15 min. No additional physics body.
import { angle, mix, clamp } from './road.js';
export class Ghost {
  constructor(wet, scope = '') {
    this.scope = scope;
    this.reload(wet);
  }
  reload(wet) {
    this.reset();
    this.key = 'ridge.1.line.' + this.scope + (wet ? 'wet' : 'dry');
    this.ref = null;
    try {
      const v = JSON.parse(localStorage.getItem(this.key));
      if (
        Number.isFinite(v?.time) &&
        v.time > 0 &&
        v.time < 900 &&
        Array.isArray(v.rows) &&
        v.rows.length >= 3 &&
        v.rows.length <= 9000 &&
        v.rows.every((row) => Array.isArray(row) && row.length === 10 && row.every(Number.isFinite))
      )
        this.ref = v;
    } catch {
      /* Storage or browser API unavailable. Continue in memory. */
    }
  }
  reset() {
    this.rows = [];
    this.next = 0;
  }
  tick(c, time) {
    if (time + 1e-6 < this.next || this.rows.length >= 9000) return;
    this.next += 0.1;
    this.rows.push(
      [c.x, c.y, c.z, c.a, c.h, c.steer, c.brake, c.spin, c.index, c.offset].map(
        (n) => (Math.round(n * 1000) || 0) / 1000,
      ),
    );
  }
  finish(time, record, drift) {
    if (record && this.rows.length >= 3 && time < 900) {
      this.ref = { time, rows: this.rows, drift };
      try {
        localStorage.setItem(this.key, JSON.stringify(this.ref));
      } catch {
        /* Storage or browser API unavailable. Continue in memory. */
      }
    }
    this.reset();
  }
  pose(t) {
    if (!this.ref || t > this.ref.time) return null;
    const rows = this.ref.rows,
      u = clamp(t * 10, 0, rows.length - 1),
      k = Math.floor(u),
      p = rows[k],
      q = rows[k + 1] || p;
    const [x, y, z, a, h, steer, brake, spin, index, offset] = p.map((n, i) =>
      i === 3 ? n + angle(q[i] - n) * (u - k) : mix(n, q[i], u - k),
    );
    return { x, y, z, a, h, steer, brake, spin, index, offset, ghost: true };
  }
}
