/* global localStorage */
import { schedule, stamp, stamps } from './railRun.js';
import { lapGap } from './lapPace.js';
import { FlyingSplit } from './toll47.js';
import { resolvePack } from './racing.js';
import { interpolatePose, replaySpin } from './framePose.js';
import { bridgeStep } from './wind.js';
import { steerCancel } from './lighting.js';
import { Cruise } from './cruise.js';
import { sectorBests } from './stars.js';
import { timedStage } from './stage.js';
import { driftTarget, trackScore, driftStart, driftRun, gates, progress } from './drift.js';
import { SpeedRun } from './sprint.js';
import { Traffic } from './traffic.js';
import { Ghost } from './ghost.js';
import { Car, driver, dt } from './sim.js';
import { clamp } from './road.js';

// The bonus challenge never shifts the clock used for splits and ghosts.
const targetTime = (elapsed, hits, targets) =>
  elapsed + hits * 2 - targets.filter(Boolean).length * 3;

export function saved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('ridge.1.' + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, value) {
  try {
    localStorage.setItem('ridge.1.' + key, JSON.stringify(value));
  } catch {
    /* Storage or browser API unavailable. Continue in memory. */
  }
}
// The picker and the race must address the same saved lap, including legacy ridge records.
export function recordScope(course, vehicle, event, density = 0) {
  const base =
    course.id === 'ridge' && vehicle.id === 'revuelto' ? '' : course.id + '.' + vehicle.id + '.';
  if (event === 'traffic' || event === 'drift' || timedStage(event)) return base + event + '.';
  if (event === 'practice' && (density === 1 || density === 2))
    return base + 'cruise.' + density + '.';
  return base;
}
// A race shares lap times with practice. Only a clean finish stores the full race time.
export function raceRecordKey(key) {
  return key + '.cleanRace';
}
export function previewRecord(course, vehicle, mode, density, wet) {
  const key = recordScope(course, vehicle, mode, density) + (wet ? 'wet' : 'dry');
  const time = saved(mode === 'race' ? raceRecordKey(key) : key, 0);
  return Number.isFinite(time) && time > 0 ? time : null;
}
export class Session {
  constructor(
    road,
    race,
    wet,
    course = { id: 'ridge', laps: 3 },
    vehicle = { id: 'revuelto', physics: Car },
    density = 0,
    random = Math.random,
  ) {
    this.pointToPoint = course.id === 'tw21';
    const requested = timedStage(race);
    // Restoring a saved menu must never turn an open road into a circuit.
    if (this.pointToPoint && !requested?.pointToPoint) race = 'tw21';
    if (!this.pointToPoint && requested?.pointToPoint) race = false;
    this.driftRun = race === 'drift' ? driftRun() : null;
    this.wind = race === 'wind';
    this.bridgePeak = 0;
    this.stage = timedStage(race);
    this.summit = race === 'summit';
    this.stars = race === 'stars';
    if (this.summit) wet = true;
    this.coast = race === 'coast';
    this.event = this.driftRun
      ? 'drift'
      : this.stage
        ? race
        : course.id === 'speed'
          ? 'speed'
          : race === 'traffic'
            ? 'traffic'
            : race
              ? 'race'
              : 'practice';
    race = this.event === 'race';
    this.vehicle = vehicle;
    this.laps = course.laps;
    this.course = course;
    this.scope = recordScope(course, vehicle, this.event, density);
    if (this.event === 'traffic') {
      this.traffic = new Traffic(road);
    }
    this.cruise = this.event === 'practice' && (density === 1 || density === 2) ? density : 0;
    if (this.cruise) {
      this.laps = 1;
      this.traffic = new Cruise(road, course.id, density, random);
    }
    if (this.stage) {
      if (this.event === 'rail') this.loadRail(wet);
      this.marks = [];
      if (this.pointToPoint) this.targets = [];
      if (this.stars) this.loadSectors(wet);
      if (this.summit) {
        const ref = saved(this.recordKey(wet) + '.pace', null);
        this.pace = [0];
        this.previousPace =
          ref?.length === 121 && ref[120] === saved(this.recordKey(wet), 0) ? ref : null;
      }
    }
    road.course = course.id;
    this.ghost = new Ghost(wet, this.scope, this.pointToPoint ? road : null);
    this.road = road;
    this.car = this.make(
      this.driftRun ? driftStart : (this.stage?.start ?? 0),
      this.traffic?.startLane || 0,
      wet,
    );
    this.race = race;
    if (this.cruise) {
      this.car.cruiseCenter = this.traffic.startLane;
      this.car.keepRight = this.traffic.twoWay;
    }
    if (this.event === 'speed') this.sprint = new SpeedRun(this.car);
    this.timeTrial = this.event === 'practice' && !this.cruise;
    if (course.id === 'freeway' && this.timeTrial) this.loadFlying(wet);
    this.contacts = 0;
    this.cleanBest = race ? saved(raceRecordKey(this.recordKey(wet)), 0) : 0;
    this.others = race
      ? [this.make(2, -2.4, wet), this.make(5, 2.4, wet), this.make(8, -2.4, wet)]
      : [];
    this.lap = 1;
    this.elapsed = 0;
    this.valid = true;
    this.loadBest(wet);
    if (this.driftRun) this.loadDriftTarget();
    this.gate = 0;
    this.count = race ? 3 : 0;
    this.place = race ? 4 : 1;
    this.done = false;
    this.total = 0;
    this.frames = [];
    this.head = 0;
    this.capacity = this.rail
      ? 4500
      : this.wind
        ? 4200
        : this.stars
          ? 4800
          : this.summit
            ? 4500
            : this.coast
              ? 3600
              : 2700;
    this.splits = [];
    this.clock = 0;
    this.cursor = 0;
    this.rate = 1;
    this.freeze = false;
  }
  loadBest(wet) {
    const key = this.recordKey(wet);
    const best = saved(key, 0);
    this.best = Number.isFinite(best) && best > 0 ? best : 0;
    if (this.stage) this.reference = saved(key + '.marks', []);
    if (!this.pointToPoint) return;
    const adjusted = saved(key + '.adjusted', 0);
    this.adjustedBest = Number.isFinite(adjusted) && adjusted > 0 ? adjusted : 0;
    this.adjustedRecord = false;
    // Storage can fill between saving the time, splits and the larger ghost.
    if (this.ghost.ref?.time !== this.best) this.ghost.ref = null;
    if (
      !Array.isArray(this.reference) ||
      this.reference.length !== this.stage.gates.length ||
      !this.reference.every(Number.isFinite) ||
      this.reference.at(-1) !== this.best
    )
      this.reference = [];
  }
  get adjusted() {
    return this.pointToPoint ? targetTime(this.elapsed, this.car.hits, this.targets) : this.elapsed;
  }
  updateTargets() {
    const target = this.stage.targets[this.targets.length];
    if (target && this.car.index >= target.index)
      this.targets.push(Math.abs(this.car.offset - target.offset) < 1.65);
  }
  finishTargets(record) {
    if (this.valid && (!this.adjustedBest || this.adjusted < this.adjustedBest)) {
      this.adjustedRecord = true;
      this.adjustedBest = this.adjusted;
      save(this.recordKey(this.car.wet) + '.adjusted', this.adjustedBest);
    }
    this.ghost.finish(this.elapsed, record);
  }
  loadRail(wet) {
    this.rail = schedule(wet);
    this.perfectBest = saved(this.recordKey(wet) + '.perfect', 0);
  }
  loadFlying(wet) {
    this.splitKey = this.recordKey(wet) + '.flying350';
    this.flying = new FlyingSplit(saved(this.splitKey, 0));
  }
  changeWeather(wet) {
    if (this.summit || this.car.wet === wet) return;
    this.car.wet = wet;
    this.others.forEach((o) => (o.wet = wet));
    if (this.total) this.valid = false;
    if (this.rail && !this.total) this.loadRail(wet);
    if (this.flying) this.loadFlying(wet);
    if (this.stars) this.loadSectors(wet);
    this.ghost.reload(wet);
    this.loadBest(wet);
    this.paceGap = null;
    if (this.race) this.cleanBest = saved(raceRecordKey(this.recordKey(wet)), 0);
    if (this.driftRun) this.loadDriftTarget();
  }
  loadDriftTarget() {
    this.targetLine = driftTarget(this.ghost.ref, this.best);
    if (!this.targetLine) this.ghost.ref = null;
    this.scoreLine = [0];
    this.driftRun.gap = null;
  }
  loadSectors(wet) {
    const times = saved(this.recordKey(wet) + '.sectors', []);
    this.previousSectors =
      Array.isArray(times) && times.length === 3 && times.every((t) => Number.isFinite(t) && t > 0)
        ? times
        : [];
  }
  recordKey(wet) {
    return this.scope + (wet ? 'wet' : 'dry');
  }
  make(index, lane, wet) {
    const c = new this.vehicle.physics(this.road);
    c.place(index, lane);
    return Object.assign(c, {
      lane,
      wet,
      signal: 0,
      signalStart: 0,
      signalArmed: false,
      lights: true,
      parking: true,
      high: false,
      doorL: 0,
      doorR: 0,
      cover: 0,
      wipers: 0,
    });
  }
  reset() {
    let index = Math.floor(this.car.index) - 1;
    if (this.pointToPoint) {
      index = Math.max(this.stage.start, index);
      this.paceGap = null;
      this.ghost.reset();
    }
    const spot = this.cruise ? this.traffic.recover(index) : { index, lane: 0 };
    this.car.laneGoal = spot.lane;
    this.car.laneHold = 0;
    this.car.place(spot.index, spot.lane);
    this.valid = false;
  }
  step(input) {
    if (this.done) return;
    const before = this.total;
    const previousTime = this.car.time;
    const result = this.advance(input);
    const c = this.car;
    // A standing start can pause the powertrain while blinkers keep running.
    if (previousTime === c.time) {
      if (c.signal) c.signalStart = (c.signalStart ?? c.time) - dt;
      c.stopLight = input.brake > 0.04 || c.hold;
    }
    if (c.signal) steerCancel(c);
    if (this.total !== before && (++this.clock % 4 === 0 || this.done)) this.capture();
    return result;
  }
  advance(input) {
    const c = this.car,
      n = this.road.n;
    if (this.count > 0) {
      this.count = Math.max(0, this.count - dt);
      return;
    }
    if (
      (this.stage || this.driftRun) &&
      !this.total &&
      input.gas === 0 &&
      c.g === 1 &&
      c.speed < 0.5
    )
      return;
    if (
      !this.total &&
      !this.race &&
      !c.launch &&
      input.gas === 0 &&
      c.g === 1 &&
      Math.abs(c.v) < 0.01 &&
      Math.abs(c.h) < 0.001
    )
      c.v = 0;
    if (this.wind) bridgeStep(this, c, dt);
    const prev = c.index,
      prior = c.driftScore;
    c.step(this.sprint ? this.sprint.input(c, input) : input);
    // Stop 80 m (32 samples) behind the start, leaving room for the chase camera.
    if (this.pointToPoint && c.index < this.stage.start - 32) {
      c.place(this.stage.start - 32, c.offset);
      this.valid = false;
      this.ghost.reset();
    }
    if (this.total || this.race || c.speed > 0.5) {
      this.total += dt;
      this.elapsed += dt;
    }
    if (this.driftRun) {
      const bank = progress(this.driftRun, c, prior);
      if (this.total && this.valid) {
        this.ghost.tick(c, this.elapsed);
        trackScore(this);
      }
      if (!bank) return;
      if (this.driftRun.marks.length < gates.length) return 'bank';
      this.done = true;
      const score = Math.floor(this.driftRun.score);
      if (this.valid && score > this.best) {
        this.newBest = true;
        this.best = score;
        save(this.recordKey(c.wet), score);
      }
      const tieWithoutTrace = score === this.best && score > 0 && !this.targetLine;
      this.ghost.finish(
        this.elapsed,
        this.valid && (this.newBest || tieWithoutTrace),
        this.scoreLine,
      );
      return 'finish';
    }
    this.traffic?.step(c, this.total);
    const cars = [c, ...this.others.filter((o) => !o.finished)];
    this.others.forEach((o, i) => {
      if (o.finished) return;
      const ahead = cars.find(
        (x) =>
          x !== o &&
          x.index > o.index &&
          x.index - o.index < 6 &&
          Math.abs(o.offset - x.offset) < 2.4,
      );
      const target = ahead ? (ahead.offset < 0 ? 2.4 : -2.4) : o.lane;
      const u = driver(o, target, 0.62 + i * 0.055);
      if (ahead && ahead.index - o.index < 2.3 && o.v > ahead.v) {
        u.brake = 0.9;
        u.gas = 0;
      }
      o.step(u);
      if (o.index >= this.laps * n) {
        o.finished = this.total;
        o.v = o.side = 0;
      }
    });
    if (this.race) resolvePack(cars, this);
    this.place = 1 + this.others.filter((o) => o.finished || o.index > c.index).length;
    if (this.total && !this.stage && !this.sprint && !this.cruise) this.ghost.tick(c, this.elapsed);
    if (this.stage) {
      if (this.pointToPoint) {
        this.updateTargets();
        if (this.total && this.valid) this.ghost.tick(c, this.elapsed);
      }
      // Each 10 samples cover 25 m. Preserve the first passage on backtracking.
      if (this.summit) {
        while (this.pace.length <= 120 && c.index >= this.stage.start + 10 * this.pace.length) {
          const slot = this.pace.length;
          this.pace.push(this.elapsed);
          if (this.previousPace) this.paceGap = this.elapsed - this.previousPace[slot];
        }
      }
      if (c.index < this.stage.gates[this.marks.length]) return;
      if (this.pointToPoint && this.valid && this.reference.length) {
        this.paceGap = this.elapsed - this.reference[this.marks.length];
      }
      if (this.rail) stamp(this.rail, this.elapsed, c.hits);
      this.marks.push(this.elapsed);
      if (this.marks.length < this.stage.gates.length) return 'checkpoint';
      if (c.index >= this.stage.end) {
        this.done = true;
        if (
          this.valid &&
          this.rail &&
          stamps(this.rail) === 3 &&
          (!this.perfectBest || this.elapsed < this.perfectBest)
        ) {
          this.perfectRecord = true;
          this.perfectBest = this.elapsed;
          save(this.recordKey(c.wet) + '.perfect', this.elapsed);
        }
        if (this.valid && this.stars) save(this.recordKey(c.wet) + '.sectors', sectorBests(this));
        this.splits.push({ tm: this.elapsed, valid: this.valid });
        const record = this.valid && (!this.best || this.elapsed < this.best);
        if (record) {
          this.improvement = this.best ? this.best - this.elapsed : 0;
          this.best = this.elapsed;
          save(this.recordKey(c.wet), this.best);
          save(this.recordKey(c.wet) + '.marks', this.marks);
          if (this.summit) save(this.recordKey(c.wet) + '.pace', this.pace);
        }
        if (this.pointToPoint) this.finishTargets(record);
        return 'finish';
      }
      return;
    }
    if (this.sprint) {
      if (this.sprint.step(c, dt)) {
        this.done = true;
        if (this.valid && (!this.best || this.sprint.max > this.best)) {
          this.best = this.sprint.max;
          save(this.recordKey(c.wet), this.best);
        }
        return 'finish';
      }
      return;
    }
    if (this.timeTrial && this.total) lapGap(this, prev, dt);
    if (this.flying) {
      const split = this.flying.update(this, prev, dt, (time) => save(this.splitKey, time));
      if (split) return split;
    }
    const line = (this.lap - 1 + (this.gate + 1) / 3) * n;
    if (prev < line && c.index >= line && c.v > 0 && Math.cos(c.a - this.road.at(c.index).a) > 0) {
      if (++this.gate < 3) return 'sector';
      const tm = this.elapsed;
      this.splits.push({ tm, valid: this.valid });
      const record = this.valid && (!this.best || tm < this.best);
      if (!this.cruise) this.ghost.finish(tm, record);
      if (record) {
        this.best = tm;
        save(this.recordKey(c.wet), tm);
      }
      if ((this.race || this.traffic) && this.lap >= this.laps) {
        this.done = true;
        if (this.race) {
          this.clean = !this.contacts && !c.hits && this.splits.every((s) => s.valid);
          const key = raceRecordKey(this.recordKey(c.wet));
          this.cleanBest = saved(key, 0);
          if (this.clean && (!this.cleanBest || this.total < this.cleanBest)) {
            this.cleanRecord = true;
            this.cleanBest = this.total;
            save(key, this.total);
          }
        }
        return 'finish';
      }
      this.paceGap = null;
      this.lap++;
      this.elapsed = 0;
      this.gate = 0;
      this.valid = true;
      return record ? 'best' : 'lap';
    }
  }
  capture() {
    const c = this.car;
    const info = this.driftRun
      ? { driftRun: { ...this.driftRun, marks: this.driftRun.marks.slice() } }
      : this.sprint
        ? { sprint: { ...this.sprint, marks: this.sprint.marks.slice() } }
        : this.stage
          ? {
              rail: this.rail ? { ...this.rail, arrivals: this.rail.arrivals.slice() } : undefined,
              marks: this.marks.slice(),
              targets: this.targets?.slice(),
              bridgePeak: this.bridgePeak,
              paceGap: this.paceGap,
            }
          : this.traffic
            ? {
                traffic: {
                  twoWay: this.traffic.twoWay,
                  delays: this.traffic.list.map((o) => (this.cruise ? o.pos : o.delay)),
                  following: this.traffic.following,
                  alert: this.traffic.alert,
                  passes: this.traffic.passes,
                  contacts: this.traffic.contacts,
                },
              }
            : null;
    const state = { ...c, road: undefined, wheels: c.wheels.map((w) => ({ ...w })) };
    const frame = {
      state,
      info,
      others: this.others.map((o) => ({
        x: o.x,
        y: o.y,
        z: o.z,
        h: o.h,
        a: o.a,
        brake: o.brake,
        steer: o.steer,
        spin: o.spin,
        finished: o.finished,
        index: o.index,
        offset: o.offset,
      })),
      total: this.total,
      elapsed: this.elapsed,
      lap: this.lap,
      gate: this.gate,
      place: this.place,
      valid: this.valid,
    };
    if (this.frames.length < this.capacity) this.frames.push(frame);
    else {
      this.frames[this.head] = frame;
      this.head = (this.head + 1) % this.capacity;
    }
  }
  frameAt(i) {
    return this.frames[(this.head + i) % this.frames.length];
  }
  toggleReplay() {
    if (this.cursor >= (this.frames.length - 1) / 30) {
      this.cursor = 0;
      this.freeze = false;
    } else this.freeze = !this.freeze;
  }
  replay(d) {
    if (!this.freeze) this.cursor += d * this.rate;
    this.cursor = clamp(this.cursor, 0, (this.frames.length - 1) / 30);
    if (this.cursor >= (this.frames.length - 1) / 30) this.freeze = true;
    const pos = this.cursor * 30,
      lo = Math.floor(pos + 1e-9),
      f = pos - lo;
    const frame = this.frameAt(lo);
    if (!this.view) this.view = this.make(0, 0, false);
    Object.assign(this.view, frame.state, { road: this.road });
    let { others, total, elapsed } = frame;
    if (f > 1e-9 && lo + 1 < this.frames.length) {
      const next = this.frameAt(lo + 1);
      if (interpolatePose(this.view, frame.state, next.state, f)) {
        this.view.wheels = frame.state.wheels.map((w, i) => ({
          ...w,
          spin: replaySpin(w, next.state.wheels[i], f, next.total - total),
        }));
        this.view.spin = this.view.wheels[0].spin;
        others = others.map((o, i) => {
          const rival = { ...o };
          if (next.others[i]) interpolatePose(rival, o, next.others[i], f);
          return rival;
        });
        total += f * (next.total - total);
        if (next.elapsed >= elapsed) elapsed += f * (next.elapsed - elapsed);
      }
    }
    return {
      car: this.view,
      others,
      session: {
        ...this,
        ...frame.info,
        total,
        elapsed,
        adjusted: this.pointToPoint
          ? targetTime(elapsed, this.view.hits, frame.info.targets)
          : elapsed,
        lap: frame.lap,
        gate: frame.gate,
        place: frame.place,
        valid: frame.valid,
      },
    };
  }
}
