import { tw21Stages } from './mountainStages.js';
import { railStage } from './railRun.js';
// Centreline sample indices on the Taiwan course, in the direction of travel.
export const EAST_START = 2060,
  EAST_END = 3260;
export const checks = [1, 2, 3].map((i) => EAST_START + (i * (EAST_END - EAST_START)) / 3);
export const mountain = { start: 520, end: 1720, gates: [920, 1320, 1720] };
export const east = { start: EAST_START, end: EAST_END, gates: checks };
export const headland = { start: 0, end: 1200, gates: [400, 800, 1200] };
export const bayRun = { start: 0, end: 1200, gates: [400, 800, 1200] };
const stages = new Map([
  ...tw21Stages,
  ['rail', railStage],
  ['wind', bayRun],
  ['stars', headland],
  ['summit', mountain],
  ['coast', east],
]);
export const timedStage = (id) => stages.get(id) ?? null;
const awards = ['金牌', '銀牌', '銅牌'];
export function challenge(seconds, wet, summit = false) {
  const times = summit ? [110, 118, 135] : wet ? [90, 98, 114] : [74, 81, 93];
  const rank = times.findIndex((t) => seconds > 0 && seconds <= t);
  const target = rank < 0 ? (summit ? 2 : 0) : Math.max(0, rank - 1);
  return { award: awards[rank] || '', next: awards[target], goal: times[target] };
}
