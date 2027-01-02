import test from 'node:test';
import assert from 'node:assert/strict';
import { cars, routes } from '../public/revuelto-drive/time-trial/catalog.js';
import { createRace, result, traceCap } from '../public/revuelto-drive/time-trial/race.js';
import { createRecords } from '../public/revuelto-drive/time-trial/records.js';
import { packGhost, unpackGhost, validTrack } from '../public/revuelto-drive/time-trial/ghost.js';
import { createLayout, names } from '../public/revuelto-drive/time-trial/layout.js';
import { createTilt } from '../public/revuelto-drive/time-trial/tilt.js';
import { createControls } from '../public/revuelto-drive/time-trial/controls.js';
import { clamp } from '../public/revuelto-drive/time-trial/math.js';

function finish({ car, route, wet }) {
  const race = createRace(car, route, wet);
  const { state } = race;
  // 固定控制器每 19 步修正方向，路線含車流時讓自動避讓接手。
  while (!state.done && state.t < 1700) {
    const gate = route.gates[state.passed];
    const target = gate && gate[0] - state.s < state.v * 1.25 ? gate[1] : 0;
    const dir =
      route.traffic || !gate ? 0 : clamp((target - state.x - 0.15 * state.u) * 1.72, -1, 1);
    for (let j = 0; j < 19 && !state.done; j++) race.step({ dir });
  }
  assert.equal(state.s, route.len);
  assert.equal(state.sectors.length, route.gates.length);
  return state;
}

function memory() {
  const data = new Map();
  return { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
}

test('所有車款、路線和乾濕地均可完賽，最佳成績與影車可獨立讀回', () => {
  assert.equal(new Set(cars.map((car) => car.id)).size, 6);
  assert.equal(new Set(routes.map((route) => route.id)).size, 10);
  const storage = memory(),
    records = createRecords(storage);
  for (const car of cars)
    for (const route of routes)
      for (const wet of [false, true]) {
        const config = { car, route, wet };
        assert.equal(records.best(config), undefined);
        const state = finish(config);
        assert.equal(
          state.trace.some((value) => Object.is(value, -0)),
          false,
        );
        assert.equal(records.save(config, state), '');
        const fresh = createRecords(storage);
        assert.equal(fresh.best(config)[3], result(state));
        assert.deepEqual(fresh.loadGhost(config), state.trace);
      }
});

const config = { car: cars[0], route: routes[0], wet: false };
test('舊版影車可讀取，損壞、超長或不符成績的存檔不能當作回放', () => {
  const state = finish(config),
    score = result(state);
  const valid = (p) => validTrack(p, config.route, config.car);
  const cap = traceCap(config.route);
  const legacy = JSON.stringify({ score, track: state.trace });
  assert.deepEqual(unpackGhost(legacy, score, cap, valid, 1), state.trace);
  const packed = packGhost(score, state.trace);
  const data = JSON.parse(packed);
  assert.equal(unpackGhost(packed, score + 1, cap, valid, 2), null);
  assert.equal(unpackGhost(packed, score, 6, valid, 2), null);
  assert.equal(unpackGhost(JSON.stringify({ ...data, c: data.c + 1 }), score, cap, valid, 2), null);
  assert.equal(unpackGhost(packed.slice(0, -1), score, cap, valid, 2), null);
});

test('停用儲存時仍保留當頁最佳成績，較慢成績不覆蓋紀錄', () => {
  const state = finish(config);
  const records = createRecords({
    getItem() {
      throw Error('disabled');
    },
  });
  assert.ok(records.save(config, state));
  const score = result(state);
  records.save(config, { ...state, t: state.t + 1 });
  assert.equal(records.best(config)[3], score);
  assert.deepEqual(records.loadGhost(config), state.trace);
});

test('車流擦撞導致物理位置短暫後退時，影車仍可儲存重播', () => {
  const { state, step } = createRace(config.car, config.route, false);
  let rolledBack = false;
  while (!state.done && state.t < 300) {
    const before = state.s;
    step({ dir: Math.floor(state.frame / 90) % 2 === 0 ? 0.5 : -0.5, gas: true }, false);
    if (state.s < before) rolledBack = true;
  }
  assert.ok(rolledBack && state.done);
  const storage = memory();
  assert.equal(createRecords(storage).save(config, state), '');
  assert.deepEqual(createRecords(storage).loadGhost(config), state.trace);
});

test('手動起跑、給油甩尾、煞車及碰撞冷卻', () => {
  const { step, state } = createRace(config.car, config.route, false);
  const advance = (input, count) => {
    for (let i = 0; i < count; i++) step({ dir: 0, ...input }, false);
  };
  advance({}, 20);
  assert.equal(state.s, 0);
  advance({ gas: true }, 180);
  advance({ gas: true, slide: true }, 30);
  assert.ok(state.drift > 0.5);
  const speed = state.v;
  advance({ brake: true }, 30);
  assert.ok(state.v < speed);
  for (let i = 0; i < 2; i++) {
    state.x = config.route.wall + 1;
    advance({}, 1);
  }
  assert.equal(state.hits, 1);
  assert.equal(result(state), state.t + 2);
});

test('手機直橫向和桌機按鍵均不重疊，重疊的舊設定會自動調整', () => {
  for (const [w, h] of [
    [320, 300],
    [390, 620],
    [530, 180],
    [844, 246],
    [1440, 788],
  ]) {
    const { settle, clash } = createLayout(w, h);
    for (const custom of [{}, { gas: [0.5, 0.5], slide: [0.5, 0.5] }]) {
      const pads = settle(custom);
      for (const name of names) {
        const [x, y, d] = pads[name];
        assert.ok(d >= 44 && x >= d / 2 && x <= w - d / 2 && y >= d / 2 && y <= h - d / 2);
        assert.equal(clash(name, pads[name], pads), false);
      }
    }
  }
});

test('三指同時轉向、給油與甩尾，取消其中一指不會鬆開油門', () => {
  const events = {};
  const target = {
    addEventListener: (k, fn) => {
      events[k] = fn;
    },
  };
  const buttons = Object.fromEntries(
    [...names, 'edit', 'flip', 'reset', 'cancel', 'save'].map((k) => [
      k,
      { style: {}, classList: { toggle() {} }, setPointerCapture() {} },
    ]),
  );
  const controls = createControls({
    buttons,
    target,
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0 }) },
    ui: { mode: 'run' },
    find: () => ({ style: {} }),
    tilt: { direction: () => null },
  });
  controls.resize({ width: 844, height: 246 });
  function event(key, pointerId, offset = 0) {
    const { left, top } = buttons[key].style;
    return {
      pointerId,
      pointerType: 'touch',
      clientX: parseFloat(left) + offset,
      clientY: parseFloat(top),
      preventDefault() {},
    };
  }
  buttons.stick.onpointerdown(event('stick', 1, 50));
  buttons.gas.onpointerdown(event('gas', 2));
  buttons.slide.onpointerdown(event('slide', 3));
  const input = controls.input();
  assert.ok(input.dir > 0.5 && input.gas && input.slide);
  events.pointercancel({ pointerId: 3 });
  assert.ok(controls.input().gas && !controls.input().slide);
  events.pointermove(event('slide', 2));
  assert.ok(controls.input().gas && controls.input().slide);
  controls.clear();
  assert.equal(controls.input().gas, false);
});

test('四個方向在 700 毫秒斷訊後不會沿用舊角度，逾時回到搖桿', async () => {
  let now = 0,
    read,
    timeout;
  const button = { setAttribute() {} };
  const device = {
    DeviceOrientationEvent: {},
    addEventListener: (_, f) => {
      read = f;
    },
    removeEventListener() {},
    orientation: 0,
    setTimeout(f) {
      assert.equal(this, device);
      timeout = f;
    },
    clearTimeout() {
      assert.equal(this, device);
    },
  };
  const tilt = createTilt({
    button,
    device,
    pause() {},
    message() {},
    refresh() {},
    clock: { now: () => now },
  });
  await button.onclick();
  for (const angle of [0, 90, 180, 270]) {
    device.orientation = angle;
    for (const gap of [699, 700, 701, 800, 900, 901, 2499]) {
      now += 3000;
      read({ beta: 0, gamma: 0 });
      now += 100;
      read({ beta: 24, gamma: 24 });
      assert.ok(Math.abs(tilt.direction()) > 0.6);
      now += gap;
      if (gap >= 700) assert.equal(tilt.direction(), null);
      read({ beta: 12, gamma: 12 });
      if (gap >= 700) assert.equal(tilt.direction(), 0);
      else assert.ok(Math.abs(tilt.direction()) > 0);
    }
  }
  now += 2500;
  timeout();
  assert.equal(tilt.direction(), null);
  assert.equal(button.textContent, '傾斜');
});
