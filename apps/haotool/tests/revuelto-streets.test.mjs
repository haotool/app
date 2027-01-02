import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hillside, bridgeExit, tw21Signs } from '../game/src/tw21Scenery.js';
import {
  station,
  tw21Bridge,
  bridges,
  sideRoad,
  clearVerge,
  forestJunction,
  crestShelter,
  templeJunction,
  overlook,
  floweringVerge,
  countyLine,
  villageEntry,
  houses,
  bendMirror,
  kilometrePosts,
} from '../game/src/tw21Streets.js';

test('台 21 線林道口和寺廟岔路只在各自一側讓出護欄、樹木與邊坡', () => {
  assert.equal(forestJunction, station(7325));
  for (const [index, side] of [
    [forestJunction, -1],
    [templeJunction, 1],
  ]) {
    assert.ok(!sideRoad(index, -side));
    assert.ok(sideRoad(index, side));
    for (let i = index - 8; i <= index + 8; i++) {
      if (!sideRoad(i, side)) continue;
      assert.ok(clearVerge(i, side));
      assert.ok(Math.abs(hillside(i, side)) < 1e-9);
      assert.equal(tw21Bridge(i), undefined);
    }
  }
  for (const i of [crestShelter, overlook]) {
    assert.ok(clearVerge(i, -1) && !sideRoad(i, -1));
    assert.ok(Math.abs(hillside(i, -1)) < 1e-9);
  }
  assert.equal(overlook, station(10700));
  assert.ok(!floweringVerge(overlook));
  for (let i = station(11700); i < station(11900); i++) {
    assert.ok(floweringVerge(i) && clearVerge(i, -1));
    assert.ok(!sideRoad(i, -1));
  }
});

test('橋尾指示牌、長福橋縣界與長福村入口依南下順序分開', () => {
  assert.equal(bridgeExit, bridges[0].end);
  assert.deepEqual(
    tw21Signs.get(bridgeExit).map((row) => row[2]),
    [21, 42, 46],
  );
  assert.equal(tw21Bridge(countyLine)?.name, '長福橋');
  assert.ok(tw21Bridge(countyLine).end < villageEntry);
  for (const [i, building] of houses) {
    if (Math.abs(i - villageEntry) <= 7) assert.equal(building.side, -1);
  }
});

test('共用里程牌有完整 0–21 公里，7K 與右側反射鏡錯開', () => {
  assert.equal(kilometrePosts.size, 22);
  for (let km = 0; km <= 21; km++) {
    const index = station(km * 1000);
    assert.equal(kilometrePosts.get(index).km, km);
    assert.ok(!tw21Signs.has(index));
  }
  assert.equal(bendMirror, station(7000));
  for (const km of [2, 7, 14, 17]) assert.ok(kilometrePosts.get(station(km * 1000)).x < 0);
  for (const km of [1, 10, 18, 21]) assert.ok(kilometrePosts.get(station(km * 1000)).x > 0);
});
