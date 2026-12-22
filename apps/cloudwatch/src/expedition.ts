import { random, region, sector } from './maps';
import type { Mob, Perk } from './engine';
export const weather = [
  ['晴空', '微風和煦，適合部署各式砲塔。'],
  ['順風', '敵軍移速提高 14%，起始多 30 金幣。'],
  ['鋼甲', '重甲龜生命提高 35%，冰塔更能發揮。'],
  ['補給', '多 60 金幣，敵軍也多 20% 生命。'],
  ['急行', '疾行獸增援，空襲冷卻縮短 25%。'],
  ['夜襲', '蝠群接連來襲，敵人出場更密集。'],
  ['王旗', '魔王生命提高 40%，起始多 40 金幣。'],
  ['孤注', '燈塔僅有 8 點耐久，起始多 50 金幣。'],
];
export const condition = (id: number) =>
  sector(id) === 1
    ? 0
    : (sector(id) * 5 + Math.floor(sector(id) / 8) + region(id) * 3) % weather.length;
export const initialHP = (id: number) => (condition(id) === 7 ? 8 : 20);
export const supply = (id: number) => [0, 30, 0, 60, 0, 0, 40, 50][condition(id)];
export const perks: Record<Perk, [string, string]> = {
  power: ['穿甲彈', '全塔與空襲傷害 +20%'],
  haste: ['渦輪增壓', '全塔攻速與空襲充能 +20%'],
  wealth: ['商隊契約', '立即獲得補給，後續收入 +15%'],
  frost: ['極寒領域', '冰塔延長緩速，受凍敵人額外承受塔傷 45%'],
  blast: ['烈焰核心', '重砲爆炸半徑 +35%，重砲傷害 +15%'],
  storm: ['赤翼王牌', '空襲傷害 +75%，充能速度 +50%'],
  pierce: ['獵王弩', '速射塔對重甲與魔王傷害 +85%'],
  repair: ['緊急維修', '修復 8 點耐久，獲得 100 金幣'],
};
export function offers(id: number, wave: number): Perk[] {
  if (!id && wave === 2) return ['power', 'haste', 'wealth'];
  const rng = random(id * 99 + wave);
  const choices = Object.keys(perks) as Perk[];
  const take = () => choices.splice(Math.floor(rng() * choices.length), 1)[0];
  return [take(), take(), take()];
}
export function formation(id: number, wave: number, base: Mob[]) {
  if (!id && wave <= 8) return base;
  const rng = random(id * 1117 + wave);
  const order = base.slice();
  const rule = condition(id);
  if (rule === 4) order.push('dash', 'dash', 'dash');
  if (rule === 5) order.unshift('bat', 'bat', 'bat', 'bat');
  for (let i = 0; i < Math.min(12, Math.floor(wave / 2) + region(id)); i++) {
    const k = rng();
    order.splice(
      Math.floor(rng() * order.length),
      0,
      k < 0.21 && wave >= 3 ? 'tank' : k < 0.62 ? 'dash' : 'bat',
    );
  }
  if (wave > 8 && wave % 4 === 0) order.push('boss');
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    if (order[i] === 'boss' || order[j] === 'boss') continue;
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
