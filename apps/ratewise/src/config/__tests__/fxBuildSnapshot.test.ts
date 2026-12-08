import { describe, expect, it } from 'vitest';
import { normalizeQuote, type SourceQuote } from '@app/shared/fx';
import type { ActiveRelease } from '@app/shared/fx/release';
import {
  botBoardFromQuotes,
  buildFxBuildSnapshot,
  quotesFromBuildSnapshot,
  ssgAmountResult,
} from '../fxBuildSnapshot';
import committedSnapshot from '../generated/fx-build-snapshot.json';

const botRow = (deliveryMethod: 'cash' | 'account', buy: string, sell: string): SourceQuote => ({
  providerId: 'bot',
  subjectCurrency: 'USD',
  priceCurrency: 'TWD',
  unitAmount: '1',
  providerBuyPrice: buy,
  providerSellPrice: sell,
  sourcePublishedAt: '2026-12-07T23:11:00.000Z',
  fetchedAt: '2026-12-08T00:26:27.192Z',
  lastSuccessfulCheckAt: '2026-12-08T00:26:27.192Z',
  serviceCountry: 'TW',
  deliveryMethod,
  channel: deliveryMethod === 'cash' ? 'branch' : 'online',
  feeStatus: 'unknown',
  dataKind: 'published_board',
});
const rows = [botRow('cash', '32.56000', '33.23000'), botRow('account', '32.88500', '33.03500')];
const quotes = rows.flatMap(normalizeQuote);

describe('v3 建置快照', () => {
  it('SSG 外幣換臺幣使用銀行現金買入價，臺幣換外幣使用現金賣出價', () => {
    const toTwd = ssgAmountResult(quotes, 'USD', 'TWD', '500');
    expect(toTwd).toMatchObject({ boardPrice: '32.56', result: 16280 });
    // 舊行為兩方向皆用現金賣出（500 × 33.23 = 16615）。
    expect(toTwd?.result).not.toBe(16615);
    const toUsd = ssgAmountResult(quotes, 'TWD', 'USD', '1000');
    expect(toUsd).toMatchObject({ boardPrice: '33.23', result: 30.09 });
  });

  it('無現金報價時不輸出 SSG 金額', () => {
    expect(ssgAmountResult(quotes, 'EUR', 'TWD', '500')).toBeNull();
  });

  it('由 SourceQuote 重建與發布一致的報價，並拒絕不一致的快照', () => {
    const release = {
      current: { releaseId: 'r1' },
      manifest: {
        generatedAt: '2026-12-08T00:49:39.380Z',
        providers: [{ providerId: 'bot', checkStatus: 'ok', lastSuccessfulCheckAt: 'x' }],
      },
      snapshots: [{ providerId: 'bot', quotes }],
    } as unknown as ActiveRelease;
    const snapshot = buildFxBuildSnapshot(release);
    expect(snapshot.sourceQuotes).toHaveLength(2);
    expect(quotesFromBuildSnapshot(snapshot)).toEqual(quotes);

    const tampered = {
      ...release,
      snapshots: [{ providerId: 'bot', quotes: [{ ...quotes[0], rate: '1' }, ...quotes.slice(1)] }],
    } as unknown as ActiveRelease;
    expect(() => buildFxBuildSnapshot(tampered)).toThrow();
  });

  it('臺銀牌告投影保留現金與即期買賣價', () => {
    expect(botBoardFromQuotes(quotes)).toEqual({
      USD: { cash: { buy: 32.56, sell: 33.23 }, spot: { buy: 32.885, sell: 33.035 } },
    });
  });

  it('已提交的建置快照可重建臺銀與換錢所報價', () => {
    const restored = quotesFromBuildSnapshot(committedSnapshot);
    expect(restored.length).toBe(committedSnapshot.sourceQuotes.length * 2);
    expect(restored.some((quote) => quote.providerId === 'bot')).toBe(true);
    expect(restored.some((quote) => quote.providerId === 'moneybox')).toBe(true);
  });
});
