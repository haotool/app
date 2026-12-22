import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  boost,
  build,
  create,
  start,
  step,
  strike,
  sell,
  upgrade,
  type Enemy,
  type Game,
} from '../src/engine';
import { getMap } from '../src/maps';
import { key, read, validGame, write } from '../src/save';

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(name: string): string | null {
    return this.values.get(name) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(name: string): void {
    this.values.delete(name);
  }

  setItem(name: string, value: string): void {
    this.values.set(name, String(value));
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal('localStorage', storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function activeWave(map = 0): Game {
  const game = create(map);
  start(game);
  game.queue = [];
  return game;
}

function enemy(overrides: Partial<Enemy> = {}): Enemy {
  return {
    id: 1,
    kind: 'tank',
    x: 0,
    z: 0,
    hp: 1000,
    maxHp: 1000,
    slow: 0,
    distance: 0,
    ...overrides,
  };
}

function atExit(game: Game, id: number): Enemy {
  const path = getMap(game.map).path;
  const distance = path.slice(1).reduce((sum, point, index) => {
    const previous = path[index];
    return sum + Math.hypot(point[0] - previous[0], point[1] - previous[1]);
  }, 0);
  const [x, z] = path[path.length - 1];
  return enemy({ id, kind: 'boss', x, z, hp: 320, maxHp: 320, distance: distance - 0.001 });
}

describe('gameplay controls', () => {
  it('builds, upgrades to the level cap, and sells for the invested refund', () => {
    const game = create(0);
    const pad = 0;
    game.gold = 500;

    build(game, pad, 'bolt');
    expect(game.gold).toBe(450);
    expect(game.towers).toEqual([{ pad, kind: 'bolt', level: 1, reload: 0 }]);

    build(game, pad, 'bomb');
    expect(game.gold).toBe(450);
    expect(game.towers).toHaveLength(1);

    upgrade(game, pad);
    expect(game.gold).toBe(410);
    expect(game.towers[0].level).toBe(2);
    upgrade(game, pad);
    expect(game.gold).toBe(330);
    expect(game.towers[0].level).toBe(3);
    upgrade(game, pad);
    expect(game.gold).toBe(330);
    expect(game.towers[0].level).toBe(3);

    sell(game, pad);
    expect(game.gold).toBe(449);
    expect(game.towers).toEqual([]);
  });

  it('keeps airstrike unavailable until its cooldown fully expires', () => {
    const game = activeWave();
    game.enemies = [enemy({ hp: 110, maxHp: 110 })];

    expect(strike(game).map((fx) => fx.type)).toEqual(['strike']);
    expect(game.enemies[0].hp).toBe(70);
    expect(game.cooldown).toBe(30);
    expect(strike(game)).toEqual([]);

    game.phase = 'ready';
    step(game, 29.5);
    expect(game.cooldown).toBeCloseTo(0.5, 5);
    game.phase = 'wave';
    expect(strike(game)).toEqual([]);

    game.phase = 'ready';
    step(game, 1);
    game.phase = 'wave';
    expect(strike(game).map((fx) => fx.type)).toEqual(['strike']);
  });

  it('caps strike charge at 12 and runs overdrive for eight seconds', () => {
    const game = activeWave();
    game.charge = 11;
    game.enemies = Array.from({ length: 3 }, (_, index) =>
      enemy({ id: index + 1, kind: 'bat', hp: 1, maxHp: 1 }),
    );
    strike(game);
    expect(game.charge).toBe(12);
    expect(game.enemies).toEqual([]);

    game.enemies = [enemy()];
    game.towers = [{ pad: 0, kind: 'bolt', level: 1, reload: 2 }];
    expect(boost(game)).toBe(true);
    expect(game.charge).toBe(0);
    expect(game.overdrive).toBe(8);
    expect(game.towers[0].reload).toBe(0);

    step(game, 2);
    expect(game.overdrive).toBeCloseTo(6, 5);
    step(game, 6);
    expect(game.overdrive).toBe(0);
  });

  it('lets a towerless defense lose when a boss leaks through', () => {
    const game = activeWave();
    game.lives = 10;
    game.enemies = [atExit(game, 1)];

    step(game, 1 / 30);

    expect(game.towers).toEqual([]);
    expect(game.lives).toBe(0);
    expect(game.phase).toBe('lost');
  });

  it('settles a lethal final-wave leak as a loss before checking victory', () => {
    const game = create(0);
    game.wave = 7;
    start(game);
    game.queue = [];
    game.lives = 10;
    game.enemies = [atExit(game, 1)];

    step(game, 1 / 30);

    expect(game.wave).toBe(8);
    expect(game.phase).toBe('lost');
    expect(game.phase).not.toBe('won');
  });
});

describe('saved game validation', () => {
  it('round-trips a valid active game as JSON', () => {
    const game = activeWave();
    game.enemies = [enemy({ id: 7 })];
    const book = read();
    book.save = game;

    expect(write(book)).toBe(true);
    const serialized = storage.getItem(key);
    expect(serialized).not.toBeNull();
    expect(JSON.parse(serialized ?? 'null')).toEqual(book);
    expect(read().save).toEqual(game);
  });

  it('rejects terminal, out-of-range campaign, and completed-wave ready states', () => {
    for (const phase of ['won', 'lost'] as const) {
      const game = create(0);
      game.wave = 1;
      game.phase = phase;
      expect(validGame(game)).toBe(false);
    }

    const tooManyCampaignWaves = create(0);
    tooManyCampaignWaves.wave = 9;
    tooManyCampaignWaves.phase = 'wave';
    expect(validGame(tooManyCampaignWaves)).toBe(false);

    const finishedCampaignWave = create(0);
    finishedCampaignWave.wave = 8;
    expect(validGame(finishedCampaignWave)).toBe(false);
  });

  it('allows endless progression beyond the campaign waves and filters terminal saves', () => {
    const endless = create(0, true);
    endless.wave = 9;
    expect(validGame(endless)).toBe(true);

    const invalidBook = read();
    const terminal = create(0);
    terminal.wave = 1;
    terminal.phase = 'lost';
    invalidBook.save = terminal;
    storage.setItem(key, JSON.stringify(invalidBook));
    expect(read().save).toBeNull();
  });
});
