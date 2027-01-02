// Normal driving. The measured straight has its own assisted start.
// Touch, gamepad and keyboard use one arming delay. A lift on the accelerator
// cancels a pedal launch. Let the physics step consume an actual brake release.
export class LaunchControl {
  reset() {
    this.duration = 0;
    this.pedals = false;
  }
  constructor() {
    this.reset();
  }
  cancel(c) {
    c.launch = false;
    this.reset();
  }
  tick(c, d, { brake, gas, key, dual, blocked }) {
    if (blocked) {
      this.reset();
      return;
    }
    const eligible =
      !c.supra &&
      !c.mx5 &&
      !c.gr86 &&
      !c.emira &&
      !c.m2 &&
      c.ready &&
      c.g === 1 &&
      c.speed < 0.5 &&
      !c.hold &&
      c.modeIndex === 3 &&
      c.energy === 'Performance' &&
      (c.iceOnly || c.soc > 0.18);
    if (c.launch && (!eligible || (this.pedals && !gas))) {
      this.cancel(c);
      return '已取消起跑控制';
    }
    if (!dual && !key) {
      this.duration = 0;
      return;
    }
    if (c.launch || this.duration >= 0.6) return;
    this.duration += d;
    if (this.duration < 0.6) return;
    if (c.supra || c.mx5 || c.gr86 || c.m2 || c.emira) return '6MT · 直接踩油門起步';
    if (!eligible || !brake) {
      if (!c.iceOnly && c.soc <= 0.18) return '起跑控制需要超過 18% 電量';
      if (c.modeIndex === 3 && c.energy !== 'Performance') return '切換到 Performance 再試';
      return '選 ' + c.modes[3] + '，排入一檔並踩煞車停穩';
    }
    this.pedals = dual;
    c.launch = true;
    return dual ? 'LAUNCH · 保持油門，放開煞車' : 'LAUNCH · 踩 W 加油，放開 S 起跑';
  }
}
