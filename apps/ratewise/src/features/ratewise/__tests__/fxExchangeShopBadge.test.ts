import { describe, expect, it } from 'vitest';
import {
  EXCHANGE_SHOP_STALE_THRESHOLD_HOURS,
  getExchangeShopRateAgeHours,
  isExchangeShopRateStale,
} from '../fxExchangeShopBadge';

describe('換錢所匯率過期判定', () => {
  const at = (iso: string) => Date.parse(iso);
  const rate = { timestamp: '2026-05-07T04:00:00.000Z' };

  it('門檻常數為 24 小時（比 workflow 的 30h 營運告警嚴格）', () => {
    expect(EXCHANGE_SHOP_STALE_THRESHOLD_HOURS).toBe(24);
  });

  it('以 ISO timestamp 計算年齡（無條件捨去至小時）', () => {
    expect(getExchangeShopRateAgeHours(rate, at('2026-05-07T05:59:00.000Z'))).toBe(1);
    expect(getExchangeShopRateAgeHours(rate, at('2026-05-08T09:00:00.000Z'))).toBe(29);
  });

  it('未達門檻不判定過期，達門檻即判定', () => {
    expect(isExchangeShopRateStale(rate, at('2026-05-08T03:59:00.000Z'))).toBe(false);
    expect(isExchangeShopRateStale(rate, at('2026-05-08T04:00:00.000Z'))).toBe(true);
  });

  it('timestamp 為 null 或無法解析時年齡未知，且不判定過期', () => {
    const far = at('2030-01-01T00:00:00.000Z');
    expect(getExchangeShopRateAgeHours({ timestamp: null }, far)).toBeNull();
    expect(getExchangeShopRateAgeHours({ timestamp: 'not-a-date' }, far)).toBeNull();
    expect(isExchangeShopRateStale({ timestamp: null }, far)).toBe(false);
    expect(isExchangeShopRateStale({ timestamp: 'not-a-date' }, far)).toBe(false);
  });
});
