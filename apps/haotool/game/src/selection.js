import { courses, courseMap, eventCourse, modeAfterTrackChange } from './courses.js';
import { events } from './events.js';
import { icon } from './icons.js';
import { kilometre, tw21Stages } from './mountainStages.js';
import { elevations } from './tw21Data.js';
import { trackData } from './world.js';

const tabs = { mountain: '山道計時', circuit: '自由與對決', special: '特色挑戰' };
export function groupOf(mode) {
  if (tw21Stages.has(mode)) return 'mountain';
  return mode === 'race' || mode === 'practice' ? 'circuit' : 'special';
}

const reliefMaps = new Map();
// Orthographic projection from the playable road, excluding the staging and runoff zones.
function relief(course) {
  if (reliefMaps.has(course.id)) return reliefMaps.get(course.id);
  const road = trackData(course.id);
  const stage = tw21Stages.get(course.id);
  const start = stage?.start ?? 0;
  const end = stage?.end ?? road.points.length - 1;
  const points = [];
  const step = Math.max(1, Math.ceil((end - start) / 460));
  for (let i = start; i < end; i += step) points.push(road.points[i]);
  points.push(road.points[end]);
  // Put the long axis of the mountain stage along the display.
  const angle = stage
    ? Math.atan2(points.at(-1).z - points[0].z, points.at(-1).x - points[0].x)
    : -0.32;
  const x = points.map((p) => Math.cos(angle) * p.x + Math.sin(angle) * p.z);
  const y = points.map((p) => (Math.cos(angle) * p.z - Math.sin(angle) * p.x) * 0.58 - p.y * 1.5);
  const width = Math.max(...x) - Math.min(...x);
  const height = Math.max(...y) - Math.min(...y);
  const scale = Math.min(356 / width, 129 / height);
  const centreX = Math.min(...x) + width / 2;
  const centreY = Math.min(...y) + height / 2;
  const xy = x.map((v, i) => [
    (195 + (v - centreX) * scale).toFixed(1),
    (78 + (y[i] - centreY) * scale).toFixed(1),
  ]);
  const marker = ([cx, cy], color) =>
    `<circle cx="${cx}" cy="${cy}" r="10" stroke="${color}" opacity=".64"/><circle cx="${cx}" cy="${cy}" r="5.5" fill="${color}" stroke="#071721" stroke-width="2"/>`;
  const svg = `<svg viewBox="0 0 390 170" fill="none" aria-hidden="true" class="relief">
   <path id="roadLine" d="M${xy.join('L')}${stage ? '' : 'Z'}"/>
   <g stroke-linejoin="round"><use href="#roadLine" y="11" stroke="#04101c" stroke-width="9"/>
   <use href="#roadLine" y="6" stroke="#227898" stroke-width="8"/>
   <use href="#roadLine" stroke="#0b3848" stroke-width="9"/>
   <use href="#roadLine" stroke="#77ffef" stroke-width="4.2"/></g>
   ${marker(xy[0], '#fff')}${stage ? marker(xy.at(-1), '#ff8837') : ''}
   </svg>`;
  reliefMaps.set(course.id, svg);
  return svg;
}

export function routePicker(preview, mode, best, density, flow) {
  const options = [...courses].sort((a, b) => Number(!!b.pointToPoint) - Number(!!a.pointToPoint));
  const cards = options.map((q) => {
    const { svg, km } = courseMap(q);
    return `<button data-action="preview-${q.id}" aria-pressed="${q === preview}">${svg}<span><strong>${q.name}</strong><small>${km}</small></span></button>`;
  });
  const next = modeAfterTrackChange(mode, preview.id);
  const record = best(preview.id, next);
  const cruise = next === 'practice' && density;
  const title = cruise ? '車流・' + flow[density] : events[next][0];
  const laps = preview.pointToPoint
    ? '單程'
    : next === 'practice'
      ? cruise
        ? '1 圈'
        : '不限圈數'
      : preview.laps + ' 圈';
  return `<h2>選擇賽道</h2><div class="routeDesk">
    <div class="routeFocus" aria-live="polite">
       <div class="routeHead"><div><small>${preview.tag}</small><strong>${preview.name}</strong></div>
         <div><b>${courseMap(preview).km}</b><span>${laps}${record ? ' · 最佳 ' + record : ''}</span></div></div>
       <div class="plot">${relief(preview)}</div>
       <div class="routeDesc">${preview.desc}</div>
       <button class="hot" data-action="track-${preview.id}">選用賽道<span>${title} ${icon('go')}</span></button>
    </div>
    <div role="group" aria-label="預覽路線" class="routeList">${cards.join('')}</div>
  </div>`;
}

function mountainCards(best, selected) {
  const cards = Array.from(tw21Stages.values(), (stage, i) => {
    const heights = elevations.slice(kilometre(stage.start), kilometre(stage.end) + 1);
    const min = Math.min(...heights);
    const range = Math.max(...heights) - min;
    const line = heights
      .map(
        (h, k) =>
          `${((200 * k) / (heights.length - 1)).toFixed(1)} ${(73 - (59 * (h - min)) / range).toFixed(1)}`,
      )
      .join('L');
    const record = best(stage.id);
    return `<button data-action="event-${stage.id}" aria-pressed="${stage.id === selected}">
      <small>${i ? 'SS 0' + i : 'FULL RUN'}<b>${stage.range}</b></small>
      <strong>${stage.name}</strong>
      <svg viewBox="0 0 200 92" aria-hidden="true" preserveAspectRatio="none">
        <defs><linearGradient id="alt${i}" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".64"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </linearGradient></defs>
        <path d="M${line}V92H0Z" fill="url(#alt${i})"/>
        <path d="M${line}" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke"/>
      </svg>
      <span>${Math.round(heights[0])} m → ${Math.round(heights.at(-1))} m</span>
      <em>${record ? '最佳 ' + record : stage.id === selected ? '已選取' : '選用賽段'} ${icon('right')}</em>
    </button>`;
  });
  return `<div class="stageHeader"><b>台 21 線</b> 天冷 → 長流<span>海拔剖面 · 分段等比縮放</span></div><div class="stageCards">${cards.join('')}</div>`;
}

export function modePicker({ tab, selected, circuit, best, flow, density }) {
  const groups = Object.entries(tabs).map(
    ([key, label]) =>
      `<button data-action="tab-${key}" aria-pressed="${key === tab}">${label}</button>`,
  );
  const header = `<h2>賽事模式</h2><div role="group" aria-label="賽事類別" class="raceTabs">${groups.join('')}</div>`;
  if (tab === 'mountain') return header + mountainCards(best, selected);
  const cards = Object.entries(events)
    .filter(([key]) => groupOf(key) === tab)
    .map(([key, [name, desc, glyph, code]]) => {
      const course = eventCourse(key, circuit.id);
      return `<button data-action="event-${key}" aria-pressed="${key === selected}">
        <small>${icon(glyph)} ${code}</small><strong>${name}</strong><span>${desc}</span>
        <em>${course.name} ${icon('right')}</em></button>`;
    });
  const traffic = flow.map(
    (label, i) =>
      `<button data-action="flow-${i}" aria-pressed="${density === i}">${label}</button>`,
  );
  return (
    header +
    `<div class="modeCards ${tab}">${cards.join('')}</div>` +
    (tab === 'circuit'
      ? `<div class="trafficLevel" role="group" aria-label="選用自由計時的車流量"><b>自由計時 · 車流量</b>${traffic.join('')}</div>`
      : '')
  );
}
