// Distance-locked for repeatable runs. Values are simulated, not live weather.
// Windsocks are on the right and stream toward the left.
import { bayStart, bayEnd } from './west.js';
import { clamp } from './road.js';
export function gust(i) {
  if (i <= bayStart || i >= bayEnd) return 0;
  const f = (i - bayStart) / (bayEnd - bayStart);
  const wave = (Math.sin(f * 11.5 - 1) + 1) / 2;
  return Math.min(1, f * 8, (1 - f) * 8) * (13 + wave * 10);
}
export function bridgeStep(r, c, dt) {
  const i = c.index;
  if (i < bayStart || i > bayEnd) return;
  const u = gust(i);
  // Arcade approximation of lateral force, projected onto vehicle lateral axis.
  const a = ((0.5 * 1.225 * 2.3 * u * u) / c.mass) * clamp(c.v / 9);
  c.side -= dt * a * Math.cos(c.a - c.road.at(i).a);
  r.bridgePeak = Math.max(r.bridgePeak, Math.abs(c.offset));
}
export function windText(r, c) {
  const i = c.index;
  if (i < bayStart)
    return i < bayStart - 125
      ? '崙尾灣橋  ' + Math.ceil((bayStart - i) * 2.5) + ' m'
      : '← 即將進入側風區';
  if (i < bayEnd)
    return '← ' + Math.round(gust(i)) + ' m/s  偏移 ' + Math.abs(c.offset).toFixed(1) + ' m';
  return r.bridgePeak <= 1.5 ? '穩定過橋 ✓' : '最大偏移 ' + r.bridgePeak.toFixed(1) + ' m';
}
export function windResult(r, clock) {
  const title = r.valid ? (r.bridgePeak <= 1.5 ? '穩定過橋' : '崙尾追風') : '未列入紀錄';
  const legs = r.marks
    .map(
      (t, i) =>
        '<div>' +
        ['伸港', '崙尾灣橋', '海堤'][i] +
        '<b>' +
        (t - (r.marks[i - 1] || 0)).toFixed(2) +
        ' s</b></div>',
    )
    .join('');
  return (
    '<h2>' +
    title +
    '  ' +
    clock(r.elapsed) +
    '</h2><p>橋上最大偏移 ' +
    r.bridgePeak.toFixed(2) +
    ' m  目標 ≤ 1.50 m' +
    (r.best ? '  最快 ' + clock(r.best) : '') +
    '</p><div class="splits">' +
    legs +
    '</div>'
  );
}
