import { CURRENCY_DEFINITIONS } from './constants';
import type { CurrencyCode, RateType } from './types';
import type { RateDetails } from './hooks/useExchangeRates';

export const DEFAULT_CARD_FEE_PERCENT = 1.5;
export const MAX_CARD_FEE_PERCENT = 3;

export interface CardEstimate {
  rate: number;
  basis: RateType;
}

export function getCardEstimate(
  from: CurrencyCode,
  to: CurrencyCode,
  details: Record<string, RateDetails> | undefined,
  feePercent: number,
): CardEstimate | null {
  if ((from === 'TWD') === (to === 'TWD')) return null;
  if (!Number.isFinite(feePercent) || feePercent < 0 || feePercent > MAX_CARD_FEE_PERCENT) {
    return null;
  }

  // 過渡期：卡組織匯率尚無合規來源，以臺銀牌告中間價近似卡組織批發匯率（docs/dev/050 §3.5）。
  // 即期兩側齊全時用即期中間價，否則退回現金中間價並標示依據。
  const board = details?.[from === 'TWD' ? to : from];
  const midpoint = (basis: RateType) => {
    const buy = board?.[basis]?.buy ?? 0;
    const sell = board?.[basis]?.sell ?? 0;
    return Number.isFinite(buy) && Number.isFinite(sell) && buy > 0 && sell > 0
      ? (buy + sell) / 2
      : null;
  };
  const spotMid = midpoint('spot');
  const basis: RateType = spotMid === null ? 'cash' : 'spot';
  const mid = spotMid ?? midpoint('cash');
  if (mid === null) return null;

  const costInTwd = mid * (1 + feePercent / 100);
  return { rate: from === 'TWD' ? 1 / costInTwd : costInTwd, basis };
}

export function calculateCardAmount(
  input: string,
  unitRate: number | null,
  outputCurrency: CurrencyCode,
  lastEdited: 'from' | 'to',
): string {
  if (unitRate === null || input.trim() === '') return '';
  const amount = Number(input);
  const result = lastEdited === 'from' ? amount * unitRate : amount / unitRate;
  const decimals = CURRENCY_DEFINITIONS[outputCurrency].decimals;
  const scale = 10 ** decimals;
  const scaled = result * scale;
  if (!Number.isFinite(scaled) || scaled < 0 || scaled > Number.MAX_SAFE_INTEGER) return '';

  const nearest = Math.round(scaled);
  const isWhole = Math.abs(scaled - nearest) <= Number.EPSILON * scaled;
  // 防止浮點尾差多收一個最小單位；臺幣成本進位，外幣預算捨去。
  const rounded = isWhole
    ? nearest
    : outputCurrency === 'TWD'
      ? Math.ceil(scaled)
      : Math.floor(scaled);
  return (rounded / scale).toFixed(decimals);
}
