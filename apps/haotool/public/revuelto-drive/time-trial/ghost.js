import { traceCap } from './race.js';
// 影車以每秒 10 筆取樣。距離存二階差，橫移及偏航存一階差。校驗碼只檢出意外損壞。
const ghostAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function ghostCheck(s) {
  let a = 1,
    b = 0;
  for (let i = 0; i < s.length; i++) {
    a = (a + s.charCodeAt(i)) % 65521;
    b = (b + a) % 65521;
  }
  return b * 65536 + a;
}
export function packGhost(score, track) {
  let d = '',
    ds = 0;
  for (let i = 0; i < track.length; i++) {
    const delta = track[i] - (i >= 3 ? track[i - 3] : 0);
    const v = i % 3 === 0 ? delta - ds : delta;
    if (i % 3 === 0) ds = delta;
    if (!Number.isSafeInteger(v) || Math.abs(v) > 16383) throw Error('ghost delta');
    let z = v < 0 ? -2 * v - 1 : 2 * v;
    while (z >= 32) {
      d += ghostAlphabet[32 + (z & 31)];
      z >>>= 5;
    }
    d += ghostAlphabet[z];
  }
  const n = track.length;
  return JSON.stringify({ v: 2, score, n, d, c: ghostCheck(score + '|' + n + '|' + d) });
}
export function unpackGhost(raw, score, cap, valid, version) {
  if (!raw || raw.length > cap * 9 + 512 || !Number.isFinite(score) || score <= 0) return null;
  try {
    const o = JSON.parse(raw);
    if (o.score !== score) return null;
    if (version === 1) return (o.v == null || o.v === 1) && valid(o.track) ? o.track : null;
    const { n, d, c } = o;
    if (
      version !== 2 ||
      o.v !== 2 ||
      !Number.isInteger(n) ||
      n < 6 ||
      n % 3 ||
      n > cap ||
      typeof d !== 'string' ||
      d.length < n ||
      d.length > 3 * n ||
      c !== ghostCheck(score + '|' + n + '|' + d)
    )
      return null;
    const p = new Array(n);
    let j = 0,
      ds = 0;
    for (let i = 0; i < n; i++) {
      let z = 0,
        shift = 0,
        t;
      do {
        if (j >= d.length || shift > 10) return null;
        t = ghostAlphabet.indexOf(d[j++]);
        if (t < 0 || (shift && t === 0)) return null;
        z |= (t & 31) << shift;
        shift += 5;
      } while (t >= 32);
      const v = z & 1 ? -(z + 1) / 2 : z / 2;
      p[i] = (i >= 3 ? p[i - 3] : 0) + (i % 3 === 0 ? (ds += v) : v);
    }
    return j === d.length && valid(p) ? p : null;
  } catch {
    return null;
  }
}
export function validTrack(p, rt, car) {
  if (
    !Array.isArray(p) ||
    p.length < 6 ||
    p.length % 3 ||
    p.length > traceCap(rt) ||
    p[0] !== 0 ||
    p[p.length - 3] !== rt.len * 10
  )
    return false;
  for (let j = 0; j < p.length; j += 3) {
    if (!Number.isInteger(p[j]) || !Number.isInteger(p[j + 1]) || !Number.isInteger(p[j + 2]))
      return false;
    if (j && (p[j] < p[j - 3] || p[j] - p[j - 3] > Math.ceil(car.v / 3.6) + 1)) return false;
    if (Math.abs(p[j + 1]) > 600 || Math.abs(p[j + 2]) > 55) return false;
  }
  return true;
}

export function sampleGhost(replay, time) {
  if (!replay) return null;
  const n = time * 10,
    i = Math.min(Math.floor(n) * 3, replay.length - 3),
    f = n - Math.floor(n);
  function at(j) {
    const k = i + j;
    return replay[k] + ((replay[k + 3] ?? replay[k]) - replay[k]) * f;
  }
  return { s: at(0) / 10, x: at(1) / 100, yaw: at(2) / 100 };
}
