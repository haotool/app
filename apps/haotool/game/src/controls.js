/* global addEventListener, clearTimeout, isSecureContext, performance, removeEventListener, setTimeout, window */
import { clamp } from './road.js';
export const inputNames = { stick: '搖桿', tilt: '陀螺儀', arrows: '方向鍵' };
// Gravity along the screen's right edge, continuous near an upright phone.
export function tiltDegrees(beta, gamma, screenAngle) {
  const d = Math.PI / 180,
    angle = screenAngle * d;
  const x = Math.cos(beta * d) * Math.sin(gamma * d),
    y = Math.sin(beta * d);
  return Math.asin(clamp(x * Math.cos(angle) + y * Math.sin(angle), -1, 1)) / d;
}
export function response(axis, sensitivity = 1, dz = 0.065) {
  const v = clamp((Math.abs(axis) - dz) / (1 - dz));
  // Fine control at centre without sacrificing lock on tight passes.
  const u = 0.64 * v + 0.36 * v * v;
  return (
    Math.sign(axis) *
    clamp(sensitivity < 1 ? u * (sensitivity + (1 - sensitivity) * u) : u * sensitivity)
  );
}
// Travel is independent of response shape. Preserve the original dead area
// for a neutral grip even when the driver chooses short travel.
export const travelOptions = { stick: [0.56, 0.76, 1], tilt: [18, 26, 36] };
export const travelIndex = (i) => ([0, 1, 2].includes(i) ? i : 1);
const orientation = () => Number(window.screen.orientation?.angle ?? window.orientation ?? 0);
export class Motion {
  travel = 1;
  constructor(change, note) {
    this.change = change;
    this.note = note;
    this.token = 0;
    this.turn = 0;
    this.enabled = false;
  }
  stop() {
    ++this.token;
    clearTimeout(this.timeout);
    if (this.read) removeEventListener('deviceorientation', this.read);
    if (this.visibility) removeEventListener('visibilitychange', this.visibility);
    if (this.rotate) {
      this.screenAxis?.removeEventListener?.('change', this.rotate);
      removeEventListener('orientationchange', this.rotate);
    }
    this.enabled = false;
    this.pending = false;
    this.turn = 0;
    this.sample = null;
  }
  calibrate() {
    this.zero = this.sample ?? 0;
    this.turn = 0;
  }
  async start() {
    this.stop();
    const token = this.token,
      api = window.DeviceOrientationEvent;
    const fail = (message) => {
      if (token !== this.token) return;
      this.stop();
      this.change('stick');
      this.note(message + '，已切回搖桿', 3200);
    };
    if (!isSecureContext || !api) return fail('請使用支援感測器的 HTTPS 瀏覽器');
    this.pending = true;
    this.onLost = () => fail('轉向訊號中斷');
    try {
      if (
        typeof api.requestPermission === 'function' &&
        (await api.requestPermission()) !== 'granted'
      )
        return fail('感測器權限未開啟');
    } catch {
      return fail('未取得感測器權限');
    }
    if (token !== this.token) return;
    this.note('請用平常的姿勢握穩手機');
    this.read = (e) => {
      if (
        window.document?.hidden ||
        !Number.isFinite(e.beta) ||
        !Number.isFinite(e.gamma) ||
        token !== this.token
      )
        return;
      const rot = orientation(),
        resume = this.enabled && (this.sample == null || performance.now() - this.last >= 700);
      this.sample = tiltDegrees(e.beta, e.gamma, rot);
      if (this.rot !== rot || !this.enabled || resume) {
        this.rot = rot;
        this.calibrate();
        clearTimeout(this.timeout);
        if (resume) this.note('已依目前握姿重新校正');
        if (!this.enabled) {
          this.enabled = true;
          this.pending = false;
          this.change('tilt');
          this.note('已校正中心 · 左右傾斜轉向');
        }
      }
      this.last = performance.now();
    };
    // Safari may suspend the sensor while the PWA is backgrounded.
    // Discard the old lock angle and wait for a real sample before steering.
    this.visibility = () => {
      if (token !== this.token) return;
      clearTimeout(this.timeout);
      this.sample = null;
      this.turn = 0;
      if (!window.document?.hidden) this.timeout = setTimeout(this.onLost, 3500);
    };
    // A landscape 180° flip doesn't change the portrait media query.
    // Clear stale lock *before* waiting for the first new sensor sample.
    this.rotate = () => {
      if (this.enabled && orientation() !== this.rot) this.visibility();
    };
    this.screenAxis = window.screen.orientation;
    this.screenAxis?.addEventListener?.('change', this.rotate);
    addEventListener('orientationchange', this.rotate);
    addEventListener('visibilitychange', this.visibility);
    addEventListener('deviceorientation', this.read);
    this.timeout = setTimeout(() => fail('沒有收到角度資料'), 3500);
  }
  target(sensitivity) {
    if (!this.enabled || this.sample == null) return 0;
    const age = performance.now() - this.last;
    // Stationary devices may suppress events. Keep neutral sensors connected.
    if (age > 1800 && Math.abs(this.sample - this.zero) > 2) {
      this.onLost();
      return 0;
    }
    const span = travelOptions.tilt[this.travel];
    return age > (Math.abs(this.sample - this.zero) > 12 ? 320 : 650)
      ? 0
      : response((this.sample - this.zero) / span, sensitivity, 0.072 * (26 / span));
  }
  value(dt, sensitivity) {
    const target = this.target(sensitivity);
    if (!this.enabled || this.sample == null) return (this.turn = 0);
    // Preserve fine adjustments but reduce lag through centre when
    // unwinding lock or catching the rear with opposite lock.
    const recovering = target * this.turn <= 0 || Math.abs(target) < Math.abs(this.turn);
    // Accelerate deliberate movements, damp sensor noise around a held angle.
    // Snap the last fraction to zero to let the physics self-center immediately.
    if (target === 0 && Math.abs(this.turn) < 0.035) return (this.turn = 0);
    const rate = 13 + (recovering ? 27 : 21) * clamp((Math.abs(target - this.turn) - 0.025) / 0.26);
    return (this.turn += (target - this.turn) * (1 - Math.exp(-dt * rate)));
  }
}
// The thumb chooses the origin. Only its own pointer moves/releases the stick.
export class Stick {
  travel = 1;
  constructor(zone) {
    this.zone = zone;
    this.ring = zone.firstElementChild;
    this.dot = this.ring.firstElementChild;
    this.reset();
  }
  begin(e) {
    if (this.id != null) return;
    const rect = this.zone.getBoundingClientRect(),
      R = this.ring.offsetWidth / 2;
    this.id = e.pointerId;
    this.zone.setPointerCapture(this.id);
    this.ringRadius = R;
    this.x = this.anchor = e.clientX;
    this.range = R * travelOptions.stick[this.travel];
    this.dead = 0.065 * (0.76 / travelOptions.stick[this.travel]);
    const ox = clamp(e.clientX - rect.left, R * 0.66, rect.width - R * 0.66) - rect.width / 2;
    const oy = clamp(e.clientY - rect.top, R * 0.77, rect.height - R * 0.77) - rect.height / 2;
    this.ring.style.transform = 'translate(' + ox + 'px,' + oy + 'px)';
    this.zone.classList.add('active');
    e.preventDefault();
  }
  move(e) {
    if (e.pointerId !== this.id) return;
    // Take up thumb travel beyond full lock. A reversal now moves the wheel
    // immediately. Limit drift so that the original grip stays in reach.
    const r = this.range;
    this.x = clamp(
      clamp(this.x, e.clientX - r, e.clientX + r),
      this.anchor - 1.35 * r,
      this.anchor + 1.35 * r,
    );
    this.axis = clamp((e.clientX - this.x) / r, -1, 1);
    this.dot.style.transform = 'translateX(' + this.axis * this.ringRadius * 0.608 + 'px)';
  }
  target(sensitivity) {
    return response(this.axis, sensitivity, this.dead);
  }
  value(dt, sensitivity) {
    const target = this.target(sensitivity),
      delta = target - this.turn;
    // Never buffer a release, countersteer or decisive change. The steering
    // rack already handles big movements. Smooth only fine thumb jitter.
    if (!target || this.turn * target < 0 || Math.abs(delta) >= 0.18 || Math.abs(delta) < 0.0005)
      return (this.turn = target);
    const rate = 24 + 80 * clamp((Math.abs(delta) - 0.045) / 0.135);
    return (this.turn += delta * (1 - Math.exp(-dt * rate)));
  }
  reset() {
    this.turn = 0;
    this.axis = 0;
    this.id = null;
    this.dot.style.transform = this.ring.style.transform = '';
    this.zone.classList.remove('active');
  }
}

// The top and bottom 10% tolerate thumbs that cannot land on the exact edge.
export function pedalPressure(y, rect) {
  return clamp(((rect.bottom - y) / (rect.bottom - rect.top) - 0.1) / 0.8);
}
export class TouchPads {
  contacts = new Map();
  arrow = 0;
  arrowTime = 0;
  steer(dir, dt, sensitivity, slide) {
    // Ease into a short tap. A direct handover to the other side or a
    // drift command must be available without another ramp.
    const reverse = this.arrow * dir < 0;
    this.arrow = dir;
    if (!dir) {
      this.arrowTime = 0;
      return 0;
    }
    this.arrowTime = reverse || slide ? 0.1 : Math.min(0.1, this.arrowTime + dt);
    return dir * Math.min(1, sensitivity) * (0.42 + 0.58 * clamp(this.arrowTime * 10));
  }
  linear = false;
  get size() {
    return this.contacts.size;
  }
  held(key) {
    for (const { active } of this.contacts.values()) if (active?.dataset.key === key) return true;
    return false;
  }
  pressure(key) {
    let peak = 0;
    for (const c of this.contacts.values())
      if (c.active?.dataset.key === key) peak = Math.max(peak, c.level);
    return peak;
  }
  paint(button) {
    const key = button.dataset.key;
    if (!this.held(key)) button.classList.remove('held');
    if (!this.linear || !button.style || !['KeyW', 'KeyS'].includes(key)) return;
    const pct = Math.round(this.pressure(key) * 100);
    if (button.dataset.pct !== String(pct)) {
      button.style.setProperty('--pressure', pct + '%');
      button.dataset.pct = String(pct);
    }
  }
  assign(contact, next, y) {
    const old = contact.active;
    const changed = old !== next;
    if (changed) {
      contact.active = next;
      if (old) this.paint(old);
      if (next) {
        next.classList.add('held');
        contact.rect = next.getBoundingClientRect?.();
      }
    }
    if (!next) return;
    const key = next.dataset.key;
    const analog = this.linear && (key === 'KeyW' || key === 'KeyS');
    contact.level =
      analog && Number.isFinite(y) && contact.rect ? pedalPressure(y, contact.rect) : 1;
    if (analog) this.paint(next);
    if (changed) return key;
  }
  begin(id, button, y) {
    const contact = { group: button.parentElement, active: null };
    this.release(id);
    this.contacts.set(id, contact);
    return this.assign(contact, button, y);
  }
  move(id, x, y, hit) {
    const contact = this.contacts.get(id);
    if (!contact) return;
    // Leave room to reach 100% without accidentally tapping the handbrake.
    const rect = contact.rect,
      key = contact.active?.dataset.key;
    if (
      this.linear &&
      rect &&
      (key === 'KeyW' || key === 'KeyS') &&
      x >= rect.left &&
      x <= rect.right &&
      y < rect.top
    ) {
      if (y >= rect.top - 32) return this.assign(contact, contact.active, y);
      contact.blockDrift = true;
      return this.assign(contact, null);
    }
    if (contact.blockDrift && hit?.dataset.key === 'Space') return;
    if (hit && hit.dataset.key !== 'Space') contact.blockDrift = false;
    if (hit && hit.parentElement === contact.group) return this.assign(contact, hit, y);
    if (!contact.active) return;
    const b = contact.rect,
      slop = 12;
    if (x < b.left - slop || x > b.right + slop || y < b.top - slop || y > b.bottom + slop)
      this.assign(contact, null);
    else this.assign(contact, contact.active, y);
  }
  // Losing one capture must never release another finger or its pedal.
  endPointer({ pointerId, type }) {
    const key = this.contacts.get(pointerId)?.active?.dataset.key;
    this.release(pointerId);
    return type !== 'pointerup' && key && !this.held(key) ? key : null;
  }
  release(id) {
    const contact = this.contacts.get(id);
    if (contact) {
      this.assign(contact, null);
      this.contacts.delete(id);
    }
  }
  clear() {
    this.arrow = this.arrowTime = 0;
    for (const id of this.contacts.keys()) this.release(id);
  }
}
