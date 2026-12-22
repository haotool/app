import {
  create,
  step,
  upgradeCost,
  upgrade,
  choose,
  build,
  start,
  cost,
  strike,
  type Kind,
} from '../src/engine';
import { offers } from '../src/expedition';
import { getMap } from '../src/maps';

export function simulate(id: number, smart = true, endless = false) {
  const g = create(id, endless);
  const { pads, path } = getMap(id);
  const coverage = pads.map(([x, z], i) => {
    let score = 0;
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        [c, d] = path[j];
      const length = Math.hypot(c - a, d - b);
      for (let f = 0; f < 1; f += 0.25 / length) {
        if (Math.hypot(x - a - (c - a) * f, z - b - (d - b) * f) < 3.1) score++;
      }
    }
    return { i, score };
  });
  if (smart) coverage.sort((a, b) => b.score - a.score);
  const order: Kind[] = smart
    ? ['bomb', 'bolt', 'ice', 'bomb', 'bolt', 'bolt', 'bomb', 'bolt']
    : ['bolt', 'bomb', 'bolt', 'ice', 'bomb', 'bolt', 'ice', 'bolt'];
  while (g.phase !== 'won' && g.phase !== 'lost' && g.time < 1800 && g.wave < 60) {
    if (g.phase === 'perk') {
      const opts = offers(id, g.wave);
      choose(
        g,
        smart
          ? ((
              ['power', 'haste', 'blast', 'wealth', 'pierce', 'frost', 'repair', 'storm'] as const
            ).find((k) => opts.includes(k)) ?? opts[0])
          : opts[0],
      );
    }
    if (g.phase === 'ready') {
      for (let i = 0; i < 24; i++) {
        const idx = g.towers.length;
        const t = g.towers.find((t) => t.level < 3);
        if (
          idx < pads.length &&
          (!smart || idx < 3 || !t || g.wave >= 4) &&
          g.gold >= cost[order[idx]]
        )
          build(g, coverage[idx].i, order[idx]);
        else if (t && upgradeCost(t) <= g.gold) upgrade(g, t.pad);
        else break;
      }
      start(g);
    }
    if (
      smart &&
      g.cooldown <= 0 &&
      (g.enemies.length >= 6 || g.enemies.some((e) => e.kind === 'boss'))
    )
      strike(g);
    step(g, 0.2);
  }
  return {
    id,
    lives: g.lives,
    wave: g.wave,
    kills: g.kills,
    seconds: Math.round(g.time),
    status: g.phase,
  };
}
