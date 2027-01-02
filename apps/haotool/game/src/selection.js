import { courses, courseMap, eventCourse, modeAfterTrackChange } from './courses.js';
import { events } from './events.js';
import { eventArt, circuitMark } from './eventArt.js';
import { icon } from './icons.js';
import { kilometre, tw21Stages } from './mountainStages.js';
import { elevations } from './tw21Data.js';
import { trackData } from './world.js';

const check =
  '<svg class="pickCheck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l4.6 4.6L19 7"/></svg>';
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
  // Include the precise split samples even when the preview is decimated.
  const step = stage ? 5 : Math.max(1, Math.ceil((end - start) / 460));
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
    `<circle cx="${cx}" cy="${cy}" r="7" fill="${color}" stroke="#090c12" stroke-width="3"/>`;
  const splits = stage
    ? stage.gates
        .slice(0, -1)
        .map((index, i) => {
          const [x, y] = xy[(index - start) / step];
          const above = Number(y) > 70;
          const labelY = Math.round(Number(y)) + (above ? -36 : 49);
          return `<g class="splitPin">
            <line x1="${x}" y1="${y}" x2="${x}" y2="${labelY + (above ? 7 : -22)}" stroke="white"/>
            ${marker([x, y], '#fff')}
            <text x="${x}" y="${labelY}" text-anchor="middle" fill="white">${stage.km[i]}K</text>
          </g>`;
        })
        .join('')
    : '';
  const svg = `<svg viewBox="0 0 390 160" fill="none" aria-hidden="true" class="relief">
    <path id="roadLine" d="M${xy.join('L')}${stage ? '' : 'Z'}" pathLength="1000" />
    <use href="#roadLine" stroke="var(--ice)" stroke-width="4.5"/>
    <use class="tracer" href="#roadLine" stroke="white" stroke-width="5.5" stroke-dasharray="38 962"/>
    ${splits}
    ${marker(xy[0], 'var(--ice)')}${stage ? marker(xy.at(-1), '#fff') : ''}
   </svg>`;
  reliefMaps.set(course.id, svg);
  return svg;
}

export function routePicker(preview, mode, best, density, flow) {
  const options = [...courses].sort((a, b) => Number(!!b.pointToPoint) - Number(!!a.pointToPoint));
  const cards = options.map((q) => {
    const { svg, km } = courseMap(q);
    return `<button data-action="preview-${q.id}" aria-pressed="${q === preview}">${svg}<span><strong>${q.name}</strong><small>${km}</small></span>${q === preview ? check : ''}</button>`;
  });
  const next = modeAfterTrackChange(mode, preview.id);
  const record = best(preview.id, next);
  const recordLabel =
    next === 'race' ? '零碰撞全程' : preview.pointToPoint ? '全程最佳' : '單圈最佳';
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
       <div class="routeScene">
         ${eventArt(preview)}
         <div class="routeHead">
           <div><strong>${preview.name}</strong><span><b>${courseMap(preview).km}</b> ${laps}</span></div>
           <div class="plot">${relief(preview)}</div>
         </div>
         <div class="routeDesc">${record ? `${recordLabel} <b>${record}</b>` : preview.desc}</div>
       </div>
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
    const profile = heights.map((h, k) => [
      ((200 * k) / (heights.length - 1)).toFixed(1),
      (73 - (59 * (h - min)) / range).toFixed(1),
    ]);
    const line = profile.join('L');
    const markers = stage.km
      .slice(0, -1)
      .map((k) => {
        const [x, y] = profile[k];
        return `<path d="M${x} ${y}V92" stroke="currentColor" stroke-dasharray="3 3" opacity=".6"/>
       <circle cx="${x}" cy="${y}" r="4" stroke="#090c12" stroke-width="1.5" fill="#fff"/>`;
      })
      .join('');
    const record = best(stage.id);
    return `<button data-action="event-${stage.id}" aria-pressed="${stage.id === selected}">
      <small>${stage.range}${stage.id === selected ? check : ''}</small>
      <strong>${stage.name}</strong>
      <svg viewBox="0 0 200 92" aria-hidden="true" preserveAspectRatio="none">
        <defs><linearGradient id="alt${i}" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".64"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </linearGradient></defs>
        <path d="M${line}V92H0Z" fill="url(#alt${i})"/>
        <path d="M${line}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
        ${markers}
      </svg>
      <span>${Math.round(heights[0])} m → ${Math.round(heights.at(-1))} m</span>
      <em>${record ? '最佳 ' + record : stage.id === selected ? '已選取' : '選用賽段'} ${icon('right')}</em>
    </button>`;
  });
  return `<div class="stageHeader"><b>台21線</b> 天冷 → 長流<span>海拔走勢 · 白點為計時站</span></div><div class="stageCards">${cards.join('')}</div>`;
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
    .map(([key, [name, desc, glyph]]) => {
      const course = eventCourse(key, circuit.id);
      const active = key === selected;
      const laps = key === 'practice' ? (density ? '1 圈' : '不限圈數') : course.laps + ' 圈';
      const label = tab === 'circuit' ? course.name + ' · ' + laps : icon(glyph) + course.name;
      return `<button data-action="event-${key}" aria-pressed="${active}">
        ${eventArt(course)}
        <small>${label}${active ? check : ''}</small>
        ${tab === 'circuit' ? circuitMark(key) : ''}
        <strong>${name}</strong><span class="modeDesc">${desc}</span>
      </button>`;
    });
  const traffic = flow.map(
    (label, i) =>
      `<button data-action="flow-${i}" aria-pressed="${density === i}">${density === i ? check : ''}${label}</button>`,
  );
  return (
    header +
    `<div class="modeCards ${tab}">${cards.join('')}</div>` +
    (tab === 'circuit'
      ? `<div class="trafficLevel" role="group" aria-label="選用自由計時的車流量"><b>自由計時 · 車流量</b>${traffic.join('')}</div>`
      : '')
  );
}
