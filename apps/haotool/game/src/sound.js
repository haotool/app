/* global window */
import { flashPhase } from './lighting.js';
// Original procedural engine, surface noise, cabin damping and tunnel reflection.
// Mustang: a four-stroke V8 gives four combustion pulses per revolution.
// Uneven bank harmonics under a stronger fourth order. No turbo whine.
const coyoteOrders = [0, 1, 1.5, 2, 0, 3, 4, 0, 0, 6, 0, 0, 8, 0, 0, 0, 0, 0, 12];
const coyoteMix = [0, 1.2, 0.86, 1.34, 0, 0.83, 1.25, 0, 0, 0.68, 0, 0, 0.9, 0, 0, 0, 0, 0, 0.84];
// Four-cylinder four-stroke. Two evenly spaced pulses per revolution.
// Share oscillator orders but voice the inline four and flat four separately.
const ndOrders = [0, 1, 2, 3, 0, 4, 6, 0, 0, 8, 0, 0, 10, 0, 0, 0, 0, 0, 12];
const boxerMix = [0, 0.23, 2.18, 0.53, 0, 1.28, 0.52, 0, 0, 0.64, 0, 0, 0.24, 0, 0, 0, 0, 0, 0.15];
const ndMix = [0, 0.45, 1.62, 0.28, 0, 1.95, 0.28, 0, 0, 0.85, 0, 0, 0.35, 0, 0, 0, 0, 0, 0.33];
// S58 straight six. Three firings per crank revolution. A quieter
// half-bank pulse and load-dependent compressor use existing voices.
const s58Orders = [0, 1, 1.5, 2, 0, 2.5, 3, 0, 0, 4.5, 0, 0, 6, 0, 0, 0, 0, 0, 9];
const s58Mix = [0, 0.42, 0.82, 0.38, 0, 0.65, 1.64, 0, 0, 0.48, 0, 0, 1.1, 0, 0, 0, 0, 0, 1.27];
// Mid-mounted supercharged V6. Distinct half-bank, exhaust and
// crank-linked blower layers, all generated using the same oscillator pool.
const lotusOrders = [16, 1, 1.5, 2, 0, 2.5, 3, 0, 0, 4.5, 0, 0, 6, 0, 0, 0, 0, 0, 9];
const lotusMix = [0, 0.32, 1.15, 0.61, 0, 0.49, 1.42, 0, 0, 1.7, 0, 0, 1.56, 0, 0, 0, 0, 0, 1.12];
export class Sound {
  enabled = true;
  start() {
    if (!this.enabled) return;
    if (this.a) {
      if (this.a.state === 'suspended') this.a.resume().catch(() => {});
      return;
    }
    try {
      const a = (this.a = new (window.AudioContext || window.webkitAudioContext)());
      const out = (this.master = a.createGain());
      out.gain.value = 0;
      const compressor = a.createDynamicsCompressor();
      compressor.threshold.value = -15;
      compressor.ratio.value = 5;
      out.connect(compressor);
      compressor.connect(a.destination);
      const echo = a.createDelay(),
        wet = (this.echo = a.createGain());
      echo.delayTime.value = 0.13;
      wet.gain.value = 0;
      out.connect(echo);
      echo.connect(wet);
      wet.connect(compressor);
      this.voices = [];
      for (const [i, volume, type] of [
        [1, 0.11, 'sine'],
        [2, 0.12, 'triangle'],
        [3, 0.1, 'sine'],
        [5, 0.04, 'sine'],
        [6, 0.19, 'triangle'],
        [9, 0.035, 'sine'],
        [12, 0.044, 'sine'],
        [18, 0.023, 'sine'],
        [0, 0.05, 'sine'],
        [-1, 0.17, 'sawtooth'],
        [-2, 0.11, 'sawtooth'],
      ]) {
        const o = a.createOscillator(),
          g = a.createGain();
        o.type = type;
        g.gain.value = 0;
        o.connect(g);
        g.connect(out);
        o.start();
        this.voices.push({ o, g, i, volume });
      }
      this.clickBuffer = a.createBuffer(1, Math.round(a.sampleRate * 0.032), a.sampleRate);
      const pulse = this.clickBuffer.getChannelData(0);
      for (let i = 0; i < pulse.length; i++) {
        const t = i / a.sampleRate;
        pulse[i] = Math.exp(-180 * t) * (Math.sin(6700 * t) + 0.4 * Math.sin(14400 * t));
      }
      const n = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const bits = n.getChannelData(0);
      for (let i = 0; i < bits.length; i++) bits[i] = Math.random() * 2 - 1;
      const source = a.createBufferSource();
      source.buffer = n;
      source.loop = true;
      source.start();
      this.filters = [220, 1400, 82].map((f) => {
        const b = a.createBiquadFilter(),
          g = a.createGain();
        b.type = 'bandpass';
        b.frequency.value = f;
        g.gain.value = 0;
        source.connect(b);
        b.connect(g);
        g.connect(out);
        return { b, g };
      });
    } catch {
      this.a = null;
      this.enabled = false;
    }
  }
  update(s, play, horn, inside) {
    if (!this.a || !this.master || !this.filters) return;
    if (this.silent && !play) return;
    this.silent = !play;
    const set = (p, v, t = 0.034) => p.setTargetAtTime(v, this.a.currentTime, t);
    set(this.master.gain, play && this.enabled ? (inside ? 0.32 : 0.52) : 0);
    if (!play || !this.enabled) return;
    // Short, non-musical relay clicks. Edge-triggered by the lamp clock.
    const tick = s.signal ? (flashPhase(s) < 0.5 ? 1 : 2) : 0;
    if (tick && tick !== this.tick && this.a.createBufferSource && this.clickBuffer) {
      const click = this.a.createBufferSource(),
        level = this.a.createGain();
      click.buffer = this.clickBuffer;
      click.playbackRate.value = tick === 1 ? 1 : 0.72;
      level.gain.value = inside ? 0.23 : 0.12;
      click.connect(level);
      level.connect(this.master);
      click.start();
    }
    this.tick = tick;
    const speed = s.speed / 300,
      power = s.ready && !s.ev ? 0.42 + s.throttle * 0.52 + s.rpm * 0.000026 : 0;
    for (const { o, g, i, volume } of this.voices) {
      if (s.emira && i >= 0) {
        const revs = s.rpm / s.redlineRpm;
        const tone =
          i === 0
            ? s.throttle * revs * (inside ? 0.51 : 0.36)
            : lotusMix[i] * (i > 6 ? 0.38 + revs * (0.45 + 0.62 * s.throttle) : 1 - 0.1 * revs);
        set(o.frequency, Math.max(22, (s.rpm * lotusOrders[i]) / 60), 0.012);
        set(g.gain, volume * tone * power * (s.shifting > 0 ? 0.19 : 1), 0.022);
        continue;
      }
      if (s.m2 && i >= 0) {
        const revs = s.rpm / s.redlineRpm,
          spool = Math.min(1, revs * 2) * s.throttle;
        const tone = i > 6 ? 0.28 + revs * (0.56 + 0.64 * spool) : 1 - 0.12 * revs;
        const hz = i === 0 ? 640 + spool * 1150 + revs * 480 : (s.rpm * s58Orders[i]) / 60;
        set(o.frequency, Math.max(22, hz), i === 0 ? 0.13 : 0.012);
        set(
          g.gain,
          volume *
            (i === 0 ? 0.22 * spool : s58Mix[i] * tone) *
            power *
            (s.shifting > 0 ? 0.23 : 1),
          i === 0 ? 0.087 : 0.02,
        );
        continue;
      }
      if ((s.mx5 || s.gr86) && i >= 0) {
        const rpm = s.rpm / (s.gr86 ? s.redlineRpm : 7500);
        const tone = i > 3 ? 0.13 + rpm * (0.45 + 0.8 * s.throttle) : 1 - 0.15 * rpm;
        set(o.frequency, Math.max(22, (s.rpm * ndOrders[i]) / 60), 0.012);
        set(
          g.gain,
          volume * (s.gr86 ? boxerMix : ndMix)[i] * tone * power * (s.shifting > 0 ? 0.27 : 1),
          0.02,
        );
        continue;
      }
      if (s.horse && i >= 0) {
        const hz = (s.rpm * coyoteOrders[i]) / 60;
        const revs = s.rpm / 7500;
        const presence = i > 6 ? 0.35 + revs * 0.85 : 1 - 0.15 * revs;
        set(o.frequency, Math.max(22, hz), 0.012);
        set(g.gain, volume * coyoteMix[i] * presence * power * (s.shifting > 0 ? 0.36 : 1), 0.02);
        continue;
      }
      const freq =
        i > 0
          ? Math.max(
              22,
              (s.rpm * i) / (s.supra || s.gtb || s.nismo ? 120 : s.zr1 ? 90 : s.turbo ? 120 : 60),
            )
          : i === 0
            ? 320 + s.speed * 7
            : i === -1
              ? 405
              : 512;
      set(o.frequency, freq, 0.016);
      set(
        g.gain,
        volume *
          (i > 0
            ? power *
              (s.supra
                ? i === 6
                  ? 1.92
                  : i === 3
                    ? 1.3
                    : i > 7
                      ? 0.41
                      : 0.77
                : s.nismo
                  ? i === 3
                    ? 1.8
                    : i > 5
                      ? 0.55
                      : 1.15
                  : s.gtb
                    ? i === 3 || i === 9
                      ? 1.6
                      : i === 1
                        ? 0.58
                        : 1
                    : 1) *
              (s.shifting > 0 ? 0.63 : 1)
            : i === 0
              ? Math.min(0.98, speed * 1.5) *
                (s.ev
                  ? 1
                  : s.supra
                    ? s.throttle * 0.22
                    : s.nismo
                      ? s.throttle * 0.3
                      : s.zr1
                        ? s.throttle * 0.52
                        : 0.09)
              : horn
                ? 1
                : 0),
      );
    }
    // Wind over the dropped roof grows with road speed in the cockpit.
    const wind = s.mx5 && inside ? Math.min(1, speed * speed * 1.65) : 0;
    set(this.filters[0].b.frequency, 220 + wind * 290);
    set(this.filters[0].g.gain, speed * (s.wet ? 1.1 : 0.78) + s.rumble * 0.35 + wind * 0.48);
    set(this.filters[1].b.frequency, 980 + s.speed * 1.5 + 145 * s.drift * Math.sin(s.time * 26));
    set(
      this.filters[1].g.gain,
      Math.min(0.34, Math.max(0, Math.abs(s.ay) - 6) * 0.06) +
        0.09 * Number(s.absActive) +
        0.41 * s.drift,
    );
    set(this.filters[2].g.gain, s.impact * 4, 0.008);
    const ix = ((s.index % s.road.n) + s.road.n) % s.road.n;
    set(
      this.echo.gain,
      (!s.road.course || s.road.course === 'ridge') && ix > 495 && ix < 625 ? 0.42 : 0,
      0.2,
    );
  }
}
