import { clamp } from './math.js';
const { sin, abs, min, max, round } = Math;
export const lane = (i) => 3.6 * i;
export function traffic() {
  return Array.from({ length: 43 }, (_, i) => {
    const row = i % 6,
      l = [1, -1, 1, 0, 1, -1][row],
      speed = [25, 31, 24, 28, 26, 33][row] + sin(i * 33) * 1.8;
    return {
      s: i === 0 ? -44 : i === 1 ? 97 : 98 + (i - 1) * 111 + 24 * sin(i * 17),
      x: lane(l),
      l,
      to: l,
      v: speed,
      want: speed,
      signal: 0,
      phase: 0,
      cool: i === 1 ? 1.15 : 2 + (i % 7),
      brake: false,
      id: i,
    };
  });
}
function canMerge(a, c, to) {
  if (abs(to) > 1 || to === c.l) return false;
  const x = lane(to),
    d = c.s - a.s;
  if (abs(a.x - x) < 2.8 || abs(a.x + clamp(a.u, -3, 3) * 0.8 - x) < 2.5) {
    if (
      abs(d) < 22 ||
      (d > 0 && d < (a.v - c.v) * 3.6 + 19) ||
      (d < 0 && -d < (c.v - a.v) * 3.6 + 18)
    )
      return false;
  }
  for (const b of a.cars)
    if (c !== b && (b.l === to || b.to === to)) {
      const gap = b.s - c.s;
      if (
        abs(gap) < 27 ||
        (gap > 0 && gap < (c.v - b.v) * 4 + 26) ||
        (gap < 0 && -gap < (b.v - c.v) * 4 + 24)
      )
        return false;
    }
  return true;
}
function passingLane(vehicle, requested, gap) {
  if (requested && vehicle.l < 1) return vehicle.l + 1;
  if (gap < 58 && vehicle.l > -1) return vehicle.l - 1;
  if (vehicle.l !== 0) return 0;
  return vehicle.id % 2 === 1 ? 1 : -1;
}
export function driveAI(a, h) {
  const all = a.cars,
    plan = a.t >= a.aiTime;
  if (plan) a.aiTime = a.t + 0.1;
  for (const c of all) {
    const d = c.s - a.s;
    if (d > 480 || d < -165) {
      c.s += c.v * h;
      continue;
    }
    let near = Infinity;
    if (plan) {
      let goal = c.want;
      for (const b of all)
        if (c !== b && b.s > c.s && abs(c.x - b.x) < 2.15 && b.s - c.s < near) {
          near = b.s - c.s;
          goal = min(c.want, max(0, b.v + (near - 22) * 0.56));
        }
      if (d < 0 && abs(c.x - a.x) < 2.1) goal = min(goal, max(0, a.v + (-d - 14) * 0.85));
      c.goal = goal;
    }
    const goal = c.goal ?? c.want;
    c.brake = c.v > goal + 0.85;
    c.v = max(0, c.v + clamp(goal - c.v, -7 * h, 1.5 * h));
    c.cool -= h;
    if (c.to === c.l) {
      const ask = a.request > 0 && d > 16 && d < 130 && abs(a.x - c.x) < 2.3;
      if (plan && (c.cool <= 0 || ask) && d > -100 && d < 265) {
        const to = passingLane(c, ask, near);
        if (canMerge(a, c, to)) {
          c.to = to;
          c.signal = Math.sign(to - c.l);
          c.phase = -1.15;
          c.cool = 7 + (c.id % 6);
        } else c.cool = 1.2;
      }
    } else {
      c.phase += h;
      if (c.phase < 0 && plan && !canMerge(a, c, c.to)) {
        c.to = c.l;
        c.signal = 0;
        c.cool = 2;
      } else if (c.phase >= 0) {
        const u = min(1, c.phase / (2.05 + 0.14 * (c.id % 4))),
          f = u * u * u * (10 + u * (6 * u - 15));
        c.x = lane(c.l + (c.to - c.l) * f);
        if (u === 1) {
          c.l = c.to;
          c.signal = 0;
          a.changeCount++;
        }
      }
    }
    c.s += c.v * h;
    if (!c.passed && c.s < a.s - 4 && c.id > 0) {
      a.pass++;
      c.passed = true;
    }
    if (abs(c.s - a.s) < 4.45 && abs(c.x - a.x) < 1.88) {
      if (a.wait <= 0) {
        a.assist = 0.75;
        a.target = lane(c.x >= 0 ? -1 : 1);
        a.hits++;
        a.flash = '擦撞 +2 秒';
        a.until = a.t + 1;
        a.wait = 1.05;
      }
      if (c.s >= a.s) {
        a.s = c.s - 4.46;
        a.v = min(a.v, c.v * 0.96);
      } else {
        c.s = a.s - 4.46;
        c.v = min(c.v, a.v * 0.96);
      }
      if (abs(c.x - a.x) > 0.35) a.u = Math.sign(a.x - c.x) * 1.3;
    }
  }
}
export function anticipate(a, b, h, auto) {
  a.assist = max(0, a.assist - h);
  if (abs(b.dir) > 0.06 || b.slide || !auto) {
    a.assist = 0;
    a.guide = a.t + 0.18;
    a.lift = 0;
    return;
  }
  if (a.t < a.guide) return;
  a.guide = a.t + 0.058;
  const speed = a.v;
  const limits = [10, 10, 10];
  let danger = 0,
    pace = speed;
  for (const c of a.cars) {
    const gap = c.s - a.s,
      closing = speed - c.v;
    if (gap < -16 || gap > 230) continue;
    const ttc = gap <= 0 ? 0.04 : (gap - 6) / max(0.5, closing);
    for (let j = -1; j <= 1; j++) {
      const near = abs(c.x - lane(j)) < 2.25;
      if (!near && c.to !== j) continue;
      const lst = gap < 0 ? (0.7 * closing > -gap ? 0.85 : 0) : ttc;
      limits[j + 1] = min(limits[j + 1], lst);
    }
    if (gap > 0 && (abs(c.x - a.x) < 2.03 || abs(lane(c.to) - a.target) < 1.4) && ttc < 3.3) {
      if (3.3 - ttc > danger) {
        danger = 3.3 - ttc;
        pace = c.v;
      }
    }
  }
  const j = round(a.target / 3.6) + 1;
  let next = j;
  if (limits[j] < 2.82 && a.assist < 0.15) {
    for (const l of [1, 0, 2])
      if (abs(j - l) === 1 && limits[l] > max(limits[next] + 0.1, 1.04)) next = l;
    if (next !== j) {
      a.target = (next - 1) * 3.6;
      a.assist = 0.81;
    }
  }
  a.lift =
    limits[next] < 2.8 && danger > 0 && speed > pace
      ? min(15, max(1.3, (speed - pace) / max(0.25, limits[next] * 1.79)))
      : 0;
}
