import { TW21_START, TW21_SEGMENT, TW21_SPACING } from './tw21.js';

// Distances in the menu and split clocks are relative to the chosen start.
// Geometry, scoring and scenery all use absolute indices of the same centreline.
function stage(id, name, section, targets) {
  const full = section === null;
  const start = TW21_START + (section ?? 0) * TW21_SEGMENT;
  const km = full ? [7, 14, 21] : [2, 5, 7];
  const index = (metres) => start + Math.round(metres / TW21_SPACING);
  const gates = km.map((k) => index(k * 1000));
  return [
    id,
    {
      id,
      name,
      pointToPoint: true,
      start,
      end: gates.at(-1),
      gates,
      km,
      range: full ? '全程 21 KM' : section * 7 + '–' + (section + 1) * 7 + ' KM',
      targets: targets.map(([metres, offset, label]) => ({ index: index(metres), offset, label })),
    },
  ];
}

export const tw21Stages = new Map([
  stage('tw21', '天冷至長流', null, [
    [1420, 2, '白冷圳'],
    [10600, -2, '髮夾彎'],
    [17480, 2, '長福橋'],
  ]),
  stage('tw21-rise', '天冷爬坡', 0, [
    [1420, 2, '渡槽'],
    [3450, -2, '山腰'],
    [6260, 2, '越嶺'],
  ]),
  stage('tw21-bends', '連彎下坡', 1, [
    [750, -2, '山稜'],
    [3600, 2, '髮夾彎'],
    [5480, -2, '二櫃橋'],
  ]),
  stage('tw21-valley', '長流溪谷', 2, [
    [900, 2, '福興'],
    [3480, -2, '長福橋'],
    [6540, 2, '長流'],
  ]),
]);

export function kilometre(index) {
  return Math.max(0, Math.min(21, ((index - TW21_START) * TW21_SPACING) / 1000));
}
