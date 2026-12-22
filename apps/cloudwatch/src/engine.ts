import { getMap, region, sector, total } from './maps';
import { condition, formation, supply, initialHP, offers } from './expedition';

export type Kind = 'bolt' | 'bomb' | 'ice';
export type Mob = 'bat' | 'dash' | 'tank' | 'boss';
export type Perk = 'power' | 'haste' | 'wealth' | 'frost' | 'blast' | 'storm' | 'pierce' | 'repair';

export interface Enemy {
  id: number;
  kind: Mob;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  /** 剩餘緩速秒數 */
  slow: number;
  /** 已沿路徑前進的距離 */
  distance: number;
}

export interface Tower {
  pad: number;
  kind: Kind;
  level: number;
  /** 距離下次射擊的秒數 */
  reload: number;
}

export interface Game {
  map: number;
  endless: boolean;
  phase: 'ready' | 'wave' | 'perk' | 'won' | 'lost';
  wave: number;
  gold: number;
  lives: number;
  kills: number;
  /** 累計戰鬥秒數（僅 wave 階段計時） */
  time: number;
  /** 空襲剩餘冷卻秒數 */
  cooldown: number;
  enemies: Enemy[];
  towers: Tower[];
  perks: Perk[];
  charge: number;
  overdrive: number;
  /** 本波尚未出場的敵人 */
  queue: Mob[];
  /** 距離下一隻出場的秒數 */
  spawnIn: number;
  nextId: number;
}

export interface Fx {
  type: 'shot' | 'kill' | 'leak' | 'strike';
  x: number;
  z: number;
  kind?: Kind;
  pad?: number;
  id?: number;
  gold?: number;
}

type Point = readonly [number, number];

export const cost: Record<Kind, number> = { bolt: 50, bomb: 80, ice: 60 };
export const WAVES = 8;
export const CD = 30;

const MAX_STEP = 1 / 30;
const MAX_LEVEL = 3;
const START_GOLD = 160;

const REFUND_PERCENT = 70;
const STRIKE_DAMAGE = 40;
const LEVEL_DAMAGE = [1, 1.8, 3.2];

// interval：射擊間隔秒數；splash：濺射半徑，0 代表單體
const TOWERS: Record<Kind, { damage: number; interval: number; range: number; splash: number }> = {
  bolt: { damage: 10, interval: 0.5, range: 3.2, splash: 0 },
  bomb: { damage: 30, interval: 1.4, range: 2.9, splash: 1.5 },
  ice: { damage: 6, interval: 1, range: 2.8, splash: 1.2 },
};

// gap：出場後與下一隻的間隔秒數；chill：緩速時的速度倍率；leak：漏怪扣命
const MOBS: Record<
  Mob,
  { hp: number; speed: number; gold: number; leak: number; gap: number; chill: number }
> = {
  bat: { hp: 30, speed: 1.9, gold: 5, leak: 1, gap: 0.8, chill: 0.55 },
  dash: { hp: 22, speed: 2.9, gold: 5, leak: 1, gap: 0.55, chill: 0.55 },
  tank: { hp: 110, speed: 1.2, gold: 12, leak: 2, gap: 1.2, chill: 0.55 },
  boss: { hp: 320, speed: 0.8, gold: 60, leak: 10, gap: 1, chill: 0.8 },
};

// 每波依序出場的 [種類, 數量]
const ROSTER: [Mob, number][][] = [
  [['bat', 6]],
  [
    ['bat', 8],
    ['dash', 3],
  ],
  [
    ['bat', 8],
    ['tank', 1],
    ['dash', 6],
  ],
  [
    ['bat', 6],
    ['dash', 4],
    ['tank', 2],
    ['boss', 1],
  ],
  [
    ['bat', 8],
    ['tank', 4],
    ['dash', 8],
  ],
  [
    ['dash', 8],
    ['tank', 5],
    ['bat', 8],
  ],
  [
    ['bat', 8],
    ['tank', 4],
    ['dash', 8],
    ['tank', 4],
  ],
  // Boss 後方的快怪會超前並吸引火力，形成終局壓力
  [
    ['bat', 8],
    ['tank', 4],
    ['boss', 1],
    ['dash', 8],
    ['tank', 3],
  ],
];

const stacks = (g: Game, perk: Perk): number => g.perks.filter((p) => p === perk).length;
const powerRate = (g: Game): number => 1 + 0.2 * stacks(g, 'power');
const hasteRate = (g: Game): number => 1 + 0.2 * stacks(g, 'haste');
const income = (g: Game, base: number): number =>
  Math.round(base * (1 + 0.15 * stacks(g, 'wealth')));

const waveScale = (wave: number): number =>
  1.29 ** (Math.min(8, wave) - 1) * 1.135 ** Math.max(0, wave - 8);
const mapScale = (map: number): number =>
  (1 + 0.57 * region(map) + (0.94 * (sector(map) - 1)) / 119) * (condition(map) === 3 ? 1.2 : 1);

const canManage = (g: Game): boolean => g.phase === 'ready' || g.phase === 'wave';
const towerAt = (g: Game, pad: number): Tower | undefined => g.towers.find((t) => t.pad === pad);
const levelCost = (kind: Kind, level: number): number => Math.round(cost[kind] * 0.8 * level);

function separation(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.sqrt(dx * dx + dz * dz);
}

/** 將路徑距離換算為座標；已走完全程則回傳 null */
function locate(map: number, distance: number): Point | null {
  let left = distance;
  let prev: Point | undefined;
  for (const point of getMap(map).path) {
    if (prev) {
      const length = separation(point[0], point[1], prev[0], prev[1]);
      if (left < length) {
        const ratio = left / length;
        return [prev[0] + (point[0] - prev[0]) * ratio, prev[1] + (point[1] - prev[1]) * ratio];
      }
      left -= length;
    }
    prev = point;
  }
  return null;
}

export function create(map: number, endless = false): Game {
  if (!Number.isInteger(map) || map < 0 || map >= total) throw new RangeError(`未知地圖：${map}`);
  return {
    map,
    endless,
    phase: 'ready',
    wave: 0,
    gold: START_GOLD + supply(map),
    lives: initialHP(map),
    kills: 0,
    time: 0,
    cooldown: 0,
    enemies: [],
    towers: [],
    perks: [],
    charge: 0,
    overdrive: 0,
    queue: [],
    spawnIn: 0,
    nextId: 1,
  };
}

export function preview(wave: number, map = 0): Mob[] {
  return formation(
    map,
    wave,
    (ROSTER[wave <= 8 ? wave - 1 : 4 + ((wave - 1) % 4)] ?? []).flatMap(([kind, count]) =>
      Array<Mob>(count).fill(kind),
    ),
  );
}

export function start(g: Game): void {
  if (g.phase !== 'ready' || (!g.endless && g.wave >= WAVES)) return;
  g.wave += 1;
  g.queue = preview(g.wave, g.map);
  g.spawnIn = 0;
  g.phase = 'wave';
}

export function build(g: Game, pad: number, kind: Kind): void {
  if (
    !Number.isInteger(pad) ||
    !Object.hasOwn(cost, kind) ||
    !canManage(g) ||
    !getMap(g.map).pads[pad] ||
    towerAt(g, pad)
  )
    return;
  if (g.gold < cost[kind]) return;
  g.gold -= cost[kind];
  g.towers.push({ pad, kind, level: 1, reload: 0 });
}

/** 滿級回傳 Infinity，使「金幣是否足夠」的判斷必為否 */
export function upgradeCost(t: Tower): number {
  return t.level >= MAX_LEVEL ? Infinity : levelCost(t.kind, t.level);
}

export function refund(t: Tower): number {
  let invested = cost[t.kind];
  for (let level = 1; level < t.level; level++) invested += levelCost(t.kind, level);
  return Math.floor((invested * REFUND_PERCENT) / 100);
}

export function range(t: Tower): number {
  return TOWERS[t.kind].range + 0.3 * (t.level - 1);
}

export function upgrade(g: Game, pad: number): void {
  const tower = towerAt(g, pad);
  if (!canManage(g) || !tower) return;
  const price = upgradeCost(tower);
  if (g.gold < price) return;
  g.gold -= price;
  tower.level += 1;
}

export function sell(g: Game, pad: number): void {
  const tower = towerAt(g, pad);
  if (!canManage(g) || !tower) return;
  g.gold += refund(tower);
  g.towers = g.towers.filter((t) => t !== tower);
}

export function choose(g: Game, perk: Perk): void {
  if (g.phase !== 'perk' || !offers(g.map, g.wave).includes(perk)) return;
  if (perk === 'repair') {
    g.lives = Math.min(initialHP(g.map), g.lives + 8);
    g.gold += 100;
  }
  g.perks.push(perk);
  // 越晚選，立即金幣越多，彌補剩餘波次較少的收入
  if (perk === 'wealth') g.gold += 40 + 20 * g.wave;
  g.phase = 'ready';
}

function hit(g: Game, e: Enemy, damage: number, fx: Fx[]): void {
  if (e.hp <= 0) return;
  e.hp -= damage;
  if (e.hp > 0) return;
  g.kills += 1;
  g.charge = Math.min(12, g.charge + 1);
  const gold = income(g, MOBS[e.kind].gold);
  g.gold += gold;
  fx.push({ type: 'kill', gold, x: e.x, z: e.z, id: e.id });
}

const removeDead = (g: Game): void => {
  g.enemies = g.enemies.filter((e) => e.hp > 0);
};

/** 若空襲清掉最後一隻敵人，過關結算由下一次 step 處理 */
export function strike(g: Game): Fx[] {
  const lead = g.enemies[0];
  if (g.phase !== 'wave' || g.cooldown > 0 || !lead) return [];
  const fx: Fx[] = [{ type: 'strike', x: lead.x, z: lead.z }];
  const damage = Math.round(
    STRIKE_DAMAGE * waveScale(Math.min(g.wave, 8)) * powerRate(g) * (1 + 0.75 * stacks(g, 'storm')),
  );
  for (const e of g.enemies) hit(g, e, damage, fx);
  removeDead(g);
  g.cooldown =
    (CD * (condition(g.map) === 4 ? 0.75 : 1)) / (hasteRate(g) + 0.5 * stacks(g, 'storm'));
  return fx;
}

export function boost(g: Game) {
  if (g.phase !== 'wave' || g.overdrive > 0 || g.charge < 12 || !g.enemies.length) return false;
  g.charge = 0;
  g.overdrive = 8;
  for (const t of g.towers) t.reload = 0;
  return true;
}
function spawn(g: Game, h: number): void {
  g.spawnIn -= h;
  while (g.spawnIn <= 0) {
    const kind = g.queue.shift();
    if (!kind) return;
    const hp = Math.round(
      MOBS[kind].hp *
        waveScale(g.wave) *
        mapScale(g.map) *
        (condition(g.map) === 2 && kind === 'tank'
          ? 1.35
          : condition(g.map) === 6 && kind === 'boss'
            ? 1.4
            : 1),
    );
    // 座標由同一子步進的 advance 立即寫入
    g.enemies.push({ id: g.nextId, kind, x: 0, z: 0, hp, maxHp: hp, slow: 0, distance: 0 });
    g.nextId += 1;
    g.spawnIn += MOBS[kind].gap * (condition(g.map) === 5 ? 0.72 : 1);
  }
}

function advance(g: Game, h: number, fx: Fx[]): void {
  for (const e of g.enemies) {
    const mob = MOBS[e.kind];
    e.distance +=
      mob.speed * (condition(g.map) === 1 ? 1.14 : 1) * (e.slow > 0 ? mob.chill : 1) * h;
    e.slow = Math.max(0, e.slow - h);
    const at = locate(g.map, e.distance);
    if (at) {
      e.x = at[0];
      e.z = at[1];
    } else {
      // 抵達風車：扣命並移除，不給獎勵
      e.hp = 0;
      g.lives = Math.max(0, g.lives - mob.leak);
      fx.push({ type: 'leak', x: e.x, z: e.z, id: e.id });
    }
  }
  removeDead(g);
}

/** 射程內走得最遠的存活敵人 */
function findTarget(g: Game, t: Tower): Enemy | undefined {
  const pad = getMap(g.map).pads[t.pad];
  if (!pad) return undefined;
  const reach = range(t);
  let best: Enemy | undefined;
  for (const e of g.enemies) {
    if (e.hp <= 0 || separation(e.x, e.z, pad[0], pad[1]) > reach) continue;
    if (!best || e.distance > best.distance) best = e;
  }
  return best;
}

function fire(g: Game, h: number, fx: Fx[]): void {
  for (const t of g.towers) {
    t.reload -= h;
    if (t.reload > 0) continue;
    const target = findTarget(g, t);
    if (!target) {
      t.reload = 0;
      continue;
    }
    const spec = TOWERS[t.kind];
    // 累加而非覆寫，保留子步進餘數，避免攻速被量化
    t.reload += spec.interval / hasteRate(g) / (g.overdrive > 0 ? 2 : 1);
    fx.push({ type: 'shot', x: target.x, z: target.z, kind: t.kind, pad: t.pad, id: target.id });
    const damage = Math.round(spec.damage * (LEVEL_DAMAGE[t.level - 1] ?? 1) * powerRate(g));
    for (const e of g.enemies) {
      if (
        e !== target &&
        separation(e.x, e.z, target.x, target.z) >=
          spec.splash * (t.kind === 'bomb' ? 1 + 0.35 * stacks(g, 'blast') : 1)
      )
        continue;
      if (t.kind === 'ice') e.slow = Math.max(e.slow, 1.2 + 0.4 * t.level + stacks(g, 'frost'));
      const bonus =
        (e.slow > 0 ? 0.45 * stacks(g, 'frost') : 0) +
        (t.kind === 'bomb' ? 0.15 * stacks(g, 'blast') : 0) +
        (t.kind === 'bolt' && (e.kind === 'tank' || e.kind === 'boss')
          ? 0.85 * stacks(g, 'pierce')
          : 0);
      hit(g, e, Math.round(damage * (1 + bonus)), fx);
    }
  }
  removeDead(g);
}

function settle(g: Game): void {
  g.gold += income(g, 20 + 5 * g.wave);
  if (!g.endless && g.wave >= WAVES) g.phase = 'won';
  else g.phase = g.wave % 2 === 0 ? 'perk' : 'ready';
}

function tick(g: Game, h: number, fx: Fx[]): void {
  g.time += h;
  g.overdrive = g.overdrive - h < 1e-9 ? 0 : g.overdrive - h;
  spawn(g, h);
  advance(g, h, fx);
  // 先判敗再判勝：最後一隻漏怪歸零生命時不算過關
  if (g.lives <= 0) {
    g.phase = 'lost';
    return;
  }
  fire(g, h, fx);
  if (g.queue.length === 0 && g.enemies.length === 0) settle(g);
}

export function step(g: Game, dt: number): Fx[] {
  const fx: Fx[] = [];
  if (!Number.isFinite(dt)) return fx;
  let left = dt;
  while (left > 1e-9 && g.phase !== 'won' && g.phase !== 'lost') {
    const h = Math.min(left, MAX_STEP);
    left -= h;
    g.cooldown = g.cooldown - h < 1e-9 ? 0 : g.cooldown - h;
    if (g.phase === 'wave') tick(g, h, fx);
  }
  return fx;
}
