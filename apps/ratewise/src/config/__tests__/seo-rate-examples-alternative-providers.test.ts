import { describe, expect, it } from 'vitest';
import { SEO_RATE_EXAMPLES } from '../generated/seo-rate-examples';

describe('SEO 換匯比較產物', () => {
  it('有明洞換匯所範例時，保留報價方向、單位與來源日期', () => {
    const krw = SEO_RATE_EXAMPLES['KRW'];
    expect(krw).toBeDefined();
    for (const provider of krw!.alternativeProviders ?? []) {
      expect(provider).toMatchObject({
        name: '明洞換匯所',
        source: 'MoneyBox',
        rateDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        note: expect.stringContaining('歷史牌告範例'),
      });
      expect(provider.rate).toBeGreaterThan(0);
      expect(provider.rateBuy).toBeGreaterThanOrEqual(provider.rate);
      expect(provider.rate * provider.rateInverse).toBeCloseTo(1, 4);
    }
  });

  it('其他幣別各自保留自己的匯差範例', () => {
    expect(SEO_RATE_EXAMPLES['USD']!.alternativeProviders).toBeUndefined();
    expect(SEO_RATE_EXAMPLES['JPY']!.alternativeProviders).toBeUndefined();
    expect(SEO_RATE_EXAMPLES['EUR']!.alternativeProviders).toBeUndefined();
  });
});
