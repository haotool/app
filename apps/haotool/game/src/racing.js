import { clamp } from './road.js';

// Separating axis test in world metres. A car's origin can be off-centre.
export function overlap(a, b) {
  const dx = a.x - b.x,
    dz = a.z - b.z;
  if (dx * dx + dz * dz > 36 || Math.abs(a.y - b.y) > 2) return null;
  const A = Math.cos(a.a),
    B = Math.sin(a.a),
    C = Math.cos(b.a),
    D = Math.sin(b.a);
  const [aw, af, ar] = a.hull,
    [bw, bf, br] = b.hull;
  const x = dx + (B * (af - ar)) / 2 - (D * (bf - br)) / 2,
    z = dz - (A * (af - ar)) / 2 + (C * (bf - br)) / 2;
  const u = (af + ar) / 2,
    v = (bf + br) / 2,
    co = Math.abs(A * C + B * D),
    sn = Math.abs(B * C - A * D);
  let depth = Infinity,
    nx = 0,
    nz = 0;
  function axis(i, j, r) {
    const s = x * i + z * j,
      d = r - Math.abs(s);
    if (d <= 0) return false;
    if (d < depth) {
      depth = d;
      nx = s < 0 ? -i : i;
      nz = s < 0 ? -j : j;
    }
    return true;
  }
  if (
    !axis(A, B, aw + bw * co + v * sn) ||
    !axis(B, -A, u + v * co + bw * sn) ||
    !axis(C, D, bw + aw * co + u * sn) ||
    !axis(D, -C, v + u * co + aw * sn)
  )
    return null;
  return { depth, nx, nz };
}

// Keep the body inside the rail when it is being squeezed by another car.
function shift(c, x, z, d) {
  const { road } = c;
  if (Math.abs(c.offset) + d > road.edge - 3.8) {
    const q = road.at(c.index),
      ca = Math.cos(q.a),
      sa = Math.sin(q.a);
    const lateral = ca * x + sa * z,
      sg = Math.sign(lateral),
      e = c.a - q.a;
    const k =
      Math.abs(Math.sin(road.at(c.index + 1).a - road.at(c.index - 1).a)) / (2 * road.spacing);
    const margin =
      road.edge -
      road.inset -
      Math.min(0.55, 8 * k) -
      c.hull[0] * Math.abs(Math.cos(e)) -
      c.hull[sg * Math.sin(e) >= 0 ? 1 : 2] * Math.abs(Math.sin(e));
    if (sg) d = clamp((margin - c.offset * sg) / Math.abs(lateral), 0, d);
  }
  if (d > 0) {
    c.x += x * d;
    c.z += z * d;
    const q = road.project(c.x, c.z, c.index);
    c.index = q.idx;
    c.offset = q.offset;
    c.y = q.y;
    c.h = q.h;
  }
  return d;
}
export function resolvePack(cars, session) {
  for (let pass = 0; pass < 18; pass++) {
    // A rail can send the separation error back through the entire row.
    // Keep the original impulse budget. If still compressed, share residual
    // displacement equally, without another kick or a second impact effect.
    const projectOnly = pass >= 5;
    let active = false;
    for (let i = 1; i < cars.length; i++)
      for (let j = 0; j < i; j++) {
        const a = cars[i],
          b = cars[j];
        if (a.finished || b.finished) continue;
        const hit = overlap(a, b);
        if (!hit) continue;
        active = true;
        const { depth, nx, nz } = hit;
        const d = depth + 0.002,
          weight = !projectOnly && j === 0 ? 0.72 : 0.5;
        const moved = shift(a, nx, nz, d * weight);
        const left = d - moved - shift(b, -nx, -nz, d - moved);
        if (left > 0.00001) shift(a, nx, nz, left);
        if (j === 0) {
          if (session.total - (a.lastTouch ?? -1) > 0.6) session.contacts++;
          a.lastTouch = session.total;
        }
        if (projectOnly) continue;
        const fa = nx * Math.sin(a.a) - nz * Math.cos(a.a),
          sa = nx * Math.cos(a.a) + nz * Math.sin(a.a);
        const fb = nx * Math.sin(b.a) - nz * Math.cos(b.a),
          sb = nx * Math.cos(b.a) + nz * Math.sin(b.a);
        const closing = b.v * fb + b.side * sb - a.v * fa - a.side * sa;
        if (closing > 0) {
          const impulse = closing * 1.04;
          // Keep tangential momentum on glancing contacts. Don't launch a parked car.
          const ja = Math.min(impulse * weight, Math.max(3, Math.abs(a.v) * 0.25));
          const jb = Math.min(impulse - ja, Math.max(3, Math.abs(b.v) * 0.6));
          a.v += fa * ja;
          a.side += sa * ja;
          b.v -= fb * jb;
          b.side -= sb * jb;
          a.impact = Math.max(a.impact, clamp(closing / 12));
          b.impact = Math.max(b.impact, clamp(closing / 12));
        }
      }
    if (!active) break;
  }
}
