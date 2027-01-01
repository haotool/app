import { cars, routes } from './catalog.js';
import { clamp } from './math.js';
import { createRace, STEP } from './race.js';
import { sampleGhost } from './ghost.js';
import { createRecords } from './records.js';
import { createControls } from './controls.js';
import { createTilt } from './tilt.js';
import { createRenderer } from './renderer.js';

const root = document.getElementById('rdv26');
const find = (selector) => root.querySelector(selector);
const canvas = find('canvas');
const buttons = Object.fromEntries(
  Array.from(root.querySelectorAll('[data-k]'), (el) => [el.dataset.k, el]),
);
const set = (id, val) => {
  const el = find('#' + id);
  if (el.textContent !== val) el.textContent = val;
};

const renderer = createRenderer(canvas, find, set);
const records = createRecords({
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
});
const config = { car: cars[0], route: routes[0], wet: false };
const ui = {
  mode: 'view',
  view: 0,
  auto: true,
  mirror: true,
  insideZ: false,
  notice: '',
  showGhost: true,
  tiltMsg: '',
};
let race,
  bestTime,
  replay,
  viewport,
  job,
  last,
  acc = 0,
  messageTimer;
const tilt = createTilt({
  button: buttons.tilt,
  pause,
  refresh: () => controls.pressed(),
  message,
  timers: { setTimeout, clearTimeout },
});
const controls = createControls({
  buttons,
  canvas,
  find,
  ui,
  change,
  getState: () => race.state,
  tilt,
});
function message(value) {
  clearTimeout(messageTimer);
  ui.tiltMsg = value;
  set('note', value);
  messageTimer = setTimeout(() => {
    ui.tiltMsg = '';
    if (ui.mode !== 'run') draw();
  }, 2600);
}
function resetRace() {
  const row = records.best(config);
  bestTime = row?.[3];
  replay = null;
  race = createRace(config.car, config.route, config.wet, row);
}
function draw(input = controls.input()) {
  if (!viewport) return;
  if (ui.mode === 'run') controls.pressed(input);
  const ghost = ui.showGhost ? sampleGhost(replay, race.state.t) : null;
  renderer.render({
    ...ui,
    config,
    state: race.state,
    geometry: race.road,
    viewport,
    ghost,
    input,
    tilting: tilt.direction() !== null,
    bestTime,
  });
}
function syncButtons() {
  const { mode, auto } = ui;
  const garage = mode === 'view',
    editing = mode === 'edit',
    running = mode === 'run';
  buttons.start.textContent =
    { view: '試跑', run: '暫停', pause: '繼續', end: '再試' }[mode] ?? '試跑';
  buttons.garage.textContent = garage ? '轉車身' : '車庫';
  buttons.garage.hidden = running;
  buttons.auto.textContent = auto ? '自動油門' : '手動油門';
  buttons.cab.hidden = !config.car.cockpit;
  buttons.cab.textContent = ui.insideZ ? '追車' : '座艙';
  buttons.wet.textContent = config.wet ? '濕地' : '乾地';
  for (const [name, value] of Object.entries({
    auto,
    mirror: ui.mirror,
    cab: ui.insideZ,
    wet: config.wet,
    ghost: ui.showGhost,
  }))
    buttons[name].setAttribute('aria-pressed', String(value));
  buttons.retry.hidden = mode !== 'pause';
  find('header').hidden = !garage;
  find('#config').hidden = !garage;
  find('#action').hidden = editing;
  find('#setup').hidden = !editing;
  find('.pads').hidden = !editing && !running;
  find('.pads').classList.toggle('edit', editing);
}
function change(next) {
  cancelAnimationFrame(job);
  controls.clear();
  ui.mode = next;
  acc = 0;
  if (next === 'run') {
    ui.notice = '';
    tilt.reset();
    if (!race.state.frame) replay = records.loadGhost(config);
  }
  if (next === 'end' || next === 'view') ui.tiltMsg = '';
  syncButtons();
  resize();
  if (viewport) controls.setPads();
  draw();
  if (next === 'run') {
    last = performance.now();
    job = requestAnimationFrame(loop);
  }
}
function loop(now) {
  if (ui.mode !== 'run') return;
  acc += clamp((now - last) / 1000, 0, 0.18);
  last = now;
  const input = controls.input();
  while (acc >= STEP && !race.state.done) {
    race.step(input, ui.auto);
    acc -= STEP;
  }
  if (race.state.done) {
    ui.notice = records.save(config, race.state);
    bestTime = records.best(config)?.[3];
    change('end');
    return;
  }
  draw(input);
  job = requestAnimationFrame(loop);
}
function pause() {
  if (ui.mode === 'run') change('pause');
  else controls.clear();
}
function resize() {
  const { width, height } = canvas.getBoundingClientRect();
  if (width < 1 || height < 1) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1300000 / (width * height)));
  if (width === viewport?.width && height === viewport.height && dpr === viewport.dpr) return;
  viewport = { width, height, dpr };
  renderer.resize(viewport);
  controls.resize(viewport);
  draw();
}
function begin() {
  controls.wakeSound();
  change('run');
}
buttons.retry.onclick = () => {
  if (ui.mode === 'pause') {
    resetRace();
    begin();
  }
};
buttons.start.onclick = () => {
  if (ui.mode === 'run') {
    pause();
    return;
  }
  if (ui.mode === 'end') resetRace();
  begin();
};
buttons.garage.onclick = () => {
  if (ui.mode === 'run' || ui.mode === 'edit') return;
  ui.notice = '';
  if (ui.mode === 'view') ui.view = (ui.view + 1) % 6;
  else resetRace();
  change('view');
};
function configure(patch) {
  if (ui.mode !== 'view') return;
  Object.assign(config, patch);
  ui.notice = '';
  resetRace();
  syncButtons();
  draw();
}
function bindSelect(name, items, key) {
  const select = buttons[name];
  for (const item of items) select.add(new Option(item.label, String(item.id)));
  select.value = String(config[key].id);
  select.onchange = () => {
    const selected = items.find((entry) => String(entry.id) === select.value);
    if (selected && ui.mode === 'view') configure({ [key]: selected });
    else select.value = String(config[key].id);
  };
}
bindSelect('model', cars, 'car');
bindSelect('track', routes, 'route');
buttons.wet.onclick = () => configure({ wet: !config.wet });
buttons.help.onclick = () => find('dialog').showModal();
function bindToggle(name, key, yes, no) {
  buttons[name].onclick = () => {
    ui[key] = !ui[key];
    const feedback = ui[key] ? yes : no;
    if (ui.mode === 'view') ui.notice = feedback;
    else message(feedback);
    syncButtons();
    draw();
  };
}
bindToggle('auto', 'auto', '自動加速與避讓', '手動給油，鬆開滑行');
bindToggle('mirror', 'mirror', '後視鏡已開', '後視鏡已關');
bindToggle('cab', 'insideZ', '座艙視角', '追車視角');
bindToggle('ghost', 'showGhost', '顯示最佳影車', '影車已關閉');
window.addEventListener('blur', pause);
window.addEventListener('pagehide', pause);
window.matchMedia('(orientation: landscape)').addEventListener('change', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
resetRace();
new ResizeObserver(resize).observe(canvas);
change('view');
