import { useMemo } from 'react';
import type { QuoteSnapshot } from '@app/shared/fx';
import buildSnapshot from '../../../config/generated/fx-build-snapshot.json';
import { botBoardFromQuotes, quotesFromBuildSnapshot } from '../../../config/fxBuildSnapshot';
import { CURRENCY_DEFINITIONS } from '../constants';
import type { CurrencyCode } from '../types';
import { useFxQuotes } from './useFxQuotes';

/** 單一幣別的臺銀牌告（每 1 外幣的臺幣價）。 */
export interface RateDetails {
  name: string;
  spot: { buy: number | null; sell: number | null };
  cash: { buy: number | null; sell: number | null };
}

export interface BoardRatesState {
  rates: Record<CurrencyCode, number | null>;
  details: Record<string, RateDetails>;
  isLoading: boolean;
  error: Error | null;
  warning: Error | null;
  lastUpdate: string | null;
  sourcePublishedAt: string | null;
  lastFetchedAt: string | null;
  source: string | null;
  isRefreshing: boolean;
}

let snapshotQuotes: QuoteSnapshot[] | null = null;
/** v3 建置快照報價（首屏與離線冷啟動用）；首次使用時才重建。 */
export function getFxBuildSnapshotQuotes(): QuoteSnapshot[] {
  snapshotQuotes ??= quotesFromBuildSnapshot(buildSnapshot);
  return snapshotQuotes;
}

const latest = (
  quotes: readonly QuoteSnapshot[],
  key: 'sourcePublishedAt' | 'lastSuccessfulCheckAt',
) =>
  quotes
    .map((quote) => quote.sourceQuote[key])
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1) ?? null;

/** 與舊版 updateTime 相同的臺北時間格式（YYYY/MM/DD HH:mm:ss）。 */
function formatTaipeiTime(iso: string | null): string | null {
  if (!iso || !Number.isFinite(Date.parse(iso))) return null;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map(({ type, value }) => [type, value]),
  );
  return `${parts['year']}/${parts['month']}/${parts['day']} ${parts['hour']}:${parts['minute']}:${parts['second']}`;
}

/** 由 v3 臺銀報價投影出頁面既有的牌告形狀（rates＝現金賣出、details＝現金／即期買賣）。 */
export function boardRatesFromQuotes(quotes: readonly QuoteSnapshot[]) {
  const bot = quotes.filter((quote) => quote.providerId === 'bot');
  const board = botBoardFromQuotes(bot);
  const details: Record<string, RateDetails> = {};
  for (const [code, sides] of Object.entries(board)) {
    details[code] = {
      name: CURRENCY_DEFINITIONS[code as CurrencyCode]?.name ?? code,
      ...sides,
    };
  }
  const rates = Object.fromEntries(
    (Object.keys(CURRENCY_DEFINITIONS) as CurrencyCode[]).map((code) => [
      code,
      code === 'TWD' ? 1 : (board[code]?.cash.sell ?? null),
    ]),
  ) as Record<CurrencyCode, number | null>;
  return {
    rates,
    details,
    lastUpdate: formatTaipeiTime(latest(bot, 'lastSuccessfulCheckAt')),
    sourcePublishedAt: latest(bot, 'sourcePublishedAt'),
  };
}

const noopRefresh = () => Promise.resolve();

/** v3 牌告狀態：已驗證 release 優先，尚未載入或失敗時使用建置快照。 */
export function useFxBoardRates(): BoardRatesState & { refresh: () => Promise<void> } {
  const fx = useFxQuotes();
  const live = fx.quotes.some((quote) => quote.providerId === 'bot');
  const quotes = live ? fx.quotes : getFxBuildSnapshotQuotes();
  const board = useMemo(() => boardRatesFromQuotes(quotes), [quotes]);
  const hasBoard = Object.keys(board.details).length > 0;
  return {
    ...board,
    isLoading: !hasBoard && fx.isLoading,
    error: !hasBoard && fx.error ? new Error(fx.error) : null,
    // v3 刷新失敗由報價提示揭露，不重複顯示舊版過期警告。
    warning: null,
    lastFetchedAt: live ? fx.lastFetchedAt : null,
    // 與舊版一致：只有刷新失敗而改用快照時才標示 fallback；首屏使用建置快照不算備援。
    source: live ? 'fx-v3' : fx.error ? 'fallback' : 'fx-v3-build-snapshot',
    isRefreshing: false,
    refresh: noopRefresh,
  };
}
