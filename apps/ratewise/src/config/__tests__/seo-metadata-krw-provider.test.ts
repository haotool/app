/**
 * TDD GREEN: KRW 明洞 FAQ 生成測試（含雙向 direction 支援）
 */

import { describe, it, expect } from 'vitest';
import { buildAlternativeProviderFaq } from '../seo-metadata';
import { SEO_RATE_EXAMPLES, type AlternativeProvider } from '../generated/seo-rate-examples';

const provider = {
  name: '明洞換匯所',
  nameEn: 'Myeongdong Exchange',
  rate: 40.8,
  rateBuy: 41.1,
  rateInverse: 0.02451,
  source: 'MoneyBox',
  sourceUrl: 'https://moneybox-exchange.com/zh-CHT/exchange',
  rateDate: '2026-11-26',
  note: '歷史牌告範例，現場匯率請向換匯所確認',
} satisfies AlternativeProvider;
const krw = { ...SEO_RATE_EXAMPLES['KRW']!, alternativeProviders: [provider] };

describe('buildAlternativeProviderFaq（twd-to-foreign，預設方向）', () => {
  it('FAQ question 應包含「明洞」關鍵字', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw);
    expect(faqs.length).toBeGreaterThan(0);
    expect(faqs[0]!.question).toContain('明洞');
  });

  it('FAQ answer 應包含台銀換算金額', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw);
    const answer = faqs[0]!.answer;
    expect(answer).toContain(krw.foreignAtCash.toLocaleString());
  });

  it('FAQ answer 應包含明洞換算金額', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw);
    const answer = faqs[0]!.answer;
    const myeongdongKRW = Math.floor(krw.exampleTWD * provider.rate);
    expect(answer).toContain(myeongdongKRW.toLocaleString());
  });

  it('FAQ answer 揭露歷史日期並引導比較同一天的牌價', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw);
    const answer = faqs[0]!.answer;
    expect(answer).toContain(provider.rateDate);
    expect(answer).toContain('歷史牌告');
    expect(answer).toContain('同一天');
    expect(answer).not.toContain('%');
  });

  it('FAQ answer 應說明需現場前往', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw);
    const answer = faqs[0]!.answer;
    expect(answer).toMatch(/現場|親赴|親自/);
  });

  it('非 KRW（無 alternativeProviders）應回傳空陣列', () => {
    const usd = SEO_RATE_EXAMPLES['USD']!;
    const faqs = buildAlternativeProviderFaq('USD', usd);
    expect(faqs).toEqual([]);
  });

  it('缺少來源時不會為韓元產生換匯所比較', () => {
    expect(buildAlternativeProviderFaq('KRW', { ...krw, alternativeProviders: undefined })).toEqual(
      [],
    );
  });
});

describe('buildAlternativeProviderFaq（to-twd，KRW→TWD 方向）', () => {
  it('FAQ question 應包含「韓元」或「明洞」關鍵字', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw, 'to-twd');
    expect(faqs.length).toBeGreaterThan(0);
    expect(faqs[0]!.question).toMatch(/韓元|明洞/);
  });

  it('FAQ answer 應包含 rateBuy 換算後的台幣金額', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw, 'to-twd');
    const answer = faqs[0]!.answer;
    const providerTWD = Math.floor(1_000_000 / provider.rateBuy);
    expect(answer).toContain(providerTWD.toLocaleString());
  });

  it('FAQ answer 應說明需現場前往', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw, 'to-twd');
    const answer = faqs[0]!.answer;
    expect(answer).toMatch(/現場|親自|現鈔/);
  });

  it('FAQ answer 應使用 rateBuy 而非 rate', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw, 'to-twd');
    const answer = faqs[0]!.answer;
    expect(answer).toContain(provider.rateBuy.toFixed(1));
  });

  it('to-twd FAQ question 不應包含「去首爾前」（那是 twd-to-foreign 方向）', () => {
    const faqs = buildAlternativeProviderFaq('KRW', krw, 'to-twd');
    expect(faqs[0]!.question).not.toContain('去首爾前');
  });

  it('非 KRW（無 alternativeProviders）應回傳空陣列', () => {
    const usd = SEO_RATE_EXAMPLES['USD']!;
    const faqs = buildAlternativeProviderFaq('USD', usd, 'to-twd');
    expect(faqs).toEqual([]);
  });
});
