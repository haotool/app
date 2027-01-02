/* global URL, location, navigator, window */
import { ticket } from './railRun.js';
import { windResult } from './wind.js';
import { starResults } from './stars.js';
import { driftResults } from './drift.js';
import { challenge } from './stage.js';
import { courseFor, runway, courses } from './courses.js';
export const events = {
  practice: ['自由計時', '挑戰單圈或開啟隨機車流。', 'flag', 'TIME TRIAL'],
  race: ['競速對決', '挑戰零碰撞完賽，刷新全程紀錄。', 'go', 'CIRCUIT'],
  rail: ['林鐵追時', '阿里山 2.25 公里，三站準時抵達。', 'rail', 'RAIL RUN'],
  traffic: ['國道車流', '跑兩圈，挑戰無碰撞超車。', 'traffic', 'OVERTAKE'],
  wind: ['崙尾追風', '西濱 3 公里，橋上抵抗左向側風。', 'flag', 'CROSSWIND'],
  stars: ['海角摘星', '東北角 3 公里，每公里一星。', 'flag', 'STAR RUN'],
  summit: ['武嶺雨夜', '雨夜下坡 3 公里，拚段速。', 'mountain', 'NIGHT RUN'],
  coast: ['東岸衝刺', '沿海衝刺 3 公里拿金牌。', 'go', 'COAST'],
  drift: ['北宜甩尾', '三段各拿 50 分，挑戰最佳甩尾路線。', 'slide', 'DRIFT'],
  speed: ['極速測試', '5 公里直線，測起跑與極速。', 'speed', 'V MAX'],
};
export const origin = 'https://haotool.org/revuelto-drive/';
export const slug = (id, ev) => (ev === 'practice' ? id : ev === 'race' ? 'race-' + id : ev);
export function shareCar(path, saved) {
  const stem = path
    .split('/')
    .pop()
    .replace(/\.html$/, '');
  if (stem.startsWith('emira-')) return 'emira';
  if (stem.startsWith('m2-')) return 'm2';
  if (stem.startsWith('gr86-')) return 'gr86';
  if (stem.startsWith('mx5-')) return 'mx5';
  if (stem.startsWith('911-')) return '911';
  if (stem.startsWith('horse-')) return 'horse';
  if (stem.startsWith('supra-')) return 'supra';
  if (stem.startsWith('nismo-')) return 'nismo';
  if (stem.startsWith('gtb-')) return 'gtb';
  if (stem.startsWith('zr1-')) return 'zr1';
  return !stem || stem === 'index' || stem === 'offline' ? saved : 'revuelto';
}
export function routeEntry(path, params, track, mode) {
  const file = path
    .split('/')
    .pop()
    ?.replace(/\.html$/, '');
  const key =
    params.get('track') ||
    file.replace(/^(?:911|zr1|gtb|nismo|supra|horse|mx5|gr86|m2|emira)-/, '');
  if (key === 'rail') mode = 'rail';
  else if (key === 'wind') mode = 'wind';
  else if (key === 'stars') mode = 'stars';
  else if (key === 'summit') mode = 'summit';
  else if (key === 'drift') mode = 'drift';
  else if (key === 'coast') mode = 'coast';
  else if (key === 'speed') mode = 'speed';
  else if (key === 'traffic') mode = 'traffic';
  else if (key?.startsWith('race-')) {
    mode = 'race';
    track = key.slice(5);
  } else if (courses.some((q) => q.id === key)) {
    track = key;
    mode = 'practice';
  }
  const pick = params.get('event') || mode;
  mode = Object.prototype.hasOwnProperty.call(events, pick) ? pick : 'practice';
  return {
    mode,
    course:
      mode === 'speed'
        ? runway
        : courseFor(
            mode === 'rail'
              ? 'ali'
              : mode === 'wind'
                ? 'west'
                : mode === 'stars'
                  ? 'cape'
                  : mode === 'summit'
                    ? 'hehuan'
                    : mode === 'drift'
                      ? 'beiyi'
                      : mode === 'coast'
                        ? 'taiwan'
                        : mode === 'traffic'
                          ? 'freeway'
                          : track,
          ),
  };
}
export function invitation(course, ev, car, density = 0) {
  const key = (car.id === 'revuelto' ? '' : car.id + '-') + slug(course.id, ev);
  const url = driveAddress(origin, course, ev, car, density);
  const title =
    car.name +
    ' ｜ ' +
    course.name +
    '・' +
    (ev === 'practice' && density ? '車流 ' + (density === 1 ? '稀疏' : '熱鬧') : events[ev][0]);
  return { key, url, title };
}
// Query parameters keep shared races reloadable on static hosts and in the offline shell.
export function driveAddress(href, course, ev, car, density) {
  const target = new URL(href);
  const q = target.searchParams;
  q.set('car', car.id);
  q.set('track', course.id);
  q.set('event', ev);
  if (ev === 'practice') q.set('flow', density);
  else q.delete('flow');
  return target.href;
}
export function invitationMenu(course, ev, car, density) {
  const { title } = invitation(course, ev, car, density);
  const card = (action, label, hint) =>
    '<button data-action="' +
    action +
    '">' +
    (location.protocol === 'file:'
      ? ''
      : '<i aria-hidden="true" style="background-image:url(./art/share.jpg)"></i>') +
    '<b>' +
    label +
    ' <span>↗</span></b><small>' +
    hint +
    '</small></button>';
  return (
    '<h2>分享遊戲</h2><div class="shareChoices">' +
    card('shareHome', '分享遊戲首頁', 'Revuelto Drive ｜ 台灣環島公路賽') +
    card('share', '分享本場賽道', title) +
    '</div>'
  );
}
export async function shareRace(course, ev, note, car, density = 0, home = false) {
  const { url, title } = home
    ? { url: origin, title: 'Revuelto Drive ｜ 台灣環島公路賽' }
    : invitation(course, ev, car, density);
  try {
    if (navigator.share) await navigator.share({ url, title });
    else {
      await navigator.clipboard.writeText(url);
      note(home ? '已複製遊戲首頁連結' : '已複製本場賽道連結');
    }
  } catch (e) {
    if (e.name !== 'AbortError') window.prompt('複製試駕連結', url);
  }
}
export function eventButtons(selected, glyph) {
  return (
    '<div class="events">' +
    Object.entries(events)
      .map(
        ([key, [name, desc, icon, code]]) =>
          '<button class="event ' +
          (key === selected ? 'picked' : '') +
          '" data-action="event-' +
          key +
          '">' +
          glyph(icon) +
          '<div><small>' +
          code +
          '</small><strong>' +
          name +
          '</strong><span>' +
          desc +
          '</span></div></button>',
      )
      .join('') +
    '</div>'
  );
}
function splitGap(r, i) {
  if (!r.summit || !r.reference[i] || !r.valid) return '';
  const gap = r.marks[i] - (r.marks[i - 1] || 0) - r.reference[i] + (r.reference[i - 1] || 0);
  return (
    '<small class="' +
    (gap <= 0 ? 'faster' : 'slower') +
    '">' +
    (gap <= 0 ? '快 ' : '慢 ') +
    Math.abs(gap).toFixed(2) +
    ' 秒</small>'
  );
}
export function results(r, clock) {
  if (r.rail) return ticket(r, clock);
  if (r.wind) return windResult(r, clock);
  if (r.stars) return starResults(r, clock);
  if (r.driftRun) return driftResults(r);
  if (r.stage) {
    const { award, next, goal } = challenge(r.elapsed, r.car.wet, r.summit);
    const record = r.improvement ? '  快了 ' + r.improvement.toFixed(3) + ' 秒' : '';
    const chase = award === '金牌' ? '' : '  ' + next + '目標 ' + clock(goal);
    const caption = r.valid ? '最佳 ' + clock(r.best) + record + chase : '本次未列入紀錄';
    const segments = r.marks
      .map(
        (t, i) =>
          '<div>KM 0' +
          (i + 1) +
          '<b>' +
          (t - (r.marks[i - 1] || 0)).toFixed(3) +
          ' s</b>' +
          splitGap(r, i) +
          '</div>',
      )
      .join('');
    return (
      '<h2>' +
      (r.valid && award ? award : events[r.event][0]) +
      '  ' +
      clock(r.elapsed) +
      '</h2><p>' +
      caption +
      '  甩尾 ' +
      Math.floor(r.car.driftScore) +
      ' 分</p><div class="splits">' +
      segments +
      '</div>'
    );
  }
  if (r.race) {
    const badge = r.cleanRecord
      ? '零碰撞新紀錄'
      : r.clean
        ? '零碰撞完賽'
        : '車輛接觸 ' + r.contacts + ' 次  撞欄 ' + r.car.hits + ' 次';
    const best = r.cleanBest
      ? '零碰撞最佳 ' + clock(r.cleanBest)
      : '全程有效且不碰車、不撞欄可留紀錄';
    return (
      '<h2>第 ' +
      r.place +
      ' 名  ' +
      clock(r.total) +
      '</h2><p>' +
      badge +
      '<br>' +
      best +
      '</p><div class="splits">' +
      r.splits
        .map(
          (s, i) =>
            '<div>第 ' +
            (i + 1) +
            ' 圈<b>' +
            clock(s.tm) +
            '</b>' +
            (s.valid ? '' : '無效') +
            '</div>',
        )
        .join('') +
      '</div>'
    );
  }
  if (!r.sprint)
    return (
      '<h2>' +
      (r.cruise ? '自由駕駛完成' : r.traffic ? '車流挑戰完成' : '完賽  第 ' + r.place + ' 名') +
      '</h2><p>總時間  ' +
      clock(r.total) +
      '<br>' +
      (r.traffic
        ? (r.traffic.twoWay ? '安全會車  ' : '成功超車  ') +
          r.traffic.passes +
          '  碰撞  ' +
          r.traffic.contacts +
          '<br>'
        : '') +
      '甩尾  ' +
      Math.floor(r.car.driftScore) +
      ' 分<br>' +
      r.splits
        .map((s, i) => '第 ' + (i + 1) + ' 圈  ' + clock(s.tm) + (s.valid ? '' : '  無效'))
        .join('<br>') +
      '</p>'
    );
  return (
    '<h2>極速測試  ' +
    r.sprint.max.toFixed(1) +
    ' km/h</h2><p>5,000 公尺  ' +
    clock(r.sprint.time) +
    (r.valid ? '  最佳 ' + r.best.toFixed(1) + ' km/h' : '  本次不列入紀錄') +
    '</p><div class="splits">' +
    r.sprint.marks
      .map(
        (t, i) =>
          '<div>' +
          ['0–100 km/h', '0–200 km/h', '400 m'][i] +
          '<b>' +
          (t ? t.toFixed(3) + ' s' : '—') +
          '</b></div>',
      )
      .join('') +
    '</div>'
  );
}
