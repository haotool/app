// Fictional checkpoint schedule, in seconds after launch. Never a real timetable.
export const stops = ['石棹', '迷糊步道', '十字路'];
export const railStage = { start: 0, end: 900, gates: [400, 570, 900] };
const allowance = [
  [35, 16, 30],
  [43, 20, 36],
];
const bonus = 3;
export function schedule(wet) {
  const [first] = allowance[+wet];
  return { wet, deadline: first, hits: 0, arrivals: [] };
}
export function stamp(run, elapsed, hits) {
  const i = run.arrivals.length;
  const clean = run.hits === hits;
  const margin = run.deadline - elapsed;
  const extra = clean && i < 2 ? bonus : 0;
  const row = { clean, extra, margin, grant: (allowance[+run.wet][i + 1] || 0) + extra };
  run.arrivals.push(row);
  run.hits = hits;
  run.deadline += row.grant;
  return row;
}
export function railNotice(run) {
  const i = run.arrivals.length - 1,
    row = run.arrivals[i];
  return (
    stops[i] +
    (row.margin >= 0 ? ' 準時' : ' 遲到') +
    '  +' +
    row.grant +
    ' 秒' +
    (row.extra ? '（含無碰撞 3 秒）' : '')
  );
}
export function railClock(run, elapsed, hits) {
  const i = run.arrivals.length;
  if (i >= 3) return '';
  const s = run.deadline - elapsed;
  return (
    run.arrivals.map((x) => (x.margin >= 0 ? '●' : '×')).join('') +
    '○'.repeat(3 - i) +
    '  ' +
    stops[i] +
    (s < 0 ? ' 超時' : i < 2 && hits === run.hits ? '  +3 s' : '')
  );
}
export function stamps(run) {
  return run.arrivals.filter((x) => x.margin >= 0).length;
}
export function ticket(r, clock) {
  const run = r.rail,
    n = stamps(run);
  const title = !r.valid ? '練習完賽' : n === 3 ? '全程準點' : n + ' / 3 站準點';
  const cells = run.arrivals
    .map(({ extra, margin, clean }, i) => {
      const ok = margin >= 0;
      return (
        '<div class="' +
        (ok ? 'earned' : 'late') +
        '">' +
        stops[i] +
        '<b>' +
        (ok ? '早 ' : '晚 ') +
        Math.abs(margin).toFixed(2) +
        ' s</b><small>' +
        (extra ? '無碰撞 +3 秒' : clean ? '無碰撞' : '撞欄') +
        '</small></div>'
      );
    })
    .join('');
  const best = r.perfectBest ? '全準點最佳 ' + clock(r.perfectBest) : '三站都準時可留下紀錄';
  return (
    '<h2>' +
    title +
    '  ' +
    clock(r.elapsed) +
    '</h2><p>' +
    (r.valid ? (r.perfectRecord ? '刷新全準點紀錄' : best) : '回正或換天候後不計分') +
    '</p><div class="splits ticket">' +
    cells +
    '</div>'
  );
}
