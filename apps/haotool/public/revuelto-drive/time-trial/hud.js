import { profile } from './terrain.js';
import { clamp } from './math.js';
import { result } from './race.js';
const { min, round } = Math;
function nextHint(state, gate) {
  if (state.until > state.t) return state.flash;
  if (state.honk > 0) return '喇叭';
  if (state.pulse > 0) return '閃遠燈';
  if (!gate) return '終點';
  const [distance, lane, label] = gate;
  const direction = lane < 0 ? '左' : lane > 0 ? '右' : '中';
  return direction + '・' + label + ' ' + Math.ceil(distance - state.s) + 'm';
}
function pedalLabel(state, input, auto) {
  if (input.brake) return '煞車';
  if (state.brakeUntil > state.t) return auto && state.lift ? '車距減速' : '減速';
  const gas = auto || input.gas;
  if (input.slide) return gas ? '給油＋甩尾' : '甩尾';
  return gas ? '給油' : '滑行';
}
function announcement(mode, state, feedback, gate) {
  if (mode === 'pause') return '已暫停';
  if (mode === 'end') return '完賽 ' + result(state).toFixed(2) + ' 秒';
  if (mode === 'edit') return '拖曳排鍵';
  if (feedback) return feedback;
  if (state.until > state.t) return state.flash;
  return gate ? '下一門 ' + gate[2] : '終點';
}
export function drawHud({ fill, word, line, poly, grad, oval }, frame, { vehicle, find, set }) {
  const {
    config,
    state: a,
    geometry,
    viewport,
    mode,
    view,
    auto,
    input,
    tilting,
    tiltMsg,
    notice,
    bestTime,
  } = frame;
  const { car, route: rt } = config;
  const { height, grade } = geometry;
  const { width: W, height: H } = viewport;

  const size = clamp(W * 0.024, 12, 17);
  if (mode === 'view') {
    fill(grad(H * 0.406, H, '#968d82', '#3c515e', '#142935'), 0, H * 0.406, W, H * 0.594);
    for (let j = -8; j <= 8; j++)
      line('#eaffff23', 1, [
        [W / 2 + j * W * 0.054, H * 0.406],
        [W / 2 + j * W * 0.37, H],
      ]);
    for (let i = 1; i <= 4; i++)
      line('#bcd4e624', 1, [
        [0, H * (0.41 + i * i * 0.039)],
        [W, H * (0.41 + i * i * 0.039)],
      ]);
    const pitch = view === 5 ? 0.78 : 0.219;
    vehicle(
      W * 0.5,
      H * (view === 5 ? 0.594 : 0.685),
      min(
        W * (view === 0 || view === 1 || view === 2 ? 0.17 : 0.274),
        H * (view === 5 ? 0.208 : 0.345),
      ),
      [2.45, 1.571, 0.59, 0, 3.142, 0.12][view],
      pitch,
      false,
      true,
    );
    fill(grad(0, H * 0.29, '#061622c4', '#04152100'), 0, 0, W, H * 0.29);
    word(car.name, 15, 23, 12, '#fbf8dc');
    word(car.type, 14, 50, min(27, W * 0.066));
    word(rt.name, W - 13, 24, size, '#fff', 'right');
    word((rt.len / 1000).toFixed(1) + ' km', W - 13, 46, 14, '#efffbb', 'right');
    word(
      ['前斜', '側面', '後斜', '車尾', '正面', '俯視'][view] + '   /   0' + (view + 1),
      W - 15,
      H - 14,
      13,
      '#e3efeb',
      'right',
    );
    word(car.engine, 15, H - 14, 13, '#dcff9a');
    if (rt.start != null && H >= 160 && W > 500 && W * 0.5 > H * 0.94 + 132) {
      const x = W - 125,
        y = H - 50;
      fill('#101e29bf', x - 5, y - 49, 119, 64);
      const pts = [];
      for (let j = 0; j <= 42; j++)
        pts.push([x + 2.55 * j, y - (profile().elev(500 * j) - 340) * 0.078]);
      line('#839897', 1.45, pts);
      const l = rt.start / 500,
        r = l + rt.len / 500;
      line('#cdff6d', 2.45, pts.slice(l, r + 1));
      for (let n of [l, r]) oval('#edf8bf', ...pts[n], 2.3, 2.3);
      word(
        round(height(0)) + ' → ' + round(height(rt.len)) + ' m',
        x + 54,
        y + 12,
        11,
        '#e7f2dc',
        'center',
      );
    }
    set('announcement', '');
    set('stat', car.hp);
    set('clock', car.z.toFixed(1) + ' s 零百');
    set(
      'note',
      tiltMsg || notice || (bestTime ? '最佳 ' + bestTime.toFixed(2) + ' 秒' : '按住油門滑向甩尾'),
    );
  } else {
    word(round(a.v * 3.6) + ' km/h', 11, 24, size, '#fff');
    word(round(rt.len - a.s) + ' m', W - 11, 24, size, '#fff', 'right');
    const g = rt.gates[a.passed];
    const b = input;
    if (tilting) {
      const u = W / 2,
        v = H - 12;
      fill('#0b192bcc', u - 48, v - 4, 96, 8);
      fill('#e9eff7', u - 1, v - 6, 2, 12);
      fill('#caff60', u + b.dir * 43 - 3, v - 4, 6, 8);
    }
    const hint = nextHint(a, g);
    word(pedalLabel(a, b, auto), 11, 44, 12, '#daff80');
    word(a.score + ' / ' + rt.gates.length + ' 門', W - 11, 44, 12, '#ddff93', 'right');
    let status = '碰撞 ' + a.hits;
    if (a.done) status = '極速 ' + round(a.top);
    else if (rt.start != null && mode === 'run') {
      const km = (Math.floor((rt.start + a.s) / 100) / 10).toFixed(1);
      status = km + 'K · ' + round(height(a.s)) + 'm';
    }
    set('stat', status);
    if (rt.start != null && mode === 'run') {
      const pct = round(grade(a.s) * 100);
      if (W > 480) {
        word((pct > 0 ? '+' : '') + pct + '%   碰撞 ' + a.hits, 102, 23, 12, '#fff');
        const cue = a.nextBend;
        if (cue && cue.meters < 190 && a.v > 6) {
          const txt = cue.side + '急彎' + (cue.meters >= 20 ? ' ' + cue.meters + ' m' : '');
          fill('#142022e8', 95, 29, 91, 20);
          word(txt, 140, 44, 12, '#ffe098', 'center');
        }
      } else word((pct > 0 ? '+' : '') + pct + '%', W - 10, 61, 12, '#fff', 'right');
    }
    set('note', tiltMsg || notice || hint);
    set('announcement', announcement(mode, a, tiltMsg, g));
    set('clock', a.t.toFixed(2) + ' s');
    if (mode === 'pause' || mode === 'end') {
      fill('#07131ee0', 0, 0.3 * H, W, 0.41 * H);
      word(
        a.done ? (a.record ? '新紀錄  ' : '完賽   ') + result(a).toFixed(2) + ' 秒' : '已暫停',
        W / 2,
        H * 0.475,
        23,
        '#ccfc8a',
        'center',
      );
      word(
        a.done
          ? '過門 ' +
              a.score +
              '   ·   碰撞 ' +
              a.hits +
              '   ·   最佳 ' +
              bestTime.toFixed(2) +
              ' 秒'
          : '按繼續回到賽道',
        W / 2,
        H * 0.596,
        14,
        '#fff',
        'center',
      );
    }
    if (mode === 'edit') {
      fill('#031520b8', 0, 0, W, H);
      word('拖曳按鍵調整位置', W / 2, 34, 17, '#d9ff81', 'center');
      set('stat', '排鍵');
      set('note', '按鍵需留間距');
      set('clock', '');
    }
  }
  find('.meter i').style.width = (100 * a.s) / rt.len + '%';
}
