import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  formatTaipeiDateTime,
  getBoardDate,
  getMoneyBoxExample,
  getValidCashBuy,
  readBuildSnapshotRates,
} from '../update-seo-rate-examples.mjs';

describe('getMoneyBoxExample', () => {
  // v3 MoneyBox TWD/KRW SourceQuote：業者買入 TWD 40.8、業者賣出 TWD 41.1。
  const row = {
    providerId: 'moneybox',
    subjectCurrency: 'TWD',
    priceCurrency: 'KRW',
    unitAmount: '1',
    providerBuyPrice: '40.8',
    providerSellPrice: '41.1',
    sourcePublishedAt: '2026-11-26T05:12:03.708Z',
  };

  it('保留來源日期與原始雙向牌告', () => {
    expect(getMoneyBoxExample(row)).toMatchObject({
      rateDate: '2026-11-26',
      rate: 40.8,
      rateBuy: 41.1,
      rateInverse: 0.02451,
    });
  });

  it('缺少來源發布日期時省略範例', () => {
    expect(getMoneyBoxExample({ ...row, sourcePublishedAt: null })).toBeNull();
  });

  it('拒絕缺漏或反向的買賣價', () => {
    expect(getMoneyBoxExample({ ...row, providerSellPrice: null })).toBeNull();
    expect(
      getMoneyBoxExample({ ...row, providerBuyPrice: '41.1', providerSellPrice: '40.8' }),
    ).toBeNull();
    expect(getMoneyBoxExample(undefined)).toBeNull();
  });
});

describe('readBuildSnapshotRates', () => {
  it('由 v3 建置快照取臺銀牌告與臺北時間', () => {
    const snapshot = JSON.parse(
      readFileSync(
        resolve(__dirname, '../../src/config/generated/fx-build-snapshot.json'),
        'utf-8',
      ),
    );
    const { details, updateTime } = readBuildSnapshotRates(snapshot);
    expect(details.USD.cash.sell).toBeGreaterThan(details.USD.cash.buy);
    expect(updateTime).toMatch(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('來源缺發布時間時退回檢查時間，顯示字串與 ISO 為同一時間點', () => {
    const snapshot = JSON.parse(
      readFileSync(
        resolve(__dirname, '../../src/config/generated/fx-build-snapshot.json'),
        'utf-8',
      ),
    );
    for (const row of snapshot.sourceQuotes) row.sourcePublishedAt = null;
    const { sourcePublishedAt, updateTime, updateTimeIso } = readBuildSnapshotRates(snapshot);
    expect(sourcePublishedAt).toBeNull();
    expect(updateTimeIso).toBeTruthy();
    expect(formatTaipeiDateTime(updateTimeIso)).toBe(updateTime);
  });

  it('臺北時間跨日', () => {
    expect(formatTaipeiDateTime('2026-12-07T16:30:00.000Z')).toBe('2026/12/08 00:30:00');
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
