import { getMap, total } from './maps';
import { cost, WAVES, type Game } from './engine';
import { perks } from './expedition';

let lastSnapshot: string | null = null;
export const key = 'cloudwatch:v1';
export interface Logbook {
  stars: number[];
  best: number;
  sound: boolean;
  save: Game | null;
  seconds: number;
}
const fresh = (): Logbook => ({
  stars: Array<number>(total).fill(0),
  best: 0,
  sound: true,
  save: null,
  seconds: 0,
});
const positive = (n: number) => Number.isFinite(n) && n >= 0;
const mob = (kind: string) => ['bat', 'dash', 'tank', 'boss'].includes(kind);
export function validGame(g: Game) {
  if (
    !g ||
    !Number.isInteger(g.map) ||
    g.map < 0 ||
    g.map >= total ||
    typeof g.endless !== 'boolean'
  )
    return false;
  if (
    !['ready', 'wave', 'perk'].includes(g.phase) ||
    ![g.gold, g.time, g.kills, g.wave, g.cooldown, g.nextId].every(positive) ||
    !Number.isFinite(g.spawnIn) ||
    !Number.isInteger(g.wave) ||
    !Number.isInteger(g.lives) ||
    g.lives <= 0 ||
    g.lives > 20 ||
    (!g.endless && (g.wave > WAVES || (g.wave === WAVES && g.phase !== 'wave'))) ||
    (g.phase !== 'ready' && g.wave === 0)
  )
    return false;
  return (
    Array.isArray(g.queue) &&
    g.queue.every(mob) &&
    Array.isArray(g.perks) &&
    g.perks.every((p) => Object.hasOwn(perks, p)) &&
    Array.isArray(g.towers) &&
    new Set(g.towers.map((t) => t.pad)).size === g.towers.length &&
    g.towers.every(
      (t) =>
        Number.isInteger(t.pad) &&
        getMap(g.map).pads[t.pad] &&
        Object.hasOwn(cost, t.kind) &&
        [1, 2, 3].includes(t.level) &&
        Number.isFinite(t.reload),
    ) &&
    Array.isArray(g.enemies) &&
    g.enemies.every(
      (e) =>
        mob(e.kind) &&
        [e.x, e.z, e.hp, e.maxHp, e.distance, e.slow, e.id].every(Number.isFinite) &&
        e.hp > 0 &&
        e.maxHp > 0,
    )
  );
}
export function read(): Logbook {
  const book = fresh();
  try {
    lastSnapshot = localStorage.getItem(key);
    const data = JSON.parse(lastSnapshot ?? 'null') as Logbook | null;
    if (!data) return book;
    if (Array.isArray(data.stars))
      book.stars = book.stars.map((_, i) =>
        [1, 2, 3].includes(data.stars[i]) ? data.stars[i] : 0,
      );
    if (positive(data.best)) book.best = data.best;
    if (positive(data.seconds)) book.seconds = data.seconds;
    book.sound = data.sound !== false;
    if (data.save && validGame(data.save)) {
      book.save = data.save;
      if (!positive(book.save.charge)) book.save.charge = 0;
      if (!positive(book.save.overdrive)) book.save.overdrive = 0;
    }
  } catch {
    /* 保留可用的旅程紀錄 */
  }
  return book;
}
export function write(book: Logbook) {
  try {
    if (localStorage.getItem(key) !== lastSnapshot) return false;
    const next = JSON.stringify(book);
    if (next !== lastSnapshot) localStorage.setItem(key, next);
    lastSnapshot = next;
    return true;
  } catch {
    return false;
  }
}
