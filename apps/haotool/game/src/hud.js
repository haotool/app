/* global Path2D, document */
import { railClock, stops } from './railRun.js';
import { proximity, drawRadar } from './radar.js';
import { flashPhase } from './lighting.js';
import { paceNotes, turnInfo } from './pacenotes.js';
import { driftStart, driftEnd, gates, driftLabel } from './drift.js';
import { windText } from './wind.js';
import { liveTarget } from './stars.js';
import { timedStage } from './stage.js';
import { elevations } from './tw21Data.js';
import { sectorName } from './courses.js';
import { clamp, wrap, angle } from './road.js';
export const $ = (id) => document.getElementById(id);
export const pad = (v, n = 2) => String(Math.floor(v)).padStart(n, '0');
export const clock = (t) => pad(t / 60) + ':' + pad(t % 60) + '.' + pad((t * 1000) % 1000, 3);
function drawCar(g) {
  g.beginPath();
  g.moveTo(0, -26);
  g.lineTo(19, 18);
  g.lineTo(0, 8);
  g.lineTo(-19, 18);
  g.closePath();
  g.strokeStyle = '#090c12';
  g.lineWidth = 7;
  g.lineJoin = 'round';
  g.stroke();
  g.fillStyle = '#dfff52';
  g.fill();
}

// Long, open stages use a heading-up navigation window. Draw a bounded slice of
// the actual centreline, so the route remains legible even on small touchscreens.
function followStage(g, road, stage, s, others) {
  const start = Math.max(stage.start, Math.floor(s.index - 130 / road.spacing));
  const end = Math.min(stage.end, Math.ceil(s.index + 490 / road.spacing));
  const scale = 0.68;
  const project = (p) => [(p.x - s.x) * scale, (p.z - s.z) * scale];
  g.save();
  g.translate(230, 222);
  g.save();
  g.rotate(-s.a);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  for (let i = start; i <= end; i++) {
    const p = road.points[i];
    g.lineTo((p.x - s.x) * scale, (p.z - s.z) * scale);
  }
  g.lineWidth = 27;
  g.strokeStyle = '#090c12e0';
  g.stroke();
  g.lineWidth = 15;
  g.strokeStyle = '#eef1f5';
  g.stroke();
  for (const gate of stage.gates) {
    if (gate < start || gate > end) continue;
    g.beginPath();
    g.arc(...project(road.points[gate]), 14, 0, Math.PI * 2);
    g.fillStyle = gate === stage.end ? '#ffa052' : '#dfff52';
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#090c12';
    g.stroke();
  }
  for (const o of others) {
    if (o.finished) continue;
    g.beginPath();
    g.arc(...project(o), 10, 0, Math.PI * 2);
    g.fillStyle = '#74baff';
    g.fill();
  }
  g.restore();
  g.scale(1.45, 1.45);
  drawCar(g);
  g.restore();
}
function overviewMap(road, stage, drift) {
  const points = drift
    ? road.points.slice(driftStart, driftEnd + 1)
    : stage
      ? road.points.slice(stage.start, stage.end + 1)
      : road.points;
  const x = points.map((p) => p.x),
    z = points.map((p) => p.z);
  const bounds = (a) => [(Math.max(...a) + Math.min(...a)) / 2, Math.max(...a) - Math.min(...a)];
  const [cx, w] = bounds(x),
    [cz, h] = bounds(z);
  const k = Math.min(400 / w, 262 / h);
  const loc = (p) => [230 + (p.x - cx) * k, 160 + (p.z - cz) * k];
  const path = new Path2D();
  for (let i = 0; i < points.length; i += 3) path.lineTo(...loc(points[i]));
  if (stage || drift) path.lineTo(...loc(points.at(-1)));
  else path.closePath();
  const bg = document.createElement('canvas');
  bg.width = 460;
  bg.height = 320;
  const ink = bg.getContext('2d');
  ink.lineJoin = 'round';
  ink.strokeStyle = '#090c12da';
  ink.lineWidth = 19;
  ink.stroke(path);
  ink.strokeStyle = '#e2e6ed';
  ink.lineWidth = 10;
  ink.stroke(path);
  const [sx, sy] = loc(points[0]);
  ink.fillStyle = '#fff';
  ink.fillRect(sx - 10, sy - 5, 20, 10);
  if (stage || drift)
    for (const j of drift ? gates : stage.gates) {
      const [x, y] = loc(road.points[j]);
      ink.beginPath();
      ink.arc(x, y, 12, 0, Math.PI * 2);
      ink.fillStyle = j === (drift ? driftEnd : stage.end) ? '#ffa052' : '#f5f7fc';
      ink.strokeStyle = '#090c12';
      ink.lineWidth = 5;
      ink.fill();
      ink.stroke();
    }
  return { bg, loc };
}

export function createHUD(road, event) {
  const stage = timedStage(event),
    drift = event === 'drift';
  $('delta').classList.remove('faster', 'slower', 'closing');
  const revArc = $('rpmbar');
  const map = $('map'),
    g = map.getContext('2d');
  const overview = stage?.pointToPoint ? null : overviewMap(road, stage, drift);
  const cues = event === 'speed' ? [] : paceNotes(road, drift ? driftEnd : stage?.end);
  let radarActive = false,
    lastMap = -1;
  const label = (id, v) => {
    if ($(id).textContent !== v) $(id).textContent = v;
  };
  return function hud(s, game, r) {
    const { lap, elapsed, gate, valid, best, race, count, place } = r;
    const ix = wrap(Math.round(s.index), road.n);
    if (!r.sprint && (Math.abs(lastMap - s.time) > 0.05 || (radarActive && !game.radar))) {
      lastMap = s.time;
      g.clearRect(0, 0, 460, 320);
      const nearby = race && game.radar && proximity(s, game.others, radarActive);
      radarActive = !!nearby?.length;
      if (radarActive) drawRadar(g, nearby);
      else if (stage?.pointToPoint) followStage(g, road, stage, s, game.others);
      else {
        const { bg, loc } = overview;
        g.drawImage(bg, 0, 0);
        if (r.rail)
          for (const [i, row] of r.rail.arrivals.entries()) {
            g.beginPath();
            g.arc(...loc(road.points[stage.gates[i]]), 16, 0, Math.PI * 2);
            g.fillStyle = row.margin >= 0 ? '#dfff52' : '#ff6b5b';
            g.fill();
            g.lineWidth = 4;
            g.strokeStyle = '#07131e';
            g.stroke();
          }
        if (r.cruise)
          for (const o of game.traffic || []) {
            g.beginPath();
            g.arc(...loc(o), 6, 0, Math.PI * 2);
            g.fillStyle = o.oncoming ? '#c93863' : '#0878bd';
            g.fill();
          }
        for (const [i, o] of game.others.entries()) {
          if (o.finished) continue;
          g.beginPath();
          g.arc(...loc(o), 9, 0, Math.PI * 2);
          g.fillStyle = ['#74baff', '#d3aaff', '#ff9c55'][i];
          g.fill();
        }
        g.save();
        g.translate(...loc(s));
        g.rotate(s.a);
        drawCar(g);
        g.restore();
      }
    }
    const stats = $('telemetry'),
      show = r.sprint || r.traffic || (game.phase === 'replay' && r.stage);
    stats.hidden = !show;
    if (show) {
      if (r.sprint) {
        const sp = r.sprint;
        label(
          'telemetry',
          sp.marks
            .map((v, i) => ['0–100  ', '0–200  ', '400 M  '][i] + (v ? v.toFixed(2) + ' s' : '—'))
            .join('\n') +
            '\nMAX  ' +
            sp.max.toFixed(1),
        );
      } else if (r.stage) {
        label(
          'telemetry',
          [0, 1, 2]
            .map(
              (i) =>
                (r.rail ? stops[i] : 'KM ' + (stage.km?.[i] ?? i + 1)) +
                '  ' +
                (r.marks[i] ? (r.marks[i] - (r.marks[i - 1] || 0)).toFixed(2) + ' s' : '—'),
            )
            .join('\n'),
        );
      } else
        label(
          'telemetry',
          (r.traffic.twoWay ? '會車  ' : '超車  ') +
            r.traffic.passes +
            (r.traffic.following ? '  跟車' : ''),
        );
    }
    label(
      'lap',
      game.phase === 'replay'
        ? 'REPLAY'
        : r.driftRun
          ? Math.max(0, Math.round((driftEnd - s.index) * road.spacing)) + ' M'
          : r.stage
            ? Math.max(
                0,
                Math.round(
                  ((r.rail && valid ? (stage.gates[r.marks.length] ?? stage.end) : stage.end) -
                    s.index) *
                    road.spacing,
                ),
              ) + ' M'
            : r.sprint
              ? Math.max(0, Math.round(5000 - r.sprint.distance)) + ' M'
              : r.traffic
                ? 'L' + lap + '/' + r.laps
                : race
                  ? 'P' + place + '/4  L' + lap + '/' + r.laps
                  : 'LAP ' + pad(lap),
    );
    const clean =
      race &&
      game.phase === 'run' &&
      !s.hits &&
      !r.contacts &&
      valid &&
      r.splits.every((l) => l.valid);
    $('lap').classList.toggle('cleanRun', !!clean);
    const deadline = r.rail && game.phase === 'run' && valid ? r.rail.deadline : null;
    if (deadline != null && r.marks.length < 3) {
      const remaining = deadline - elapsed;
      label('timer', (remaining < 0 ? '+' : '') + Math.abs(remaining).toFixed(2) + ' s');
      $('timer').classList.toggle('closing', remaining < 5);
    } else {
      label('timer', clock(elapsed));
      $('timer').classList.remove('closing');
    }
    $('progress').style.width =
      clamp(
        r.driftRun
          ? (s.index - driftStart) / (driftEnd - driftStart)
          : r.stage
            ? (s.index - stage.start) / (stage.end - stage.start)
            : r.sprint
              ? r.sprint.distance / 5000
              : (s.index - (lap - 1) * road.n) / road.n,
      ) *
        100 +
      '%';
    label('speed', String(Math.round(s.speed)));
    label('gear', s.gear);
    label('mode', s.mode.toUpperCase());
    label('rpmtext', s.ev ? 'EV  ' + Math.round(s.power) + ' kW' : Math.round(s.rpm) + ' RPM');
    label('pct', s.iceOnly ? 'RWD' : Math.round(s.soc * 100) + '%');
    $('soc').style.width = s.soc * 100 + '%';
    // SVG pathLength normalises the same sweep for engine rpm and EV output.
    const load = clamp(s.ev ? s.power / 140 : s.rpm / s.redlineRpm);
    revArc.style.strokeDashoffset = String(100 - load * 100);
    revArc.classList.toggle('redline', !s.ev && (load > 0.88 || s.upshiftCue));
    const on = s.signal && flashPhase(s) < 0.5;
    const lamps = $('lampHUD');
    const lampsText = [
      on && s.signal !== 1 ? '◀' : '',
      s.high ? '遠燈' : s.lights ? '近燈' : s.parking ? '定位燈' : '',
      s.stopLight ? '煞車' : '',
      on && s.signal !== -1 ? '▶' : '',
    ]
      .filter(Boolean)
      .join('  ');
    if (lamps.textContent !== lampsText) {
      lamps.hidden = !lampsText;
      lamps.textContent = lampsText;
      lamps.className = s.high ? 'high' : s.stopLight ? 'stop' : '';
    }
    label(
      'status',
      s.upshiftCue
        ? '↑ SHIFT'
        : game.auto
          ? '巡航'
          : s.launch
            ? 'LAUNCH'
            : s.reverse && s.ev && s.soc < 0.035
              ? '低電量'
              : s.hold
                ? 'HOLD'
                : s.absActive
                  ? 'ABS'
                  : s.escActive
                    ? 'ESC'
                    : s.tcsActive
                      ? 'TCS'
                      : s.manual
                        ? 'MANUAL'
                        : s.reverse
                          ? 'REVERSE'
                          : s.ev
                            ? 'EV'
                            : 'AUTO',
    );
    const showDrift = r.driftRun || s.combo > 0 || s.drift > 0.2;
    $('slide').hidden = !showDrift;
    if (showDrift) {
      const score = r.driftRun
        ? driftLabel(r.driftRun, valid)
        : 'DRIFT  ' + Math.floor(s.driftScore);
      label('slide', score + '  ×' + (1 + clamp(s.combo / 3)).toFixed(1));
      const tint = r.driftRun && valid && r.driftRun.gap > 0 ? 'ahead' : '';
      if ($('slide').dataset.pace !== tint) $('slide').dataset.pace = tint;
    }
    const wrong = Math.abs(angle(s.a - road.at(s.index).a)) > 1.71 && s.speed > 12;
    const cue = $('nextTurn');
    const next =
      s.g > 0 &&
      game.phase === 'run' &&
      !count &&
      !wrong &&
      !r.sprint &&
      turnInfo(cues[ix], s.speed, s.wet);
    cue.hidden = !next;
    if (next) {
      const arrow = $('bendDirection');
      const direction = next.right ? '右彎' : '左彎';
      if (arrow.getAttribute('aria-label') !== direction)
        arrow.setAttribute('aria-label', direction);
      label('bendDistance', next.text);
      label('bendSequence', next.then);
      if (cue.dataset.risk !== next.risk) cue.dataset.risk = next.risk;
    }
    const guide = road.guide[wrap(ix + (s.wet ? 13 : 8), road.n)] * (s.wet ? 0.75 : 0.87) * 3.6;
    const warn =
      r.traffic?.alert ||
      (wrong
        ? '逆向行駛'
        : !r.sprint && s.speed > guide && s.assist && !s.reverse
          ? '減速  ·  ' + Math.round(guide) + ' km/h'
          : s.rumble > 0.5
            ? '注意路肩'
            : '');
    $('delta').classList.toggle('closing', !!warn || (deadline != null && deadline - elapsed < 5));
    const target = r.pointToPoint && stage.targets[r.targets.length];
    const distance = target && Math.round((target.index - s.index) * road.spacing);
    const gateHint =
      target && distance >= 0 && distance < 210
        ? (target.offset < 0 ? '左門 ' : '右門 ') + target.label + ' · ' + distance + ' m'
        : '';
    const pace =
      (r.timeTrial || r.summit) &&
      r.paceGap != null &&
      valid &&
      !warn &&
      !gateHint &&
      game.phase === 'run';
    if (r.timeTrial || r.summit) {
      $('delta').classList.toggle('faster', pace && r.paceGap <= 0);
      $('delta').classList.toggle('slower', pace && r.paceGap > 0);
    }
    label(
      'delta',
      game.phase === 'replay'
        ? (r.freeze ? '已暫停' : r.rate + '×') + '  ' + clock(r.cursor)
        : count > 0
          ? String(Math.ceil(count))
          : warn ||
            gateHint ||
            (pace
              ? '個人最佳  ' +
                (r.paceGap <= 0 ? '快 ' : '慢 ') +
                Math.abs(r.paceGap).toFixed(2) +
                ' 秒'
              : !valid
                ? r.pointToPoint
                  ? '本段無效'
                  : '本圈無效'
                : r.rail
                  ? railClock(r.rail, elapsed, s.hits)
                  : r.wind
                    ? windText(r, s)
                    : r.stars
                      ? liveTarget(r)
                      : r.sprint
                        ? r.sprint.time
                          ? ''
                          : '按住油門起跑'
                        : r.pointToPoint
                          ? sectorName(road.course, ix) +
                            ' · 海拔 ' +
                            Math.round(elevations[0] + s.y) +
                            ' m'
                          : s.launch
                            ? '待發  踩油門後鬆開煞車'
                            : ''),
    );
    label(
      'hint',
      game.phase === 'replay'
        ? '← → 跳轉  ↑ ↓ 速度  空白鍵 暫停  Esc 返回'
        : s.g < 1
          ? !s.ready
            ? (s.turbo || s.iceOnly || s.gtb ? '' : 'I 掀蓋，') + '踩住煞車按 Enter 啟動'
            : s.reverse
              ? '倒車  W 加速  S 煞車'
              : '踩住煞車按 E 入檔'
          : s.hold
            ? 'Caps Lock 解除駐車保持'
            : r.sprint
              ? 'V MAX  /  5 KM'
              : s.speed < 1 && elapsed < 1
                ? 'W 加速  S 煞車  A / D 轉向  C 視角'
                : r.driftRun
                  ? '甩尾  ' + (r.best ? 'BEST ' + r.best + ' 分' : '入彎輕點空白鍵')
                  : r.pointToPoint
                    ? '命中 ' +
                      r.targets.filter(Boolean).length +
                      '/3 · 挑戰 ' +
                      clock(Math.max(0, r.adjusted)) +
                      (r.adjustedBest ? ' · BEST ' + clock(r.adjustedBest) : '')
                    : best
                      ? 'BEST   ' + clock(best)
                      : road.course === 'ridge'
                        ? 'S' + Math.min(gate + 1, 3) + ' / 3'
                        : '往 ' + sectorName(road.course, ix),
    );
  };
}
