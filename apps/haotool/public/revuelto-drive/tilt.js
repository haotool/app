import { clamp } from './math.js';
const { abs, max, exp, sin, cos, PI } = Math;
// 取樣過期後立刻停止轉向，下一筆資料重新校正。完全中斷時關掉感測器。
export const STALE_MS = 700;
export function createTilt({
  button,
  pause,
  refresh,
  message,
  device = window,
  clock = performance,
  timers = device,
}) {
  let sensing = false,
    reading = false,
    zeroAngle = null,
    axis = 0,
    lastSensor = 0,
    angleKey = null,
    attempt = 0,
    sensorTimer;
  function watchTilt() {
    timers.clearTimeout(sensorTimer);
    if (!sensing) return;
    const deadline = reading ? lastSensor + 2500 : clock.now() + 2500;
    const ticket = attempt;
    sensorTimer = timers.setTimeout(() => {
      if (ticket !== attempt || !sensing) return;
      if (reading && clock.now() - lastSensor < 2500) {
        watchTilt();
        return;
      }
      const t = reading ? '感測中斷，已切回搖桿' : '無感測資料，請用搖桿';
      tiltOff();
      refresh();
      message(t);
    }, max(1, deadline - clock.now()));
  }
  function tiltReset() {
    zeroAngle = angleKey = null;
    axis = lastSensor = 0;
    reading = false;
    if (sensing) {
      button.textContent = '校正中';
      watchTilt();
    }
  }
  function tiltOff() {
    sensing = reading = false;
    attempt++;
    tiltReset();
    timers.clearTimeout(sensorTimer);
    device.removeEventListener('deviceorientation', readSensor);
    button.setAttribute('aria-pressed', 'false');
    button.textContent = '傾斜';
  }
  function readSensor(e) {
    if (!sensing || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
    const rotation = device.screen?.orientation?.angle ?? device.orientation ?? 0;
    const orientation = (rotation + 360) % 360;
    const angle = (orientation * PI) / 180;
    const rad = (e.beta * PI) / 180;
    const g = sin(rad) * sin(angle) + sin((e.gamma * PI) / 180) * cos(rad) * cos(angle);
    const tilt = (Math.asin(clamp(g, -1, 1)) * 180) / PI;
    const t = clock.now();
    if (zeroAngle === null || orientation !== angleKey || t - lastSensor >= STALE_MS) {
      zeroAngle = tilt;
      angleKey = orientation;
      axis = 0;
    }
    if (!reading) {
      reading = true;
      button.textContent = '傾斜中';
      message('已校正，左右傾斜轉向');
    }
    const delta = tilt - zeroAngle;
    const target = Math.sign(delta) * clamp((abs(delta) - 2.4) / 22, 0, 1) ** 1.3;
    axis += (target - axis) * (1 - exp(-clamp(t - lastSensor, 5, 100) * 0.032));
    lastSensor = t;
  }
  button.onclick = async () => {
    if (sensing) {
      tiltOff();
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
    const ticket = ++attempt;
    try {
      let allowed = true;
      if (api.requestPermission) {
        const permission = await api.requestPermission();
        allowed = permission === 'granted';
      }
      if (ticket !== attempt) return;
      if (!allowed) {
        message('未授權，請用搖桿');
        return;
      }
      sensing = true;
      button.setAttribute('aria-pressed', 'true');
      button.textContent = '校正中';
      message('請保持自然握姿');
      device.addEventListener('deviceorientation', readSensor);
      tiltReset();
    } catch {
      if (ticket === attempt) {
        tiltOff();
        message('無法開啟，請用搖桿');
      }
    }
  };

  function direction() {
    return sensing && reading && clock.now() - lastSensor < STALE_MS ? axis : null;
  }
  return { direction, reset: tiltReset };
}
