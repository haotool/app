import { describe, expect, it } from 'vitest';
import {
  build,
  choose,
  cost,
  create,
  start,
  step,
  strike,
  upgrade,
  upgradeCost,
  type Game,
  type Kind,
  type Perk,
} from '../src/engine';
import { offers } from '../src/expedition';
import { getMap, total } from '../src/maps';
import { simulate } from './sim';

interface Plan {
  name: string;
  order: Kind[];
  perks: Perk[];
  strikeAt: number;
  radius: number;
  reverse?: boolean;
}
const plans: Plan[] = [
  {
    name: 'area',
    order: ['bomb', 'bomb', 'bolt', 'bomb', 'bolt', 'bomb', 'bolt', 'bolt'],
    perks: ['power', 'blast', 'storm', 'haste', 'pierce', 'wealth', 'repair', 'frost'],
    strikeAt: 4,
    radius: 2.9,
  },
  {
    name: 'rapid',
    order: ['bolt', 'bolt', 'bolt', 'bomb', 'bolt', 'bomb', 'bolt', 'bomb'],
    perks: ['power', 'pierce', 'haste', 'storm', 'wealth', 'repair', 'blast', 'frost'],
    strikeAt: 3,
    radius: 3.2,
  },
  {
    name: 'storm',
    order: ['bolt', 'bomb', 'bomb', 'bolt', 'bomb', 'bolt', 'bomb', 'bolt'],
    perks: ['storm', 'power', 'haste', 'blast', 'pierce', 'repair', 'wealth', 'frost'],
    strikeAt: 2,
    radius: 2.9,
  },
  {
    name: 'steady',
    order: ['ice', 'bomb', 'bolt', 'bomb', 'bolt', 'ice', 'bomb', 'bolt'],
    perks: ['power', 'haste', 'frost', 'blast', 'repair', 'pierce', 'storm', 'wealth'],
    strikeAt: 5,
    radius: 2.8,
  },
];
const searchOrders: Kind[][] = [
  ['bolt', 'bolt', 'bolt', 'bolt', 'bolt', 'bolt', 'bolt', 'bolt'],
  ['bomb', 'bomb', 'bomb', 'bomb', 'bomb', 'bomb', 'bomb', 'bomb'],
  ['bolt', 'bolt', 'bomb', 'bolt', 'bolt', 'bomb', 'bolt', 'bomb'],
  ['bomb', 'bomb', 'bolt', 'bomb', 'bolt', 'bomb', 'bolt', 'bolt'],
  ['bolt', 'bomb', 'bolt', 'bomb', 'bolt', 'bomb', 'bolt', 'bomb'],
  ['bomb', 'bolt', 'bomb', 'bolt', 'bomb', 'bolt', 'bomb', 'bolt'],
  ['ice', 'bolt', 'bomb', 'ice', 'bolt', 'bomb', 'bolt', 'bomb'],
  ['ice', 'bomb', 'bolt', 'bomb', 'ice', 'bolt', 'bomb', 'bolt'],
  ['bolt', 'bolt', 'bolt', 'bomb', 'bomb', 'bomb', 'bolt', 'bomb'],
  ['bomb', 'bomb', 'bomb', 'bolt', 'bolt', 'bolt', 'bomb', 'bolt'],
];
const searchPerks: Perk[][] = [
  ['power', 'storm', 'haste', 'pierce', 'blast', 'wealth', 'repair', 'frost'],
  ['power', 'haste', 'pierce', 'blast', 'storm', 'wealth', 'repair', 'frost'],
  ['storm', 'power', 'haste', 'blast', 'pierce', 'repair', 'wealth', 'frost'],
  ['wealth', 'power', 'haste', 'blast', 'storm', 'pierce', 'repair', 'frost'],
  ['repair', 'power', 'haste', 'storm', 'blast', 'pierce', 'wealth', 'frost'],
  ['blast', 'power', 'haste', 'storm', 'pierce', 'wealth', 'repair', 'frost'],
];
for (let o = 0; o < searchOrders.length; o++) {
  for (let p = 0; p < searchPerks.length; p++) {
    for (const strikeAt of [1, 2, 4, 7, 10]) {
      for (const radius of [2.8, 3.1, 3.2]) {
        plans.push({
          name: `search-${o}-${p}-s${strikeAt}-r${radius}`,
          order: searchOrders[o],
          perks: searchPerks[p],
          strikeAt,
          radius,
          reverse: (o + p) % 2 === 1,
        });
      }
    }
  }
}

function rankedPads(id: number, radius: number, reverse = false): number[] {
  const { pads, path } = getMap(id);
  return pads
    .map(([x, z], i) => {
      let score = 0;
      for (let j = 1; j < path.length; j++) {
        const [ax, az] = path[j - 1];
        const [bx, bz] = path[j];
        const length = Math.hypot(bx - ax, bz - az);
        for (let f = 0; f < 1; f += 0.25 / length) {
          if (Math.hypot(x - ax - (bx - ax) * f, z - az - (bz - az) * f) < radius) score++;
        }
      }
      return { i, score };
    })
    .sort((a, b) => (reverse ? a.score - b.score : b.score - a.score) || a.i - b.i)
    .map(({ i }) => i);
}

function runPlan(id: number, plan: Plan) {
  const g = create(id);
  const padOrder = rankedPads(id, plan.radius, plan.reverse);
  const padCount = getMap(id).pads.length;
  const spend = () => {
    while (g.phase === 'ready' || g.phase === 'wave') {
      const index = g.towers.length;
      if (index < padCount) {
        const preferred = plan.order[index % plan.order.length];
        const kind =
          cost[preferred] <= g.gold
            ? preferred
            : plan.order.find((candidate) => cost[candidate] <= g.gold);
        if (kind) {
          const count = g.towers.length;
          build(g, padOrder[index], kind);
          if (g.towers.length > count) continue;
        }
      }
      const available = g.towers
        .filter((tower) => upgradeCost(tower) <= g.gold)
        .sort((a, b) => upgradeValue(b, padOrder) - upgradeValue(a, padOrder));
      const tower = available[0];
      if (!tower) break;
      const level = tower.level;
      upgrade(g, tower.pad);
      if (tower.level === level) break;
    }
  };

  while (g.phase !== 'won' && g.phase !== 'lost' && g.time < 1800 && g.wave < 60) {
    if (g.phase === 'perk') {
      const options = offers(id, g.wave);
      choose(g, plan.perks.find((perk) => options.includes(perk)) ?? options[0]);
    }
    if (g.phase === 'ready') {
      spend();
      start(g);
    }
    if (g.phase === 'wave') {
      if (g.cooldown <= 0 && g.enemies.length >= plan.strikeAt) strike(g);
      spend();
      step(g, 0.2);
    }
  }
  return { status: g.phase, seconds: Math.round(g.time), waves: g.wave, lives: g.lives };
}

function upgradeValue(tower: Game['towers'][number], pads: number[]): number {
  const next = tower.level + 1;
  const multipliers = [1, 1.8, 3.2];
  const damage = { bolt: 10, bomb: 30, ice: 6 }[tower.kind];
  const padCoverage = 1 + (pads.length - pads.indexOf(tower.pad)) / pads.length;
  return (
    (damage * (multipliers[next - 1] - multipliers[tower.level - 1]) * padCoverage) /
    upgradeCost(tower)
  );
}

describe('campaign route solvability', () => {
  it('wins all 360 stages with legitimate deterministic play', { timeout: 300_000 }, () => {
    const wins: { id: number; strategy: string; seconds: number }[] = [];
    const failures: string[] = [];

    for (let id = 0; id < total; id++) {
      const baseline = simulate(id, true);
      if (baseline.status === 'won') {
        wins.push({ id, strategy: 'smart', seconds: baseline.seconds });
        continue;
      }
      let result: ReturnType<typeof runPlan> | undefined;
      let used = '';
      for (const plan of plans) {
        const attempt = runPlan(id, plan);
        if (attempt.status === 'won') {
          result = attempt;
          used = plan.name;
          break;
        }
      }
      if (result) wins.push({ id, strategy: used, seconds: result.seconds });
      else failures.push(`${id}(${baseline.status},w${baseline.wave},l${baseline.lives})`);
    }

    const seconds = wins.reduce((sum, win) => sum + win.seconds, 0);
    const strategyCounts = wins.reduce<Record<string, number>>((counts, win) => {
      counts[win.strategy] = (counts[win.strategy] ?? 0) + 1;
      return counts;
    }, {});
    console.info(
      `[route proof] wins=${wins.length}/${total}; cumulative simulated seconds=${seconds}; strategies=${JSON.stringify(strategyCounts)}`,
    );
    console.info(
      `[route proof per win] ${wins.map(({ id, strategy, seconds: time }) => `${id}:${strategy}:${time}s`).join(' ')}`,
    );
    if (failures.length) console.error(`[unbeatable candidates] ${failures.join(', ')}`);

    expect(failures, `Stages without a winning route: ${failures.join(', ')}`).toEqual([]);
    expect(wins).toHaveLength(total);
    expect(seconds).toBeGreaterThanOrEqual(12 * 3600);
    expect(seconds / 4).toBeLessThan(12 * 3600);
  });
});
