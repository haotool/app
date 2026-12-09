import { FX_PROVIDER_METADATA } from '../../../shared/fx/provider-metadata.mjs';
import { FxContextControls } from '../features/ratewise/components/FxContextControls';
import { getFxQuoteNotices } from '../features/ratewise/fxQuoteNotices';
/**
 * Multi-Currency Converter Page - ParkKeeper 風格
 *
 * @description 多幣別轉換器頁面，採用 ParkKeeper 設計風格
 *              SSOT: 設計來自 Settings.tsx 風格參考
 *              標題區塊已移除，由底部導航 Tab 識別頁面
 * @version 2.1.0
 * @updated 2026-01-24 - 移除標題區塊，優化垂直空間
 */

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, RefreshCw, Clock } from 'lucide-react';
import { MultiConverter as MultiConverterComponent } from '../features/ratewise/components/MultiConverter';
import { SEOHelmet } from '../components/SEOHelmet';
import { useFxBoardRates } from '../features/ratewise/hooks/useFxBoardRates';
import { useCurrencyConverter } from '../features/ratewise/hooks/useCurrencyConverter';
import { MultiConverterSkeleton } from '../components/SkeletonLoader';
import { formatDisplayTime } from '../utils/timeFormatter';
import { APP_ONLY_PAGE_SEO } from '../config/seo-metadata';
import type { CurrencyCode } from '../features/ratewise/types';
import { multiConverterLayoutTokens } from '../config/design-tokens';
import { useConverterStore } from '../stores/converterStore';
import { MULTI_CONVERTER_MODE } from '../features/ratewise/constants';
import { useRememberConverterView } from '../features/ratewise/hooks/useRememberConverterView';

export default function MultiConverter() {
  useRememberConverterView(MULTI_CONVERTER_MODE);
  const { t } = useTranslation();
  const isTestEnv = import.meta.env.MODE === 'test';
  const [isHydrated, setIsHydrated] = useState(isTestEnv);

  // rateType / rateSource 共用 converterStore，與 RateWise/Favorites 同源。
  const rateType = useConverterStore((state) => state.rateType);
  const rateSource = useConverterStore((state) => state.rateSource);
  const setRateType = useConverterStore((state) => state.setRateType);
  const setRateSource = useConverterStore((state) => state.setRateSource);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- SSR hydration marker
    setIsHydrated(true);
  }, []);

  const {
    isLoading: ratesLoading,
    error: ratesError,
    lastUpdate,
    lastFetchedAt,
  } = useFxBoardRates();

  const {
    fxQuotes,
    fxError,
    fxFallbackActive,
    providerStatuses,
    contextSubstitutions,
    estimatePair,
    getRateAvailability,
    multiAmounts,
    sortedCurrencies,
    rateMode,
    handleMultiAmountChange,
    quickAmount,
    setBaseCurrency,
    baseCurrency,
    favorites,
    toggleFavorite,
  } = useCurrencyConverter({ rateType, rateSource, mode: 'multi' });

  const providerPreference = useConverterStore((state) => state.providerPreference);
  const serviceCountry = useConverterStore((state) => state.serviceCountry);
  // 與 converter 的報價時鐘同頻（每分鐘）：離線或刷新失敗時，報價跨過新鮮度門檻也要更新提示。
  const [clockMs, setClockMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setClockMs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const fxNotices = useMemo(
    () =>
      getFxQuoteNotices({
        quotes: fxQuotes,
        providerStatuses,
        preference: providerPreference,
        now: new Date(clockMs).toISOString(),
        refreshFailed: Boolean(fxError),
        serviceCountry,
        fallbackActive: fxFallbackActive,
      }),
    [
      fxQuotes,
      providerStatuses,
      providerPreference,
      fxError,
      fxFallbackActive,
      serviceCountry,
      clockMs,
    ],
  );

  // 註：rateSource→cash 同步已收斂到 converterStore.setRateSource。
  // 換錢所→銀行 fallback 已收斂到 useCurrencyConverter（SSOT），頁面層不再重複。
  // 註：page mode（single/multi）由 route 決定（route 即 SSOT），不再寫入 store。

  const handleQuickAmount = useCallback(
    (amount: number) => {
      quickAmount(amount);
    },
    [quickAmount],
  );

  const handleBaseCurrencyChange = useCallback(
    (code: CurrencyCode) => {
      setBaseCurrency(code);
    },
    [setBaseCurrency],
  );

  // SSG Fix: SEOHelmet 必須在所有 early return 之前，確保 SSG 時能正確渲染 meta tags
  // @see https://vite-react-ssg.netlify.app/docs/components — Head 獨立於渲染狀態
  const seoHelmet = (
    <SEOHelmet
      title={pageSeo.title}
      description={pageSeo.description}
      pathname={pageSeo.pathname}
      robots={pageSeo.robots}
    />
  );

  if (!isHydrated) {
    return (
      <>
        {seoHelmet}
        <h1 className="sr-only">{pageSeo.title}</h1>
        <MultiConverterSkeleton />
      </>
    );
  }

  if (ratesLoading && !isTestEnv) {
    return (
      <>
        {seoHelmet}
        <h1 className="sr-only">{pageSeo.title}</h1>
        <MultiConverterSkeleton />
      </>
    );
  }

  if (ratesError) {
    return (
      <>
        {seoHelmet}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="card p-8 max-w-md w-full text-center">
            <AlertCircle className="text-destructive mx-auto" size={48} />
            <h1 className="text-2xl font-bold text-text mt-4">{t('errors.rateLoadFailed')}</h1>
            <p className="text-text-muted mt-2 mb-6">{t('errors.networkCheckRetry')}</p>
            <button
              onClick={() => window.location.reload()}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl shadow-lg transition"
            >
              <RefreshCw size={18} />
              {t('errors.reload')}
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className={multiConverterLayoutTokens.container}>
      {seoHelmet}
      <h1 className="sr-only">{pageSeo.title}</h1>
      <div className={multiConverterLayoutTokens.content.className}>
        {/* 多幣別換算區塊 - 簡約風格（標題已移除，由底部導航識別）
         *
         * RWD 全頁面佈局：
         * - flex-1：填滿可用垂直空間
         * - flex flex-col：垂直佈局允許貨幣列表自適應擴展
         * - 滾動由 AppLayout 統一處理，避免嵌套滾動
         */}
        <section className={multiConverterLayoutTokens.section.className}>
          <div className={multiConverterLayoutTokens.card.className}>
            <MultiConverterComponent
              estimatePair={estimatePair}
              getRateAvailability={getRateAvailability}
              contextSubstitutions={contextSubstitutions}
              sortedCurrencies={sortedCurrencies}
              multiAmounts={multiAmounts}
              baseCurrency={baseCurrency}
              rateType={rateType}
              rateMode={rateMode}
              rateSource={rateSource}
              favorites={favorites}
              onAmountChange={handleMultiAmountChange}
              onQuickAmount={handleQuickAmount}
              onRateTypeChange={setRateType}
              onRateSourceChange={setRateSource}
              onBaseCurrencyChange={handleBaseCurrencyChange}
              onToggleFavorite={toggleFavorite}
            />
            {fxNotices.length > 0 && (
              <div
                role="status"
                aria-label="報價來源狀態"
                data-testid="multi-fx-quote-notices"
                className="px-3 pb-2 text-xs text-warning-text"
              >
                {fxNotices.map((notice) => (
                  <p key={notice}>{notice}</p>
                ))}
              </div>
            )}
          </div>
        </section>

        <FxContextControls quotes={fxQuotes} />

        {/* 更新時間區塊 - 固定在底部 */}
        {!ratesLoading && lastUpdate && (
          <section className={multiConverterLayoutTokens.info.wrapper}>
            <div className={multiConverterLayoutTokens.info.titleRow}>
              <Clock className="w-3.5 h-3.5" />
              <h3 className={multiConverterLayoutTokens.info.titleText}>
                {t('footer.dataSource')}
              </h3>
            </div>
            <div className={multiConverterLayoutTokens.info.card}>
              <p className={multiConverterLayoutTokens.info.text}>
                <a
                  href={FX_PROVIDER_METADATA.bot.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  {FX_PROVIDER_METADATA.bot.name}牌告
                </a>
                {' · '}
                {formatDisplayTime(lastUpdate, lastFetchedAt)}
              </p>
              {/* 此區塊僅揭露臺銀牌告時間；各列實際換算來源依上方來源選擇，避免誤認為皆為臺銀報價。 */}
              <p className={multiConverterLayoutTokens.info.text}>
                各幣別換算依上方所選來源；切換為換錢所時，以該來源的牌告為準。
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
const pageSeo = APP_ONLY_PAGE_SEO.multi;
