import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  courses,
  courseFor,
  courseMap,
  modeAfterTrackChange,
  eventCourse,
} from '../game/src/courses.js';
import { events, routeEntry, results } from '../game/src/events.js';
import { clock } from '../game/src/hud.js';
import { tw21Stages } from '../game/src/mountainStages.js';
import { modePicker, routePicker, groupOf } from '../game/src/selection.js';
import {
  TW21_CAMERA,
  trafficCameras,
  station,
  bridges,
  tw21Bridge,
  canal,
  roadSigns,
  templeJunction,
} from '../game/src/tw21Streets.js';
import { scoreArchive } from '../game/src/mountainMenu.js';
import { Scene } from 'three';
import { createWorld, trackData } from '../game/src/world.js';
import { Road } from '../game/src/road.js';
import { Session, recordScope, previewRecord } from '../game/src/session.js';
import { driver } from '../game/src/sim.js';
import { turnInfo } from '../game/src/pacenotes.js';
import { vehicles } from '../game/src/vehicles.js';

const course = courseFor('tw21');
const road = new Road(trackData(course.id));
const run = (id, wet = false, vehicle = vehicles[0]) => new Session(road, id, wet, course, vehicle);
function storage(t) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const records = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => records.get(k) ?? null,
      setItem: (k, v) => records.set(k, v),
    },
  });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else delete globalThis.localStorage;
  });
  return records;
}

test('3D 場景與相容模式共用道路和彎道輔助資訊', () => {
  const world = createWorld(new Scene(), course.id, tw21Stages.get('tw21'));
  const rendered = new Road(world);
  assert.equal(rendered.open, true);
  assert.equal(rendered.spacing, road.spacing);
  assert.equal(rendered.edge, road.edge);
  assert.equal(Math.max(...rendered.guide), 35);
  assert.deepEqual(rendered.guide, road.guide);
  assert.deepEqual(rendered.points, road.points);
});

test('台21線共用連續道路，終點不跨接起點，7K 和 14K 都能接續', () => {
  const [full, rise, bends, valley] = tw21Stages.values();
  assert.equal(road.open, true);
  assert.equal(road.spacing, 2.5);
  assert.equal(road.n, 8561);
  assert.deepEqual(
    [rise.start, rise.end, bends.start, bends.end, valley.start, valley.end],
    [full.start, 2880, 2880, 5680, 5680, full.end],
  );
  assert.equal(road.at(-1).idx, 0);
  assert.equal(road.at(road.n + 1).idx, road.n - 1);
  assert.equal(road.at(rise.end).y.toFixed(2), '358.19');
  assert.equal(road.at(valley.end).y.toFixed(2), '-166.39');
  for (const s of tw21Stages.values()) {
    const { km, svg } = courseMap(s);
    assert.equal(km, s === full ? '21.00 KM' : '7.00 KM');
    assert.ok(!svg.includes('Z"') && !svg.includes('NaN'));
    assert.equal(s.end, s.gates.at(-1));
    assert.deepEqual(
      s.gates.map((i) => ((i - s.start) * road.spacing) / 1000),
      s.km,
    );
    assert.ok(s.targets.every(({ index }) => index > s.start && index < s.end));
    let distance = 0;
    for (let i = s.start; i < s.end; i++) {
      const a = road.points[i],
        b = road.points[i + 1];
      const step = Math.hypot(b.x - a.x, b.z - a.z);
      assert.ok(Math.abs(step - 2.5) < 1e-8 && Math.abs(b.y - a.y) < 0.25);
      distance += step;
    }
    assert.ok(Math.abs(distance - (s === full ? 21000 : 7000)) < 1e-6);
  }
});

test('舊入口只做導向，主選單與分享網址不會把山道當成環狀賽道', () => {
  const path = new URL('../public/revuelto-drive/time-trial/', import.meta.url);
  assert.deepEqual(readdirSync(path), ['index.html']);
  const redirect = readFileSync(new URL('index.html', path), 'utf8');
  assert.match(redirect, /url=\.\.\/\?track=tw21&amp;event=tw21/);
  for (const id of ['race', ...tw21Stages.keys()])
    assert.equal(modeAfterTrackChange(id, 'tw21'), 'tw21');
  assert.equal(modeAfterTrackChange('tw21-valley', 'east'), 'practice');
  assert.equal(eventCourse('race', 'tw21').id, 'freeway');
  for (const query of ['track=tw21', 'track=tw21&event=race', 'track=tw21&event=constructor']) {
    const entry = routeEntry(new URLSearchParams(query), 'west', 'wind');
    assert.equal(entry.course, course);
    assert.equal(entry.mode, 'tw21');
  }
  assert.equal(run(true).event, 'tw21');
  assert.equal(routeEntry(new URLSearchParams(), 'tw21', 'tw21-bends').mode, 'tw21-bends');
  for (const vehicle of vehicles)
    for (const [id, stage] of tw21Stages) {
      const s = run(id, false, vehicle);
      assert.equal(s.car.index, stage.start);
      assert.equal(s.vehicle, vehicle);
      assert.equal(s.race, false);
      assert.ok(!s.traffic);
    }
});

test('21 公里實際操駕、分段結算、挑戰計分、重播、影車及乾濕地存檔', (t) => {
  const records = storage(t);
  const s = run('tw21');
  const checkpoints = [];
  for (let i = 0; i < 240000 && !s.done; i++) {
    const input = driver(s.car, s.stage.targets[s.targets.length]?.offset ?? 0, 0.75);
    if (s.step(input) === 'checkpoint') checkpoints.push(s.marks.length);
  }
  assert.ok(s.done && s.valid && s.elapsed > 900);
  assert.deepEqual(checkpoints, [1, 2]);
  assert.equal(s.marks[2], s.elapsed);
  assert.deepEqual(s.targets, [true, true, true]);
  assert.equal(s.adjusted, s.elapsed + s.car.hits * 2 - 9);
  const html = results(s, clock);
  assert.match(html, /14–21 KM/);
  assert.match(html, /命中 3\/3/);
  assert.doesNotMatch(html, /金牌|NaN|undefined/);
  const replay = s.replay(1e8);
  assert.equal(s.frames.length, 2700);
  assert.equal(replay.session.adjusted, s.adjusted);
  assert.equal(replay.session.elapsed, s.elapsed);
  const pb = run('tw21');
  assert.equal(pb.best, s.elapsed);
  assert.equal(pb.adjustedBest, s.adjusted);
  assert.deepEqual(pb.reference, s.marks);
  assert.equal(pb.ghost.ref.time, s.elapsed);
  assert.ok(pb.ghost.pose(s.elapsed - 0.1).index > pb.stage.end - 10);
  assert.ok(records.get(pb.ghost.key).length < 300000);
  for (const other of [run('tw21', true), run('tw21-rise'), run('tw21', false, vehicles[1])]) {
    assert.equal(other.best, 0);
    assert.equal(other.ghost.ref, null);
  }
  records.set(pb.ghost.key, JSON.stringify({ time: s.elapsed, stage1: '%' }));
  assert.equal(run('tw21').ghost.ref, null);
});

test('重置或途中改變路況後，無效成績不能覆寫個人紀錄', (t) => {
  const records = storage(t);
  for (const id of ['tw21-rise', 'tw21-bends', 'tw21-valley']) {
    const s = run(id);
    for (let i = 0; i < 180; i++) s.step({ gas: 1, brake: 0, turn: 0 });
    if (id === 'tw21-rise') s.changeWeather(true);
    else for (let i = 0; i < 100; i++) s.reset();
    assert.equal(s.valid, false);
    assert.ok(s.car.index >= s.stage.start);
    for (const index of s.stage.gates) {
      s.car.place(index + 1, 0);
      s.step({ gas: 1, brake: 0, turn: 0 });
    }
    assert.ok(s.done);
    assert.match(results(s, clock), /未列入紀錄/);
  }
  assert.equal(records.size, 0);
});

test('舊成績可讀取，忽略損壞紀錄，禁止將舊車庫與新影車混用', (t) => {
  const records = storage(t);
  records.set(
    'rd26.finish.v1',
    JSON.stringify({ '6.1.0': [1, 2, 3, 1234], '6.1.1': [1, 2, 3, '<b>'], '<img>': [1, 2, 3, 4] }),
  );
  const text = scoreArchive(clock);
  assert.match(text, /天冷至長流 · Vantage S · 乾地/);
  assert.doesNotMatch(text, /濕地|<img>/);
  assert.equal(run('tw21').best, 0);
  records.set('rd26.finish.v1', '{');
  assert.equal(scoreArchive(clock), '');
});

test('賽道只列道路，預覽和套用分開，賽事只出現在各自的分類', () => {
  const flow = ['關', '稀疏', '熱鬧'];
  const best = () => '';
  for (const q of courses) {
    const page = routePicker(q, 'tw21', best, 0, flow);
    assert.doesNotMatch(page, /NaN|Infinity|undefined|data-action="event-|href="https?:/);
    assert.equal(page.match(/data-action="preview-/g).length, courses.length);
    assert.equal(page.match(/data-action="track-/g).length, 1);
    assert.ok(page.includes('data-action="preview-' + q.id + '" aria-pressed="true"'));
    assert.ok(page.includes('data-action="track-' + q.id + '"'));
    assert.ok(page.includes('id="roadLine" d="M'));
  }
  const found = [];
  for (const tab of ['mountain', 'circuit', 'special']) {
    const page = modePicker({
      tab,
      selected: 'tw21-rise',
      circuit: courseFor('west'),
      best,
      flow,
      density: 2,
    });
    assert.doesNotMatch(page, /NaN|Infinity|undefined|data-action="(?:preview-|track-)/);
    for (const [, id] of page.matchAll(/data-action="event-([^"]+)"/g)) {
      assert.equal(groupOf(id), tab);
      found.push(id);
    }
    if (tab === 'mountain') {
      assert.match(page, /event-tw21-rise" aria-pressed="true"/);
      assert.match(page, /511 m → 870 m/);
      assert.match(page, /508 m → 345 m/);
    }
    assert.equal(page.includes('data-action="flow-2" aria-pressed="true"'), tab === 'circuit');
  }
  assert.deepEqual(found.sort(), Object.keys(events).sort());
});

test('預覽圈數與成績跟隨車流、賽事和歷史單圈紀錄', () => {
  const car = { id: 'revuelto' },
    ridge = courseFor('ridge'),
    freeway = courseFor('freeway');
  const preview = (q, mode, density) =>
    routePicker(q, mode, () => '', density, ['關', '稀疏', '熱鬧']);
  assert.match(preview(ridge, 'practice', 0), /不限圈數/);
  assert.match(preview(ridge, 'race', 1), /3 圈/);
  assert.match(preview(ridge, 'practice', 2), /1 圈/);
  assert.match(preview(ridge, 'practice', 2), /車流・熱鬧/);
  assert.match(preview(freeway, 'traffic', 2), /2 圈/);
  assert.equal(recordScope(ridge, car, 'practice', 0), '');
  assert.equal(recordScope(ridge, car, 'practice', 2), 'cruise.2.');
  assert.equal(recordScope(freeway, car, 'traffic', 1), 'freeway.revuelto.traffic.');
  for (const id of tw21Stages.keys())
    assert.equal(recordScope(course, car, id, 2), 'tw21.revuelto.' + id + '.');
});

test('台21線里程、橋位與沿線設備共用相同取樣，區分路況攝影與歷史移動測速', () => {
  assert.equal(bridges.length, 14);
  for (const [i, b] of bridges.entries()) {
    assert.ok(b.start < b.end && (!i || b.start >= bridges[i - 1].end));
    assert.equal(tw21Bridge(b.start), b);
    assert.notEqual(tw21Bridge(b.end), b);
  }
  assert.equal(tw21Bridge(station(70)).name, '天福大橋');
  assert.equal(tw21Bridge(station(17400)).name, '長福橋');
  assert.equal(canal, station(1100));
  assert.equal(templeJunction, station(685));
  assert.equal(tw21Stages.get('tw21').targets[0].index, canal);
  assert.equal(tw21Bridge(tw21Stages.get('tw21-bends').targets[2].index).name, '二櫃橋');
  assert.deepEqual([...trafficCameras], [station(350), station(17400)]);
  assert.equal(TW21_CAMERA.kind, 'mobile');
  assert.equal(TW21_CAMERA.index, station(17900));
  assert.equal(TW21_CAMERA.speed, 40);
  assert.equal(trafficCameras.has(TW21_CAMERA.index), false);
  assert.equal(roadSigns.get(station(17746)), TW21_CAMERA.label);
});

test('競速預覽只顯示同車、同路況的零碰撞全程成績，單圈成績另存', (t) => {
  const db = storage(t);
  const car = vehicles[0];
  const q = courseFor('freeway');
  const key = 'ridge.1.freeway.revuelto.dry';
  db.set(key, '65');
  assert.equal(previewRecord(q, car, 'race', 0, false), null);
  db.set(key + '.cleanRace', '177');
  assert.equal(previewRecord(q, car, 'race', 0, false), 177);
  assert.equal(previewRecord(q, car, 'practice', 0, false), 65);
  assert.equal(previewRecord(q, car, 'race', 0, true), null);
  assert.equal(previewRecord(q, vehicles[1], 'race', 0, false), null);
  db.set(key + '.cleanRace', '"bad"');
  assert.equal(previewRecord(q, car, 'race', 0, false), null);
});

test('彎道圖示採用方向資料，含連續反向彎及濕地煞車警示', () => {
  const note = { m: 10, dir: 1, link: -1, peak: 0.3, text: '急彎' };
  assert.deepEqual(turnInfo(note, 120, true), {
    right: true,
    text: '急彎',
    then: '再左彎',
    risk: 'brake',
  });
  assert.equal(turnInfo({ ...note, dir: -1 }, 10, false).right, false);
});
