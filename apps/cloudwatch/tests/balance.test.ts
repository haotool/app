import { expect, it } from 'vitest';
import { simulate } from './sim';
import { perRegion, regions } from '../src/maps';
it('戰役自動試玩，按空域統計戰鬥秒數與勝負', () => {
  for (const smart of [false, true])
    for (const [r, name] of regions.entries()) {
      const runs = Array.from({ length: perRegion }, (_, i) => simulate(r * perRegion + i, smart));
      const wins = runs.filter((m) => m.status === 'won');
      console.log(
        JSON.stringify({
          smart,
          name,
          wins: wins.length,
          perfect: runs.filter((m) => m.lives === 20).length,
          seconds: wins.reduce((v, w) => v + w.seconds, 0),
          failures: runs
            .filter((m) => m.status !== 'won')
            .map((m) => m.id)
            .slice(0, 12),
          first: runs[0],
        }),
      );
      expect(runs.every((m) => m.status === 'won' || m.status === 'lost')).toBe(true);
    }
  console.log('無盡試玩', simulate(0, true, true));
}, 90000);
