import { describe, it, expect } from 'vitest';
import { makeTower, makeEnemy } from '../src/actors';
import { Box3, Scene } from 'three';
import { createIsland } from '../src/island';
import { getMap } from '../src/maps';
describe('3D 元件組裝', () => {
  for (const mob of ['bat', 'dash', 'tank', 'boss'] as const)
    it(mob, () => {
      const a = makeEnemy(mob);
      a.tick(0.5, 1, 0.6);
      expect(new Box3().setFromObject(a.root).isEmpty()).toBe(false);
      a.dispose();
    });
  for (const kind of ['bolt', 'bomb', 'ice'] as const)
    for (const level of [1, 2, 3])
      it(kind + level, () => {
        const a = makeTower(kind, level);
        a.tick(1, 2, 0.9);
        expect(new Box3().setFromObject(a.root).isEmpty()).toBe(false);
        a.dispose();
      });
  for (const r of [0, 1, 2])
    it('空域 ' + r, () => {
      const m = getMap(120 * r);
      const scene = new Scene();
      createIsland(scene, r, m.path, m.pads)(2);
      expect(scene.children.length).toBeGreaterThan(3);
    });
});
