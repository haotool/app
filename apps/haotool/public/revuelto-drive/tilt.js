import { clamp } from './math.js';

export const STALE_MS = 700;
const TIMEOUT_MS = 2500;
const RAD = Math.PI / 180;

function deviceAngle(beta, gamma, rotation) {
  const pitch = beta * RAD;
  const axis = rotation * RAD;
  const vertical = Math.sin(pitch) * Math.sin(axis);
  const horizontal = Math.sin(gamma * RAD) * Math.cos(pitch) * Math.cos(axis);
  return Math.asin(clamp(vertical + horizontal, -1, 1)) / RAD;
}

function steering(delta) {
  const pressure = clamp((Math.abs(delta) - 2.4) / 22, 0, 1);
  return Math.sign(delta) * Math.pow(pressure, 1.3);
}

// 取樣一旦過期便放開方向，恢復時以目前的握姿重新校正。
export function createTilt(options) {
  const { button, pause, refresh, message } = options;
  const device = options.device ?? window;
  const clock = options.clock ?? performance;
  let enabled = false;
  let baseline = null;
  let rotation = 0;
  let lastSample = 0;
  let axis = 0;
  let generation = 0;
  let timer;

  function stop() {
    enabled = false;
    generation++;
    device.clearTimeout(timer);
    device.removeEventListener('deviceorientation', sample);
    button.setAttribute('aria-pressed', 'false');
    button.textContent = '傾斜';
  }

  function checkSignal() {
    if (!enabled) return;
    const remaining = TIMEOUT_MS - (clock.now() - lastSample);
    if (remaining > 0) {
      timer = device.setTimeout(checkSignal, remaining);
      return;
    }
    stop();
    refresh();
    message(baseline === null ? '無感測資料，請用搖桿' : '感測中斷，已切回搖桿');
  }

  function reset() {
    if (!enabled) return;
    baseline = null;
    axis = 0;
    lastSample = clock.now();
    button.textContent = '校正中';
    device.clearTimeout(timer);
    timer = device.setTimeout(checkSignal, TIMEOUT_MS);
  }

  function sample(event) {
    const { beta, gamma } = event;
    if (!enabled || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
    const angle = device.screen?.orientation?.angle ?? device.orientation ?? 0;
    const current = (angle + 360) % 360;
    const tilt = deviceAngle(beta, gamma, current);
    const now = clock.now();
    const elapsed = now - lastSample;
    if (baseline === null) {
      button.textContent = '傾斜中';
      message('已校正，左右傾斜轉向');
    }
    if (baseline === null || current !== rotation || elapsed >= STALE_MS) {
      baseline = tilt;
      rotation = current;
      axis = 0;
    }
    const target = steering(tilt - baseline);
    const weight = 1 - Math.exp(-clamp(elapsed, 5, 100) * 0.032);
    axis += (target - axis) * weight;
    lastSample = now;
  }

  async function toggle() {
    if (enabled) {
      stop();
      refresh();
      message('已切回搖桿');
      return;
    }
    const api = device.DeviceOrientationEvent;
    if (!api) {
      message('裝置不支援，請用搖桿');
      return;
    }
    pause();
    generation++;
    const ticket = generation;
    try {
      if (api.requestPermission) {
        const status = await api.requestPermission();
        if (ticket !== generation) return;
        if (status !== 'granted') {
          message('未授權，請用搖桿');
          return;
        }
      }
      enabled = true;
      button.setAttribute('aria-pressed', 'true');
      message('請保持自然握姿');
      device.addEventListener('deviceorientation', sample);
      reset();
    } catch {
      if (ticket !== generation) return;
      stop();
      message('無法開啟，請用搖桿');
    }
  }

  function direction() {
    if (!enabled || baseline === null) return null;
    if (clock.now() - lastSample >= STALE_MS) return null;
    return axis;
  }

  button.onclick = toggle;
  return { direction, reset };
}
