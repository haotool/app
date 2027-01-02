// Continuous vehicle time is recorded in each replay frame. A new signal starts
// on the bright half-cycle even if the driver presses it halfway through a lap.
export const flashPhase = (s) => {
  const t = (s.time || 0) - (s.signalStart || 0);
  return t - Math.floor(t);
};
export const lampNames = ['自動燈光', '定位燈', '近燈'];
export function setSignal(s, next) {
  s.signal = s.signal === next ? 0 : next;
  s.signalStart = s.time || 0;
  s.signalArmed = false;
}
export function steerCancel(s) {
  if (Math.abs(s.signal) !== 1 || s.g < 1 || s.speed < 8) return;
  const lock = s.signal * s.steer;
  if (lock > 0.092) s.signalArmed = true;
  if (s.signalArmed && lock < 0.024) setSignal(s, 0);
}
export function syncLights(s, mode, high, night, course) {
  const i = ((s.index % s.road.n) + s.road.n) % s.road.n;
  const auto = !!night || s.wet || (course === 'ridge' && i >= 493 && i <= 627);
  s.high = !!high;
  s.lights = !!(high || mode === 2 || (mode === 0 && auto));
  s.parking = s.lights || mode === 1;
}
