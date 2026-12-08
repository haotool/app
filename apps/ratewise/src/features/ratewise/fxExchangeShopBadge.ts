import type { QuoteSnapshot } from '@app/shared/fx';
import { getExchangeShopProvider } from '../../config/exchangeShopProviders';
import { formatIsoTimestamp } from '../../utils/timeFormatter';
import type { CurrencyCode } from './types';

/** 徽章只需要來源識別與發布時間，不含買賣價（v3 價格由已驗證 quote 提供）。 */
export interface ExchangeShopBadgeInfo {
  currency: CurrencyCode;
  updateTime: string;
  /** 來源發布的 ISO 時間；過期判定一律以本欄為準，updateTime 只供顯示。 */
  timestamp: string | null;
  source: string;
  sourceUrl: string;
  providerName: string;
  isFallback: boolean;
}

/**
 * 換錢所報價的過期揭露門檻（小時）。健康狀態下上游至少每個首爾日更新一次；
 * 刻意比 workflow 的 30h 營運告警嚴格，因為使用者會拿這個數字去換錢。
 */
export const EXCHANGE_SHOP_STALE_THRESHOLD_HOURS = 24;

/** 計算快照年齡（小時）；timestamp 缺失或無法解析時回傳 null（未知，不等於過期）。 */
export function getExchangeShopRateAgeHours(
  rate: Pick<ExchangeShopBadgeInfo, 'timestamp'>,
  nowMs: number = Date.now(),
): number | null {
  if (!rate.timestamp) return null;
  const parsed = Date.parse(rate.timestamp);
  if (Number.isNaN(parsed)) return null;
  return Math.floor((nowMs - parsed) / 3_600_000);
}

/** 是否應對使用者揭露資料過期。年齡未知時不揭露——寧可不顯示，也不顯示錯誤的年齡。 */
export function isExchangeShopRateStale(
  rate: Pick<ExchangeShopBadgeInfo, 'timestamp'>,
  nowMs: number = Date.now(),
): boolean {
  const ageHours = getExchangeShopRateAgeHours(rate, nowMs);
  return ageHours !== null && ageHours >= EXCHANGE_SHOP_STALE_THRESHOLD_HOURS;
}

const checkedLabel = (checkedAt: string | null | undefined) => {
  const formatted = checkedAt ? formatIsoTimestamp(checkedAt) : '';
  return formatted ? `${formatted} 檢查` : '未知';
};

/**
 * v3 公開後，頁尾來源徽章由實際採用的已驗證 quote 建立，
 * 不再讀取 legacy MoneyBox 端點，避免換算與揭露的來源／新鮮度不一致。
 */
export function buildExchangeShopBadgeFromQuote(
  quote: QuoteSnapshot | null | undefined,
): ExchangeShopBadgeInfo | null {
  if (quote?.providerId !== 'moneybox') return null;
  // 換錢所設定以牌告計價幣別（KRW）為鍵；標的幣別可能是 TWD、USD 等任何幣別，
  // 所以直接牌告（例如 USD→KRW）也能取得來源資訊，不依賴 legacy 的 TWD↔KRW 判斷。
  const currency = quote.sourceQuote.priceCurrency as CurrencyCode;
  const provider = getExchangeShopProvider(currency);
  if (!provider) return null;
  const publishedAt = quote.sourceQuote.sourcePublishedAt;
  return {
    currency,
    // 上游未提供發布時間時顯示最後成功檢查時間（明確標示「檢查」），不顯示令人困惑的「未知」。
    updateTime: publishedAt
      ? formatIsoTimestamp(publishedAt, { includeYear: true }) || '未知'
      : checkedLabel(quote.sourceQuote.lastSuccessfulCheckAt),
    timestamp: publishedAt,
    source: provider.source,
    sourceUrl: provider.sourceUrl,
    providerName: provider.providerName,
    isFallback: false,
  };
}
