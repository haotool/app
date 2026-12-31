import { describe, expect, it } from 'vitest';
import { normalizeQuote } from '@app/shared/fx';
import { getFxQuoteNotices as getNotices } from '../fxQuoteNotices';

const NOW = '2026-09-30T00:00:00Z';
const base = {
  providerId: 'bot',
  subjectCurrency: 'USD',
  priceCurrency: 'TWD',
  unitAmount: '1',
  providerBuyPrice: '30',
  providerSellPrice: '32',
  sourcePublishedAt: NOW as string | null,
  fetchedAt: NOW,
  lastSuccessfulCheckAt: NOW,
  serviceCountry: 'TW',
  deliveryMethod: 'cash' as const,
  channel: 'branch' as const,
  dataKind: 'published_board' as const,
};
const quotes = (providerId: string, sourcePublishedAt: string | null) =>
  normalizeQuote({ ...base, providerId, sourcePublishedAt });

type NoticeInput = Parameters<typeof getNotices>[0];
const getFxQuoteNotices = (
  input: Omit<NoticeInput, 'serviceCountry' | 'fallbackActive'> &
    Partial<Pick<NoticeInput, 'serviceCountry' | 'fallbackActive'>>,
) => getNotices({ serviceCountry: 'TW', fallbackActive: false, ...input });

describe('getFxQuoteNotices', () => {
  it('stays silent when the selected provider is fresh and healthy', () => {
    expect(
      getFxQuoteNotices({
        quotes: quotes('bot', NOW),
        providerStatuses: new Map([['bot', 'ok']]),
        preference: { mode: 'manual', manualProvider: { providerId: 'bot' } },
        now: NOW,
        refreshFailed: false,
      }),
    ).toEqual([]);
  });

  it('warns that a manually selected stale provider is still used', () => {
    const notices = getFxQuoteNotices({
      quotes: quotes('bot', '2020-01-01T00:00:00Z'),
      preference: { mode: 'manual', manualProvider: { providerId: 'bot' } },
      now: NOW,
      refreshFailed: false,
    });
    expect(notices).toHaveLength(1);
    expect(notices[0]).toContain('已超過更新門檻');
    expect(notices[0]).toContain('僅供參考');
  });

  it('explains why unknown and stale providers are excluded in best mode', () => {
    const notices = getFxQuoteNotices({
      quotes: [
        ...quotes('bot', NOW),
        ...quotes('second-bank', null),
        ...quotes('third-bank', '2020-01-01T00:00:00Z'),
      ],
      preference: { mode: 'best' },
      now: NOW,
      refreshFailed: false,
    });
    expect(notices.join('\n')).toContain('second-bank：來源未提供發布時間');
    expect(notices.join('\n')).toContain('third-bank：牌告已超過更新門檻');
    expect(notices.every((notice) => notice.endsWith('未列入最佳推薦。'))).toBe(true);
  });

  it('reports failed provider checks and refresh failures', () => {
    const notices = getFxQuoteNotices({
      quotes: quotes('bot', NOW),
      providerStatuses: new Map([['bot', 'failed']]),
      preference: { mode: 'manual', manualProvider: { providerId: 'bot' } },
      now: '2026-09-30T04:00:00Z',
      refreshFailed: true,
    });
    expect(notices[0]).toContain('最新報價更新失敗');
    expect(notices.join('\n')).toContain('暫時無法更新，沿用上次驗證的牌告');
  });

  it.each(['failed', 'carried_forward'] as const)(
    '非臺銀來源的時間不明和檢查異常須分開揭露 %s',
    (status) => {
      const notices = getFxQuoteNotices({
        quotes: quotes('moneybox', null),
        providerStatuses: new Map([['moneybox', status]]),
        preference: { mode: 'manual', manualProvider: { providerId: 'moneybox' } },
        now: NOW,
        refreshFailed: false,
      });
      expect(notices).toEqual([
        expect.stringContaining('來源未提供發布時間'),
        expect.stringContaining('暫時無法更新'),
      ]);
    },
  );

  it('does not claim a refresh failure when no verified quotes are displayed', () => {
    expect(
      getFxQuoteNotices({
        quotes: [],
        preference: { mode: 'best' },
        now: NOW,
        refreshFailed: true,
      }),
    ).toEqual([]);
  });

  it('does not call legacy fallback quotes verified; it discloses the fallback instead', () => {
    const notices = getFxQuoteNotices({
      quotes: quotes('bot', NOW),
      preference: { mode: 'best' },
      now: NOW,
      refreshFailed: true,
      fallbackActive: true,
    });
    expect(notices).toEqual(['最新報價載入失敗，暫以備援牌告顯示，換錢所報價暫不可用。']);
  });

  it('ignores providers that only quote another service country', () => {
    const korea = normalizeQuote({
      ...base,
      providerId: 'moneybox',
      serviceCountry: 'KR',
      sourcePublishedAt: '2020-01-01T00:00:00Z',
    });
    const preference = { mode: 'best' as const };

    expect(
      getFxQuoteNotices({ quotes: korea, preference, now: NOW, refreshFailed: false }),
    ).toEqual([]);
    expect(
      getFxQuoteNotices({
        quotes: korea,
        preference,
        now: NOW,
        refreshFailed: false,
        serviceCountry: 'KR',
      }),
    ).toHaveLength(1);
  });

  it('covers a manual provider whose only location differs from the preferred country', () => {
    const korea = normalizeQuote({
      ...base,
      providerId: 'moneybox',
      serviceCountry: 'KR',
      sourcePublishedAt: '2020-01-01T00:00:00Z',
    });

    const notices = getFxQuoteNotices({
      quotes: korea,
      preference: { mode: 'manual', manualProvider: { providerId: 'moneybox' } },
      now: NOW,
      refreshFailed: false,
      serviceCountry: 'TW',
    });

    expect(notices).toHaveLength(1);
    expect(notices[0]).toContain('已超過更新門檻');
  });
});

describe('臺銀夜間與休假日僅保留牌告時間', () => {
  const closing = '2026-12-31T21:46:00+08:00';
  const notice = (now: string, published = closing, providerId = 'bot') =>
    getFxQuoteNotices({
      quotes: quotes(providerId, published),
      providerStatuses: new Map([[providerId, 'failed']]),
      preference: { mode: 'manual', manualProvider: { providerId } },
      now,
      refreshFailed: false,
    });
  it.each([
    '2026-12-31T23:00:00+08:00',
    '2027-01-01T06:00:00Z',
    '2027-01-03T22:00:00+08:00',
    '2027-01-04T08:59:59+08:00',
  ])('跨年時間 %s 不顯示橘色警示', (now) => {
    expect(notice(now)).toEqual([]);
  });
  it('台銀剛發布的牌告不因一次輪詢失敗就警告，超過檢查寬限期仍提示', () => {
    const published = '2027-01-04T10:00:00+08:00';
    expect(notice('2027-01-04T10:20:00+08:00', published)).toEqual([]);
    expect(notice('2027-01-04T10:20:01+08:00', published)).toHaveLength(1);
    expect(notice('2027-01-04T10:05:00+08:00', published, 'moneybox')).toHaveLength(1);
  });
  it('營業日白天、遺漏最近營業日、未來時間、其他來源仍應提示', () => {
    expect(notice('2027-01-04T09:00:00+08:00')).toEqual([
      expect.stringContaining('已超過更新門檻'),
    ]);
    expect(notice('2026-12-31T22:59:59+08:00')).toHaveLength(1);
    expect(notice('2027-01-01T12:00:00+08:00', '2026-12-30T21:46:00+08:00')).toEqual([
      expect.stringContaining('已超過更新門檻'),
    ]);
    expect(notice('2027-01-01T12:00:00+08:00', '2027-01-01T14:00:00+08:00')).not.toEqual([]);
    expect(notice('2027-01-01T12:00:00+08:00', closing, 'moneybox')).toHaveLength(1);
  });
  it('用戶端刷新也失敗時，只有最近營業日已驗證的臺銀報價可省略警告', () => {
    const input = {
      quotes: quotes('bot', closing),
      providerStatuses: new Map([['bot', 'failed' as const]]),
      preference: { mode: 'manual' as const, manualProvider: { providerId: 'bot' } },
      now: '2027-01-01T00:25:00+08:00',
      refreshFailed: true,
    };
    expect(getFxQuoteNotices(input)).toEqual([]);
    expect(getFxQuoteNotices({ ...input, fallbackActive: true })).toContain(
      '最新報價載入失敗，暫以備援牌告顯示，換錢所報價暫不可用。',
    );
    expect(getFxQuoteNotices({ ...input, quotes: quotes('bot', null) }).length).toBeGreaterThan(0);
  });
  it('春節七天連假以最後一個銀行營業日為基準', () => {
    expect(notice('2027-02-10T12:00:00+08:00', '2027-02-03T17:00:00+08:00')).toEqual([]);
    expect(notice('2027-02-11T10:00:00+08:00', '2027-02-03T17:00:00+08:00')).toEqual([
      expect.stringContaining('已超過更新門檻'),
    ]);
  });
});
