import { describe, expect, it } from 'vitest';
import { getBoardDate, getMoneyBoxExample, getValidCashBuy } from '../update-seo-rate-examples.mjs';

describe('getMoneyBoxExample', () => {
  const snapshot = {
    timestamp: '2026-12-01T07:00:00Z',
    sourcePublishedAt: '2026-11-26T05:12:03.708Z',
    rates: { TWD: { sell: 40.8, buy: 41.1 } },
  };

  it('保留來源日期與原始雙向牌告', () => {
    expect(getMoneyBoxExample(snapshot)).toMatchObject({
      rateDate: '2026-11-26',
      rate: 40.8,
      rateBuy: 41.1,
      rateInverse: 0.02451,
    });
  });

  it('缺少來源發布日期時省略範例', () => {
    expect(getMoneyBoxExample({ ...snapshot, sourcePublishedAt: undefined })).toBeNull();
  });

  it('拒絕缺漏或反向的買賣價', () => {
    expect(getMoneyBoxExample({ ...snapshot, rates: { TWD: { sell: 40.8 } } })).toBeNull();
    expect(
      getMoneyBoxExample({ ...snapshot, rates: { TWD: { sell: 41.1, buy: 40.8 } } }),
    ).toBeNull();
  });
});

describe('getBoardDate', () => {
  it('uses the Taipei date from an ISO timestamp with +08:00', () => {
    expect(getBoardDate('2026-09-28T16:58:28+08:00')).toBe('2026-09-28');
  });

  it('converts UTC timestamps across the Taipei midnight boundary', () => {
    expect(getBoardDate('2026-09-27T18:00:00Z')).toBe('2026-09-28');
  });

  it('omits board date when only fetch time is available', () => {
    expect(getBoardDate('invalid', '2026/09/28 16:58:28')).toBeNull();
  });

  it('keeps Friday board date when fetched on Sunday', () => {
    expect(getBoardDate('2026-09-25T16:58:28+08:00', '2026/09/27 12:00:00')).toBe('2026-09-25');
  });

  it('returns null when neither timestamp is valid', () => {
    expect(getBoardDate('2026-02-30T16:58:28+08:00', '2026/02/30 16:58:28')).toBeNull();
  });
});

describe('getValidCashBuy', () => {
  it.each([undefined, null, '31.38', 0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'omits invalid cashBuy %s',
    (cashBuy) => {
      expect(getValidCashBuy(cashBuy, 31.5)).toBeUndefined();
    },
  );

  it('keeps a positive finite cashBuy below cashSell', () => {
    expect(getValidCashBuy(31.38, 31.5)).toBe(31.38);
  });

  it('omits cashBuy at or above cashSell', () => {
    expect(getValidCashBuy(31.5, 31.5)).toBeUndefined();
    expect(getValidCashBuy(31.51, 31.5)).toBeUndefined();
  });
});
