import {
  freshness,
  FRESHNESS_MAX_HOURS,
  type QuoteSnapshot,
  type EstimateResult,
  type DerivedEstimateResult,
} from '@app/shared/fx';
import { formatIsoTimestamp } from '../../utils/timeFormatter';
import type { ProviderQuote } from './rateProviderRanking';
import type { FxContextSubstitution } from './fxEffectiveContext';
import { summarizeFxSubstitutions } from './fxSubstitutionText';
import { t } from 'i18next';
import { canKeepBankBoard, isBankClosingQuote } from './bankQuoteWindow';
import { providerLabel } from './providerLabel';
import type { FxProviderStatus } from './hooks/useFxQuotes';

interface ProviderPreference {
  mode: 'best' | 'manual';
  manualProvider?: { providerId: string } | null;
}

function refreshNotice(
  refreshFailed: boolean,
  fallbackActive: boolean,
  hasQuotes: boolean,
): string | null {
  if (!refreshFailed) return null;
  if (fallbackActive) return t('fxUi.fetchFallback');
  if (hasQuotes && typeof navigator !== 'undefined' && navigator.onLine === false)
    return t('fxUi.offlineCached');
  return hasQuotes ? t('fxUi.fetchCached') : null;
}

/** 同一來源多筆報價取最差狀態：stale > unknown > fresh。 */
function providerFreshness(quotes: readonly QuoteSnapshot[], now: string) {
  const states = quotes.map((quote) => freshness(quote, now));
  return states.includes('stale') ? 'stale' : states.includes('unknown') ? 'unknown' : 'fresh';
}

/**
 * 沒有單一來源證據區塊的頁面（例如多幣別）使用：
 * 彙整目前採用來源的新鮮度、檢查狀態與刷新失敗，避免過期或未知報價被靜默使用。
 */
export function getFxQuoteNotices(input: {
  quotes: readonly QuoteSnapshot[];
  providerStatuses?: ReadonlyMap<string, FxProviderStatus>;
  preference: ProviderPreference;
  now: string;
  refreshFailed: boolean;
  /** 目前服務地點；只彙整實際可能參與換算的來源，避免對其他地點的來源誤報。 */
  serviceCountry: string;
  /** 目前顯示的是 legacy 備援牌告（未經 v3 hash chain 驗證），不可宣稱為已驗證快照。 */
  fallbackActive: boolean;
}): string[] {
  const { providerStatuses, preference, now, refreshFailed, serviceCountry, fallbackActive } =
    input;
  const manualId = preference.mode === 'manual' ? preference.manualProvider?.providerId : null;
  // Best 不做地點替換，只看目前服務地點；手動來源若在該地點沒有牌告，換算會改用其唯一地點，
  // 提示也要跟著涵蓋實際採用的報價。
  const inCountry = input.quotes.filter(
    (quote) => quote.sourceQuote.serviceCountry === serviceCountry,
  );
  const manualQuotes = input.quotes.filter((quote) => quote.providerId === manualId);
  const quotes = manualId
    ? manualQuotes.some((quote) => quote.sourceQuote.serviceCountry === serviceCountry)
      ? manualQuotes.filter((quote) => quote.sourceQuote.serviceCountry === serviceCountry)
      : manualQuotes
    : inCountry;
  const refresh = refreshNotice(
    refreshFailed && (fallbackActive || !isBankClosingQuote(quotes, now)),
    fallbackActive,
    quotes.length > 0,
  );
  const notices = refresh ? [refresh] : [];
  if (fallbackActive) return notices;

  const byProvider = new Map<string, QuoteSnapshot[]>();
  for (const quote of quotes)
    byProvider.set(quote.providerId, [...(byProvider.get(quote.providerId) ?? []), quote]);

  for (const [providerId, providerQuotes] of byProvider) {
    if (manualId && providerId !== manualId) continue;
    if (isBankClosingQuote(providerQuotes, now)) continue;
    const state = providerFreshness(providerQuotes, now);
    const status = providerStatuses?.get(providerId);
    const provider = providerLabel(providerId);
    const effect = manualId ? t('fxUi.refOnly') : t('fxUi.notRanked');
    if (state === 'stale') notices.push(t('fxUi.providerStale', { provider, effect }));
    else if (state === 'unknown') notices.push(t('fxUi.providerUnknown', { provider, effect }));
    if (
      status &&
      status !== 'ok' &&
      (providerId !== 'bot' || (state === 'fresh' && !canKeepBankBoard(providerQuotes, now)))
    )
      notices.push(t('fxUi.providerFailed', { provider, effect }));
  }
  return notices;
}

/**
 * 單幣別通知分兩層：
 * - alerts：選用報價本身異常（更新失敗、過期、檢查失敗、無可用牌告），使用者需要知道才能判斷結果（常駐主畫面）。
 * - details：不影響本次結果可用性、或畫面已呈現的說明（推算路由、交付方式替換、其他來源未列入推薦；發布時間未提供由詳情「更新」列呈現），收進「報價詳情」。
 */
export function getSingleFxQuoteNotices(input: {
  now: string;
  error: string | null;
  fallbackActive: boolean;
  hasQuotes: boolean;
  estimate: EstimateResult | DerivedEstimateResult | undefined;
  selectedQuote: QuoteSnapshot | null;
  evidence: readonly QuoteSnapshot[];
  estimateFreshness: ReturnType<typeof freshness>;
  providerStatus: FxProviderStatus | null | undefined;
  substitutions: readonly FxContextSubstitution[];
  providerQuotes: readonly ProviderQuote[];
  providerStatuses?: ReadonlyMap<string, FxProviderStatus>;
}): { alerts: string[]; details: string[] } {
  const hasClosingQuote = !input.fallbackActive && isBankClosingQuote(input.evidence, input.now);
  const refresh = refreshNotice(
    !hasClosingQuote && Boolean(input.error),
    input.fallbackActive,
    input.hasQuotes,
  );
  const alerts = refresh ? [refresh] : [];
  const details: string[] = [];
  if (!input.estimate) return { alerts, details };
  if (input.estimate.status === 'unavailable') alerts.push(t('fxUi.unavailable'));
  else if ('kind' in input.estimate) details.push(t('fxUi.viaCurrency'));
  // 交付方式替換已由牌告切換器呈現（自動選中可用一側、另一側停用），文字說明放詳情即可。
  details.push(...summarizeFxSubstitutions(input.substitutions));
  if (!hasClosingQuote && input.evidence.length > 0 && input.estimateFreshness === 'stale')
    alerts.push(
      t('fxUi.staleRate', {
        bank: FRESHNESS_MAX_HOURS['bot'],
        shop: FRESHNESS_MAX_HOURS['moneybox'],
      }),
    );
  const isBank = input.evidence.length > 0 && input.evidence.every((q) => q.providerId === 'bot');
  if (
    !input.fallbackActive &&
    input.providerStatus &&
    input.providerStatus !== 'ok' &&
    (!isBank ||
      (input.estimateFreshness !== 'stale' &&
        !canKeepBankBoard(input.evidence, input.now) &&
        !refresh &&
        input.estimate.status !== 'unavailable'))
  )
    alerts.push(t('fxUi.checkFailed'));
  for (const quote of input.providerQuotes) {
    const providerId = quote.provider.providerId;
    if (providerId === input.selectedQuote?.providerId) continue;
    const status = input.providerStatuses?.get(providerId);
    if (status !== undefined && status !== 'ok')
      details.push(t('fxUi.excludedFailed', { provider: providerLabel(providerId) }));
    else if (quote.freshness === 'unknown')
      details.push(t('fxUi.excludedUnknown', { provider: providerLabel(providerId) }));
    else if (quote.freshness === 'stale')
      details.push(
        t('fxUi.excludedStale', {
          provider: providerLabel(providerId),
          time:
            formatIsoTimestamp(quote.sourcePublishedAt, { includeYear: true }) ||
            t('fxUi.sourceNotProvided'),
        }),
      );
  }
  return { alerts: [...new Set(alerts)], details: [...new Set(details)] };
}
