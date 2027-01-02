/* global localStorage, atob, btoa */
// One timed transform every 100 ms. No additional physics body.
import { angle, mix, clamp } from './road.js';
const samplesPerSecond = 10;

// Only open stages use this format. Nine bytes per sample allow a 40 minute
// line to fit in 288 kB of base64. Rebuild elevation and pitch from the road.
const sampleBytes = 9;
function packStage(rows) {
  const data = new DataView(new ArrayBuffer(sampleBytes));
  const bytes = new Uint8Array(data.buffer);
  let line = '';
  for (const row of rows) {
    // Three bytes for the absolute road index in thousandths, one for braking.
    data.setUint32(0, Math.round(row[8] * 1000) * 256 + Math.round(row[6] * 255));
    data.setInt16(4, Math.round(row[9] * 1000));
    data.setInt16(6, Math.round(row[3] * 1000));
    data.setInt8(8, Math.round(row[5] * 100));
    line += String.fromCharCode(...bytes);
  }
  return btoa(line);
}

function unpackStage(line, road, limit) {
  if (typeof line !== 'string' || line.length > limit * 12) return null;
  const bytes = Uint8Array.from(atob(line), (ch) => ch.charCodeAt(0));
  if (bytes.length % sampleBytes) return null;
  const data = new DataView(bytes.buffer);
  const rows = [];
  for (let i = 0; i < bytes.length; i += sampleBytes) {
    const index = Math.floor(data.getUint32(i) / 256) / 1000;
    const brake = data.getUint8(i + 3) / 255;
    const offset = data.getInt16(i + 4) / 1000;
    const a = data.getInt16(i + 6) / 1000;
    const steer = data.getInt8(i + 8) / 100;
    if (index >= road.n || Math.abs(offset) > road.edge || Math.abs(a) > Math.PI + 0.001)
      return null;
    const q = road.at(index, offset);
    rows.push([q.x, q.y, q.z, a, q.h, steer, brake, 0, index, offset]);
  }
  return rows;
}

export class Ghost {
  constructor(wet, scope = '', stageRoad = null) {
    this.scope = scope;
    this.stageRoad = stageRoad;
    this.maxSeconds = stageRoad ? 40 * 60 : 15 * 60;
    this.maxRows = this.maxSeconds * samplesPerSecond;
    this.reload(wet);
  }
  reload(wet) {
    this.reset();
    this.key = 'ridge.1.line.' + this.scope + (wet ? 'wet' : 'dry');
    this.ref = null;
    try {
      const v = JSON.parse(localStorage.getItem(this.key));
      if (this.stageRoad && v) v.rows = unpackStage(v.stage1, this.stageRoad, this.maxRows);
      if (
        Number.isFinite(v?.time) &&
        v.time > 0 &&
        v.time < this.maxSeconds &&
        Array.isArray(v.rows) &&
        v.rows.length >= 3 &&
        v.rows.length <= this.maxRows &&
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
    if (time + 1e-6 < this.next || this.rows.length >= this.maxRows) return;
    this.next += 1 / samplesPerSecond;
    this.rows.push(
      [c.x, c.y, c.z, c.a, c.h, c.steer, c.brake, c.spin, c.index, c.offset].map(
        (n) => (Math.round(n * 1000) || 0) / 1000,
      ),
    );
  }
  finish(time, record, drift) {
    if (record && this.rows.length >= 3 && time < this.maxSeconds) {
      this.ref = { time, rows: this.rows, drift };
      try {
        const stored = this.stageRoad ? { time, stage1: packStage(this.rows) } : this.ref;
        localStorage.setItem(this.key, JSON.stringify(stored));
      } catch {
        /* Storage or browser API unavailable. Continue in memory. */
      }
    }
    this.reset();
  }
  pose(t) {
    if (!this.ref || t > this.ref.time) return null;
    const rows = this.ref.rows,
      u = clamp(t * samplesPerSecond, 0, rows.length - 1),
      k = Math.floor(u),
      p = rows[k],
      q = rows[k + 1] || p;
    const [x, y, z, a, h, steer, brake, spin, index, offset] = p.map((n, i) =>
      i === 3 ? n + angle(q[i] - n) * (u - k) : mix(n, q[i], u - k),
    );
    return { x, y, z, a, h, steer, brake, spin, index, offset, ghost: true };
  }
}
