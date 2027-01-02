// 3 x 500 m on the existing Beiyi loop. Only score on fresh ground.
export const driftStart = 580,
  gates = [780, 980, 1180],
  driftEnd = gates.at(-1);
export const medals = [
  [300, '金牌'],
  [150, '銀牌'],
  [50, '銅牌'],
];
export const award = (points) => medals.find(([n]) => points >= n)?.[1] || '';
export function driftRun() {
  return { score: 0, high: driftStart, marks: [], peak: 0 };
}
export function progress(run, car, prior) {
  if (car.index <= run.high) return false;
  run.high = car.index;
  if (car.v > 0 && car.g > 0 && car.index <= driftEnd) {
    const earned = car.driftScore - prior;
    if (earned > 0) {
      run.score += earned;
      run.peak = Math.max(run.peak, (Math.abs(car.slipAngle) * 180) / Math.PI);
    }
  }
  if (car.index < gates[run.marks.length]) return false;
  run.marks.push(Math.floor(run.score));
  return true;
}
// Compare first crossings at equal distances, independently of timed ghost playback.
const samplesPerGate = 20;
const totalSamples = samplesPerGate * gates.length;
export function driftTarget(ref, best) {
  const line = ref?.drift;
  if (
    !best ||
    !Array.isArray(line) ||
    line.length !== totalSamples + 1 ||
    line[0] !== 0 ||
    line.at(-1) !== best
  )
    return null;
  if (!line.every((v, i) => Number.isSafeInteger(v) && (!i || v >= line[i - 1]))) return null;
  if (
    !(ref.time > 0 && ref.time < 900) ||
    !Array.isArray(ref.rows) ||
    ref.rows.length < 3 ||
    ref.rows.length > 9000 ||
    !ref.rows.every((row) => Array.isArray(row) && row.length === 10 && row.every(Number.isFinite))
  )
    return null;
  return line;
}
export function trackScore({ driftRun: d, scoreLine: line, targetLine: target }) {
  while (line.length <= totalSamples && d.high >= driftStart + 10 * line.length) {
    const slot = line.length,
      score = Math.floor(d.score);
    line.push(score);
    if (target) d.gap = score - target[slot];
  }
}
const signed = (n) => (n > 0 ? '+' + n : String(n));
const split = (d, i) => d.marks[i] - (d.marks[i - 1] || 0);
export function bankMessage({ driftRun: d, valid }) {
  const points = split(d, d.marks.length - 1);
  return (
    'S' +
    d.marks.length +
    '  ' +
    points +
    ' 分' +
    (!valid ? ' · 無效' : points >= 50 ? ' ✓' : ' · 差 ' + (50 - points) + ' 分')
  );
}
export function driftLabel(d, valid) {
  const goal = medals.reduce((goal, [n]) => (d.score < n ? n : goal), 0) || '金牌';
  const comparison = !valid ? '無效' : d.gap != null ? 'PB ' + signed(d.gap) : '/ ' + goal;
  return 'S' + Math.min(3, 1 + d.marks.length) + '  ' + Math.floor(d.score) + '  ' + comparison;
}
export function driftResults(r) {
  const d = r.driftRun,
    score = Math.floor(d.score);
  const heading = (r.valid && award(score)) || '北宜甩尾';
  const ranks = r.valid ? (r.newBest ? '刷新紀錄' : '最佳 ' + r.best + ' 分') : '本次不列入紀錄';
  const target = r.valid && r.targetLine;
  const wins = d.marks.filter((_, i) => split(d, i) >= 50).length;
  const task = !r.valid ? '' : wins === 3 ? '  全段達標 ✓' : '  各段 50 分 · ' + wins + '/3';
  const segments = d.marks
    .map((s, i) => {
      const points = split(d, i),
        j = i * samplesPerGate;
      const gap = target ? points - (target[j + samplesPerGate] - target[j]) : null;
      const extra =
        gap != null
          ? '<small class="' + (gap >= 0 ? 'faster' : 'slower') + '">PB ' + signed(gap) + '</small>'
          : '';
      return (
        '<div>S' +
        (i + 1) +
        (r.valid && points >= 50 ? ' ✓' : '') +
        '<b>' +
        points +
        ' 分</b>' +
        extra +
        '</div>'
      );
    })
    .join('');
  return (
    '<h2>' +
    heading +
    '  ' +
    score +
    ' 分</h2><p>' +
    ranks +
    task +
    '  最大角度 ' +
    d.peak.toFixed(1) +
    '°<br>銅牌 50  銀牌 150  金牌 300</p><div class="splits">' +
    segments +
    '</div>'
  );
}
