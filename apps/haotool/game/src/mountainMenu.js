/* global localStorage */
import { tw21Stages } from './mountainStages.js';
import { courseMap } from './courses.js';

// The former time trial used different timing, physics and vehicle IDs.
// Never use those scores to seed a native record or ghost.
const oldCars = ['Revuelto', 'Vantage S', 'Emira V6 SE', 'GR86 Yuzu', 'Corvette Z06', 'Z NISMO'];
const oldRoutes = [
  '國道 3 號',
  '市道 106',
  '台 14 甲',
  '台 26 線',
  '台 2 北海岸',
  '台 21 甲',
  ...Array.from(tw21Stages.values(), (s) => s.name),
];
export function scoreArchive(clock) {
  let book;
  try {
    book = JSON.parse(localStorage.getItem('rd26.finish.v1'));
  } catch {
    return '';
  }
  if (!book || typeof book !== 'object' || Array.isArray(book)) return '';
  const rows = [];
  for (const [id, row] of Object.entries(book)) {
    if (
      !/^[0-9]\.[0-5]\.[01]$/.test(id) ||
      !Array.isArray(row) ||
      row.length !== 4 ||
      !row.every((t) => Number.isFinite(t) && t > 0)
    )
      continue;
    const [route, car, wet] = id.split('.').map(Number);
    rows.push(
      '<li>' +
        oldRoutes[route] +
        ' · ' +
        oldCars[car] +
        ' · ' +
        (wet ? '濕地' : '乾地') +
        '　' +
        clock(row[3]) +
        '</li>',
    );
  }
  return rows.length
    ? '<details class="archive"><summary>舊版挑戰成績（獨立保存）</summary><ul>' +
        rows.join('') +
        '</ul></details>'
    : '';
}

export function mountainMenu(selected, best, isCoursePicker = false) {
  const cards = Array.from(tw21Stages.values(), (s) => {
    const action = isCoursePicker && s.id === 'tw21' ? 'track-tw21' : 'event-' + s.id;
    const record = best(s.id);
    return (
      '<button data-action="' +
      action +
      '" aria-pressed="' +
      (s.id === selected) +
      '">' +
      courseMap(s).svg +
      '<span><strong>' +
      s.name +
      '</strong><small>' +
      s.range +
      '</small>' +
      (record ? '<em>BEST ' + record + '</em>' : '') +
      '</span></button>'
    );
  });
  return (
    '<div class="mountain" role="group" aria-label="台 21 線山道計時"><h3>台 21 線 <span>山道計時</span></h3><div>' +
    cards.join('') +
    '</div></div>'
  );
}
