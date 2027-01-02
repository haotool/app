import * as lotus from './emiraSpec49.js';
import * as g87 from './m2Spec.js';
import * as gr from './gr86Spec.js';
import {
  mxDatum,
  mxMass,
  redline as mxRedline,
  radius as mxRadius,
  mxSpeeds,
  mxTorque,
  mxReverse,
} from './mxSpec.js';
import { clamp, angle, wrap, mix } from './road.js';
import seed from './vehicle-seed.json' with { type: 'json' };
const p = seed.parameters;
const MASS = p.referenceCurbMass.value * 0.45359237 + p.exampleDriverMass.value;
const WB = p.wheelbase.value / 1000,
  share = p.weightDistributionFrontRear.value[0] / 100;
export const dt = 1 / 120;
const ratios = [0, 87, 134, 178, 225, 269, 315, 369, 431]; // Estimated km/h per gear at 9500 rpm
export const modes = ['Città', 'Strada', 'Sport', 'Corsa'];
export const strategies = [
  ['Hybrid', 'Recharge'],
  ['Hybrid', 'Recharge'],
  ['Hybrid', 'Performance', 'Recharge'],
  ['Performance', 'Recharge'],
];

const torque = (r) =>
  r < 3000 ? 370 + 0.076 * r : r < 6750 ? 598 + (r - 3000) * 0.03386 : 725 - (r - 6750) * 0.0394;
const makeWheel = (i) => ({
  x: (i % 2 ? 1 : -1) * (i < 2 ? 0.86 : 0.8505),
  d: (i < 2 ? 1 - share : -share) * WB,
  radius: i < 2 ? 0.343 : 0.365,
  spin: 0,
  load: 0,
  slip: 0,
  alpha: 0,
  fx: 0,
  fy: 0,
  omega: 0,
});
// 992.2 T-Hybrid. Model-specific operating points, not a factory ECU map.
// 992.2 EU 325/30 ZR21 rear tyre. Nominal, unloaded radius.
const pdkRadius = (21 * 0.0254) / 2 + 0.325 * 0.3;
const atPDKRedline = (ratio) =>
  ratio ? (7500 * 0.06 * 2 * Math.PI * pdkRadius) / (ratio * 2.79) : 0;
const pdk = [0, 4.89, 3.17, 2.15, 1.56, 1.18, 0.94, 0.76, 0.61].map(atPDKRedline);
const pdkReverse = atPDKRedline(3.99);
export const turboModes = ['Wet', 'Normal', 'Sport', 'Sport Plus'];
export const zrModes = ['Weather', 'Tour', 'Sport', 'Track'];
export const gtbModes = ['eDrive', 'Hybrid', 'Performance', 'Qualify'];
// US 2026 Dark Horse, standard 275/40 R19 rear. The limiter, throttle and
// loss curves are estimates. Peak torque/power are anchored to Ford's sheet.
export const horseModes = ['Slippery', 'Normal', 'Sport', 'Track'];
const ponyRear = (0.0254 * 19) / 2 + 0.275 * 0.4;
const ponySpeed = (ratio) => (ratio ? (7500 * 2 * Math.PI * ponyRear * 0.06) / (ratio * 3.73) : 0);
const ponyRatios = [0, 3.25, 2.23, 1.61, 1.24, 1, 0.63].map(ponySpeed);
const ponyReverse = ponySpeed(2.95);
function coyoteTorque(rpm) {
  if (rpm < 2600) return 300 + rpm * 0.061;
  if (rpm < 4900) return 458.6 + (rpm - 2600) * 0.047;
  if (rpm < 7250) return 566.7 - (rpm - 4900) * 0.0323;
  return 490.795 - (rpm - 7250) * 0.106;
}
export const supraModes = ['Wet', 'Normal', 'Sport', 'Track'];
export const nismoModes = ['Rain', 'Standard', 'Sport', 'Sport+'];
// Driver-selectable game response curves, not production trim settings.
export const mxModes = ['Rain', 'Road', 'Sport', 'Track'];
export const gr86Modes = ['Rain', 'Normal', 'Sport', 'Track'];
export const m2Modes = ['Rain', 'Road', 'Sport', 'Track'];
export const emiraModes = ['Rain', 'Tour', 'Sport', 'Track'];
export class Car {
  emira = false;
  m2 = false;
  gr86 = false;
  mx5 = false;
  horse = false;
  supra = false;
  nismo = false;
  get iceOnly() {
    return (
      this.emira ||
      this.m2 ||
      this.gr86 ||
      this.mx5 ||
      this.horse ||
      this.supra ||
      this.nismo ||
      this.zr1
    );
  }
  gtb = false;
  zr1 = false;
  turbo = false;
  redlineRpm = 9500;
  wb = WB;
  mass = MASS;
  frontMass = share;
  gears = ratios;
  get modes() {
    return this.emira
      ? emiraModes
      : this.m2
        ? m2Modes
        : this.gr86
          ? gr86Modes
          : this.mx5
            ? mxModes
            : this.horse
              ? horseModes
              : this.supra
                ? supraModes
                : this.nismo
                  ? nismoModes
                  : this.gtb
                    ? gtbModes
                    : this.zr1
                      ? zrModes
                      : this.turbo
                        ? turboModes
                        : modes;
  }
  road;
  x = 0;
  z = 0;
  y = 0;
  a = 0;
  h = 0;
  index = 0;
  offset = 0;
  v = 0;
  side = 0;
  yaw = 0;
  ax = 0;
  ay = 0;
  // Half-width including mirrors, front and rear extents from the rendered origin.
  hull = [1.14, 2.46, 2.52];
  railSide = 0;
  railTime = 0;
  railGrace = 0;
  slideGrace = 0;
  slideRejoin = 0;
  slideStart;
  drift = 0;
  slide = 0;
  driftDir = 0;
  slipAngle = 0;
  driftScore = 0;
  combo = 0;
  settle = 0;
  steer = 0;
  spin = 0;
  rpm = 1000;
  g = 1;
  manual = false;
  modeIndex = 1;
  energyIndex = 0;
  soc = 0.9;
  power = 0;
  hold = false;
  ready = true;
  launch = false;
  boost = 0;
  damp = false;
  lift = false;
  wing = 0;
  aero = 1;
  stopLight = false;
  throttle = 0;
  brake = 0;
  tcsActive = false;
  absActive = false;
  escActive = false;
  assist = true;
  wet = false;
  wheels = [0, 1, 2, 3].map(makeWheel);
  impact = 0;
  hits = 0;
  rumble = 0;
  shifting = 0;
  override = 0;
  time = 0;
  autoWait = 0;
  demandFilter = 0;
  constructor(road) {
    this.road = road;
    this.place(0);
  }
  get speed() {
    return Math.hypot(this.v, this.side) * 3.6;
  }
  get ev() {
    return (
      !this.iceOnly &&
      !this.turbo &&
      ((this.reverse && !this.gtb) ||
        (this.modeIndex === 0 && this.energy !== 'Recharge' && this.soc > 0.07))
    );
  }
  get upshiftCue() {
    return (
      this.manual &&
      this.ready &&
      !this.ev &&
      this.g >= 1 &&
      this.g < this.gears.length - 1 &&
      this.shifting <= 0 &&
      this.rpm >= this.redlineRpm * 0.9 &&
      this.brake < 0.15
    );
  }
  get canDownshift() {
    return this.g > 1 && this.speed <= this.gears[this.g - 1] * 0.98;
  }
  get gear() {
    return !this.ready || this.g === -2
      ? 'P'
      : this.g === -1
        ? 'R'
        : this.g === 0
          ? 'N'
          : this.ev
            ? 'E'
            : String(this.g);
  }
  get mode() {
    return this.modes[this.modeIndex];
  }
  get energy() {
    return this.turbo
      ? this.modeIndex === 3
        ? 'Performance'
        : 'Hybrid'
      : this.gtb
        ? this.modeIndex === 0
          ? 'eDrive'
          : this.modeIndex === 1
            ? 'Hybrid'
            : 'Performance'
        : this.iceOnly
          ? 'Performance'
          : strategies[this.modeIndex][this.energyIndex];
  }
  get reverse() {
    return this.g === -1;
  }
  place(idx, off = 0) {
    const q = this.road.at(idx, off);
    this.x = q.x;
    this.z = q.z;
    this.y = q.y;
    this.a = q.a;
    this.h = q.h;
    this.index = idx;
    this.offset = off;
    this.railGrace = this.railTime = this.railSide = 0;
    this.slideGrace = this.slideRejoin = 0;
    this.slideStart = undefined;
    this.drift = this.slide = this.driftDir = this.slipAngle = this.combo = this.settle = 0;
    this.stopLight = false;
    this.v =
      this.side =
      this.ax =
      this.ay =
      this.yaw =
      this.steer =
      this.impact =
      this.throttle =
      this.brake =
        0;
    this.g = 1;
    this.ready = true;
    this.launch = this.hold = false;
    this.shifting = this.override = this.autoWait = this.demandFilter = 0;
    for (const w of this.wheels) w.omega = w.slip = w.alpha = w.fx = w.fy = 0;
  }
  setMode(m) {
    this.modeIndex = m;
    this.energyIndex = 0;
    this.launch = false;
    if (!m && !this.iceOnly && !this.turbo && this.g > 0) this.g = 1;
    else if (this.g > 0 && this.speed > this.gears[this.g])
      this.g = Math.max(
        1,
        this.gears.findIndex((k) => k > this.speed),
      );
  }
  shift(dir, byUser = true) {
    if (
      this.ev ||
      this.g < 1 ||
      this.shifting > 0 ||
      this.g + dir >= this.gears.length ||
      this.g + dir < 1
    )
      return false;
    if (dir < 0 && !this.canDownshift) return false;
    this.g += dir;
    this.autoWait = dir > 0 ? 0.49 : 0.35;
    // Simulated no-lift shifts are quickest at high load.
    this.shifting = this.emira
      ? dir > 0
        ? 0.215
        : 0.182
      : this.m2
        ? dir > 0
          ? 0.215
          : 0.172
        : this.gr86
          ? dir > 0
            ? 0.225
            : 0.19
          : this.mx5
            ? dir > 0
              ? 0.235
              : 0.205
            : this.horse
              ? dir < 0
                ? 0.185
                : this.throttle > 0.85 && this.rpm > 5500
                  ? 0.158
                  : 0.245
              : this.supra
                ? dir > 0
                  ? 0.238
                  : 0.196
                : [0.17, 0.14, 0.104, 0.078][this.modeIndex];
    if (byUser) this.override = 3;
    return true;
  }
  step(u) {
    const MASS = this.mass,
      WB = this.wb,
      share = this.frontMass;
    const t = dt,
      f = this.v,
      speed = Math.abs(f),
      k = speed * 3.6,
      m = this.modeIndex;
    this.time += t;
    this.shifting -= t;
    this.override -= t;
    this.boost -= t;
    if (k > 40) this.lift = false;
    const vmax =
      m === 3 &&
      this.energy === 'Performance' &&
      k > 229 &&
      u.gas > 0.85 &&
      u.brake < 0.01 &&
      Math.abs(this.ay) < 1.35 &&
      Math.abs(u.turn) < 0.12;
    const targetWing =
      this.emira || this.m2 || this.gr86 || this.mx5 || this.horse || this.supra || this.nismo
        ? 0
        : this.zr1
          ? 1
          : this.aero === 2
            ? 1
            : this.aero === 0
              ? 0
              : vmax
                ? 0.35
                : k > 175 || (u.brake > 0.4 && k > 85)
                  ? 1
                  : k > 75
                    ? 0.5
                    : 0;
    this.wing = mix(this.wing, targetWing, 3 * t);
    // A neutral wheel after a rail strike on a tightening bend can carry
    // the car across both lanes. Use ordinary tyre braking before turn-in,
    // only during the existing grace window. Yield outside the steering
    // dead zone or on drift. Sample the road speed envelope 350 ms ahead.
    // Engage 3 m/s above it; release progressively through that margin.
    let brake = u.brake;
    if (
      this.railGrace > 0 &&
      this.assist &&
      this.g > 0 &&
      f > 10 &&
      !this.hold &&
      !u.drift &&
      Math.abs(u.turn) <= 0.08
    ) {
      const road = this.road,
        idx = this.index + (0.35 * f) / road.spacing;
      const i = wrap(Math.floor(idx), road.n);
      const limit =
        mix(road.guide[i], road.guide[(i + 1) % road.n], idx - Math.floor(idx)) *
        (this.wet ? 0.95 : 1.1);
      if (f > limit + 3 || this.brake > 0.04)
        brake = Math.max(brake, 0.62 * clamp((f - limit) / 4) * clamp(this.railGrace / 0.3));
    }
    this.stopLight = brake > 0.04 || this.hold;
    this.brake = mix(this.brake, this.g === -2 || this.hold ? 1 : brake, 31 * t);
    this.throttle = mix(
      this.throttle,
      !this.ready || this.hold || this.g === -2 ? 0 : u.gas,
      (u.gas > 0 ? 9 + m * 1.3 : 21) * t,
    );
    // Arcade slide assist. Rear contact patches unload under a short brake
    // pulse. An assisted yaw controller targets a bounded slip angle and
    // actively unwinds the slide on release, without setting the car's pose.
    const trigger =
      u.drift &&
      f > 9 &&
      this.g > 0 &&
      !this.hold &&
      this.ready &&
      this.impact < 0.16 &&
      this.railTime < 0.45;
    if (trigger && Math.abs(u.turn) > 0.12 && this.slide < 0.06) {
      this.slide = 0.47;
      this.driftDir = Math.sign(u.turn);
    }
    if (trigger && this.slide > 0 && u.turn * this.driftDir >= 0)
      this.slide = Math.max(this.slide, 0.11);
    if (!trigger && this.slide > 0.18) this.slide = 0.18;
    if (u.turn * this.driftDir < -0.16 || f < 7 || this.impact > 0.13 || this.g < 1) this.slide = 0;
    this.slide = Math.max(0, this.slide - t);
    this.drift = mix(this.drift, this.slide > 0 ? 1 : 0, t * (this.slide > 0 ? 12 : 6.5));
    if (this.drift < 0.001) this.drift = 0;
    const steerTarget = clamp(u.turn, -1, 1) * (0.51 / (1 + (speed / 10.4) ** 1.85) + 0.014);
    this.steer = mix(this.steer, steerTarget, t * (u.turn ? (this.emira ? 8 : 7) + 1.3 * m : 14));
    this.impact *= 0.93;
    if (this.launch && u.brake < 0.15) {
      this.launch = false;
      this.boost = u.gas > 0.7 ? 3 : 0;
      if (this.boost) this.brake = 0;
    }
    const drive = this.g > 0 || this.reverse,
      ev = this.ev,
      dir = this.reverse ? -1 : 1;
    const gas =
      (this.brake > 0.12 && !this.launch ? 0 : this.throttle) ** [1.45, 1.13, 0.94, 0.85][m];
    // Latch load across short throttle lifts. Separate up/down thresholds prevent gear hunting.
    this.autoWait -= t;
    this.demandFilter = mix(this.demandFilter, gas, t * (gas > this.demandFilter ? 9 : 1.1));
    if (this.g > 0 && !this.manual && this.override <= 0 && !ev) {
      const rpmFraction = k / this.gears[this.g],
        pedal = this.demandFilter;
      const up = 0.53 + 0.42 * pedal + m * 0.012;
      if (
        this.g < this.gears.length - 1 &&
        (rpmFraction > 0.993 || (this.autoWait <= 0 && rpmFraction > up && this.brake < 0.14))
      )
        this.shift(1, false);
      else if (
        this.g > 1 &&
        this.autoWait <= 0 &&
        k < this.gears[this.g - 1] * (0.36 + 0.38 * pedal + this.brake * 0.14)
      )
        this.shift(-1, false);
    }
    const gearSpeed =
      this.reverse && this.m2
        ? g87.reverse
        : this.reverse && this.gr86
          ? gr.reverse
          : this.reverse && this.mx5
            ? mxReverse
            : this.reverse && this.horse
              ? ponyReverse
              : this.reverse && this.turbo
                ? pdkReverse
                : this.gears[Math.max(this.g, 1)];
    const ratioRpm = (k * this.redlineRpm) / gearSpeed;
    const demand =
      !this.ready || ev
        ? 0
        : this.launch
          ? 4700
          : !drive
            ? 950 + gas * 8380
            : Math.max(975 + gas * (this.g === 1 ? 2600 : 420), ratioRpm);
    this.rpm = mix(this.rpm, clamp(demand, 0, this.redlineRpm), t * 22);
    const limit = (
        this.emira
          ? lotusLimits
          : this.m2
            ? g87.modeLimits
            : this.gr86
              ? [108000, 149000, 165000, 170020]
              : this.mx5
                ? [87000, 125000, 133000, 134970]
                : this.horse
                  ? [225000, 317000, 363000, 372850]
                  : this.supra
                    ? [173000, 249000, 279000, 284860]
                    : this.nismo
                      ? [186000, 268000, 304000, 313200]
                      : this.gtb
                        ? [122000, 493000, 567000, 610000]
                        : this.zr1
                          ? [390000, 585000, 715000, 793400]
                          : this.turbo
                            ? [375000, 465000, 506000, 523000]
                            : [132390, 651650, 667120, 747000]
      )[m],
      battery = clamp((this.soc - 0.04) / 0.08);
    // Keep a small manoeuvring reserve below the forward boost cut-off.
    // 296 and T-Hybrid have a geared reverse. Revuelto relies on motors.
    const available = this.reverse && ev && !this.gtb ? clamp(this.soc / 0.035) : battery;
    const vWheel = gearSpeed / 3.6;
    const nm = this.emira
      ? lotus.v6Torque(this.rpm)
      : this.m2
        ? g87.s58Torque(this.rpm)
        : this.gr86
          ? gr.fa24Torque(this.rpm)
          : this.mx5
            ? mxTorque(this.rpm)
            : this.horse
              ? coyoteTorque(this.rpm)
              : this.supra
                ? clamp(180 + this.rpm * 0.177, 280, 499) - Math.max(0, this.rpm - 5000) * 0.054
                : this.nismo
                  ? clamp(220 + this.rpm * 0.15, 310, 521) - Math.max(0, this.rpm - 5200) * 0.069
                  : this.gtb
                    ? clamp(284 + this.rpm * 0.116, 335, 740) - Math.max(0, this.rpm - 6250) * 0.084
                    : this.zr1
                      ? clamp(360 + this.rpm * 0.198, 430, 1123) -
                        Math.max(0, this.rpm - 6000) * 0.051
                      : this.turbo
                        ? clamp(452 + this.rpm * 0.145, 390, 800) -
                          clamp(this.rpm - 6000, 0, 1500) * 0.082
                        : torque(this.rpm);
    const ice = ev
      ? 0
      : ((nm * ((this.redlineRpm * Math.PI) / 30)) / vWheel) *
        (this.emira ? 0.91 : this.m2 ? 0.905 : this.gr86 ? 0.902 : this.mx5 ? 0.91 : 0.93) *
        (this.shifting > 0
          ? this.emira || this.m2 || this.gr86 || this.mx5
            ? 0
            : this.horse
              ? 0.025
              : this.supra
                ? 0.06
                : 0.43
          : 1);
    const eFront =
      this.gtb || this.iceOnly
        ? 0
        : this.turbo && !ev
          ? ice * 0.46
          : Math.min(10500, 220000 / Math.max(1, speed)) * available;
    const eRear = this.gtb
      ? Math.min(5900, 122000 / Math.max(1, speed)) * available
      : this.iceOnly
        ? 0
        : Math.min(3200, (this.turbo ? 40000 : 110000) / Math.max(1, speed)) * available;
    const charge = this.energy === 'Recharge' && this.soc < 0.95 && !ev && this.ready;
    const eAllow = charge ? 0.22 : this.energy === 'Performance' ? 1 : 0.82;
    const redline =
      (!ev && ratioRpm >= this.redlineRpm - 10) ||
      (this.m2 && k >= g87.governor) ||
      (this.horse && k >= 267) ||
      (this.supra && k >= 257) ||
      (this.nismo && k >= 250) ||
      (this.turbo && k >= 322) ||
      (this.reverse && k > 32) ||
      (ev && k > (this.gtb ? 135 : 139));
    // Ramp out at the arcade reverse limit instead of repeatedly cutting
    // power. Meter the first pedal travel gently across the whole garage.
    const pedal = this.reverse ? gas ** 1.35 * clamp((32 - k) / 6) : gas;
    const demandN =
      (!drive || redline || !this.ready || this.launch ? 0 : pedal) *
      Math.min(
        (limit * (this.boost > 0 ? 0.946 : 0.885)) / Math.max(speed, 1),
        ice + ((this.turbo && !ev ? 0 : eFront) + eRear) * eAllow,
      );
    const frontBias = ev
      ? clamp(1 - (demandN - eFront) / Math.max(1, demandN), 0.64, 1)
      : clamp((eFront * eAllow) / Math.max(1, demandN), 0.12, 0.39);
    // Revuelto reversing on a slippery surface: call on the rear motor
    // when front-only effort would eat up the tyres' steering margin.
    const reverseShare =
      this.reverse && ev && !this.gtb && this.wet
        ? Math.min(0.3 * demandN, Math.max(0, demandN - MASS * 9.81 * share * 0.58))
        : 0;
    const frontN = Math.min(
        eFront,
        demandN - reverseShare,
        vmax ? Math.max(demandN - ice, demandN * 0.105) : frontBias * demandN,
      ),
      rearN = Math.min(ice + eRear * eAllow, demandN - frontN);
    const regenForce = this.iceOnly
      ? 0
      : Math.min(4300, this.brake * 21700, 125000 / Math.max(1, speed)) *
        clamp(speed / 3) *
        clamp((0.98 - this.soc) / 0.08);
    const load =
      MASS * 9.81 +
      0.5 *
        1.225 *
        (this.emira
          ? 0.19
          : this.m2
            ? 0.17
            : this.gr86
              ? 0.14
              : this.mx5
                ? 0.05
                : this.horse
                  ? 0.41
                  : this.supra
                    ? 0.32
                    : this.nismo
                      ? 0.43
                      : this.zr1
                        ? 1.37
                        : 0.32 + this.wing * 0.54) *
        speed *
        speed;
    const brakeN =
        this.brake *
        (this.emira
          ? 19300
          : this.m2
            ? 20700
            : this.gr86
              ? 13900
              : this.mx5
                ? 10800
                : this.horse
                  ? 21900
                  : this.supra
                    ? 18600
                    : this.nismo
                      ? 19200
                      : this.gtb
                        ? 20800
                        : this.zr1
                          ? 22600
                          : 21500),
      regen = regenForce * speed * 0.75;
    const a0 = angle(this.a - this.road.at(this.index).a);
    const rearAngle =
      this.gtb || this.iceOnly ? 0 : this.steer * clamp((speed - 16) * 0.009, -0.115, 0.082);
    let fx = 0,
      fy = 0,
      moment = 0,
      electrical = 0;
    this.absActive = this.tcsActive = this.escActive = false;
    this.rumble = clamp((Math.abs(this.offset) - 5.35) * 1.6) * clamp(speed / 12);
    const mu =
      (this.emira
        ? this.wet
          ? 0.76
          : 1.14
        : this.m2
          ? this.wet
            ? 0.785
            : 1.18
          : this.gr86
            ? this.wet
              ? 0.76
              : 1.113
            : this.mx5
              ? this.wet
                ? 0.72
                : 1.04
              : this.horse
                ? this.wet
                  ? 0.79
                  : 1.213
                : this.supra
                  ? this.wet
                    ? 0.8
                    : 1.162
                  : this.nismo
                    ? this.wet
                      ? 0.79
                      : 1.185
                    : this.gtb
                      ? this.wet
                        ? 0.805
                        : 1.25
                      : this.zr1
                        ? this.wet
                          ? 0.81
                          : 1.29
                        : this.wet
                          ? 0.79
                          : 1.19) *
      (1 - this.rumble * 0.1);
    // A short wheelbase and narrower track amplify load transfer. Bias rear
    // drive towards the loaded tyre, with a lower lock on lift and coast.
    const cg = this.emira ? 0.45 : this.m2 ? 0.49 : this.mx5 ? 0.46 : 0.44;
    const rearSplit = this.emira
      ? clamp(this.ay * 0.014, -0.11, 0.11) * clamp(rearN / 1600)
      : this.m2
        ? clamp(this.ay * 0.015, -0.125, 0.125) * clamp(rearN / 2100)
        : this.gr86
          ? clamp(this.ay * 0.016, -0.135, 0.135) * clamp(rearN / 1300)
          : this.mx5
            ? clamp(this.ay * 0.012, -0.09, 0.09) * clamp(rearN / 950)
            : 0;
    for (let i = 0; i < 4; i++) {
      const w = this.wheels[i],
        front = i < 2;
      w.load = clamp(
        (load * (front ? share : 1 - share)) / 2 +
          ((front ? -1 : 1) * MASS * this.ax * cg) / (2 * WB) -
          (Math.sign(w.x) * MASS * this.ay * cg) /
            (this.emira || this.m2 || this.gr86 || this.mx5 ? 4 * Math.abs(w.x) : 3.424),
        180,
        load * 0.52,
      );
      const delta = front ? this.steer * (1 + (w.x * this.steer) / WB) : rearAngle;
      const vx = f - this.yaw * w.x,
        vy = this.side + this.yaw * w.d;
      const sn = Math.sin(delta),
        cs = Math.cos(delta);
      const forward = vx * cs + vy * sn,
        lateral = vy * cs - vx * sn;
      const grip = mu * w.load * (front ? 1 : 1 - 0.21 * this.drift),
        vector = front ? clamp(-w.x * this.steer * 1.9, -0.115, 0.115) : 0;
      const asked =
        dir * (front ? frontN * (0.5 + vector) : rearN * (0.5 - Math.sign(w.x) * rearSplit));
      const stop =
        brakeN * (this.emira ? (front ? 0.303 : 0.197) : front ? 0.325 : 0.175) +
        (!front && this.slide > 0.31 ? 2400 : 0);
      w.alpha = Math.atan2(lateral, Math.max(3.5, Math.abs(forward)));
      const lat =
        -Math.tanh(w.alpha * (front ? 9.4 : 11.7)) *
        grip *
        (this.emira ? 0.993 : this.m2 ? 0.974 : this.gr86 ? 0.955 : this.mx5 ? 0.93 : 1);
      const longitudinal = asked - clamp(forward * 10000, -stop, stop);
      const peak = Math.hypot(longitudinal, lat);
      this.absActive ||= stop > grip && speed > 3;
      this.tcsActive ||= Math.abs(asked) > grip && speed > 2;
      const gripScale = Math.min(1, grip / Math.max(1, peak));
      w.fy = lat * gripScale;
      w.fx = longitudinal * gripScale;
      if (this.assist && Math.abs(asked) > 0 && Math.abs(w.alpha) > 0.053) {
        w.fy = mix(w.fy, lat, 0.8);
        w.fx =
          Math.sign(w.fx) *
          Math.min(Math.abs(w.fx), Math.sqrt(Math.max(0, grip * grip - w.fy * w.fy)));
      }
      w.slip =
        (0.085 * w.fx) / grip +
        (this.assist ? 0 : clamp((longitudinal - w.fx) / grip, -0.25, 0.25));
      w.omega = (forward + w.slip * Math.abs(forward)) / w.radius;
      w.spin = (w.spin + w.omega * t) % (Math.PI * 2);
      const longitudinalN = w.fx * cs - w.fy * sn,
        lateralN = w.fy * cs + w.fx * sn;
      fx += longitudinalN;
      fy += lateralN;
      moment += w.d * lateralN - w.x * longitudinalN;
      const power = Math.max(0, w.fx * forward);
      if (this.iceOnly) continue;
      else if (this.turbo && !ev) electrical += Math.min(10000, power * 0.084) * battery;
      else if (front || ev) electrical += power;
      else if (this.gtb) {
        // Both sources drive the same axle. Split the delivered power even
        // when traction limits mean the petrol engine could cover it alone.
        const shareEV = (eRear * eAllow) / Math.max(1, ice + eRear * eAllow);
        electrical += power * shareEV;
      } else {
        electrical += Math.max(0, power - ice * gas * speed * 0.5);
      }
    }
    this.spin = this.wheels[0].spin;
    this.power = (electrical / 0.94 - regen - (charge ? 30000 : 0)) / 1000;
    this.soc = clamp(
      this.soc - (this.power * t) / 3600 / (this.gtb ? 7.45 : this.turbo ? 1.9 : 3.8),
      this.reverse && ev ? 0 : Math.min(this.soc, 0.02),
      0.985,
    );
    const yawGoal = clamp(
      (f * (this.steer - rearAngle)) / WB,
      (-mu * 9.8) / Math.max(1, speed),
      (mu * 9.8) / Math.max(1, speed),
    );
    if (this.assist) {
      const e = yawGoal - this.yaw;
      this.escActive = Math.abs(e) > 0.16 && speed > 7;
      moment += clamp(e * 9500, -3800, 3800) * clamp(speed / 8);
    }
    this.slipAngle = Math.atan2(-this.side, Math.max(4, f));
    if (this.drift > 0 && f > 3) {
      const target =
        this.driftDir * this.drift * (0.145 + 0.16 * Math.abs(u.turn)) * clamp((f - 6) / 7);
      const desired = fy / MASS / Math.max(5, f) + clamp((target - this.slipAngle) * 5, -1.1, 1.1);
      const control = clamp((desired - this.yaw) * 23500, -17500, 17500);
      moment = mix(moment, control, clamp(this.drift * 7));
      fx -= this.drift * (720 + speed * 29);
    }
    const deg = (Math.abs(this.slipAngle) * 180) / Math.PI;
    if (
      this.drift > 0.2 &&
      deg > 5 &&
      deg < 34 &&
      this.impact < 0.05 &&
      Math.abs(a0) < 1.1 &&
      f > 8 &&
      Math.abs(this.offset) < 5.55
    ) {
      this.settle = 0.52;
      this.combo += t;
      this.driftScore += t * speed * deg * 0.26 * (1 + clamp(this.combo / 3));
    } else if ((this.settle -= t) <= 0 || this.impact > 0.09) this.combo = 0;
    const decel =
      0.5 *
        1.225 *
        (this.emira
          ? 0.73
          : this.m2
            ? 0.812
            : this.gr86
              ? 0.848
              : this.mx5
                ? 0.76
                : this.horse
                  ? 0.845
                  : this.supra
                    ? 0.73
                    : this.nismo
                      ? 0.855
                      : this.zr1
                        ? 1.18
                        : (this.gtb ? 0.963 : this.turbo ? 0.934 : 0.976) + this.wing * 0.087) *
        f *
        speed +
      Math.tanh(f * 1.8) *
        ((this.emira || this.m2 || this.gr86 || this.mx5 ? MASS * 0.012 * 9.81 : 205) +
          this.rumble * 320 +
          (!ev && gas < 0.03 && drive
            ? this.emira
              ? Math.min(815, speed * 21)
              : this.m2
                ? Math.min(970, speed * 26)
                : this.gr86
                  ? Math.min(600, speed * 18)
                  : this.mx5
                    ? Math.min(460, speed * 14)
                    : Math.min(1150, speed * 28)
            : 0));
    fx -= decel + MASS * 9.81 * Math.sin(this.h) * Math.cos(a0);
    // The firmer game damper transmits pitch and roll loads sooner.
    // Both settings settle at the same steady-state load transfer.
    const loadResponse = this.damp ? 0.13 : 0.08;
    this.ax = mix(this.ax, fx / MASS, loadResponse);
    this.ay = mix(this.ay, fy / MASS, loadResponse);
    this.yaw +=
      t *
      (moment /
        (this.emira
          ? 2110
          : this.m2
            ? 2870
            : this.gr86
              ? 1865
              : this.mx5
                ? 1530
                : this.horse
                  ? 3290
                  : this.supra
                    ? 2360
                    : this.nismo
                      ? 2780
                      : this.gtb
                        ? 2340
                        : this.turbo
                          ? 2610
                          : 3240) -
        this.yaw * (0.15 + 4 * clamp(1 - speed / 3)));
    this.v += t * (fx / MASS + this.side * this.yaw);
    this.side += t * (fy / MASS - f * this.yaw);
    if (this.brake > 0.1 && this.v * f <= 0) this.v = 0;
    if (
      Math.abs(this.v) < 0.08 &&
      (this.brake > 0.08 || (gas < 0.02 && Math.abs(this.h) < 0.006))
    ) {
      this.v = this.side = this.yaw = 0;
    }
    // Keep the short impact correction independent of the driver's reaction
    // time. Only extend the blend if the wheel is neutral as it starts to
    // fade. Once steering resumes, do not re-engage until a new contact.
    if (this.railGrace > 0) {
      if (u.drift || (this.railTime <= 0.35 && Math.abs(u.turn) > 0.08)) this.railGrace = 0;
      else this.railGrace = Math.max(0, this.railGrace - t);
    }
    if (this.railTime > 0 || this.railGrace > 0) this.settleRail(a0, t, u.turn);
    this.a = angle(this.a + this.yaw * t);
    const sn = Math.sin(this.a),
      cs = Math.cos(this.a);
    this.x += t * (this.v * sn + this.side * cs);
    this.z += t * (-this.v * cs + this.side * sn);
    const q = this.road.project(this.x, this.z, this.index);
    this.h = q.h;
    this.y = q.y;
    this.index = q.idx;
    this.offset = q.offset;
    // Broad phase keeps the driving line free of extra projection work.
    if (Math.abs(q.offset) < this.road.edge - 3.8) return;
    const sg = Math.sign(q.offset),
      e = angle(this.a - q.a),
      se = Math.sin(e),
      ce = Math.cos(e);
    const curve =
      Math.abs(angle(this.road.at(q.idx + 1).a - this.road.at(q.idx - 1).a)) /
      (2 * this.road.spacing);
    // Chord error of 5 m rail strips and the outer corner sweep on a bend.
    const inset = this.road.inset + Math.min(0.55, 8 * curve);
    const bound =
      this.road.edge -
      inset -
      this.hull[0] * Math.abs(ce) -
      this.hull[sg * se >= 0 ? 1 : 2] * Math.abs(se);
    if (Math.abs(q.offset) <= bound) return;
    const d = q.offset - sg * bound;
    this.x -= d * Math.cos(q.a);
    this.z -= d * Math.sin(q.a);
    this.offset = bound * sg;
    const out = this.v * se + this.side * ce;
    if (out * sg <= 0) return;
    if (Math.abs(out) > 0.65 && this.impact < 0.12) this.hits++;
    this.impact = Math.max(this.impact, clamp(Math.abs(out) / 6));
    const tangent = (this.v * ce - this.side * se) * Math.max(0.53, 1 - 0.018 * Math.abs(out));
    const help = this.assist && this.g > 0 && tangent > 3 && ce > 0.45;
    if (help) {
      this.railSide = sg;
      this.railTime = 1.05;
      this.railGrace = 2.15;
      this.slide = this.drift = this.combo = 0;
    }
    const bounce = help ? clamp(Math.abs(out) * 0.38, 0, 2.5) : Math.abs(out) * 0.14;
    this.v = tangent * ce - sg * bounce * se;
    this.side = -tangent * se - sg * bounce * ce;
    this.yaw = clamp(
      this.yaw * 0.36 - sg * Math.sign(f) * Math.min(Math.abs(out) * 0.12, 0.5),
      -1,
      1,
    );
  }
  // A brief stability-assist correction. Redirect the velocity vector without
  // adding energy or moving the car to a waypoint. Leave the rail on its own
  // side of the road, then fade before normal lane guidance takes over.
  settleRail(e, t, turn) {
    this.railTime = Math.max(0, this.railTime - t);
    const sg = this.railSide,
      speed = Math.hypot(this.v, this.side);
    // At the inside rail on a hairpin the car drifts inward even while
    // braking. Keep the same time budget but allow a wider neutral blend.
    const release = this.railGrace <= 0 ? 3.65 : Math.abs(turn) > 0.08 ? 3.15 : 1.35;
    if (
      !this.assist ||
      this.g < 1 ||
      this.v < 2 ||
      this.hold ||
      this.offset * sg < release ||
      Math.abs(e) > 1.24
    ) {
      this.railGrace = this.railTime = 0;
      return;
    }
    const strength = Math.max(clamp(this.railTime / 0.35), clamp(this.railGrace / 0.55));
    const se = Math.sin(e),
      ce = Math.cos(e);
    const lateral = (this.v * se + this.side * ce) * sg;
    // Preserve directional input during the blend. Away from the rail the
    // driver can steer deeper into the lane while the assist fades.
    const away = clamp(-sg * turn, -0.14, 1);
    const lane = 3.85 - 0.82 * away;
    const target = -Math.min(
      speed * 0.22,
      4.1 + away,
      Math.max(0, (sg * this.offset - lane) * 2.8),
    );
    const steerRate =
      (angle(this.road.at(this.index + 1).a - this.road.at(this.index).a) * this.v) /
      this.road.spacing;
    const aim = sg * Math.asin(target / speed);
    const yaw = clamp(steerRate + (aim - e) * 6, -1.5, 1.5);
    this.yaw = mix(this.yaw, yaw, strength * t * 31);
    const corrected = mix(lateral, target, t * strength * 14);
    const forward = Math.sqrt(Math.max(0, speed * speed - corrected * corrected));
    this.v = forward * ce + sg * corrected * se;
    this.side = -forward * se + sg * corrected * ce;
  }
}
export function driver(c, offset = 0, skill = 0.86) {
  const road = c.road,
    look = 5.8 + c.v * 0.45;
  const next = road.at(c.index + look / road.spacing, offset);
  const error = angle(Math.atan2(next.x - c.x, c.z - next.z) - c.a);
  const v = road.guide[wrap(Math.floor(c.index + 2), road.n)] * skill * (c.wet ? 0.78 : 1);
  const err = v - c.v;
  const cmd = Math.atan2(2 * c.wb * Math.sin(error), look);
  return {
    gas: clamp(err * 0.33),
    brake: clamp(-err * 0.3),
    turn: clamp((cmd / (0.51 / (1 + (Math.abs(c.v) / 10.4) ** 1.85) + 0.014)) * 1.12, -1, 1),
  };
}

export class TurboS extends Car {
  hull = [1.03, 2.27, 2.31];
  constructor(road) {
    super(road);
    this.turbo = true;
    this.wb = 2.45;
    this.mass = 1800;
    this.frontMass = 0.392;
    this.redlineRpm = 7500;
    this.gears = pdk;
    for (const [i, w] of this.wheels.entries()) {
      w.x = (i % 2 ? 1 : -1) * (i < 2 ? 0.797 : 0.8);
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.radius = i < 2 ? 0.34325 : pdkRadius;
    }
  }
}

// ZR1 coupe, fixed high wing. Estimated game load, tyre radii and gear speeds.
export class ZR1 extends Car {
  hull = [1.17, 2.45, 2.44];
  constructor(road) {
    super(road);
    this.zr1 = true;
    this.mass = 1785;
    this.wb = 2.722;
    this.frontMass = 0.4;
    this.redlineRpm = 8000;
    this.gears = [0, 87, 133, 185, 234, 286, 353, 423, 510];
    this.wing = 1;
    for (const [i, w] of this.wheels.entries()) {
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = (i % 2 ? 1 : -1) * (i < 2 ? 0.842 : 0.839);
      w.radius = i < 2 ? 0.3365 : 0.35295;
    }
  }
}

// Mid-engine PHEV. Estimated running mass, gearing, losses and control maps.
export class GTB extends Car {
  hull = [1.17, 2.47, 2.13];
  constructor(road) {
    super(road);
    this.gtb = true;
    this.mass = 1620;
    this.wb = 2.6;
    this.frontMass = 0.405;
    this.redlineRpm = 8500;
    this.gears = [0, 84, 129, 174, 218, 264, 312, 367, 430];
    for (const [i, w] of this.wheels.entries()) {
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = (i % 2 ? 1 : -1) * (i < 2 ? 0.8325 : 0.816);
      w.radius = i < 2 ? 0.33975 : 0.36075;
    }
  }
}

// Nissan Z NISMO 9AT. Nominal rolling radius, 6800 rpm, 3.133 final drive.
// Approximate running mass with driver, balance and simulated speed limiter.
export class Nismo extends Car {
  hull = [1.09, 2.28, 2.16];
  constructor(road) {
    super(road);
    this.nismo = true;
    this.mass = 1755;
    this.wb = 2.55;
    this.frontMass = 0.55;
    this.redlineRpm = 6800;
    this.gears = [0, 5.425, 3.263, 2.249, 1.649, 1.221, 1, 0.862, 0.713, 0.597].map((v) =>
      v ? (this.redlineRpm * 2 * Math.PI * 0.34105 * 0.06) / (v * 3.133) : 0,
    );
    for (const [i, w] of this.wheels.entries()) {
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = (i % 2 ? 1 : -1) * (i < 2 ? 0.785 : 0.79);
      w.radius = i < 2 ? 0.3433 : 0.34105;
    }
  }
}

// US MkV Final Edition, 6MT. Nominal tyre radii, simulated running load,
// 6MT ratios cross-referenced against Supra 3.0. Shift assist by default.
export class Supra extends Car {
  hull = [1.09, 2.26, 2.15];
  constructor(road) {
    super(road);
    this.supra = true;
    this.mass = 1610;
    this.wb = 2.469;
    this.frontMass = 0.51;
    this.redlineRpm = 7000;
    this.gears = [0, 4.11, 2.315, 1.542, 1.179, 1, 0.846].map((v) =>
      v ? (this.redlineRpm * 2 * Math.PI * 0.3238 * 0.06) / (v * 3.46) : 0,
    );
    for (const [i, w] of this.wheels.entries()) {
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = (i % 2 ? 1 : -1) * (i < 2 ? 0.7925 : 0.795);
      w.radius = i < 2 ? 0.33055 : 0.3238;
    }
  }
}

// Mustang Dark Horse Fastback. TR-3160 6MT and 3.73 final drive.
// Curb + game driver, estimated 54% front. Rear-only drive (no DCT/regen).
export class Horse extends Car {
  hull = [1.06, 2.29, 2.56];
  constructor(road) {
    super(road);
    this.horse = true;
    this.mass = 3968 * 0.45359237 + 75;
    this.wb = 107 * 0.0254;
    this.frontMass = 0.54;
    this.redlineRpm = 7500;
    this.gears = ponyRatios;
    for (const [i, w] of this.wheels.entries()) {
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = ((i % 2 ? 1 : -1) * (i < 2 ? 62.2 : 63.9) * 0.0254) / 2;
      w.radius = i < 2 ? (0.0254 * 19) / 2 + 0.255 * 0.4 : ponyRear;
    }
  }
}

// ND Club soft top, driver aboard. Front fraction and inertia are estimates.
export class MX5 extends Car {
  hull = [1.03, 1.94, 2.06];
  constructor(road) {
    super(road);
    this.mx5 = true;
    this.mass = mxMass;
    this.wb = 2 * mxDatum.axle;
    this.frontMass = 0.5;
    this.redlineRpm = mxRedline;
    this.gears = mxSpeeds;
    for (const [i, w] of this.wheels.entries()) {
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = ((i % 2 ? 1 : -1) * mxDatum.tracks[i < 2 ? 0 : 1]) / 2;
      w.radius = mxRadius;
    }
  }
}

export class GR86 extends Car {
  hull = [1.015, 2.15, 2.12];
  constructor(road) {
    super(road);
    this.gr86 = true;
    this.mass = gr.mass;
    this.wb = gr.wheelbase;
    this.frontMass = 0.53;
    this.redlineRpm = gr.redline;
    this.gears = gr.speeds;
    for (const [i, w] of this.wheels.entries()) {
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = ((i % 2 ? 1 : -1) * gr.track[i < 2 ? 0 : 1]) / 2;
      w.radius = gr.radius;
    }
  }
}

// US G87 6MT, standard limiter. Game weight distribution with driver.
export class M2 extends Car {
  hull = [1.04, 2.23, 2.37];
  constructor(road) {
    super(road);
    this.m2 = true;
    this.mass = g87.mass;
    this.wb = g87.wheelbase;
    this.frontMass = 0.52;
    this.redlineRpm = g87.redline;
    this.gears = g87.speeds;
    for (const [i, w] of this.wheels.entries()) {
      const axle = i < 2 ? 0 : 1;
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = ((i % 2 ? 1 : -1) * g87.track[axle]) / 2;
      w.radius = g87.radius[axle];
    }
  }
}

// Type 131 V6 SE manual, MY26. Rain & power ceilings are game assists.
const lotusLimits = [183000, 271000, 293000, lotus.peakW];
export class Emira extends Car {
  hull = [1.055, 2.27, 2.16];
  constructor(road) {
    super(road);
    this.emira = true;
    this.mass = lotus.mass;
    this.wb = lotus.wheelbase;
    this.frontMass = 0.4;
    this.redlineRpm = lotus.redline;
    this.gears = lotus.speeds;
    for (const [i, w] of this.wheels.entries()) {
      const axle = i < 2 ? 0 : 1;
      w.d = (i < 2 ? 1 - this.frontMass : -this.frontMass) * this.wb;
      w.x = ((i % 2 ? 1 : -1) * lotus.track[axle]) / 2;
      w.radius = lotus.radius[axle];
    }
  }
}
