import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { vehicles } from '../game/src/vehicles.js';
import { nextVehicle, poster, showroom } from '../game/src/showroom.js';
import { courses, runway } from '../game/src/courses.js';
import { eventArt } from '../game/src/eventArt.js';

const read = (path) => readFileSync(new URL('../game/' + path, import.meta.url));

test('選車預覽循環切換，只有確認鍵能套用車款', () => {
  const active = vehicles[0];
  assert.equal(nextVehicle(active, -1), vehicles.at(-1));
  assert.equal(nextVehicle(vehicles.at(-1), 1), active);
  for (const v of vehicles) {
    const html = showroom(active, v);
    assert.equal(html.match(/data-action="inspect-/g).length, vehicles.length);
    assert.equal(html.match(/data-action="car-/g).length, 1);
    assert.equal(html.match(/aria-pressed="true"/g).length, 1);
    assert.ok(html.includes('data-action="inspect-' + v.id + '" aria-pressed="true"'));
    assert.ok(html.includes('data-action="car-' + v.id + '"'));
    assert.ok(html.includes(v === active ? '使用中' : '選用座駕'));
    assert.equal(read(poster(v).replace('./art/', './src/')).toString('ascii', 8, 12), 'WEBP');
  }
});

test('各條道路及極速試車場使用獨立的本機實拍圖，合計小於 700 KiB', () => {
  let total = 0;
  const shots = new Set();
  for (const course of [...courses, runway]) {
    const file = './art/route-' + course.id + '.webp';
    assert.ok(eventArt(course).includes(file));
    const bytes = read(file);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    shots.add(bytes.toString('base64'));
    total += bytes.length;
  }
  assert.equal(shots.size, courses.length + 1);
  assert.ok(total < 700 * 1024);
});

test('所有遊戲樣式都不使用左側裝飾線或內陰影色條', () => {
  for (const name of readdirSync(new URL('../game/src/', import.meta.url)).filter((n) =>
    n.endsWith('.css'),
  )) {
    const css = read('src/' + name)
      .toString()
      .replace(/\/\*[^]*?\*\//g, '');
    assert.doesNotMatch(
      css,
      /border-(?:left|inline-start)(?:-\w+)?\s*:|inset\s+[1-9][\d.]*px\s+0\s+0\b/i,
      name,
    );
  }
});
