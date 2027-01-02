// Only opt-in resume mode retains the latch across a brief brake tap.
// Use monotonic real time, even at low rendering rates.
export class CruisePedal {
  constructor() {
    this.clear();
  }
  clear() {
    this.on = false;
    this.braking = false;
    this.since = 0;
  }
  get driving() {
    return this.on && !this.braking;
  }
  sample(gas, brake, c, resume, now) {
    if (c.hold || c.g < 1 || !c.ready) {
      this.clear();
      return;
    }
    if (brake > 0.07) {
      if (!this.braking) this.since = now;
      this.braking = true;
      if (!resume || c.speed < 15 || now - this.since >= 650) this.on = false;
    } else {
      if (this.braking && (now - this.since >= 650 || c.speed < 15)) this.on = false;
      this.braking = false;
      if (gas > 0.2) this.on = true;
    }
  }
}

// A down/up pair between frames gets at most 25 ms of pedal travel.
// Held controls win immediately. Never carry a previous tap across a pause.
export class PedalTap {
  constructor() {
    this.clear();
  }
  clear() {
    this.ticks = 0;
    this.kind = '';
    this.level = 0;
  }
  press(key, level = 1) {
    if (key === 'KeyS' || key === 'ArrowDown') this.kind = 'brake';
    else if (key === 'KeyW' || key === 'ArrowUp') this.kind = 'gas';
    else return;
    this.level = level;
    this.ticks = 3;
  }
  apply(input, gas, brake) {
    input.gas = gas;
    input.brake = brake;
    if (!this.ticks) return;
    if (brake > 0 || (gas > 0 && this.kind === 'gas')) {
      this.clear();
      return;
    }
    if (this.kind === 'brake') input.gas = 0;
    input[this.kind] = this.level;
    this.ticks--;
  }
}
