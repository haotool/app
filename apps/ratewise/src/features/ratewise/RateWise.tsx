import { FX_PROVIDER_METADATA } from '../../../../shared/fx/provider-metadata.mjs';
import { FxContextControls } from './components/FxContextControls';
import { FxQuoteDetails } from './components/FxQuoteDetails';
/**
 * RateWise - 單幣別轉換器組件
 *
 * 功能：
 * - 單幣別轉換
 * - 即期/現金匯率切換
 * - 轉換歷史記錄
 * - 收藏貨幣列表
 * - 幣種列表與趨勢
 */
import { AlertCircle, Landmark, RefreshCw } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useMemo, useRef, useEffect, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useCurrencyConverter } from './hooks/useCurrencyConverter';
import { useFxBoardRates } from './hooks/useFxBoardRates';
import { SingleConverter } from './components/SingleConverter';
import { ExchangeShopBadge } from './components/ExchangeShopBadge';
import { buildExchangeShopBadgeFromQuote } from './fxExchangeShopBadge';
import { FavoritesList } from './components/FavoritesList';
import { CurrencyList } from './components/CurrencyList';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '../../components/PullToRefreshIndicator';
import { formatDisplayTime, formatIsoTimestamp } from '../../utils/timeFormatter';
import { performFullRefresh } from '../../utils/swUtils';
import { logger } from '../../utils/logger';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { rateWiseLayoutTokens } from '../../config/design-tokens';
import type { CurrencyCode, RateSource, RateType } from './types';
import { CURRENCY_DEFINITIONS, DEFAULT_CONVERTER_MODE } from './constants';
import { useRememberConverterView } from './hooks/useRememberConverterView';
import { useConverterStore } from '../../stores/converterStore';
import { getFxRateOption } from './fxRateAvailability';
import { getFxQuoteNotices, getSingleFxQuoteNotices } from './fxQuoteNotices';
import { DEFAULT_CARD_FEE_PERCENT, findCardBoard } from './cardEstimate';

const RateWise = ({ rememberConverterView = true }: { rememberConverterView?: boolean } = {}) => {
  const [searchParams] = useSearchParams();
  const state = useLocation().state as { historyTimestamp?: number } | null;
  // deep-link（分享連結帶 from/to/amount）只是臨時進入，不應覆寫上次停留模式偏好。
  const isDeepLink =
    searchParams.has('from') || searchParams.has('to') || searchParams.has('amount');
  // 還原決策完成前（hydrate 中或將導向 multi）不得寫入，否則會把 persist 的 multi 覆寫成 single。
  useRememberConverterView(DEFAULT_CONVERTER_MODE, {
    enabled: !isDeepLink && rememberConverterView,
  });
  const { t } = useTranslation();
  // Main container ref for pull-to-refresh
  const mainRef = useRef<HTMLDivElement>(null);
  const isTestEnv = import.meta.env.MODE === 'test';

  // rateType / rateSource 由 converterStore 持久化，與多幣別/收藏頁共用同一份 SSOT。
  const rateType = useConverterStore((state) => state.rateType);
  const rateSource = useConverterStore((state) => state.rateSource);
  const setRateType = useConverterStore((state) => state.setRateType);
  const setRateSource = useConverterStore((state) => state.setRateSource);
  const [cardSelected, setCardSelected] = useState(false);
  const [cardFeePercent, setCardFeePercent] = useState(DEFAULT_CARD_FEE_PERCENT);

  // Load real-time exchange rates
  const {
    rates: exchangeRates,
    isLoading: ratesLoading,
    error: ratesError,
    lastUpdate,
    lastFetchedAt,
  } = useFxBoardRates();

  // Pull-to-refresh: 使用共用流程確保快取與 Service Worker 更新一致
  const handlePullToRefresh = useCallback(async () => {
    logger.info('Pull-to-refresh: starting full refresh');
    await performFullRefresh();
  }, []);

  // Pull-to-refresh functionality
  const isPullToRefreshEnabled = !ratesLoading && !ratesError && !isTestEnv;
  const { pullDistance, isRefreshing, canTrigger } = usePullToRefresh(
    mainRef,
    handlePullToRefresh,
    { enabled: isPullToRefreshEnabled },
  );

  // 格式化顯示時間（來源時間 · 刷新時間）
  const formattedLastUpdate = useMemo(
    () => formatDisplayTime(lastUpdate, lastFetchedAt),
    [lastUpdate, lastFetchedAt],
  );

  const {
    cardEstimate,
    lastEdited,
    quoteTime,
    rateMode,
    fromCurrency,
    toCurrency,
    fromAmount,
    toAmount,
    favorites,
    setFromCurrency,
    setToCurrency,
    handleFromAmountChange,
    handleToAmountChange,
    quickAmount,
    swapCurrencies,
    toggleFavorite,
    addToHistory,
    exchangeShopCurrency,
    effectiveRateSource,
    fxEstimate,
    getRateAvailability,
    isExchangeShopAvailableInContext,
    fxError,
    fxFallbackActive,
    fxQuotes,
    selectedQuote,
    selectedProviderStatus,
    selectedQuoteEvidence,
    contextSubstitutions,
    estimateFreshness,
    providerQuotes,
    providerStatuses,
  } = useCurrencyConverter({
    rateType,
    rateSource,
    mode: 'single',
    historyTimestamp: isDeepLink ? undefined : state?.historyTimestamp,
    cardFeePercent: cardSelected ? cardFeePercent : undefined,
  });

  const chooseTarget = (code: CurrencyCode) => {
    if (code === fromCurrency) swapCurrencies();
    else setToCurrency(code);
  };

  // 徽章只反映實際採用的已驗證 quote。
  const exchangeShopBadgeRate = buildExchangeShopBadgeFromQuote(selectedQuoteEvidence[0]);
  const cardBoard = cardEstimate
    ? findCardBoard(
        fxQuotes,
        fromCurrency === 'TWD' ? toCurrency : fromCurrency,
        cardEstimate.basis,
      )
    : undefined;
  const bankQuote = cardSelected ? cardBoard : selectedQuoteEvidence[0];
  const bankBadgeTime =
    !fxFallbackActive && bankQuote?.providerId === 'bot'
      ? formatIsoTimestamp(bankQuote.sourceQuote.sourcePublishedAt, { includeYear: true }) ||
        t('fxUi.publishedTimeUnknown')
      : formattedLastUpdate;

  useEffect(() => {
    const from = searchParams.get('from')?.toUpperCase();
    const to = searchParams.get('to')?.toUpperCase();
    const amount = searchParams.get('amount');

    if (!from && !to && !amount) return;

    const validCodes = Object.keys(CURRENCY_DEFINITIONS);
    if (from && validCodes.includes(from)) setFromCurrency(from as CurrencyCode);
    if (to && validCodes.includes(to)) setToCurrency(to as CurrencyCode);
    if (amount && /^\d+(\.\d+)?$/.test(amount)) {
      if (searchParams.get('amountMode') === 'target') handleToAmountChange(amount);
      else handleFromAmountChange(amount);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 只在首次掛載時讀取 URL 參數

  // 註：rateSource 換錢所→銀行 fallback 已收斂到 useCurrencyConverter（SSOT），頁面層不再重複。

  const rateTypeAvailability = useMemo(
    () => getRateAvailability(fromCurrency, toCurrency),
    [fromCurrency, toCurrency, getRateAvailability],
  );

  const handleRateTypeChange = useCallback(
    (nextType: RateType) => {
      if (!rateTypeAvailability[nextType]) return;
      setRateType(nextType);
    },
    [rateTypeAvailability, setRateType],
  );

  const handleRateSourceChange = useCallback(
    (nextSource: RateSource) => {
      if (nextSource === 'exchange-shop' && !isExchangeShopAvailableInContext) return;
      setCardSelected(false);
      setRateSource(nextSource);
    },
    [isExchangeShopAvailableInContext, setRateSource],
  );

  const actualRateOption = getFxRateOption(fxEstimate, fxQuotes);
  let displayedRateType = rateType;
  if (actualRateOption === 'cash' || actualRateOption === 'spot')
    displayedRateType = actualRateOption;

  const fxNotices = getSingleFxQuoteNotices({
    now: quoteTime,
    error: fxError,
    fallbackActive: fxFallbackActive,
    hasQuotes: fxQuotes.length > 0,
    estimate: fxEstimate,
    selectedQuote,
    evidence: selectedQuoteEvidence,
    estimateFreshness,
    providerStatus: selectedProviderStatus,
    substitutions: contextSubstitutions,
    providerQuotes,
    providerStatuses,
  });

  // 刷卡估算只使用臺銀中間價。不要把換錢所狀態或不存在的刷卡報價當作估算依據。
  const cardAlerts = cardBoard
    ? getFxQuoteNotices({
        quotes: [cardBoard],
        providerStatuses,
        preference: { mode: 'manual', manualProvider: { providerId: 'bot' } },
        now: quoteTime,
        refreshFailed: Boolean(fxError),
        serviceCountry: cardBoard.sourceQuote.serviceCountry,
        fallbackActive: fxFallbackActive,
      })
    : [];

  // 首屏使用 build-time rates 直接渲染；只有完全沒有可用資料時才顯示 skeleton。
  const shouldShowSkeleton = ratesLoading && !isTestEnv;

  if (shouldShowSkeleton) {
    return <SkeletonLoader />;
  }

  // Error state UI
  if (ratesError) {
    return (
      <div className="min-h-dvh bg-danger-bg flex items-center justify-center p-4">
        <div className="bg-surface rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <AlertCircle className="text-danger" size={48} />
          <h1 className="text-2xl font-bold text-neutral-text mt-4">
            {t('errors.rateLoadFailed')}
          </h1>
          <p className="text-neutral-text-secondary mt-2 mb-6">{t('errors.rateLoadDescription')}</p>
          <button
            onClick={() => window.location.reload()}
            className="w-full flex items-center justify-center gap-2 py-3 bg-danger hover:bg-danger-hover text-white font-semibold rounded-xl shadow-lg transition"
          >
            <RefreshCw size={18} />
            {t('errors.reloadPage')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* 下拉重新整理指示器 */}
      {isPullToRefreshEnabled && (
        <PullToRefreshIndicator
          pullDistance={pullDistance}
          isRefreshing={isRefreshing}
          canTrigger={canTrigger}
        />
      )}

      {/* 頁面主容器
       *
       * SSOT 頁面佈局規範（2026 最佳實踐）：
       * - 外層容器：flex flex-col min-h-full（填滿可用空間）
       * - 內容區域：flex-1 flex flex-col px-5 py-4 max-w-md mx-auto w-full
       * - 滾動由 AppLayout 統一處理，避免嵌套滾動
       *
       * @see AppLayout.tsx - 外層滾動容器
       * @see https://web.dev/viewport-units/ - 動態視口高度
       */}
      <div ref={mainRef} className={rateWiseLayoutTokens.container}>
        <div className={`fx-workspace ${rateWiseLayoutTokens.content.className}`}>
          {/* H1 由 routes.tsx SEO wrapper 提供，此處不重複 */}
          {/* 載入狀態提示 */}
          {ratesLoading && (
            <div className="text-center text-sm text-neutral-text-secondary py-2">
              {t('fxUi.loadingRates')}
            </div>
          )}

          {/* 單幣別轉換區塊 - RWD 全頁面佈局 */}
          <section className={rateWiseLayoutTokens.section.className}>
            <div className={`fx-converter ${rateWiseLayoutTokens.card.className}`}>
              <SingleConverter
                favorites={favorites}
                fxEstimate={cardSelected ? undefined : fxEstimate}
                fxNotices={cardSelected ? cardAlerts : fxNotices.alerts}
                card={{
                  estimate: cardEstimate,
                  lastEdited,
                  feePercent: cardFeePercent,
                  sourcePublishedAt: cardBoard?.sourceQuote.sourcePublishedAt ?? null,
                  usesFallback: fxFallbackActive,
                  onSelect: () => setCardSelected((selected) => !selected),
                  onFeeChange: setCardFeePercent,
                }}
                hasExchangeShop={
                  isExchangeShopAvailableInContext &&
                  (exchangeShopCurrency !== null || effectiveRateSource === 'exchange-shop')
                }
                fxQuote={cardSelected ? null : selectedQuote}
                fromCurrency={fromCurrency}
                toCurrency={toCurrency}
                fromAmount={fromAmount}
                toAmount={toAmount}
                rateType={displayedRateType}
                rateSource={effectiveRateSource}
                rateMode={rateMode}
                rateTypeAvailability={rateTypeAvailability}
                onFromCurrencyChange={setFromCurrency}
                onToCurrencyChange={setToCurrency}
                onFromAmountChange={handleFromAmountChange}
                onToAmountChange={handleToAmountChange}
                onQuickAmount={quickAmount}
                onSwapCurrencies={swapCurrencies}
                onAddToHistory={addToHistory}
                onRateTypeChange={handleRateTypeChange}
                onRateSourceChange={handleRateSourceChange}
              />
            </div>
          </section>

          <div className="fx-quote-tools">
            {!cardSelected && (
              <div className="fx-disclosures">
                {fxEstimate && (
                  <FxQuoteDetails
                    selectedQuote={selectedQuote}
                    legs={'legs' in fxEstimate ? selectedQuoteEvidence : []}
                    notes={fxNotices.details}
                    rateMode={rateMode}
                    available={fxEstimate.status === 'available'}
                  />
                )}
                <FxContextControls quotes={fxQuotes} />
              </div>
            )}

            {/* 資料來源與更新時間區塊 - 固定最小高度避免載入完成後 footer 位移 */}
            <section
              data-testid="ratewise-data-source"
              className={`${rateWiseLayoutTokens.info.base} ${rateWiseLayoutTokens.info.visibility} min-h-6`}
            >
              {!ratesLoading && lastUpdate ? (
                <AnimatePresence mode="wait">
                  {!cardSelected &&
                  effectiveRateSource === 'exchange-shop' &&
                  exchangeShopBadgeRate ? (
                    <ExchangeShopBadge key="exchange-shop-badge" rate={exchangeShopBadgeRate} />
                  ) : (
                    <div
                      key="bank-badge"
                      className="inline-flex items-center gap-2 text-xs text-text-muted"
                    >
                      <a
                        href={FX_PROVIDER_METADATA.bot.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-primary transition-colors"
                      >
                        <Landmark className="h-3 w-3 text-primary/70" aria-hidden="true" />
                        {t('rateInfo.source')}
                      </a>
                      <span>·</span>
                      <span>{bankBadgeTime}</span>
                    </div>
                  )}
                </AnimatePresence>
              ) : (
                <span className="invisible block text-2xs" aria-hidden="true">
                  &#8203;
                </span>
              )}
            </section>
          </div>
          {/* 收藏與貨幣列表區塊（桌面版顯示於側欄） */}
          <section className="fx-watchlist hidden md:block">
            <div className="space-y-4">
              <FavoritesList
                favorites={favorites}
                exchangeRates={exchangeRates}
                active={toCurrency}
                onChoose={chooseTarget}
              />
              <CurrencyList
                active={toCurrency}
                onChoose={chooseTarget}
                favorites={favorites}
                exchangeRates={exchangeRates}
                onToggleFavorite={toggleFavorite}
              />
            </div>
          </section>
        </div>
      </div>
    </>
  );
};

export default RateWise;
