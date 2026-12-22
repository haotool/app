type Scene = 'menu' | 'calm' | 'battle' | 'boss';
type Cue =
  | 'tap'
  | 'bolt'
  | 'ice'
  | 'bomb'
  | 'build'
  | 'strike'
  | 'kill'
  | 'leak'
  | 'start'
  | 'won'
  | 'lost'
  | 'perk';
type Instrument = 'pluck' | 'wind' | 'pad' | 'bass';

const sceneSettings: Record<Scene, { bpm: number; energy: number }> = {
  menu: { bpm: 82, energy: 0.72 },
  calm: { bpm: 92, energy: 0.8 },
  battle: { bpm: 108, energy: 0.9 },
  boss: { bpm: 98, energy: 0.92 },
};
const phrases: (number | null)[][] = [
  [0, null, 1, null, 2, 1, null, 0, 0, null, 2, 3, 4, 3, 1, null],
  [0, null, 1, 2, null, 4, 3, null, 2, null, 0, 1, 2, null, 0, null],
  [2, null, 3, null, 4, 3, null, 2, 1, null, 2, 4, 3, 2, 0, null],
];
const scale = [0, 2, 4, 7, 9, 12, 14];
const chords = [
  [0, 4, 7],
  [2, 5, 9],
  [4, 7, 11],
  [5, 9, 12],
  [7, 11, 14],
  [9, 12, 16],
];
const progressions: Record<Scene, number[]> = {
  menu: [0, 3, 5, 4],
  calm: [0, 4, 3, 5],
  battle: [5, 3, 0, 4],
  boss: [5, 4, 3, 4],
};
const cooldown: Record<Cue, number> = {
  tap: 0.045,
  bolt: 0.07,
  ice: 0.09,
  bomb: 0.2,
  build: 0.12,
  strike: 0.12,
  kill: 0.07,
  leak: 0.3,
  start: 0.35,
  won: 0.5,
  lost: 0.5,
  perk: 0.25,
};

/** Original, offline-only soundtrack and combat sounds for the sky-island flight. */
export class Soundtrack {
  private ctx?: AudioContext;
  private master?: GainNode;
  private noiseBuffer?: AudioBuffer;
  private enabled = true;
  private hidden = false;
  private scene: Scene = 'menu';
  private biome = 0;
  private step = 0;
  private loop = 0;
  private nextAt = 0;
  private timer?: number;
  private readonly lastCue = new Map<Cue, number>();

  unlock(): void {
    if (typeof window === 'undefined') return;
    const fresh = !this.ctx;
    const ctx = this.ensureContext();
    if (!ctx || this.hidden) return;
    if (fresh) this.rampMaster(this.enabled ? 0.78 : 0, 0.12);
    this.resumeContext();
    this.startScheduler();
  }

  setEnabled(on: boolean): void {
    if (this.enabled === on) return;
    this.enabled = on;
    this.rampMaster(on ? 0.78 : 0, 0.08);
    if (on) {
      if (this.ctx && !this.hidden) this.resumeContext();
      this.startScheduler();
    } else {
      this.stopScheduler();
    }
  }

  setScene(scene: Scene, biome: number): void {
    const nextBiome = Number.isFinite(biome) ? Math.trunc(biome) : 0;
    if (this.scene === scene && this.biome === nextBiome) return;
    this.scene = scene;
    this.biome = nextBiome;
    this.step = 0;
    this.loop = 0;
    this.nextAt = this.ctx ? this.ctx.currentTime + 0.1 : 0;
    this.startScheduler();
  }

  play(cue: Cue): void {
    const ctx = this.ctx;
    if (!ctx || !this.enabled || this.hidden) return;
    const now = ctx.currentTime;
    const previous = this.lastCue.get(cue) ?? -Infinity;
    if (now - previous < cooldown[cue]) return;
    this.lastCue.set(cue, now);
    const at = now + 0.008;
    const tone = (
      from: number,
      to: number,
      duration: number,
      gain: number,
      wave: OscillatorType = 'triangle',
      delay = 0,
    ) => this.sound(from, to, at + delay, duration, gain, wave);
    const noise = (
      duration: number,
      gain: number,
      cutoff: number,
      delay = 0,
      type: BiquadFilterType = 'lowpass',
    ) => this.hiss(at + delay, duration, gain, cutoff, type);

    switch (cue) {
      case 'tap':
        tone(560, 410, 0.065, 0.075, 'sine');
        break;
      case 'bolt':
        tone(920, 175, 0.14, 0.1);
        tone(1380, 540, 0.08, 0.035, 'sine', 0.015);
        break;
      case 'ice':
        tone(1180, 650, 0.19, 0.065, 'sine');
        tone(1580, 980, 0.13, 0.035, 'triangle', 0.025);
        noise(0.12, 0.018, 2600, 0, 'highpass');
        break;
      case 'bomb':
        tone(118, 38, 0.34, 0.19, 'sine');
        noise(0.19, 0.075, 620);
        break;
      case 'build':
        [440, 554, 740].forEach((f, i) => tone(f, f * 1.08, 0.12, 0.065, 'triangle', i * 0.065));
        break;
      case 'strike':
        tone(180, 55, 0.2, 0.13, 'sine');
        noise(0.12, 0.075, 1500, 0, 'highpass');
        break;
      case 'kill':
        tone(740, 990, 0.1, 0.07, 'sine');
        tone(990, 1320, 0.1, 0.055, 'sine', 0.045);
        break;
      case 'leak':
        tone(260, 112, 0.23, 0.105, 'sine');
        tone(165, 72, 0.18, 0.055, 'triangle', 0.065);
        break;
      case 'start':
        [392, 494, 587, 784].forEach((f, i) =>
          tone(f, f * 1.03, 0.16, 0.065, 'triangle', i * 0.095),
        );
        break;
      case 'won':
        [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.015, 0.24, 0.07, 'sine', i * 0.11));
        break;
      case 'lost':
        [440, 392, 330, 262].forEach((f, i) => tone(f, f * 0.94, 0.2, 0.065, 'triangle', i * 0.11));
        break;
      case 'perk':
        [740, 988, 1480].forEach((f, i) => tone(f, f * 1.04, 0.13, 0.06, 'sine', i * 0.075));
        break;
    }
  }

  suspend(on: boolean): void {
    if (this.hidden === on) return;
    this.hidden = on;
    if (on) {
      this.stopScheduler();
      if (this.ctx) void this.ctx.suspend().catch(() => undefined);
    } else if (this.ctx && this.enabled) {
      this.resumeContext();
      this.startScheduler();
    }
  }

  private ensureContext(): AudioContext | undefined {
    if (this.ctx) return this.ctx;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
    return ctx;
  }

  private resumeContext(): void {
    if (!this.ctx || this.hidden) return;
    void this.ctx
      .resume()
      .catch(() => undefined)
      .then(() => {
        if (!this.hidden && this.enabled) this.startScheduler();
      });
  }

  private rampMaster(value: number, seconds: number): void {
    if (!this.ctx || !this.master) return;
    const gain = this.master.gain;
    const now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(value, now + seconds);
  }

  private startScheduler(): void {
    if (!this.ctx || !this.enabled || this.hidden || this.timer !== undefined) return;
    this.nextAt = Math.max(this.nextAt, this.ctx.currentTime + 0.08);
    this.timer = window.setInterval(() => this.tick(), 45);
  }

  private stopScheduler(): void {
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
  }

  private tick(): void {
    const ctx = this.ctx;
    if (ctx?.state !== 'running' || !this.enabled || this.hidden) return;
    const settings = sceneSettings[this.scene];
    while (this.nextAt < ctx.currentTime + 0.13) {
      this.scheduleStep(this.nextAt, 30 / settings.bpm, settings.energy);
      this.nextAt += 30 / settings.bpm;
      this.step++;
      if (this.step === 16) {
        this.step = 0;
        this.loop++;
      }
    }
  }

  private scheduleStep(at: number, eighth: number, energy: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const progression = progressions[this.scene];
    const bar = (Math.floor(this.step / 8) + this.loop * 2) % progression.length;
    const degree = progression[bar];
    const chord = chords[degree].map((n) => this.rootMidi() + n);
    const phrase = phrases[(this.loop + Math.abs(this.biome)) % phrases.length];
    const melody = phrase[this.step];
    if (this.step % 2 === 0 || (this.step === 7 && this.loop % 2 === 0)) {
      const pick = [0, 2, 1, 2][(this.step + Math.abs(this.biome)) % 4];
      this.note(chord[pick] + 12, at, eighth * 0.84, 0.095 * energy, 'pluck');
    }
    if (melody !== null)
      this.note(
        this.rootMidi() + 12 + scale[melody],
        at,
        eighth * (melody > 2 ? 1.7 : 1.15),
        0.09 * energy,
        'wind',
      );
    if (this.step === 0 || this.step === 8) {
      const beat = eighth * 2;
      chord.forEach((n) => this.note(n + 12, at, beat * 1.8, 0.018 * energy, 'pad'));
      this.note(chord[0] - 12, at, beat * 0.92, 0.09 * energy, 'bass');
      if (this.scene === 'battle' || this.scene === 'boss')
        this.sound(92, 48, at, 0.11, 0.025 * energy, 'sine');
    }
    if ((this.scene === 'battle' || this.scene === 'boss') && this.step % 4 === 2) {
      this.hiss(at, 0.035, 0.009 * energy, 4300, 'highpass');
    }
  }

  private rootMidi(): number {
    const roots = [60, 62, 65, 67, 69];
    return roots[Math.abs(this.biome) % roots.length];
  }

  private note(midi: number, at: number, duration: number, volume: number, kind: Instrument): void {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const attack = kind === 'pad' ? 0.16 : kind === 'wind' ? 0.035 : 0.008;
    const wave: OscillatorType = kind === 'bass' ? 'sine' : 'triangle';
    this.sound(hz, hz, at, duration, volume, wave, attack, kind === 'pluck' || kind === 'wind');
  }

  private sound(
    from: number,
    to: number,
    at: number,
    duration: number,
    volume: number,
    wave: OscillatorType,
    attack = 0.006,
    harmonic = false,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(1, from), at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + duration);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(
      Math.max(0.0002, volume),
      at + Math.min(attack, duration * 0.25),
    );
    if (duration > attack * 3)
      env.gain.setValueAtTime(Math.max(0.0002, volume * 0.62), at + duration * 0.56);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(env).connect(this.master);
    osc.start(at);
    osc.stop(at + duration + 0.015);
    if (harmonic) {
      const overtone = ctx.createOscillator();
      const blend = ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(Math.max(1, from * 2), at);
      overtone.frequency.exponentialRampToValueAtTime(Math.max(1, to * 2), at + duration);
      blend.gain.value = 0.16;
      overtone.connect(blend).connect(env);
      overtone.start(at);
      overtone.stop(at + duration + 0.015);
    }
  }

  private hiss(
    at: number,
    duration: number,
    volume: number,
    cutoff: number,
    filterType: BiquadFilterType,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    if (!this.noiseBuffer) {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.3), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buffer;
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = filterType;
    filter.frequency.value = cutoff;
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(volume, at + Math.min(0.008, duration * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter).connect(env).connect(this.master);
    source.start(at);
    source.stop(at + duration + 0.01);
  }
}
