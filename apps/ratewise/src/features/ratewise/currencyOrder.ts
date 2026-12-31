import { CURRENCY_DEFINITIONS, DEFAULT_BASE_CURRENCY } from './constants';
import type { CurrencyCode } from './types';

const codes = Object.keys(CURRENCY_DEFINITIONS) as CurrencyCode[];

/** 固定基準幣、使用者排列的收藏、其餘依代碼排序。忽略舊偏好中不支援或重複的代碼。 */
export function getAllCurrenciesSorted(favorites: readonly CurrencyCode[]): CurrencyCode[] {
  const pinned = new Set<CurrencyCode>([DEFAULT_BASE_CURRENCY]);
  for (const code of favorites) {
    if (codes.includes(code)) pinned.add(code);
  }
  return [...pinned, ...codes.filter((code) => !pinned.has(code)).sort()];
}
