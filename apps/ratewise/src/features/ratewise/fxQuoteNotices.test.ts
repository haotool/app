import { describe, expect, it } from 'vitest';
import type { EstimateResult, QuoteSnapshot } from '@app/shared/fx';
import { getSingleFxQuoteNotices } from './fxQuoteNotices';

const base = {
  now: '2027-01-04T04:30:00Z',
  error: null,
  fallbackActive: false,
  hasQuotes: true,
  estimate: { status: 'ok' } as unknown as EstimateResult,
  selectedQuote: null,
  evidence: [{ sourceQuote: { dataKind: 'published_board' } } as QuoteSnapshot],
  providerStatus: 'ok' as const,
  substitutions: [],
  providerQuotes: [],
};

describe('getSingleFxQuoteNotices', () => {
  it('發布時間未知不產生任何文字通知（由詳情更新列呈現）', () => {
    const { alerts, details } = getSingleFxQuoteNotices({ ...base, estimateFreshness: 'unknown' });
    expect(alerts).toEqual([]);
    expect(details).toEqual([]);
  });

  it('過期與刷新失敗仍常駐主畫面', () => {
    const { alerts } = getSingleFxQuoteNotices({
      ...base,
      error: 'network',
      estimateFreshness: 'stale',
    });
    expect(alerts).toEqual([
      '最新報價更新失敗，暫以上次已驗證的報價顯示，請留意發布時間。',
      '牌告已超過更新門檻（台銀 36 小時、換錢所 24 小時），僅供參考。',
    ]);
  });
});
