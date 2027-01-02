import { driver, dt } from './sim.js';
import { clamp } from './road.js';
export function driftWindow(car) {
  if (
    !car.ready ||
    car.hold ||
    car.g < 1 ||
    car.v < 10 ||
    car.impact > 0.01 ||
    car.drift > 0.08 ||
    Math.abs(car.offset) > 2.3
  )
    return false;
  const target = driver(car, 0, car.wet ? 0.75 : 0.726);
  return Math.abs(target.turn) > 0.16 && target.brake < 0.5;
}
// Reject short threshold crossings once an assisted slide has started.
// A manual entry or strong countersteer is immediate. Count simulation
// ticks so this filter is independent of the display refresh rate.
const graceTicks = Math.ceil(0.08 / dt),
  rejoinTicks = Math.round(0.05 / dt);
function slideGuide(car, steering) {
  if (steering < 0.15) car.slideGrace = graceTicks;
  else if (steering >= 0.18) car.slideGrace = 0;
  else car.slideGrace = Math.max(0, car.slideGrace - 1);
  return car.slideGrace > 0;
}
export function coach(car, input, auto, guide, laneAssist = false, driftStage = false) {
  const blocked = car.g < 1 || !car.ready || car.hold || car.launch;
  const assist = guide && car.v >= 1 && !blocked;
  const sliding = driftStage && assist && (input.drift || car.drift >= 0.08);
  if (!sliding) {
    car.slideGrace = car.slideRejoin = 0;
    car.slideStart = undefined;
  }
  if (blocked) return input;
  const u = { ...input };
  if (auto && u.brake < 0.07) u.gas = 1;
  if (!assist) return u;
  if (laneAssist) {
    if (car.cruiseCenter) {
      if (car.keepRight) car.laneGoal = car.cruiseCenter;
      else car.laneGoal = (car.offset < 0 ? -1 : 1) * car.cruiseCenter;
    } else if (car.laneGoal == null || Math.abs(u.turn) > 0.08 || u.drift)
      car.laneGoal = Math.round(clamp(car.offset / 4, -1, 1)) * 4;
    if (Math.abs(u.turn) > 0.08) car.laneHold = car.time + 0.36;
    if (!car.cruiseCenter && car.time < car.laneHold)
      car.laneGoal = Math.round(clamp((car.offset + car.side * 0.1) / 4, -1, 1)) * 4;
  }
  const lane = laneAssist ? car.laneGoal : 0;
  // The challenge can help drivers who use the drift pad without steering.
  // A deliberate steering input always takes control, including countersteer.
  if (driftStage) {
    if (!u.drift) car.slideStart = undefined;
    else if (car.slideStart == null) car.slideStart = car.time;
  }
  // Soften small grip offsets in the drift challenge. Keep the driver's
  // full steering range outside the blend, including manual countersteer.
  const steering = Math.abs(u.turn);
  const guidedSlide = sliding && slideGuide(car, steering);
  if (driftStage && !u.drift && car.drift < 0.08 && steering < 0.28) {
    u.turn *= 0.16 + 0.84 * clamp((steering - 0.12) / 0.16);
  }
  const pace = car.wet ? (laneAssist ? 0.68 : 0.75) : 0.726;
  const target = driver(car, lane, pace * (guidedSlide ? 0.78 : 1));
  if (guidedSlide) {
    // Blend a little of the travel direction back into the heading target.
    // Keep a reserve for lateral grip as the rear wheels recover. One
    // uninterrupted hold is one pulse, never a chain of automatic drifts.
    u.turn = clamp(u.turn * 0.1 + (target.turn + car.slipAngle * 0.4) * 0.82, -1, 1);
    // Hand control back over 50 ms after manual steering.
    if (car.slideRejoin > 0) u.turn += (input.turn - u.turn) * (--car.slideRejoin / rejoinTicks);
    if (
      u.drift &&
      (car.time - car.slideStart > 0.33 ||
        Math.abs(car.offset) > 2.2 ||
        (car.drift > 0.12 && car.driftDir * u.turn < -0.12))
    )
      u.drift = false;
  } else if (!u.drift && car.drift < 0.08) {
    const steer = clamp(0.84 + (0.16 * Math.abs(car.offset)) / 5);
    const weight = steer * (1 - Math.min(1, Math.abs(u.turn) * 1.25));
    u.turn = clamp(u.turn + weight * target.turn, -1, 1);
  } else {
    if (sliding) car.slideRejoin = rejoinTicks;
    if (u.drift && Math.abs(u.turn) < 0.08 && Math.abs(target.turn) > 0.14)
      u.turn = target.turn * 0.81;
    return u;
  }
  if (u.gas > 0.01) {
    u.gas = Math.min(u.gas, 0.05 + 0.95 * target.gas);
    u.brake = Math.max(u.brake, target.brake * 0.96);
    // If the steering is already approaching full correction on drift
    // exit, recover some lateral tyre capacity before reapplying power.
    if (driftStage && !sliding && steering < 0.15 && Math.abs(u.turn) > 0.72) {
      const a = car.a - car.road.at(car.index).a;
      const outward = (car.v * Math.sin(a) + car.side * Math.cos(a)) * Math.sign(car.offset);
      const risk = clamp((Math.abs(car.offset) + outward * 0.65 - 2.4) / 1.8);
      if (outward > 0) u.gas *= 1 - risk;
    }
  }
  return u;
}
