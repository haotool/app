import { estimate, normalizeQuote, type EstimateResult, type QuoteSnapshot } from '@app/shared/fx';

/** 建立單向牌告報價：每 1 from 可取得 rate 單位 to（以來源買入價表達，避免換算誤差）。 */
export function boardQuote(
  fromCurrency: string,
  toCurrency: string,
  rate: number | string,
  overrides: { providerId?: string; serviceCountry?: string; branchId?: string } = {},
): QuoteSnapshot {
  const now = new Date().toISOString();
  const quote = normalizeQuote({
    providerId: overrides.providerId ?? 'bot',
    subjectCurrency: fromCurrency,
    priceCurrency: toCurrency,
    unitAmount: '1',
    providerBuyPrice: String(rate),
    providerSellPrice: String(rate),
    sourcePublishedAt: now,
    fetchedAt: now,
    lastSuccessfulCheckAt: now,
    serviceCountry: overrides.serviceCountry ?? 'TW',
    deliveryMethod: 'cash',
    channel: 'branch',
    ...(overrides.branchId ? { branchId: overrides.branchId } : {}),
    dataKind: 'published_board',
  }).find((item) => item.fromCurrency === fromCurrency);
  if (!quote) throw new Error(`無法建立 ${fromCurrency}→${toCurrency} 測試報價`);
  return quote;
}

/** 以測試報價產生 v3 試算結果（與 App 換算核心相同的 estimate）。 */
export function boardEstimate(
  fromCurrency: string,
  toCurrency: string,
  rate: number | string,
  amount = '1',
): EstimateResult {
  return estimate(boardQuote(fromCurrency, toCurrency, rate), {
    amount,
    fromCurrency,
    toCurrency,
    mode: 'EXACT_IN',
  });
}
