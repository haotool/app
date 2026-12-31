import type { EstimateResult, QuoteSnapshot } from '@app/shared/fx';
/**
 * SingleConverter Component - Single Currency Converter
 * 單幣別轉換器組件
 *
 * @description Single currency converter with inline calculator activation.
 *              Click on the amount input to open the calculator keyboard.
 *              Simplified design without separate calculator buttons.
 *              點擊金額輸入框即可開啟計算機鍵盤。
 *              簡化設計，移除獨立計算機按鈕。
 * @version 2.0.0
 */

import { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
// RefreshCw 已替換為自定義雙箭頭 SVG
import { useTranslation } from 'react-i18next';
import { AlertCircle, ArrowDownUp, Copy, Check, Plus } from 'lucide-react';
import { useToast } from '../../../components/Toast';
import { copyToClipboard } from '../../../utils/clipboard';
import { formatIsoTimestamp } from '../../../utils/timeFormatter';
import { providerLabel } from '../providerLabel';
import {
  CURRENCY_DEFINITIONS,
  CURRENCY_QUICK_AMOUNTS,
  DEFAULT_RATE_MODE,
  DEFAULT_RATE_SOURCE,
} from '../constants';
import type { AmountField, CurrencyCode, RateMode, RateSource, RateType } from '../types';
// lazy import：ErrorBoundary 已涵蓋載入失敗；chunk 已在 PWA precache manifest 內，離線可用
const MiniTrendChart = lazy(() =>
  import('./MiniTrendChart').then((m) => ({ default: m.MiniTrendChart })),
);
import type { MiniTrendDataPoint } from './MiniTrendChart';
import { TrendChartSkeleton } from './TrendChartSkeleton';
import { formatExchangeRate, formatAmountDisplay } from '../../../utils/currencyFormatter';
import { singleConverterLayoutTokens } from '../../../config/design-tokens';
// 直接 import 以確保離線冷啟動可用
import { CalculatorKeyboard } from '../../calculator/components/CalculatorKeyboard';
import { logger } from '../../../utils/logger';
import type { RateTypeAvailability } from '../fxRateAvailability';
import { useCalculatorModal } from '../hooks/useCalculatorModal';
import { TREND_CHART_DEFER_MS, TREND_CHART_IDLE_TIMEOUT_MS } from '../../../config/performance';
import { RateSelector } from './RateSelector';
import { CurrencyPicker } from './CurrencyPicker';
import { CardEstimateInfo } from './CardEstimateInfo';
import type { CardEstimate } from '../cardEstimate';

function amountLength(value: string) {
  if (value.length > 13) return 'long';
  return value.length > 9 ? 'medium' : undefined;
}

function CopyAmount({
  amount,
  estimateCurrency,
}: {
  amount: string | null;
  estimateCurrency?: CurrencyCode;
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [feedback, setFeedback] = useState<{ amount: string; success: boolean } | null>(null);
  const state = feedback?.amount === amount ? (feedback.success ? 'copied' : 'failed') : 'idle';
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 2200);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  const action = estimateCurrency
    ? `${t('fxUi.copyEstimate')} ${estimateCurrency}`
    : t('fxUi.copyAmount');
  const label =
    state === 'copied'
      ? t('common.copied')
      : state === 'failed'
        ? t('conversionHistory.copyFailed')
        : t('common.copy');
  return (
    <button
      type="button"
      className="fx-copy"
      disabled={!amount}
      aria-label={action}
      title={action}
      onClick={() => {
        if (amount)
          void copyToClipboard(amount).then((success) => {
            setFeedback({ amount, success });
            if (!success && estimateCurrency) showToast(t('conversionHistory.copyFailed'), 'error');
          });
      }}
    >
      {state === 'copied' ? (
        <Check size={17} aria-hidden="true" />
      ) : (
        <Copy size={16} aria-hidden="true" />
      )}
      <span aria-live="polite">{label}</span>
    </button>
  );
}

function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface SingleConverterProps {
  favorites?: CurrencyCode[];
  fxEstimate?: EstimateResult;
  fxQuote?: QuoteSnapshot | null;
  fxNotices?: string[];
  hasExchangeShop?: boolean;
  card?: {
    estimate: CardEstimate | null | undefined;
    lastEdited: AmountField;
    feePercent: number;
    sourcePublishedAt: string | null;
    usesFallback: boolean;
    onSelect: () => void;
    onFeeChange: (percent: number) => void;
  };
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  fromAmount: string;
  toAmount: string;
  rateType: RateType;
  rateMode?: RateMode;
  rateTypeAvailability?: RateTypeAvailability;
  onFromCurrencyChange: (currency: CurrencyCode) => void;
  onToCurrencyChange: (currency: CurrencyCode) => void;
  onFromAmountChange: (amount: string) => void;
  onToAmountChange: (amount: string) => void;
  onQuickAmount: (amount: number) => void;
  onSwapCurrencies: () => void;
  onAddToHistory: () => void;
  onRateTypeChange: (type: RateType) => void;
  rateSource?: RateSource;
  onRateSourceChange?: (source: RateSource) => void;
}

export const SingleConverter = ({
  favorites = [],
  fxEstimate,
  fxQuote,
  fxNotices = [],
  card,
  fromCurrency,
  toCurrency,
  fromAmount,
  toAmount,
  rateType,
  rateMode = DEFAULT_RATE_MODE,
  rateTypeAvailability = { spot: true, cash: true },
  onFromCurrencyChange,
  onToCurrencyChange,
  onFromAmountChange,
  onToAmountChange,
  onQuickAmount,
  onSwapCurrencies,
  onAddToHistory,
  onRateTypeChange,
  rateSource = DEFAULT_RATE_SOURCE,
  hasExchangeShop = false,
  onRateSourceChange,
}: SingleConverterProps) => {
  const { t } = useTranslation();
  const [trendData, setTrendData] = useState<MiniTrendDataPoint[]>([]);
  const [historyGap, setHistoryGap] = useState(false);
  const [trendFailed, setTrendFailed] = useState(false);
  const [loadedSeries, setLoadedSeries] = useState('');
  const seriesKey = JSON.stringify([fxQuote?.quoteSeriesId, rateMode, fromCurrency, toCurrency]);
  const [isSwapping, setIsSwapping] = useState(false);
  const [trendDateKey, setTrendDateKey] = useState(() => getLocalDateKey());
  const swapButtonRef = useRef<HTMLButtonElement>(null);

  // 輸入框 refs（用於焦點管理）
  const fromInputRef = useRef<HTMLDivElement>(null);
  const toInputRef = useRef<HTMLDivElement>(null);

  // 計算機鍵盤狀態（使用統一的 Hook）
  const calculator = useCalculatorModal<'from' | 'to'>({
    onConfirm: (field, result) => {
      if (field === 'from') {
        onFromAmountChange(result.toString());
      } else {
        onToAmountChange(result.toString());
      }
    },
    getInitialValue: (field) => {
      // 使用當前輸入框的實際值，如果為空或無效則使用 0
      const value = field === 'from' ? fromAmount : toAmount;
      const parsed = parseFloat(value);
      return Number.isNaN(parsed) ? 0 : parsed;
    },
  });

  // 匯率卡片與實際換算共用同一套核心。
  const cardSelected = card?.estimate !== undefined;
  const rateUnavailable = cardSelected
    ? card.estimate === null
    : fxEstimate?.status === 'unavailable';
  const exchangeRate = cardSelected ? (card.estimate?.rate ?? 0) : Number(fxEstimate?.rate ?? 0);
  const reverseRate = Number.isFinite(exchangeRate) && exchangeRate > 0 ? 1 / exchangeRate : 0;
  // 非成交基準（中間價、全程賣出價）必須揭露；auto 為方向性成交價，不需標示。
  // 只標示參考中間價；賣出價模式不另加標籤。
  const showRateBasis = !cardSelected && !rateUnavailable && rateMode === 'mid';
  const emptyAmount = cardSelected || rateUnavailable ? '—' : '0.00';
  const canUseTwd = cardSelected && fromCurrency !== 'TWD' && toCurrency !== 'TWD';
  const cardReady = cardSelected && !rateUnavailable;
  // 任一側都能反向輸入。名稱、標色、朗讀與複製必須指向相同的試算結果。
  const calculatedField = cardReady && card.lastEdited === 'to' ? 'from' : 'to';
  const amountLabel = (field: AmountField, currency: CurrencyCode) => {
    if (!cardReady)
      return t(field === 'from' ? 'singleConverter.fromAmount' : 'singleConverter.toAmount');
    if (currency !== 'TWD') return t('fxUi.foreignAmount');
    return t(calculatedField === field ? 'fxUi.twdBill' : 'fxUi.twdBudget');
  };
  const fromLabel = amountLabel('from', fromCurrency);
  const toLabel = amountLabel('to', toCurrency);
  const displayedFromAmount = formatAmountDisplay(fromAmount, fromCurrency) || emptyAmount;
  const displayedToAmount = formatAmountDisplay(toAmount, toCurrency) || emptyAmount;
  const cardOutput = calculatedField === 'from' ? displayedFromAmount : displayedToAmount;
  const outputCode = calculatedField === 'from' ? fromCurrency : toCurrency;
  const canCopyCard = cardReady && cardOutput !== '—';

  // 處理交換按鈕點擊
  const handleSwap = () => {
    setIsSwapping(true);
    onSwapCurrencies();

    // 觸覺反饋（如果支援）
    if ('vibrate' in navigator) {
      navigator.vibrate(50);
    }
  };

  // 重置動畫狀態
  useEffect(() => {
    if (!isSwapping) return;

    const timer = setTimeout(() => setIsSwapping(false), 600);
    return () => clearTimeout(timer);
  }, [isSwapping]);

  // 獲取當前目標貨幣的快速金額選項
  const quickAmounts = CURRENCY_QUICK_AMOUNTS[toCurrency] || CURRENCY_QUICK_AMOUNTS.TWD;

  // 長時間背景分頁回前景時，重新載入趨勢資料，避免停在舊日期。
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const refreshTrendDateKey = () => {
      const currentDateKey = getLocalDateKey();
      setTrendDateKey((previousDateKey) =>
        previousDateKey === currentDateKey ? previousDateKey : currentDateKey,
      );
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) refreshTrendDateKey();
    };

    window.addEventListener('focus', refreshTrendDateKey);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', refreshTrendDateKey);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Load historical data for trend chart（使用 requestIdleCallback 等瀏覽器空閒後才載入）
  // 避免 30 筆 JSON 請求在首屏關鍵路徑期間與主要 JS bundle 競爭頻寬
  useEffect(() => {
    if (typeof window === 'undefined' || cardSelected) return;

    let isMounted = true;

    async function loadTrend() {
      try {
        if (!isMounted) return;
        setHistoryGap(false);
        setTrendFailed(false);
        if (!fxQuote) {
          setTrendData([]);
          return;
        }
        // 動態匯入：v3 驗證器與 decimal 只在趨勢載入時取用，不進首頁 initial JS。
        const { fetchFxHistory } = await import('../../../services/fxSnapshotService');
        const points = await fetchFxHistory(fxQuote.quoteSeriesId, rateMode);
        if (!isMounted) return;
        const hasGap = points.some((point) => point.rate === null);
        setHistoryGap(hasGap);
        setTrendData(
          hasGap ? [] : points.map((point) => ({ date: point.date, rate: Number(point.rate) })),
        );
      } catch {
        if (!isMounted) return;
        // 載入失敗與「無歷史」分開呈現，避免把網路錯誤誤導成資料不存在。
        setTrendFailed(true);
        setTrendData([]);
      } finally {
        if (isMounted) {
          setLoadedSeries(seriesKey);
        }
      }
    }

    // 趨勢圖載入策略：使用 requestIdleCallback 在瀏覽器空閒時載入。
    // 不再使用硬延遲（TREND_CHART_DEFER_MS 已設為 0），符合 web.dev LCP 優化建議。
    // idle timeout 確保最多等待 TREND_CHART_IDLE_TIMEOUT_MS 後強制開始載入。
    type IdleHandle = number | ReturnType<typeof setTimeout>;
    let idleHandle: IdleHandle | null = null;

    const startLoading = () => {
      if (isMounted) void loadTrend();
    };

    // 若有額外 defer（舊版相容或測試用），先等待
    if (TREND_CHART_DEFER_MS > 0) {
      const deferHandle = setTimeout(() => {
        if (typeof requestIdleCallback === 'function') {
          idleHandle = requestIdleCallback(startLoading, { timeout: TREND_CHART_IDLE_TIMEOUT_MS });
        } else {
          idleHandle = setTimeout(startLoading, TREND_CHART_IDLE_TIMEOUT_MS);
        }
      }, TREND_CHART_DEFER_MS);

      return () => {
        isMounted = false;
        clearTimeout(deferHandle);
        if (typeof cancelIdleCallback === 'function' && idleHandle !== null) {
          cancelIdleCallback(idleHandle as number);
        } else if (idleHandle !== null) {
          clearTimeout(idleHandle as ReturnType<typeof setTimeout>);
        }
      };
    }

    // 預設行為：直接使用 requestIdleCallback（推薦）
    if (typeof requestIdleCallback === 'function') {
      idleHandle = requestIdleCallback(startLoading, { timeout: TREND_CHART_IDLE_TIMEOUT_MS });
    } else {
      // Safari fallback：短暫延遲後執行
      idleHandle = setTimeout(startLoading, 100);
    }

    return () => {
      isMounted = false;
      if (typeof cancelIdleCallback === 'function' && idleHandle !== null) {
        cancelIdleCallback(idleHandle as number);
      } else if (idleHandle !== null) {
        clearTimeout(idleHandle as ReturnType<typeof setTimeout>);
      }
    };
  }, [fromCurrency, toCurrency, trendDateKey, fxQuote, rateMode, cardSelected, seriesKey]);

  // 開發工具：強制觸發骨架屏效果（僅開發模式）
  /* v8 ignore next 22 */
  useEffect(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return;

    let originalData: MiniTrendDataPoint[] = [];

    interface WindowWithDevTools extends Window {
      triggerSkeleton?: (duration?: number) => void;
    }

    (window as WindowWithDevTools).triggerSkeleton = (duration = 3000) => {
      logger.debug('Triggering skeleton screen', { duration });
      originalData = trendData;
      setTrendData([]);

      setTimeout(() => {
        logger.debug('Restoring trend data');
        setTrendData(originalData);
      }, duration);
    };

    return () => {
      delete (window as WindowWithDevTools).triggerSkeleton;
    };
  }, [trendData]);

  const currentTrend = loadedSeries === seriesKey ? trendData : [];
  const first = currentTrend.at(0);
  const last = currentTrend.at(-1);
  const change =
    first && last && first.rate > 0 && currentTrend.length >= 2
      ? (last.rate / first.rate - 1) * 100
      : null;
  const rateResult =
    !rateUnavailable && exchangeRate > 0 && toAmount && displayedToAmount !== '—'
      ? displayedToAmount.replaceAll(',', '')
      : null;
  return (
    <>
      <div className={`fx-money-field fx-pay ${singleConverterLayoutTokens.section.className}`}>
        <label
          className={`block text-sm font-medium text-neutral-text-secondary ${singleConverterLayoutTokens.label.className}`}
        >
          {fromLabel}
          {!cardSelected &&
            fxQuote?.sourceQuote.dataKind === 'published_board' &&
            fxQuote.sourceQuote.sourcePublishedAt &&
            !fxNotices.length && (
              <time className="fx-published" dateTime={fxQuote.sourceQuote.sourcePublishedAt}>
                {t('fxUi.rateTime', {
                  provider: providerLabel(fxQuote.providerId),
                  time: formatIsoTimestamp(fxQuote.sourceQuote.sourcePublishedAt, {
                    includeYear: true,
                  }),
                })}
              </time>
            )}
        </label>
        <div className="relative">
          <CurrencyPicker
            label={t('singleConverter.selectFromCurrency')}
            value={fromCurrency}
            opposite={toCurrency}
            favorites={favorites}
            onChange={onFromCurrencyChange}
            onSwap={handleSwap}
          />
          {/* 金額輸入框 - 點擊開啟計算機鍵盤 */}
          <div
            ref={fromInputRef}
            aria-haspopup="dialog"
            data-length={amountLength(displayedFromAmount)}
            role="button"
            tabIndex={0}
            data-testid="amount-input"
            data-result={calculatedField === 'from'}
            onClick={() => calculator.openCalculator('from')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                calculator.openCalculator('from');
              }
            }}
            className={`fx-amount w-full pl-32 pr-4 ${singleConverterLayoutTokens.amountInput.className} font-bold text-right bg-surface-elevated border-2 border-transparent rounded-2xl cursor-pointer tabular-nums hover:border-border focus:outline-none focus-visible:border-primary transition-colors duration-150`}
            aria-label={`${cardSelected ? fromLabel + ' (' + fromCurrency + ')' : t('singleConverter.fromAmountLabel', { code: fromCurrency })}: ${displayedFromAmount}`}
          >
            {displayedFromAmount}
          </div>
        </div>
        {/* 快捷金額在窄螢幕保留原生橫向捲動。 */}
        <div
          data-testid="quick-amounts-from"
          className={`fx-presets ${singleConverterLayoutTokens.quickAmounts.container} ${singleConverterLayoutTokens.quickAmounts.fromVisibility}`}
        >
          {(CURRENCY_QUICK_AMOUNTS[fromCurrency] || CURRENCY_QUICK_AMOUNTS.TWD).map((amount) => (
            <button
              key={amount}
              onClick={() => {
                // 直接更新來源金額，繞過 mode 狀態依賴
                onFromAmountChange(amount.toString());
                onQuickAmount(amount);
                if ('vibrate' in navigator) {
                  navigator.vibrate(30);
                }
              }}
              aria-pressed={Number(fromAmount) === amount}
              className="fx-preset"
            >
              {amount.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      <RateSelector
        rateType={rateType}
        rateSource={rateSource}
        rateTypeAvailability={rateTypeAvailability}
        hasExchangeShop={hasExchangeShop}
        cardSelected={cardSelected}
        onCardSelect={card?.onSelect}
        onRateTypeChange={onRateTypeChange}
        onRateSourceChange={onRateSourceChange ?? (() => undefined)}
      />

      <div className={`fx-rate-area ${singleConverterLayoutTokens.rateCard.section}`}>
        {/* 匯率卡片 - 一體化設計，無切分感 */}
        <div
          data-card={cardSelected}
          data-can-copy={canCopyCard}
          className={`fx-rate-block relative rounded-xl w-full group ${singleConverterLayoutTokens.rateCard.cardSpacing} ${singleConverterLayoutTokens.rateCard.cardMinHeight}`}
        >
          {/* 單位匯率、反向匯率及當前報價序列的區間變化。 */}
          <div
            className={`fx-rate-surface relative text-center px-1 flex flex-col items-center justify-center rounded-t-xl ${singleConverterLayoutTokens.rateCard.infoPadding}`}
          >
            {/* 匯率顯示 - 使用 SSOT text 色；固定高度避免計價基準 pill / live 匯率載入 CLS */}
            <div
              className={`fx-quote-value w-full ${singleConverterLayoutTokens.rateCard.rateTextBlock}`}
            >
              <div
                className={`${singleConverterLayoutTokens.rateCard.rateText} font-bold tabular-nums text-text mb-0.5 tracking-tight`}
              >
                {rateUnavailable ? (
                  cardSelected ? (
                    t('singleConverter.cardUnavailable')
                  ) : (
                    t('fxUi.noBoardRate')
                  )
                ) : (
                  <>
                    1 {fromCurrency} = {formatExchangeRate(exchangeRate)} {toCurrency}
                  </>
                )}
              </div>
              <div
                className={`${singleConverterLayoutTokens.rateCard.rateSubText} tabular-nums text-text-muted font-semibold`}
              >
                {!rateUnavailable && (
                  <>
                    1 {toCurrency} = {formatExchangeRate(reverseRate)} {fromCurrency}
                  </>
                )}
              </div>
              {showRateBasis && (
                <div className={singleConverterLayoutTokens.rateCard.rateBasisSlot}>
                  <span
                    data-testid="rate-basis"
                    className="rounded-full border border-border px-2 py-0.5 text-xs text-text-muted"
                  >
                    {t('rateBasis.mid')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {canCopyCard && (
            <div className="fx-actions fx-card-actions">
              <CopyAmount
                key={`${fromCurrency}-${toCurrency}-${card.lastEdited}`}
                amount={cardOutput.replaceAll(',', '')}
                estimateCurrency={outputCode}
              />
            </div>
          )}
          {!cardSelected && (
            <div className="fx-range-slot">
              {first && last && change !== null && Number.isFinite(change) && (
                <div data-testid="fx-trend-range" className="fx-trend-range">
                  <span>
                    <time dateTime={first.date}>{first.date.slice(5).replace('-', '/')}</time> –{' '}
                    <time dateTime={last.date}>{last.date.slice(5).replace('-', '/')}</time>
                  </span>
                  <strong>
                    {change > 0 ? '+' : ''}
                    {change.toFixed(2)}%
                  </strong>
                </div>
              )}
            </div>
          )}
          {cardSelected ? (
            canUseTwd ? (
              <button
                className="fx-card-repair"
                type="button"
                onClick={() => {
                  if (card.lastEdited === 'to') onFromCurrencyChange('TWD');
                  else onToCurrencyChange('TWD');
                  const output = card.lastEdited === 'to' ? fromInputRef : toInputRef;
                  output.current?.focus({ preventScroll: true });
                }}
              >
                {t('fxUi.useTwd')} ·{' '}
                {card.lastEdited === 'to' ? `TWD → ${toCurrency}` : `${fromCurrency} → TWD`}
              </button>
            ) : (
              <CardEstimateInfo
                basis={card.estimate?.basis}
                feePercent={card.feePercent}
                sourcePublishedAt={card.sourcePublishedAt}
                usesFallback={card.usesFallback}
                onFeeChange={card.onFeeChange}
              />
            )
          ) : (
            <div
              data-testid="trend-chart"
              className={`relative w-full ${singleConverterLayoutTokens.rateCard.chartHeight} overflow-hidden rounded-b-xl`}
            >
              <div className="absolute inset-0">
                <ErrorBoundary
                  fallback={
                    <div className="flex items-center justify-center h-full text-xs text-danger">
                      {t('trend.loadFailed')}
                    </div>
                  }
                  onError={(error: unknown) => {
                    logger.error(
                      'MiniTrendChart loading failed',
                      error instanceof Error ? error : undefined,
                    );
                  }}
                >
                  {currentTrend.length < 2 ? (
                    fxQuote !== undefined && loadedSeries === seriesKey ? (
                      <p className="fx-trend-note">
                        {trendFailed
                          ? t('trend.historyUnavailable')
                          : historyGap
                            ? t('trend.historyGap')
                            : t('trend.noHistory')}
                      </p>
                    ) : (
                      <TrendChartSkeleton />
                    )
                  ) : (
                    <Suspense fallback={<TrendChartSkeleton />}>
                      {/* 趨勢與換算共用同一個報價序列與計價模式。 */}
                      <MiniTrendChart
                        data={currentTrend}
                        currencyCode={toCurrency}
                        basisLabel={`${fromCurrency} → ${toCurrency}`}
                      />
                    </Suspense>
                  )}
                </ErrorBoundary>
              </div>
            </div>
          )}
        </div>
      </div>
      <div
        data-testid="swap-button"
        className={`fx-swap ${singleConverterLayoutTokens.swap.wrapper} ${singleConverterLayoutTokens.swap.visibility}`}
      >
        <button
          ref={swapButtonRef}
          onClick={handleSwap}
          className="relative rounded-full bg-primary-strong p-3 text-white transition-transform duration-150 ease-out hover:bg-primary-hover motion-safe:active:scale-[0.94]"
          aria-label={t('singleConverter.swapCurrencies')}
          title={t('singleConverter.swapCurrencies')}
          disabled={isSwapping}
        >
          <ArrowDownUp
            size={19}
            strokeWidth={2.3}
            aria-hidden="true"
            className={isSwapping ? 'rotate-180' : ''}
          />
        </button>
      </div>
      <div className={`fx-money-field fx-receive ${singleConverterLayoutTokens.section.className}`}>
        <label
          className={`block text-sm font-medium text-neutral-text-secondary ${singleConverterLayoutTokens.label.className}`}
        >
          {toLabel}
        </label>
        <div className="relative">
          <CurrencyPicker
            label={t('singleConverter.selectToCurrency')}
            value={toCurrency}
            opposite={fromCurrency}
            favorites={favorites}
            onChange={onToCurrencyChange}
            onSwap={handleSwap}
          />
          {/* 金額輸入框 - 點擊開啟計算機鍵盤 */}
          <div
            ref={toInputRef}
            aria-haspopup="dialog"
            data-length={amountLength(displayedToAmount)}
            role="button"
            tabIndex={0}
            data-testid="amount-output"
            data-result={calculatedField === 'to'}
            onClick={() => calculator.openCalculator('to')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                calculator.openCalculator('to');
              }
            }}
            className={`fx-amount w-full pl-32 pr-4 ${singleConverterLayoutTokens.amountInput.className} font-bold text-right bg-surface-elevated border-2 border-transparent rounded-2xl cursor-pointer tabular-nums hover:border-border focus:outline-none focus-visible:border-primary transition-colors duration-150`}
            aria-label={`${cardSelected ? toLabel + ' (' + toCurrency + ')' : t('singleConverter.toAmountLabel', { code: toCurrency })}: ${displayedToAmount}`}
          >
            {displayedToAmount}
          </div>
        </div>
        {/* 快捷金額在窄螢幕保留原生橫向捲動。 */}
        <div
          data-testid="quick-amounts-to"
          className={`fx-presets ${singleConverterLayoutTokens.quickAmounts.container} ${singleConverterLayoutTokens.quickAmounts.toVisibility}`}
        >
          {quickAmounts.map((amount) => (
            <button
              key={amount}
              onClick={() => {
                const decimals = CURRENCY_DEFINITIONS[toCurrency].decimals;
                onToAmountChange(amount.toFixed(decimals));
                if ('vibrate' in navigator) {
                  navigator.vibrate(30);
                }
              }}
              aria-pressed={Number(toAmount) === amount}
              className="fx-preset"
            >
              {amount.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      {/* 只常駐需要使用者知道的異常；一般說明收在頁面下方「報價詳情」。 */}
      {fxNotices.length > 0 && (
        <div
          role="status"
          aria-label={t('fxUi.quoteStatus')}
          className="fx-warning mb-3 flex items-start gap-2 rounded-xl bg-warning/10 px-3 py-2 text-xs leading-5 text-warning-text"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            {fxQuote?.sourceQuote.sourcePublishedAt &&
              fxQuote.sourceQuote.dataKind !== 'fixed_fallback' && (
                <p className="font-semibold tabular-nums">
                  {t('fxUi.rateTime', {
                    provider: providerLabel(fxQuote.providerId),
                    time: formatIsoTimestamp(fxQuote.sourceQuote.sourcePublishedAt, {
                      includeYear:
                        new Date(fxQuote.sourceQuote.sourcePublishedAt).getFullYear() !==
                        new Date().getFullYear(),
                    }),
                  })}
                </p>
              )}
            {fxNotices.map((notice) => (
              <p key={notice}>{notice}</p>
            ))}
          </div>
        </div>
      )}

      {!cardSelected && (
        <div className="fx-actions">
          <button
            type="button"
            disabled={fxEstimate?.status === 'unavailable'}
            onClick={onAddToHistory}
            className={`fx-history-button ${singleConverterLayoutTokens.addToHistory.className} bg-primary-strong text-white`}
          >
            <Plus size={18} aria-hidden="true" />
            {t('singleConverter.addToHistory')}
          </button>
          <CopyAmount key={toCurrency} amount={rateResult} />
        </div>
      )}
      {/* 計算機鍵盤 Bottom Sheet */}
      <Suspense fallback={null}>
        <CalculatorKeyboard
          isOpen={calculator.isOpen}
          currency={calculator.activeField === 'from' ? fromCurrency : toCurrency}
          onClose={calculator.closeCalculator}
          onConfirm={calculator.handleConfirm}
          initialValue={calculator.initialValue}
        />
      </Suspense>
    </>
  );
};
