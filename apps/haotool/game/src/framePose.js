import { angle, mix, clamp } from './road.js';

// Project only the unconsumed fraction of a 120 Hz tick. Never change the
// collision, lap timing or replay recorder. Fade prediction near the rail.
export function displayPose(out, car, remaining) {
  const edge = car.road.edge;
  const t = clamp(remaining, 0, 1 / 120) * clamp(edge - 3.25 - Math.abs(car.offset));
  if (!t || car.impact > 0.02 || car.hold || car.speed < 1) return car;
  const a = car.a + car.yaw * t;
  const sin = Math.sin(a),
    cos = Math.cos(a);
  out.x = car.x + t * (car.v * sin + car.side * cos);
  out.z = car.z + t * (car.side * sin - car.v * cos);
  out.a = a;
  out.y = car.y + t * car.v * Math.tan(car.h);
  return out;
}

// Only continuous quantities cross a frame boundary. Keep switches, triggers,
// race state and scoring on recorded ticks. Never animate a reset across a lane.
export function interpolatePose(out, p, q, f) {
  if (
    Math.hypot(q.x - p.x, q.z - p.z) > 5 ||
    Math.abs(q.index - p.index) > 2 ||
    Math.abs(q.offset - p.offset) > 1.65
  )
    return false;
  for (const key of [
    'x',
    'y',
    'z',
    'h',
    'steer',
    'spin',
    'index',
    'offset',
    'brake',
    'v',
    'side',
    'ax',
    'ay',
    'rpm',
    'slipAngle',
    'drift',
    'time',
  ]) {
    if (Number.isFinite(p[key]) && Number.isFinite(q[key])) out[key] = mix(p[key], q[key], f);
  }
  out.a = angle(p.a + angle(q.a - p.a) * f);
  return true;
}

// Wheel spin is wrapped, and the tyre can turn more than half a revolution
// between recorded frames. Pick the winding nearest its integrated velocity.
export function replaySpin(a, b, f, seconds) {
  const estimate = (a.omega + b.omega) * 0.5 * seconds;
  return a.spin + f * (estimate + angle(b.spin - a.spin - estimate));
}
