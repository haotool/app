/**
 * v3 建置快照：由 scripts/prebuild-fetch-rates.mjs 從已驗證的 v3 release 產生，
 * 供 SSG 金額頁、SEO 範例、首屏與離線冷啟動使用。
 * 只存 SourceQuote（每列對應兩個方向），讀取時以共用 normalizeQuote 重建 QuoteSnapshot。
 * 相對路徑匯入：Node 腳本與 vite.config 亦直接載入本模組。
 */
import { estimate, normalizeQuote } from '../../../shared/fx/index.ts';
import type { QuoteSnapshot, SourceQuote } from '../../../shared/fx/types.ts';
import type { ActiveRelease } from '../../../shared/fx/release.ts';

export interface FxBuildSnapshot {
  releaseId: string;
  generatedAt: string;
  providers: { providerId: string; checkStatus: string; lastSuccessfulCheckAt: string }[];
  sourceQuotes: SourceQuote[];
}

const byQuoteId = (a: QuoteSnapshot, b: QuoteSnapshot) =>
  a.quoteId < b.quoteId ? -1 : a.quoteId > b.quoteId ? 1 : 0;

/** 由已驗證 release 產生快照；重建結果須與發布報價完全一致，否則拒絕寫入。 */
export function buildFxBuildSnapshot(release: ActiveRelease): FxBuildSnapshot {
  const quotes = release.snapshots.flatMap((snapshot) => snapshot.quotes);
  const rows = new Map<string, SourceQuote>();
  for (const quote of quotes) {
    const row = quote.sourceQuote;
    rows.set(
      [
        row.providerId,
        row.deliveryMethod,
        row.channel,
        row.serviceCountry,
        row.branchId ?? '-',
        row.subjectCurrency,
        row.priceCurrency,
      ].join('|'),
      row,
    );
  }
  const snapshot: FxBuildSnapshot = {
    releaseId: release.current.releaseId,
    generatedAt: release.manifest.generatedAt,
    providers: release.manifest.providers.map(
      ({ providerId, checkStatus, lastSuccessfulCheckAt }) => ({
        providerId,
        checkStatus,
        lastSuccessfulCheckAt,
      }),
    ),
    sourceQuotes: [...rows.values()],
  };
  const rebuilt = JSON.stringify(quotesFromBuildSnapshot(snapshot).sort(byQuoteId));
  if (rebuilt !== JSON.stringify([...quotes].sort(byQuoteId)))
    throw new Error('v3 建置快照無法重建發布報價');
  return snapshot;
}

/** 讀取快照；單列無效只排除該列。 */
export function quotesFromBuildSnapshot(snapshot: unknown): QuoteSnapshot[] {
  const rows = (snapshot as { sourceQuotes?: unknown } | null)?.sourceQuotes;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row: SourceQuote) => {
    try {
      return normalizeQuote(row);
    } catch {
      return [];
    }
  });
}

export interface BoardSide {
  buy: number | null;
  sell: number | null;
}

/** 臺銀牌告（每 1 外幣的臺幣價）：cash＝現金臨櫃、spot＝即期帳戶。 */
export function botBoardFromQuotes(
  quotes: readonly QuoteSnapshot[],
): Record<string, { cash: BoardSide; spot: BoardSide }> {
  const board: Record<string, { cash: BoardSide; spot: BoardSide }> = {};
  const price = (value: string | null, unit: string) =>
    value === null ? null : Number(value) / Number(unit);
  for (const quote of quotes) {
    const row = quote.sourceQuote;
    if (row.providerId !== 'bot' || row.priceCurrency !== 'TWD') continue;
    const entry = (board[row.subjectCurrency] ??= {
      cash: { buy: null, sell: null },
      spot: { buy: null, sell: null },
    });
    entry[row.deliveryMethod === 'cash' ? 'cash' : 'spot'] = {
      buy: price(row.providerBuyPrice, row.unitAmount),
      sell: price(row.providerSellPrice, row.unitAmount),
    };
  }
  return board;
}

export interface SsgAmountResult {
  result: number;
  rate: string;
  boardPrice: string;
  quoteId: string;
}

/**
 * SSG 金額頁換算：兩種頁面皆為「台幣換外幣」語意，取臺銀現金賣出價。
 * twd-xxx＝X 台幣可買多少外幣（EXACT_IN）；xxx-twd＝買 X 外幣需多少台幣（EXACT_OUT）。
 */
export function ssgAmountResult(
  quotes: readonly QuoteSnapshot[],
  fromCurrency: string,
  toCurrency: string,
  amount: string,
): SsgAmountResult | null {
  const buysWithTwd = fromCurrency === 'TWD';
  const foreign = buysWithTwd ? toCurrency : fromCurrency;
  const quote = quotes.find(
    (q) =>
      q.providerId === 'bot' &&
      q.sourceQuote.deliveryMethod === 'cash' &&
      q.fromCurrency === 'TWD' &&
      q.toCurrency === foreign,
  );
  if (!quote) return null;
  const estimated = estimate(quote, {
    fromCurrency: 'TWD',
    toCurrency: foreign,
    amount,
    mode: buysWithTwd ? 'EXACT_IN' : 'EXACT_OUT',
  });
  const value = buysWithTwd ? estimated.toAmount : estimated.fromAmount;
  const boardPrice = quote.sourceQuote.providerSellPrice;
  if (estimated.status !== 'available' || value === null || estimated.rate === null || !boardPrice)
    return null;
  return {
    result: Number(value),
    rate: estimated.rate,
    boardPrice: String(Number(boardPrice)),
    quoteId: quote.quoteId,
  };
}
