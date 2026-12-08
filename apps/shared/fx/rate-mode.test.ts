import { describe, expect, it } from 'vitest';
import { applyRateMode, estimate, normalizeQuote, validateQuoteSnapshot } from './index';
// 每 1 USD：業者買入 31.5、賣出 32 TWD。
const usd = {
  providerId: 'bot',
  subjectCurrency: 'USD',
  priceCurrency: 'TWD',
  unitAmount: '1',
  providerBuyPrice: '31.5',
  providerSellPrice: '32',
  dataKind: 'published_board' as const,
  sourcePublishedAt: '2026-12-08T00:00:00Z',
  fetchedAt: '2026-12-08T00:05:00Z',
  lastSuccessfulCheckAt: '2026-12-08T00:05:00Z',
  serviceCountry: 'TW',
  deliveryMethod: 'cash' as const,
  channel: 'branch' as const,
};
const [usdToTwd, twdToUsd] = normalizeQuote(usd) as [
  ReturnType<typeof normalizeQuote>[number],
  ReturnType<typeof normalizeQuote>[number],
];
const rates = (mode: 'auto' | 'sell' | 'mid') =>
  [usdToTwd, twdToUsd].map((quote) => applyRateMode(quote, mode).rate);

describe('applyRateMode', () => {
  it('keeps auto as the directional executable price without copying', () => {
    expect(applyRateMode(usdToTwd, 'auto')).toBe(usdToTwd);
    expect(rates('auto')).toEqual(['31.5', '0.03125']);
  });

  it('prices both directions at the provider sell price in sell mode', () => {
    expect(rates('sell')).toEqual(['32', '0.03125']);
  });

  it('prices both directions at the board midpoint in mid mode', () => {
    expect(rates('mid')).toEqual(['31.75', '0.031496062992']);
  });

  it('keeps quote identity and the original board for evidence lookups', () => {
    const mid = applyRateMode(usdToTwd, 'mid');
    expect(mid.quoteId).toBe(usdToTwd.quoteId);
    expect(usdToTwd.sourceQuote.providerBuyPrice).toBe('31.5');
    expect(validateQuoteSnapshot(mid)).toBe(true);
  });

  it('uses the same basis for EXACT_IN and EXACT_OUT', () => {
    const mid = applyRateMode(usdToTwd, 'mid');
    const request = { fromCurrency: 'USD', toCurrency: 'TWD' } as const;
    expect(estimate(mid, { ...request, amount: '100', mode: 'EXACT_IN' }).toAmount).toBe('3175');
    expect(estimate(mid, { ...request, amount: '3175', mode: 'EXACT_OUT' }).fromAmount).toBe('100');
  });

  it('respects unit amounts quoted per 100 units', () => {
    const jpy = normalizeQuote({
      ...usd,
      subjectCurrency: 'JPY',
      unitAmount: '100',
      providerBuyPrice: '20.5',
      providerSellPrice: '21',
    });
    expect(jpy.map((quote) => applyRateMode(quote, 'mid').rate)).toEqual([
      '0.2075',
      '4.819277108434',
    ]);
  });

  it('marks the quote unavailable when the mode needs a missing side', () => {
    const [noSell] = normalizeQuote({ ...usd, providerSellPrice: null });
    for (const mode of ['sell', 'mid'] as const) {
      expect(applyRateMode(noSell!, mode)).toMatchObject({
        status: 'unavailable',
        rate: null,
        unavailableReason: 'not_quoted',
      });
    }
  });
});
