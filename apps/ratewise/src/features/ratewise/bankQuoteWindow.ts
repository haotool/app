import { FX_PROVIDER_CHECK_POLICY } from '../../../../shared/fx/health.mjs';
import type { QuoteSnapshot } from '@app/shared/fx';

// 金管會銀行業休假表（只列週一至週五，含補假）。新增年度須核對銀行業行事曆。
// https://law.banking.gov.tw/chi/GetLawFile.ashx?FileID=0000399248
// https://law.banking.gov.tw/Chi/GetLawFile.ashx?FileID=0000419744
const bankHolidays = new Set([
  '2026-01-01',
  '2026-02-16',
  '2026-02-17',
  '2026-02-18',
  '2026-02-19',
  '2026-02-20',
  '2026-02-27',
  '2026-04-03',
  '2026-04-06',
  '2026-05-01',
  '2026-06-19',
  '2026-09-25',
  '2026-09-28',
  '2026-10-09',
  '2026-10-26',
  '2026-12-25',
  '2027-01-01',
  '2027-02-04',
  '2027-02-05',
  '2027-02-08',
  '2027-02-09',
  '2027-02-10',
  '2027-03-01',
  '2027-04-05',
  '2027-04-06',
  '2027-04-30',
  '2027-06-09',
  '2027-09-15',
  '2027-09-28',
  '2027-10-11',
  '2027-10-25',
  '2027-12-24',
  '2027-12-31',
]);

function isBusinessDay(day: Date) {
  return (
    day.getUTCDay() !== 0 &&
    day.getUTCDay() !== 6 &&
    !bankHolidays.has(day.toISOString().slice(0, 10))
  );
}

const TAIPEI_OFFSET = 8 * 60 * 60 * 1000;

/**
 * 僅決定前端是否顯示警示。臺銀也有非營業時間牌告，不能宣稱停止掛牌。
 * 參考網銀夜間結匯至 23 時，產品以台北銀行營業日 09–23 時為更新提示時段。
 * https://www.bot.com.tw/tw/footer/related-links/faq?faqCategoryId=9516e607-3188-ee11-a6eb-98f2b3145f40&mainCategoryId=7a6dd078-eb28-ed11-bd3f-d6349fe3548c
 * 最晚必須有上一營業日 15:30 後的牌告。缺少時間、過期多個營業日或非臺銀資料一律不豁免。
 */
export function isBankClosingQuote(quotes: readonly QuoteSnapshot[], now: string): boolean {
  if (!quotes.length) return false;
  const instant = Date.parse(now);
  if (!Number.isFinite(instant)) return false;
  const day = new Date(instant + TAIPEI_OFFSET);
  const hour = day.getUTCHours();
  if (isBusinessDay(day) && hour >= 9 && hour < 23) return false;
  if (hour < 9) day.setUTCDate(day.getUTCDate() - 1);
  while (!isBusinessDay(day)) day.setUTCDate(day.getUTCDate() - 1);
  const cutoff = day.setUTCHours(15, 30, 0, 0) - TAIPEI_OFFSET;
  return quotes.every(({ providerId, sourceQuote }) => {
    if (
      providerId !== 'bot' ||
      sourceQuote.dataKind !== 'published_board' ||
      !sourceQuote.sourcePublishedAt
    )
      return false;
    const published = Date.parse(sourceQuote.sourcePublishedAt);
    return published >= cutoff && published <= instant;
  });
}

/** 一次排程失敗不代表剛發布的臺銀牌告失效。只適用於已驗證的來源時間，
 * 不以用戶端讀取、建置或失敗檢查時間延長期限。此判斷不影響 API、健康度或推薦。 */
export function canKeepBankBoard(quotes: readonly QuoteSnapshot[], now: string): boolean {
  if (isBankClosingQuote(quotes, now)) return true;
  const limit = (FX_PROVIDER_CHECK_POLICY['bot']?.delayedAfterMinutes ?? 0) * 60_000;
  const instant = Date.parse(now);
  return (
    quotes.length > 0 &&
    quotes.every(({ providerId, sourceQuote }) => {
      if (
        providerId !== 'bot' ||
        sourceQuote.dataKind !== 'published_board' ||
        !sourceQuote.sourcePublishedAt
      )
        return false;
      const age = instant - Date.parse(sourceQuote.sourcePublishedAt);
      return age >= 0 && age <= limit;
    })
  );
}
