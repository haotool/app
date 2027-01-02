import { TouchPads } from '../game/src/controls.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vehicles, vehicleFor } from '../game/src/vehicles.js';
import { courses, runway, courseFor, modeAfterTrackChange } from '../game/src/courses.js';
import { trackData } from '../game/src/world.js';
import { Road } from '../game/src/road.js';
import { Session } from '../game/src/session.js';
import { driver } from '../game/src/sim.js';
import { events, invitation, routeEntry, driveAddress } from '../game/src/events.js';
import { Ghost } from '../game/src/ghost.js';
import { readFileSync } from 'node:fs';

test('所有車款與遊戲模式的分享連結留在根站，重新開啟可還原設定', () => {
  assert.equal(vehicles.length, 11);
  assert.equal(courses.length, 10);
  assert.equal(Object.keys(events).length, 14);
  const track = {
    tw21: 'tw21',
    'tw21-rise': 'tw21',
    'tw21-bends': 'tw21',
    'tw21-valley': 'tw21',
    rail: 'ali',
    wind: 'west',
    stars: 'cape',
    summit: 'hehuan',
    coast: 'taiwan',
    traffic: 'freeway',
    drift: 'beiyi',
  };
  let count = 0;
  for (const car of vehicles)
    for (const mode of Object.keys(events)) {
      const applicable = ['practice', 'race'].includes(mode)
        ? courses.filter((q) => !q.pointToPoint)
        : [mode === 'speed' ? runway : courseFor(track[mode])];
      for (const course of applicable) {
        const u = new URL(invitation(course, mode, car, 2).url);
        assert.equal(u.origin + u.pathname, 'https://haotool.org/revuelto-drive/');
        const restored = routeEntry(u.searchParams, 'east', 'rail');
        assert.equal(restored.mode, mode);
        assert.equal(restored.course.id, course.id);
        assert.equal(u.searchParams.get('car'), car.id);
        assert.equal(u.searchParams.get('flow'), mode === 'practice' ? '2' : null);
        assert.equal(driveAddress(u.href, course, mode, car, 2), u.href);
        count++;
      }
    }
  assert.equal(count, 330);
});
test('西濱雙圈使用 Emira，完賽後可重播且不會改變成績', () => {
  const course = courseFor('west');
  const session = new Session(
    new Road(trackData(course.id)),
    true,
    false,
    course,
    vehicleFor('emira'),
  );
  assert.equal(session.others.length, 3);
  for (let i = 0; i < 120 * 650 && !session.done; i++) session.step(driver(session.car, 0, 0.8));
  assert.equal(session.done, true);
  assert.equal(session.splits.length, 2);
  const time = session.total;
  assert.ok(time > 0 && session.frames.length > 1);
  session.cursor = 0;
  session.freeze = false;
  session.rate = 1;
  const replay = session.replay(0.4);
  assert.notEqual(replay.car, session.car);
  assert.equal(session.total, time);
});
test('極速測試從靜止起跑並通過 5000 公尺終點', () => {
  const run = new Session(new Road(trackData('speed')), false, false, runway, vehicles[0]);
  for (let i = 0; i < 120 * 100 && !run.done; i++) run.step({ gas: 1, turn: 0, brake: 0 });
  assert.ok(run.done && run.sprint.distance >= 5000);
  assert.equal(run.sprint.marks.length, 3);
});
test('PWA 捷徑都可直接在子目錄開啟', () => {
  const manifest = JSON.parse(
    readFileSync(new URL('../game/art/manifest.webmanifest', import.meta.url)),
  );
  assert.equal(manifest.scope, './');
  for (const shortcut of manifest.shortcuts) {
    const url = new URL(shortcut.url, 'https://haotool.org/revuelto-drive/');
    assert.equal(url.pathname, '/revuelto-drive/');
    assert.ok(vehicles.some((v) => v.id === url.searchParams.get('car')));
  }
});
test('損壞的影車資料不進入繪圖流程', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: () => JSON.stringify({ time: 5, rows: [[0], null, [0]] }) },
    });
    assert.equal(new Ghost(false).pose(0.1), null);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('官網指定路線優先於本機設定，離開限定賽事時恢復自由計時', () => {
  const pick = (query) => routeEntry(new URLSearchParams(query), 'east', 'rail');
  assert.equal(pick('track=west').mode, 'practice');
  assert.equal(pick('event=wind&track=ali').course.id, 'west');
  assert.equal(pick('event=constructor').mode, 'practice');
  assert.equal(pick('event=speed').course, runway);
  assert.equal(modeAfterTrackChange('traffic', 'freeway'), 'traffic');
  assert.equal(modeAfterTrackChange('traffic', 'ali'), 'practice');
  assert.equal(modeAfterTrackChange('race', 'west'), 'race');
  assert.equal(modeAfterTrackChange('drift', 'beiyi'), 'practice');
});

test('甩尾被系統中斷時，油門與轉向維持按住，所有手指離開後不殘留輸入', () => {
  const button = (key) => ({ dataset: { key }, classList: { add() {}, remove() {} } });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    const pads = new TouchPads();
    pads.begin(1, button('KeyW'));
    pads.begin(2, button('Space'));
    pads.begin(3, button('KeyA'));
    assert.equal(pads.endPointer({ type, pointerId: 2 }), 'Space');
    assert.equal(pads.held('Space'), false);
    assert.equal(pads.pressure('KeyW'), 1);
    assert.equal(pads.held('KeyA'), true);
    assert.equal(pads.endPointer({ type: 'pointerup', pointerId: 1 }), null);
    assert.equal(pads.endPointer({ type: 'lostpointercapture', pointerId: 1 }), null);
    pads.endPointer({ type: 'pointerup', pointerId: 3 });
    assert.equal(pads.size, 0);
    assert.equal(pads.pressure('KeyW'), 0);
  }
});
