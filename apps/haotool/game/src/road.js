export const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
export const mix = (x, y, t) => x + (y - x) * t;
export const wrap = (a, n) => ((a % n) + n) % n;
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const railInset = { ali: 0.12, hehuan: 0.12, tw21: 0.1, beiyi: 0.08, west: 0.01, ridge: 0.06 };

export class Road {
  points;
  n;
  width;
  spacing;
  length;
  open;
  edge;
  guide;
  inset;
  constructor(data) {
    // Closest rendered steel crest vs. nominal rail, plus body roll clearance.
    this.inset = 0.045 + (railInset[data.id || 'ridge'] ?? 0);
    this.points = data.points;
    this.open = !!data.open || data.id === 'tw21';
    this.length = data.length;
    this.width = data.width;
    this.edge = data.barrier ?? 7.35;
    this.n = this.points.length;
    this.spacing = this.length / this.n;
    this.guide = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const k = Math.abs(angle(this.at(i + 3).a - this.at(i - 3).a)) / (6 * this.spacing);
      this.guide[i] = Math.min(data.guideSpeed ?? 84, Math.sqrt(8.9 / Math.max(k, 0.0001)));
    }
    // On a stage, corners near the start must not slow the car at the finish.
    for (let i = this.open ? this.n - 2 : 2 * this.n - 1; i >= 0; i--)
      this.guide[i % this.n] = Math.min(
        this.guide[i % this.n],
        Math.sqrt(this.guide[(i + 1) % this.n] ** 2 + 15 * this.spacing),
      );
  }
  at(idx, offset = 0) {
    if (this.open) idx = clamp(idx, 0, this.n - 1);
    const base = Math.floor(idx),
      i = this.open ? Math.min(base, this.n - 2) : wrap(base, this.n),
      f = idx - (this.open ? i : base),
      pts = this.points;
    const p = pts[i],
      q = pts[(i + 1) % this.n],
      m = pts[this.open ? Math.max(0, i - 1) : wrap(i - 1, this.n)],
      o = pts[this.open ? Math.min(this.n - 1, i + 2) : (i + 2) % this.n];
    const dx = mix(q.x - m.x, o.x - p.x, f),
      dz = mix(q.z - m.z, o.z - p.z, f),
      dy = mix(q.y - m.y, o.y - p.y, f);
    const a = Math.atan2(dx, -dz);
    return {
      x: mix(p.x, q.x, f) + offset * Math.cos(a),
      z: mix(p.z, q.z, f) + offset * Math.sin(a),
      y: mix(p.y, q.y, f),
      h: Math.atan2(dy, Math.hypot(dx, dz)),
      a,
      idx,
      offset,
    };
  }
  project(x, z, last) {
    if (this.open) last = clamp(last, 0, this.n - 1);
    let best = Infinity,
      idx = last;
    const base = Math.floor(last),
      first = this.open ? Math.max(0, base - 3) : base - 3,
      end = this.open ? Math.min(this.n - 2, base + 3) : base + 3;
    for (let i = first; i <= end; i++) {
      const p = this.points[wrap(i, this.n)],
        q = this.points[wrap(i + 1, this.n)];
      const dx = q.x - p.x,
        dz = q.z - p.z,
        t = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz));
      const d = (x - p.x - t * dx) ** 2 + (z - p.z - t * dz) ** 2;
      if (d < best) {
        best = d;
        idx = i + t;
      }
    }
    const q = this.at(idx);
    q.offset = (x - q.x) * Math.cos(q.a) + (z - q.z) * Math.sin(q.a);
    return q;
  }
}
