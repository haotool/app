/**
 * 季節氛圍：日期判斷、氛圍輪替、使用者偏好與彩蛋事件（純邏輯，無 React）。
 *
 * 只在客戶端 effect 中呼叫日期相關函式，避免 SSG 與 hydration 不一致。
 */

export type SeasonalLayer = 'snow' | 'sparkle' | 'lights' | 'frost';

export interface ChristmasAmbience {
  id: 'snowfall' | 'starlight' | 'fairy-lights' | 'frost' | 'holiday';
  layers: readonly SeasonalLayer[];
  /** 雪量倍率（1 = 標準）。 */
  snow: number;
}

/** 12 月每日輪替的四種氛圍；24–25 日固定為完整節日版。 */
export const CHRISTMAS_AMBIENCES: readonly ChristmasAmbience[] = [
  { id: 'snowfall', layers: ['snow'], snow: 1 },
  { id: 'starlight', layers: ['sparkle', 'snow'], snow: 0.6 },
  { id: 'fairy-lights', layers: ['lights', 'snow'], snow: 0.6 },
  { id: 'frost', layers: ['frost', 'snow'], snow: 0.45 },
];

const HOLIDAY: ChristmasAmbience = {
  id: 'holiday',
  layers: ['sparkle', 'lights', 'snow'],
  snow: 0.8,
};

/** 非 12 月回傳 null；12 月依日期決定氛圍，同一天所有使用者一致。 */
export function getChristmasAmbience(date: Date): ChristmasAmbience | null {
  if (date.getMonth() !== 11) return null;
  const day = date.getDate();
  if (day === 24 || day === 25) return HOLIDAY;
  return CHRISTMAS_AMBIENCES[day % CHRISTMAS_AMBIENCES.length] ?? null;
}

export const SEASONAL_STORAGE_KEY = 'ratewise-seasonal-ambience';
/** 舊版聖誕彩蛋遺留的 key，啟動時順手清除。 */
const LEGACY_KEYS = ['ratewise-december-theme-disabled', 'ratewise_christmas_tree_position'];

export function isSeasonalEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(SEASONAL_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSeasonalEnabled(enabled: boolean): void {
  try {
    if (enabled) localStorage.removeItem(SEASONAL_STORAGE_KEY);
    else localStorage.setItem(SEASONAL_STORAGE_KEY, 'off');
  } catch {
    // 無痕模式等無法寫入時，僅本次生效。
  }
  window.dispatchEvent(new CustomEvent(SEASONAL_TOGGLE_EVENT, { detail: enabled }));
}

export function clearLegacySeasonalKeys(): void {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // 忽略
  }
}

export const SEASONAL_TOGGLE_EVENT = 'ratewise:seasonal-toggle';
export const SEASONAL_BURST_EVENT = 'ratewise:seasonal-burst';

/** 彩蛋：計算機輸入 106575 ÷ 1225（＝87，1225 即 12/25）。 */
export function isChristmasExpression(expression: string): boolean {
  return expression.replace(/\s+/g, '').replace(/\//g, '÷') === '106575÷1225';
}

export function triggerSeasonalBurst(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SEASONAL_BURST_EVENT));
}
