import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vehicles, vehicleFor } from '../game/src/vehicles.js';
import { courses, runway, courseFor } from '../game/src/courses.js';
import { trackData } from '../game/src/world.js';
import { Road } from '../game/src/road.js';
import { Session } from '../game/src/session.js';
import { driver } from '../game/src/sim.js';
import { events, invitation, routeEntry, driveAddress } from '../game/src/events.js';
import { Ghost } from '../game/src/ghost.js';
import { readFileSync } from 'node:fs';

test('所有車款與遊戲模式的分享連結留在根站，重新開啟可還原設定', () => {
  assert.equal(vehicles.length, 11);
  assert.equal(courses.length, 9);
  assert.equal(Object.keys(events).length, 10);
  const track = {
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
        ? courses
        : [mode === 'speed' ? runway : courseFor(track[mode])];
      for (const course of applicable) {
        const u = new URL(invitation(course, mode, car, 2).url);
        assert.equal(u.origin + u.pathname, 'https://haotool.org/revuelto-drive/');
        const restored = routeEntry(u.pathname, u.searchParams, 'east', 'rail');
        assert.equal(restored.mode, mode);
        assert.equal(restored.course.id, course.id);
        assert.equal(u.searchParams.get('car'), car.id);
        assert.equal(u.searchParams.get('flow'), mode === 'practice' ? '2' : null);
        assert.equal(driveAddress(u.href, course, mode, car, 2), u.href);
        count++;
      }
    }
  assert.equal(count, 286);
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
