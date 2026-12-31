import { getAllCurrenciesSorted } from '../currencyOrder';
import { calculateCardAmount, getCardEstimate } from '../cardEstimate';
import type { ProviderQuote } from '../rateProviderRanking';
import { getRateProvider } from '../../../config/rateProviders';
import {
  applyRateMode,
  estimate,
  estimateDerived,
  freshness,
  normalizeQuote,
  rankQuotes,
  isQuoteApplicable,
  normalizeAmountInput,
  type QuoteSnapshot,
  type EstimateRequest,
  type EstimateResult,
  type DerivedEstimateResult,
  type SelectionContext,
} from '@app/shared/fx';
import {
  getEffectiveHistoryContext,
  getEstimateContextSubstitutions,
  resolveEffectiveFxContext,
} from '../fxEffectiveContext';
import { estimateCrossPair } from '../fxCrossEstimate';
import { selectBestQuote } from '../fxBestQuote';
import { getFxRateAvailability, getFxRateOption } from '../fxRateAvailability';
import { useFxQuotes } from './useFxQuotes';
import { getFxBuildSnapshotQuotes } from './useFxBoardRates';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CURRENCY_DEFINITIONS,
  DEFAULT_CONVERTER_AMOUNT,
  DEFAULT_CONVERTER_MODE,
  DEFAULT_RATE_TYPE,
} from '../constants';
import type {
  AmountField,
  ConversionHistoryEntry,
  ConverterMode,
  CurrencyCode,
  MultiAmountsState,
  RateSource,
  RateType,
} from '../types';
import { logger } from '../../../utils/logger';
import { getRelativeTimeString } from '../../../utils/timeFormatter';
import { INP_LONG_TASK_THRESHOLD_MS } from '../../../utils/interactionBudget';
import { useToast } from '../../../components/Toast';
import { useConverterStore } from '../../../stores/converterStore';
import {
  getSupportedExchangeShopCurrencies,
  hasExchangeShopProvider,
} from '../../../config/exchangeShopProviders';

const CURRENCY_CODES = Object.keys(CURRENCY_DEFINITIONS) as CurrencyCode[];
const QUOTE_CONTEXT_REFRESH_MS = 60_000;

const createInitialMultiAmounts = (
  baseCurrency: CurrencyCode,
  baseValue = DEFAULT_CONVERTER_AMOUNT,
): MultiAmountsState => {
  return CURRENCY_CODES.reduce<MultiAmountsState>((acc, code) => {
    acc[code] = code === baseCurrency ? baseValue : '';
    return acc;
  }, {} as MultiAmountsState);
};

/**
 * 建置快照的臺銀報價作為備援：與舊版相同標示 fixed_fallback、清除來源時間，
 * 使其不進推薦排名、也不被誤判為已過期。
 */
function buildSnapshotFallbackQuotes(now: string): QuoteSnapshot[] {
  return getFxBuildSnapshotQuotes()
    .filter((quote) => quote.providerId === 'bot' && quote.fromCurrency !== 'TWD')
    .flatMap((quote) => {
      try {
        return normalizeQuote({
          ...quote.sourceQuote,
          dataKind: 'fixed_fallback',
          sourcePublishedAt: null,
          fetchedAt: now,
          lastSuccessfulCheckAt: now,
        });
      } catch {
        return [];
      }
    });
}

interface UseCurrencyConverterOptions {
  historyTimestamp?: number;
  fxQuotes?: QuoteSnapshot[];
  rateType?: RateType;
  rateSource?: RateSource;
  mode?: ConverterMode;
  cardFeePercent?: number;
}

/** 換算 hook：v3 報價為唯一資料來源。 */
export const useCurrencyConverter = (options: UseCurrencyConverterOptions = {}) => {
  const { rateType = DEFAULT_RATE_TYPE, rateSource, mode: requestedMode, cardFeePercent } = options;
  const fx = useFxQuotes(options.fxQuotes === undefined);
  const { t } = useTranslation();
  const { showToast } = useToast();

  const {
    fromCurrency,
    toCurrency,
    rateMode,
    favorites,
    providerPreference,
    serviceCountry,
    branchId,
    history,
    baseCurrency,
    setFromCurrency,
    setToCurrency,
    setRateMode,
    setRateType,
    setRateSource,
    setProviderPreference,
    setBaseCurrency,
    toggleFavorite: storeToggleFavorite,
    reorderFavorites: storeReorderFavorites,
    swapCurrencies: storeSwapCurrencies,
    addToHistory: storeAddToHistory,
    clearHistory: storeClearHistory,
  } = useConverterStore();

  // 歷史頁與首頁各有獨立的金額狀態。導頁只傳本機紀錄識別，金額不放進網址。
  const [restored] = useState(() =>
    options.historyTimestamp == null
      ? undefined
      : history.find(
          (entry) =>
            entry.timestamp === options.historyTimestamp &&
            entry.from === fromCurrency &&
            entry.to === toCurrency,
        ),
  );
  const [fromAmount, setFromAmount] = useState<string>(
    restored?.amount ?? DEFAULT_CONVERTER_AMOUNT,
  );
  const [toAmount, setToAmount] = useState<string>(restored?.result ?? '');
  const [quoteContextTick, setQuoteContextTick] = useState(0);

  const [multiAmounts, setMultiAmounts] = useState<MultiAmountsState>(() =>
    createInitialMultiAmounts(useConverterStore.getState().baseCurrency),
  );
  const mode = requestedMode ?? DEFAULT_CONVERTER_MODE;

  const exchangeShopCurrency = useMemo((): CurrencyCode | null => {
    if (fromCurrency === 'TWD' && hasExchangeShopProvider(toCurrency)) return toCurrency;
    if (toCurrency === 'TWD' && hasExchangeShopProvider(fromCurrency)) return fromCurrency;
    return null;
  }, [fromCurrency, toCurrency]);

  const multiExchangeShopCurrencies = useMemo((): CurrencyCode[] => {
    if (mode !== 'multi') return [];
    if (baseCurrency === 'TWD') return getSupportedExchangeShopCurrencies();
    return hasExchangeShopProvider(baseCurrency) ? [baseCurrency] : [];
  }, [mode, baseCurrency]);

  const snapshotFallbackQuotes = useMemo(
    () =>
      options.fxQuotes !== undefined || fx.quotes.length > 0
        ? []
        : buildSnapshotFallbackQuotes(new Date().toISOString()),
    [fx.quotes.length, options.fxQuotes],
  );
  const fxQuotes = options.fxQuotes ?? (fx.quotes.length > 0 ? fx.quotes : snapshotFallbackQuotes);
  const providerStatuses = options.fxQuotes === undefined ? fx.providerStatuses : undefined;
  const cardEstimate =
    requestedMode !== 'multi' && cardFeePercent !== undefined
      ? getCardEstimate(fromCurrency, toCurrency, fxQuotes, cardFeePercent)
      : undefined;
  const cardRate = cardEstimate === null ? null : cardEstimate?.rate;

  // 選擇與排名一律依實際成交價；匯率模式只改變選中報價的計價基準。
  // quoteId 不變，證據與紀錄仍以 id 查回 fxQuotes 的原始牌告。
  const priced = useCallback((quote: QuoteSnapshot) => applyRateMode(quote, rateMode), [rateMode]);

  const pendingMultiRecalcRef = useRef<{ code: CurrencyCode; value: string } | null>(null);
  const multiRecalcFrameRef = useRef<number | null>(null);

  const cancelScheduledMultiRecalc = useCallback(() => {
    if (multiRecalcFrameRef.current !== null) {
      cancelAnimationFrame(multiRecalcFrameRef.current);
      multiRecalcFrameRef.current = null;
    }
  }, []);

  const getQuoteContext = useCallback(
    (): SelectionContext => ({
      now: new Date().toISOString(),
      country: serviceCountry,
      deliveryMethod: rateType === 'cash' ? 'cash' : 'account',
      channel: rateType === 'cash' ? 'branch' : 'online',
      ...(branchId ? { branchId } : {}),
    }),
    [serviceCountry, rateType, branchId],
  );
  // Both conversion and provider ranking use the same clock snapshot.
  const activeContext = useMemo(
    () => getQuoteContext(),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- time advances on this coarse tick.
    [getQuoteContext, fxQuotes, fx.releaseId, quoteContextTick],
  );

  const resolvePairContext = useCallback(
    (request: EstimateRequest) =>
      resolveEffectiveFxContext({
        request,
        context: activeContext,
        providerId:
          providerPreference.mode === 'manual'
            ? providerPreference.manualProvider?.providerId
            : undefined,
        quotes: fxQuotes,
      }),
    [activeContext, providerPreference, fxQuotes],
  );

  const estimateQuotePair = useCallback(
    (
      amount: string,
      from: CurrencyCode,
      to: CurrencyCode,
      inputMode: EstimateRequest['mode'] = 'EXACT_IN',
    ): EstimateResult | DerivedEstimateResult => {
      const request = { amount, fromCurrency: from, toCurrency: to, mode: inputMode };
      const context = resolvePairContext(request).context;
      const quote =
        providerPreference.mode === 'best'
          ? selectBestQuote(fxQuotes, request, context, providerStatuses)
          : (fxQuotes.find(
              (q) =>
                q.providerId === providerPreference.manualProvider?.providerId &&
                isQuoteApplicable(q, request, context),
            ) ?? null);
      if (quote || from === to) return estimate(quote && priced(quote), request);
      const route = estimateCrossPair({
        request,
        context: activeContext,
        quotes: fxQuotes,
        providerId: providerPreference.manualProvider?.providerId,
        best: providerPreference.mode === 'best',
        providerStatuses,
      });
      if (!route || rateMode === 'auto') return route ?? estimate(null, request);
      const [first, second] = route.legs.map((id) => fxQuotes.find((leg) => leg.quoteId === id));
      return first && second
        ? estimateDerived(priced(first), priced(second), request)
        : estimate(null, request);
    },
    [
      fxQuotes,
      providerPreference,
      resolvePairContext,
      providerStatuses,
      activeContext,
      priced,
      rateMode,
    ],
  );

  // 輸入邊界：計算機結果依輸入幣別 minor unit 正規化；負數以絕對值估算後還原符號。
  const estimatePair = useCallback(
    (
      amount: string,
      from: CurrencyCode,
      to: CurrencyCode,
      inputMode: EstimateRequest['mode'] = 'EXACT_IN',
    ): EstimateResult | DerivedEstimateResult => {
      const normalized = normalizeAmountInput(amount, inputMode === 'EXACT_IN' ? from : to);
      const result = estimateQuotePair(normalized?.amount ?? amount, from, to, inputMode);
      if (!normalized?.negative || result.status !== 'available') return result;
      const signed = (value: string | null) =>
        value === null || /^0(\.0*)?$/.test(value) ? value : `-${value}`;
      return {
        ...result,
        fromAmount: signed(result.fromAmount),
        toAmount: signed(result.toAmount),
      };
    },
    [estimateQuotePair],
  );

  useEffect(() => {
    return () => {
      cancelScheduledMultiRecalc();
    };
  }, [cancelScheduledMultiRecalc]);

  useEffect(() => {
    if (history.length === 0) return;
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const expired = history.some((entry) => entry.timestamp <= sevenDaysAgo);
    if (!expired) return;
    const valid = history.filter((entry) => entry.timestamp > sevenDaysAgo);
    useConverterStore.setState({ history: valid });
  }, [history]);
  const [lastEdited, setLastEdited] = useState<AmountField>(
    restored?.estimateMode === 'EXACT_OUT' ? 'to' : 'from',
  );

  const recalcMultiAmounts = useCallback(
    (
      sourceCode: CurrencyCode,
      sourceAmount: string,
      prev: MultiAmountsState,
    ): MultiAmountsState => {
      const amount = parseFloat(sourceAmount);
      const hasValue = !Number.isNaN(amount);

      logger.debug('Multi-currency calculation base', {
        sourceCode,
        amount,
      });

      return CURRENCY_CODES.reduce<MultiAmountsState>(
        (acc, code) => {
          if (code === sourceCode) {
            acc[code] = sourceAmount;
            return acc;
          }

          if (!hasValue) {
            acc[code] = '';
            return acc;
          }

          const result = estimatePair(sourceAmount, sourceCode, code);
          acc[code] = result.toAmount ?? 'N/A';

          return acc;
        },
        { ...prev },
      );
    },
    [estimatePair],
  );

  const calculateFromAmount = useCallback(() => {
    if (cardRate !== undefined) {
      setToAmount(calculateCardAmount(fromAmount, cardRate, toCurrency, 'from'));
      return;
    }

    const result = estimatePair(fromAmount, fromCurrency, toCurrency);
    setToAmount(result.toAmount ?? '');
  }, [fromAmount, fromCurrency, toCurrency, cardRate, estimatePair]);

  const calculateToAmount = useCallback(() => {
    if (cardRate !== undefined) {
      setFromAmount(calculateCardAmount(toAmount, cardRate, fromCurrency, 'to'));
      return;
    }

    const result = estimatePair(toAmount, fromCurrency, toCurrency, 'EXACT_OUT');
    setFromAmount(result.fromAmount ?? '');
  }, [toAmount, fromCurrency, toCurrency, cardRate, estimatePair]);

  // 單幣別換算效果（路由決定顯示，無需依賴 mode 狀態）
  useEffect(() => {
    if (lastEdited === 'from') {
      calculateFromAmount();
    } else {
      calculateToAmount();
    }
  }, [
    lastEdited,
    fromAmount,
    toAmount,
    fromCurrency,
    toCurrency,
    calculateFromAmount,
    calculateToAmount,
  ]);

  useEffect(() => {
    if (mode !== 'multi') return;
    setMultiAmounts((prev) => recalcMultiAmounts(baseCurrency, prev[baseCurrency] ?? '0', prev));
  }, [mode, baseCurrency, recalcMultiAmounts]);

  const getRateAvailability = useCallback(
    (from: CurrencyCode, to: CurrencyCode, amount?: string) => {
      const inputMode =
        amount === undefined && mode === 'single' && lastEdited === 'to' ? 'EXACT_OUT' : 'EXACT_IN';
      const input =
        amount ??
        (mode === 'single'
          ? lastEdited === 'to'
            ? toAmount
            : fromAmount
          : (multiAmounts[baseCurrency] ?? '0'));
      const normalized = normalizeAmountInput(input, inputMode === 'EXACT_IN' ? from : to);
      const value = normalized?.amount ?? input;
      return {
        ...getFxRateAvailability(from, to, fxQuotes, activeContext, value, inputMode),
        current: getFxRateOption(estimatePair(value, from, to, inputMode), fxQuotes) ?? undefined,
      };
    },
    [
      fxQuotes,
      activeContext,
      estimatePair,
      mode,
      lastEdited,
      fromAmount,
      toAmount,
      multiAmounts,
      baseCurrency,
    ],
  );
  const isExchangeShopAvailableInContext =
    mode === 'multi'
      ? CURRENCY_CODES.some((currency) => getRateAvailability(baseCurrency, currency).exchangeShop)
      : getRateAvailability(fromCurrency, toCurrency).exchangeShop;

  const handleFromAmountChange = useCallback((value: string) => {
    setFromAmount(value);
    setLastEdited('from');
  }, []);

  const handleToAmountChange = useCallback((value: string) => {
    setToAmount(value);
    setLastEdited('to');
  }, []);

  const scheduleMultiRecalc = useCallback(
    (code: CurrencyCode, value: string) => {
      pendingMultiRecalcRef.current = { code, value };
      cancelScheduledMultiRecalc();

      const schedule = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null;
      if (!schedule) {
        const pending = pendingMultiRecalcRef.current;
        if (!pending) return;
        setMultiAmounts((prev) => recalcMultiAmounts(pending.code, pending.value, prev));
        return;
      }

      multiRecalcFrameRef.current = schedule(() => {
        const pending = pendingMultiRecalcRef.current;
        if (!pending) return;

        setMultiAmounts((prev) => {
          const start = performance.now();
          const next = recalcMultiAmounts(pending.code, pending.value, prev);
          const duration = performance.now() - start;
          if (duration > INP_LONG_TASK_THRESHOLD_MS) {
            logger.warn('Multi-currency recalculation exceeds budget', {
              duration,
              threshold: INP_LONG_TASK_THRESHOLD_MS,
              baseCurrency: pending.code,
            });
          }
          return next;
        });
      });
    },
    [cancelScheduledMultiRecalc, recalcMultiAmounts],
  );

  const handleMultiAmountChange = useCallback(
    (code: CurrencyCode, value: string) => {
      setBaseCurrency(code);
      scheduleMultiRecalc(code, value);
    },
    [scheduleMultiRecalc, setBaseCurrency],
  );

  const quickAmount = useCallback(
    (value: number) => {
      const strValue = value.toString();
      if (mode === 'single') {
        setFromAmount(strValue);
        setLastEdited('from');
      } else {
        handleMultiAmountChange(baseCurrency, strValue);
      }
    },
    [mode, baseCurrency, handleMultiAmountChange],
  );

  const swapCurrencies = useCallback(() => {
    storeSwapCurrencies(); // 幣別互換（atomic，在 store 中一次性更新）
    setFromAmount(toAmount);
    setToAmount(fromAmount);
    // 無報價時另一側是空字串，交換後仍保留唯一有值的金額。
    setLastEdited(toAmount === '' && fromAmount !== '' ? 'to' : 'from');
  }, [storeSwapCurrencies, toAmount, fromAmount]);

  const toggleFavorite = useCallback(
    (code: CurrencyCode) => {
      if (code === 'TWD') return;
      storeToggleFavorite(code);
      const added = useConverterStore.getState().favorites.includes(code);
      showToast(t(added ? 'favorites.added' : 'favorites.removed', { code }), 'success');
    },
    [storeToggleFavorite, showToast, t],
  );

  /** 重新排序收藏貨幣（拖曳排序用） */
  const reorderFavorites = useCallback(
    (newOrder: CurrencyCode[]) => {
      storeReorderFavorites(newOrder);
    },
    [storeReorderFavorites],
  );

  const addToHistory = useCallback(() => {
    const current = estimatePair(
      lastEdited === 'from' ? fromAmount : toAmount,
      fromCurrency,
      toCurrency,
      lastEdited === 'from' ? 'EXACT_IN' : 'EXACT_OUT',
    );
    if (current.status !== 'available') return;
    const historyContext = getEffectiveHistoryContext({
      result: current,
      quotes: fxQuotes,
      fallback: { rateType, country: serviceCountry, branchId },
    });
    const snapshot = historyContext.quoteSnapshot;
    const timestamp = Date.now();
    const entry: ConversionHistoryEntry = {
      from: fromCurrency,
      to: toCurrency,
      amount: current.fromAmount ?? fromAmount,
      result: current.toAmount ?? toAmount,
      time: getRelativeTimeString(timestamp),
      timestamp,
      rateType: historyContext.rateType,
      sourceKind:
        getRateProvider(snapshot?.providerId ?? '')?.sourceKind ??
        providerPreference.manualProvider?.sourceKind ??
        'bank',
      providerId: snapshot?.providerId ?? providerPreference.manualProvider?.providerId,
      providerSelectionMode: providerPreference.mode,
      rateMode,
      schemaVersion: 3,
      quoteSnapshot: snapshot,
      derivedLegs: historyContext.derivedLegs,
      releaseId: fx.releaseId,
      estimateMode: lastEdited === 'from' ? 'EXACT_IN' : 'EXACT_OUT',
      serviceCountry: historyContext.serviceCountry,
      branchId: historyContext.branchId,
    };

    storeAddToHistory(entry);
    showToast(t('singleConverter.addedToHistory'), 'success');
  }, [
    fromCurrency,
    toCurrency,
    fromAmount,
    toAmount,
    rateType,
    providerPreference,
    rateMode,
    storeAddToHistory,
    estimatePair,
    fxQuotes,
    fx.releaseId,
    lastEdited,
    serviceCountry,
    branchId,
    showToast,
    t,
  ]);

  const clearAllHistory = useCallback(() => {
    storeClearHistory();
  }, [storeClearHistory]);

  const reconvertFromHistory = useCallback(
    (entry: ConversionHistoryEntry) => {
      setFromCurrency(entry.from);
      setToCurrency(entry.to);
      setFromAmount(entry.amount);
      setToAmount(entry.result);
      setLastEdited(entry.estimateMode === 'EXACT_OUT' ? 'to' : 'from');
      if (entry.serviceCountry)
        useConverterStore.getState().setServiceCountry(entry.serviceCountry);
      if (entry.branchId) useConverterStore.getState().setBranchId(entry.branchId);
      if ((entry.schemaVersion === 2 || entry.schemaVersion === 3) && entry.rateType) {
        if (entry.rateMode) {
          setRateMode(entry.rateMode);
        }
        if (entry.sourceKind && entry.providerId) {
          setProviderPreference({
            mode: entry.providerSelectionMode ?? 'manual',
            manualProvider: {
              sourceKind: entry.sourceKind,
              providerId: entry.providerId,
            },
          });
        } else if (entry.sourceKind) {
          setRateSource(entry.sourceKind);
        }
        setRateType(entry.rateType);
      }
    },
    [
      setFromCurrency,
      setProviderPreference,
      setRateMode,
      setRateSource,
      setRateType,
      setToCurrency,
    ],
  );

  const sortedCurrencies = useMemo(() => getAllCurrenciesSorted(favorites), [favorites]);

  const activeAmountForPair = lastEdited === 'from' ? fromAmount : toAmount;
  useEffect(() => {
    const timer = window.setInterval(
      () => setQuoteContextTick((tick) => tick + 1),
      QUOTE_CONTEXT_REFRESH_MS,
    );
    return () => window.clearInterval(timer);
  }, []);
  const activeModeForPair = lastEdited === 'from' ? 'EXACT_IN' : 'EXACT_OUT';
  const fxEstimate = useMemo(
    () => estimatePair(activeAmountForPair, fromCurrency, toCurrency, activeModeForPair),
    [estimatePair, activeAmountForPair, fromCurrency, toCurrency, activeModeForPair],
  );
  const selectedQuote = useMemo(
    () => fxQuotes.find((quote) => quote.quoteId === fxEstimate.quoteId) ?? null,
    [fxQuotes, fxEstimate.quoteId],
  );
  const selectedQuoteEvidence = useMemo(
    () =>
      'legs' in fxEstimate
        ? fxEstimate.legs.flatMap((id) => fxQuotes.filter((quote) => quote.quoteId === id))
        : selectedQuote
          ? [selectedQuote]
          : [],
    [fxEstimate, fxQuotes, selectedQuote],
  );
  const estimateFreshness = useMemo<ReturnType<typeof freshness>>(() => {
    const states = selectedQuoteEvidence.map((quote) => freshness(quote, activeContext.now));
    return states.includes('stale')
      ? 'stale'
      : states.length === 0 || states.includes('unknown')
        ? 'unknown'
        : 'fresh';
  }, [selectedQuoteEvidence, activeContext.now]);
  const effectiveSource =
    getRateProvider(selectedQuoteEvidence[0]?.providerId ?? '')?.sourceKind ?? rateSource ?? 'bank';
  const activeAmount = activeAmountForPair;
  const activeRequest = useMemo<EstimateRequest>(
    () => ({
      amount:
        normalizeAmountInput(activeAmount, lastEdited === 'from' ? fromCurrency : toCurrency)
          ?.amount ?? activeAmount,
      fromCurrency,
      toCurrency,
      mode: activeModeForPair,
    }),
    [activeAmount, lastEdited, fromCurrency, toCurrency, activeModeForPair],
  );
  const contextSubstitutions = useMemo(() => {
    const pairs: EstimateRequest[] =
      mode === 'multi'
        ? CURRENCY_CODES.filter((currency) => currency !== baseCurrency).map((currency) => ({
            fromCurrency: baseCurrency,
            toCurrency: currency,
            amount: multiAmounts[baseCurrency] || DEFAULT_CONVERTER_AMOUNT,
            mode: 'EXACT_IN',
          }))
        : [activeRequest];
    return pairs.flatMap((request) => {
      const result = estimatePair(
        request.amount,
        request.fromCurrency as CurrencyCode,
        request.toCurrency as CurrencyCode,
        request.mode,
      );
      return getEstimateContextSubstitutions({
        request,
        result,
        context: activeContext,
        providerId:
          providerPreference.mode === 'manual'
            ? providerPreference.manualProvider?.providerId
            : undefined,
        quotes: fxQuotes,
      });
    });
  }, [
    mode,
    baseCurrency,
    multiAmounts,
    activeRequest,
    estimatePair,
    fxQuotes,
    activeContext,
    providerPreference,
  ]);
  const presentQuote = useCallback(
    (quote: QuoteSnapshot, result: EstimateResult): ProviderQuote => {
      const sourceKind = getRateProvider(quote.providerId)?.sourceKind ?? 'bank';
      return {
        provider: { providerId: quote.providerId, sourceKind },
        quoteId: quote.quoteId,
        sourceKind,
        rateType: quote.sourceQuote.deliveryMethod === 'cash' ? 'cash' : 'spot',
        unitRate: Number(result.rate ?? 0),
        resultAmount: Number(
          (activeRequest.mode === 'EXACT_IN' ? result.toAmount : result.fromAmount) ?? 0,
        ),
        isAvailable: result.status === 'available',
        inputMode: activeRequest.mode,
        freshness: freshness(quote, activeContext.now),
        sourcePublishedAt: quote.sourceQuote.sourcePublishedAt,
      };
    },
    [activeRequest.mode, activeContext.now],
  );
  const providerQuotes = useMemo(
    () =>
      fxQuotes
        .filter((quote) => isQuoteApplicable(quote, activeRequest, activeContext))
        .map((quote) => presentQuote(quote, estimate(priced(quote), activeRequest))),
    [fxQuotes, activeRequest, activeContext, presentQuote, priced],
  );
  const rankedProviderQuotes = useMemo(
    () =>
      rankQuotes(fxQuotes, activeRequest, activeContext, providerStatuses).map(
        ({ quote, estimate: result }) =>
          presentQuote(
            quote,
            rateMode === 'auto' ? result : estimate(priced(quote), activeRequest),
          ),
      ),
    [fxQuotes, activeRequest, activeContext, providerStatuses, presentQuote, priced, rateMode],
  );
  return {
    quoteTime: activeContext.now,
    lastEdited,
    cardEstimate,
    getRateAvailability,
    fxQuotes,
    fxError: options.fxQuotes === undefined ? fx.error : null,
    fxFallbackActive:
      options.fxQuotes === undefined && fx.quotes.length === 0 && snapshotFallbackQuotes.length > 0,
    estimatePair,
    fxEstimate,
    selectedQuote,
    selectedProviderStatus:
      providerStatuses?.get(selectedQuoteEvidence[0]?.providerId ?? '') ?? null,
    providerStatuses,
    selectedQuoteEvidence,
    contextSubstitutions,
    estimateFreshness,
    mode,
    rateMode,
    exchangeShopCurrency,
    effectiveRateSource: effectiveSource,
    resolvedProvider: {
      sourceKind: effectiveSource,
      providerId: selectedQuote?.providerId ?? providerPreference.manualProvider?.providerId ?? '',
      selectionMode: providerPreference.mode,
      reason: providerPreference.mode === 'best' ? 'best-rate' : 'manual',
    },
    providerQuotes,
    rankedProviderQuotes,
    fromCurrency,
    toCurrency,
    fromAmount,
    toAmount,
    favorites,
    multiAmounts,
    baseCurrency,
    history,
    sortedCurrencies,
    isExchangeShopAvailableInContext,
    multiExchangeShopCurrencies,

    setFromCurrency,
    setToCurrency,
    setBaseCurrency,

    handleFromAmountChange,
    handleToAmountChange,
    handleMultiAmountChange,
    quickAmount,
    swapCurrencies,
    toggleFavorite,
    reorderFavorites,
    addToHistory,
    clearAllHistory,
    reconvertFromHistory,
  };
};
