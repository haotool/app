// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeQuote, type QuoteSnapshot } from '@app/shared/fx';
import { getFxBuildSnapshotQuotes, useFxBoardRates } from '../useFxBoardRates';

const feed = vi.hoisted(() => ({
  quotes: [] as QuoteSnapshot[],
  error: null as string | null,
  lastFetchedAt: null as string | null,
}));
vi.mock('../useFxQuotes', () => ({
  useFxQuotes: () => ({ ...feed, providerStatuses: new Map(), releaseId: null, isLoading: false }),
}));
const legacy = vi.hoisted(() => ({
  getExchangeRates: vi.fn(),
  getBuildTimeExchangeRates: vi.fn(),
}));
vi.mock('../../../../services/exchangeRateService', () => legacy);

const live = normalizeQuote({
  providerId: 'bot',
  subjectCurrency: 'USD',
  priceCurrency: 'TWD',
  unitAmount: '1',
  providerBuyPrice: '30.5',
  providerSellPrice: '31.5',
  sourcePublishedAt: '2026-12-08T01:00:00.000Z',
  fetchedAt: '2026-12-08T01:05:00.000Z',
  lastSuccessfulCheckAt: '2026-12-08T01:05:00.000Z',
  serviceCountry: 'TW',
  deliveryMethod: 'cash',
  channel: 'branch',
  dataKind: 'published_board',
});

beforeEach(() => {
  feed.quotes = [];
  feed.error = null;
  feed.lastFetchedAt = null;
});

describe('useFxBoardRates', () => {
  it('v3 尚未載入時以建置快照提供首屏牌告', () => {
    const { result } = renderHook(() => useFxBoardRates());
    const usd = getFxBuildSnapshotQuotes().find(
      (q) => q.providerId === 'bot' && q.quoteSeriesId.includes(':cash:') && q.toCurrency === 'USD',
    );
    expect(result.current.rates.TWD).toBe(1);
    expect(result.current.rates.USD).toBe(Number(usd?.sourceQuote.providerSellPrice));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.source).toBe('fx-v3-build-snapshot');
    expect(result.current.lastFetchedAt).toBeNull();
    expect(result.current.lastUpdate).toMatch(/^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('刷新失敗且無即時報價時標示 fallback', () => {
    feed.error = '匯率暫時無法更新';
    const { result } = renderHook(() => useFxBoardRates());
    expect(result.current.source).toBe('fallback');
    expect(result.current.error).toBeNull();
  });

  it('已驗證 release 優先，牌告與時間取自 v3 臺銀報價', () => {
    feed.quotes = live;
    feed.lastFetchedAt = '2026-12-08T01:06:00.000Z';
    const { result } = renderHook(() => useFxBoardRates());
    expect(result.current.rates.USD).toBe(31.5);
    expect(result.current.details['USD']).toEqual({
      name: '美元',
      cash: { buy: 30.5, sell: 31.5 },
      spot: { buy: null, sell: null },
    });
    expect(result.current.rates.JPY).toBeNull();
    expect(result.current.lastUpdate).toBe('2026/12/08 09:05:00');
    expect(result.current.sourcePublishedAt).toBe('2026-12-08T01:00:00.000Z');
    expect(result.current.lastFetchedAt).toBe('2026-12-08T01:06:00.000Z');
    expect(result.current.source).toBe('fx-v3');
  });

  it('不讀取 v2 匯率服務', () => {
    renderHook(() => useFxBoardRates());
    expect(legacy.getExchangeRates).not.toHaveBeenCalled();
    expect(legacy.getBuildTimeExchangeRates).not.toHaveBeenCalled();
  });
});
