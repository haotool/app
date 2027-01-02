// Each sector stands on its own. Previous sessions are read once at the start.
const names = ['龍洞', '澳底', '福隆'];
const dry = [44, 30, 39],
  wet = [54, 36, 48];
export const goals = (rain) => (rain ? wet : dry);
export const sectorTime = (marks, i) => marks[i] - (marks[i - 1] || 0);
export const starAt = (r, i) => sectorTime(r.marks, i) <= goals(r.car.wet)[i];
export function starStrip(r) {
  return names.map((_, i) => (i >= r.marks.length ? '☆' : starAt(r, i) ? '★' : '·')).join(' ');
}
export function liveTarget(r) {
  const i = r.marks.length;
  if (i >= 3) return '';
  const remaining = goals(r.car.wet)[i] - (r.elapsed - (r.marks[i - 1] || 0));
  return (
    starStrip(r) + '  ' + names[i] + ' ' + (remaining < 0 ? '超時' : remaining.toFixed(1) + ' s')
  );
}
export function gateNotice(r) {
  const i = r.marks.length - 1;
  return (
    names[i] +
    (starAt(r, i) ? ' ★ ' : ' 未達標 ') +
    sectorTime(r.marks, i).toFixed(2) +
    ' s  下一段 ' +
    goals(r.car.wet)[i + 1] +
    ' s'
  );
}
export function sectorBests(r) {
  return r.marks.map((_, i) => Math.min(r.previousSectors[i] || Infinity, sectorTime(r.marks, i)));
}
export function starResults(r, clock) {
  const times = sectorBests(r),
    total = times.reduce((a, b) => a + b, 0);
  const cells = r.marks
    .map((_, i) => {
      const t = sectorTime(r.marks, i),
        pb = r.previousSectors[i];
      const diff = t - goals(r.car.wet)[i];
      const improved = r.valid && pb && t < pb;
      return (
        '<div class="' +
        (diff <= 0 ? 'earned' : '') +
        '">' +
        (diff <= 0 ? '★ ' : '☆ ') +
        names[i] +
        '<b>' +
        t.toFixed(3) +
        ' s</b><small class="' +
        (diff <= 0 ? 'faster' : 'slower') +
        '">' +
        (improved
          ? '新段速紀錄'
          : (diff <= 0 ? '快 ' : '差 ') + Math.abs(diff).toFixed(2) + ' 秒') +
        '</small></div>'
      );
    })
    .join('');
  const caption = !r.valid
    ? '本次不列入紀錄'
    : '最佳全程 ' + clock(r.best) + '  歷次最快分段合計 ' + clock(total);
  return (
    '<h2>海角摘星  ' +
    (r.valid ? starStrip(r) : '無效') +
    '</h2><p>本趟 ' +
    clock(r.elapsed) +
    '  ' +
    caption +
    '</p><div class="splits">' +
    cells +
    '</div>'
  );
}
