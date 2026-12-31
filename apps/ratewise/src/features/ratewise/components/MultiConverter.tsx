import type { EstimateResult } from '@app/shared/fx';
import { CurrencySearch } from './CurrencySearch';
import { useCurrencySearch } from '../useCurrencySearch';
import { Suspense, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { Star } from 'lucide-react';
import { activeHighlight } from '../../../config/animations';
import { CURRENCY_DEFINITIONS, CURRENCY_QUICK_AMOUNTS, DEFAULT_RATE_SOURCE } from '../constants';
import type { CurrencyCode, MultiAmountsState, RateMode, RateSource, RateType } from '../types';
import { formatAmountDisplay, formatUnitRateDisplay } from '../../../utils/currencyFormatter';
import { RateTypeTooltip } from '../../../components/RateTypeTooltip';
import { useCalculatorModal } from '../hooks/useCalculatorModal';
import { CalculatorKeyboard } from '../../calculator/components/CalculatorKeyboard';
import type { FxContextSubstitution } from '../fxEffectiveContext';
import { summarizeFxSubstitutions } from '../fxSubstitutionText';
import {
  resolveRateTypeByAvailability,
  type FxRateAvailability,
  type FxRateOption,
} from '../fxRateAvailability';

interface MultiConverterProps {
  estimatePair: (amount: string, from: CurrencyCode, to: CurrencyCode) => EstimateResult;
  contextSubstitutions?: FxContextSubstitution[];
  getRateAvailability: (
    from: CurrencyCode,
    to: CurrencyCode,
    amount?: string,
  ) => FxRateAvailability;
  sortedCurrencies: CurrencyCode[];
  multiAmounts: MultiAmountsState;
  baseCurrency: CurrencyCode;
  rateType: RateType;
  rateMode: RateMode;
  rateSource?: RateSource;
  favorites: CurrencyCode[];
  onAmountChange: (code: CurrencyCode, value: string) => void;
  onQuickAmount: (amount: number) => void;
  onRateTypeChange: (type: RateType) => void;
  onRateSourceChange?: (source: RateSource) => void;
  onBaseCurrencyChange: (code: CurrencyCode) => void;
  onToggleFavorite: (code: CurrencyCode) => void;
}

export const MultiConverter = ({
  estimatePair,
  getRateAvailability,
  contextSubstitutions = [],
  sortedCurrencies,
  multiAmounts,
  baseCurrency,
  rateType,
  rateMode,
  rateSource = DEFAULT_RATE_SOURCE,
  favorites,
  onAmountChange,
  onQuickAmount,
  onRateTypeChange,
  onRateSourceChange,
  onBaseCurrencyChange,
  onToggleFavorite,
}: MultiConverterProps) => {
  const { t } = useTranslation();
  const { query, setQuery, matches, filtering } = useCurrencySearch();
  const [starred, setStarred] = useState(false);
  const targets = sortedCurrencies.filter(
    (code) =>
      code !== baseCurrency &&
      (!starred || code === 'TWD' || favorites.includes(code)) &&
      matches(code),
  );
  const inputRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const calculator = useCalculatorModal<CurrencyCode>({
    onConfirm: (currency, result) => {
      if (filtering && currency !== baseCurrency) setQuery('');
      onAmountChange(currency, result.toString());
      // 這一列會移到比較清單頂端。重排完成後讓焦點跟著幣別移動。
      requestAnimationFrame(() => {
        const field = inputRefs.current[currency];
        field?.focus({ preventScroll: true });
        field?.scrollIntoView?.({ block: 'nearest' });
      });
    },
    getInitialValue: (currency) => {
      const value = multiAmounts[currency];
      const parsed = parseFloat(value);
      return Number.isNaN(parsed) ? 0 : parsed;
    },
  });

  const getUnifiedRateAvailability = (
    currency: CurrencyCode,
  ): {
    spot: boolean;
    cash: boolean;
    exchangeShop: boolean;
    current: FxRateOption;
    availableCount: number;
  } => {
    const availability = getRateAvailability(
      baseCurrency,
      currency,
      multiAmounts[baseCurrency] || '0',
    );
    const hasExchangeShop = availability.exchangeShop;
    let current: FxRateOption = resolveRateTypeByAvailability(rateType, availability);
    if (rateSource === 'exchange-shop' && hasExchangeShop) current = 'exchange-shop';
    if (availability.current) current = availability.current;

    const availableCount =
      (availability.spot ? 1 : 0) + (availability.cash ? 1 : 0) + (hasExchangeShop ? 1 : 0);

    return {
      spot: availability.spot,
      cash: availability.cash,
      exchangeShop: hasExchangeShop,
      current,
      availableCount,
    };
  };

  const getNextAvailableOption = (
    availability: ReturnType<typeof getUnifiedRateAvailability>,
  ): FxRateOption | null => {
    const order: FxRateOption[] = ['spot', 'cash', 'exchange-shop'];
    const currentIndex = order.indexOf(availability.current);
    for (let i = 1; i <= order.length; i++) {
      const nextIndex = (currentIndex + i) % order.length;
      const next = order[nextIndex];
      if (
        (next === 'spot' && availability.spot) ||
        (next === 'cash' && availability.cash) ||
        (next === 'exchange-shop' && availability.exchangeShop)
      ) {
        return next;
      }
    }
    return null;
  };

  const handleUnifiedToggle = (currency: CurrencyCode) => {
    const availability = getUnifiedRateAvailability(currency);
    const next = getNextAvailableOption(availability);
    if (!next || next === availability.current) return;

    if (next === 'exchange-shop') {
      onRateSourceChange?.('exchange-shop');
    } else {
      if (rateSource === 'exchange-shop') {
        onRateSourceChange?.('bank');
      }
      onRateTypeChange(next);
    }
  };

  const getOptionLabel = (option: FxRateOption): string => {
    switch (option) {
      case 'spot':
        return t('multiConverter.spotRate');
      case 'cash':
        return t('multiConverter.cashRate');
      case 'exchange-shop':
        return t('singleConverter.exchangeShopRate');
    }
  };

  const getRateDisplay = (currency: CurrencyCode): string => {
    if (currency === baseCurrency) {
      return t('multiConverter.baseCurrency');
    }

    const result = estimatePair('1', baseCurrency, currency);
    return result.rate
      ? `1 ${baseCurrency} = ${formatUnitRateDisplay(result.rate)} ${currency}`
      : t('multiConverter.noData');
  };

  // 換回 TWD 時，替換說明以外幣（來源）代碼表示。只列出畫面內可見的換算對。
  const substitutionNotices = summarizeFxSubstitutions(
    filtering || starred
      ? contextSubstitutions.filter((item) =>
          targets.some((code) => (code === 'TWD' ? baseCurrency : code) === item.toCurrency),
        )
      : contextSubstitutions,
  );

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {substitutionNotices.length > 0 && (
        <div
          role="status"
          aria-label={t('fxUi.substitutionNotices')}
          className="mb-2 space-y-0.5 px-3 text-xs leading-relaxed text-neutral-text-secondary"
        >
          {substitutionNotices.map((notice) => (
            <p key={notice}>{notice}</p>
          ))}
        </div>
      )}
      {rateMode === 'mid' && (
        <p data-testid="rate-basis" className="mb-2 px-3 text-xs text-text-muted">
          {t('rateBasis.mid')}
        </p>
      )}
      <div className="fx-list-tools">
        <CurrencySearch query={query} onChange={setQuery} />
        <button
          type="button"
          aria-pressed={starred}
          onClick={() => setStarred((was) => !was)}
          className="fx-star-filter"
        >
          <Star size={16} fill={starred ? 'currentColor' : 'none'} aria-hidden="true" />
          {t('fxUi.starred')}
        </button>
      </div>
      <div className="fx-presets flex gap-2 mb-4 min-w-0 overflow-x-auto scrollbar-hide [overflow-y:hidden] [-webkit-overflow-scrolling:touch]">
        {(CURRENCY_QUICK_AMOUNTS[baseCurrency] || CURRENCY_QUICK_AMOUNTS.TWD).map(
          (amount: number) => (
            <button
              key={amount}
              onClick={() => {
                onQuickAmount(amount);
                if ('vibrate' in navigator) {
                  navigator.vibrate(30);
                }
              }}
              aria-pressed={Number(multiAmounts[baseCurrency]) === amount}
              className="fx-preset"
            >
              {amount.toLocaleString()}
            </button>
          ),
        )}
      </div>

      <div
        className="fx-comparison -m-0.5 p-0.5"
        tabIndex={0}
        role="region"
        aria-label={t('multiConverter.currencyListLabel')}
        data-testid="multi-currency-list"
      >
        <AnimatePresence>
          {[baseCurrency, ...targets].map((code) => {
            const isBase = code === baseCurrency;
            return (
              <div
                key={code}
                data-base={isBase}
                onClick={() => {
                  if (!isBase) {
                    if (filtering) setQuery('');
                    onBaseCurrencyChange(code);
                  }
                }}
                className={`fx-multi-row ${activeHighlight.itemBaseClass} transition-colors duration-200 ${
                  isBase ? activeHighlight.itemActiveClass : activeHighlight.itemInactiveClass
                }`}
              >
                {isBase && (
                  <motion.div
                    layoutId="base-currency-highlight"
                    className={activeHighlight.highlightClass}
                    transition={activeHighlight.transition}
                  />
                )}
                <div className="relative z-10 flex items-center gap-2 min-w-0">
                  <div className="fx-multi-star shrink-0 flex items-center justify-center">
                    {code === 'TWD' ? (
                      <div aria-hidden="true" data-testid="twd-star-fixed">
                        <Star className="w-4 h-4 text-favorite fill-favorite" />
                      </div>
                    ) : favorites.includes(code) ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(code);
                        }}
                        className="size-11 grid place-items-center transition-transform motion-safe:active:scale-90"
                        aria-label={t('favorites.removeFavorite') + ' ' + code}
                        aria-pressed={true}
                      >
                        <Star className="w-4 h-4 text-favorite fill-favorite" />
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(code);
                        }}
                        className="size-11 grid place-items-center text-text-muted hover:text-primary"
                        aria-label={t('favorites.addFavorite') + ' ' + code}
                        aria-pressed={false}
                      >
                        <Star className="w-4 h-4 text-text-muted" />
                      </button>
                    )}
                  </div>
                  <button type="button" aria-pressed={isBase} className="fx-base-currency">
                    <span className="sr-only">{t('multiConverter.baseCurrency')}</span>
                    <span
                      aria-hidden="true"
                      className="text-xl flex-shrink-0 w-7 text-center leading-none"
                    >
                      {CURRENCY_DEFINITIONS[code].flag}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-sm leading-tight">{code}</span>
                      <span className="block text-xs text-text-muted leading-tight truncate">
                        {t(`currencies.${code}`)}
                      </span>
                    </span>
                  </button>
                </div>

                <div className="relative z-10 flex-1 min-w-0 ml-2">
                  <div
                    ref={(el) => {
                      inputRefs.current[code] = el;
                    }}
                    role="button"
                    aria-haspopup="dialog"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      calculator.openCalculator(code);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        calculator.openCalculator(code);
                      }
                    }}
                    className="fx-multi-amount text-right text-[18px] font-bold leading-tight tabular-nums cursor-pointer transition hover:opacity-80"
                    aria-label={`${formatAmountDisplay(multiAmounts[code] ?? '', code) || '0.00'}: ${t(
                      'multiConverter.amountClickCalculator',
                      {
                        name: t(`currencies.${code}`),
                        code,
                      },
                    )}`}
                  >
                    {formatAmountDisplay(multiAmounts[code] ?? '', code) || '0.00'}
                  </div>
                  {/* 基準列底色為 primary/10，muted 灰對比不足 4.5:1，改用主文字色。 */}
                  <div
                    className={`fx-unit-line text-xs text-right leading-tight tabular-nums mt-0.5 ${isBase ? 'text-text' : 'text-text-muted'}`}
                  >
                    {(() => {
                      const availability = getUnifiedRateAvailability(code);
                      const nextOption = getNextAvailableOption(availability);
                      const canToggle = availability.availableCount > 1 && nextOption !== null;

                      return canToggle ? (
                        // 匯率切換與上方金額分開，不讓兩個觸控區域重疊。
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnifiedToggle(code);
                          }}
                          className="group/ratetype relative inline-flex min-h-11 min-w-11 items-center justify-center align-baseline focus-visible:outline-none"
                          aria-label={`${getOptionLabel(availability.current)}: ${t(
                            'multiConverter.switchToNextRate',
                            {
                              next: getOptionLabel(nextOption),
                            },
                          )}`}
                        >
                          <span className="inline-flex items-center whitespace-nowrap rounded font-semibold text-primary-on-surface underline decoration-primary/30 decoration-dotted underline-offset-2 transition-opacity group-active/ratetype:opacity-60 group-focus-visible/ratetype:ring-2 group-focus-visible/ratetype:ring-primary/50">
                            {getOptionLabel(availability.current)}
                          </span>
                        </button>
                      ) : (
                        <RateTypeTooltip
                          message={t('multiConverter.onlyOneRateAvailable')}
                          isDisabled={true}
                        >
                          <button
                            className="font-medium cursor-help"
                            aria-label={`${getOptionLabel(availability.current)}: ${t('multiConverter.onlyOneRateAvailable')}`}
                          >
                            {getOptionLabel(availability.current)}
                          </button>
                        </RateTypeTooltip>
                      );
                    })()}
                    <span> · {getRateDisplay(code)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </AnimatePresence>
      </div>
      {!targets.length && !matches(baseCurrency) && (
        <p className="fx-no-match" role="status">
          {t('fxUi.noMatch')}
        </p>
      )}

      <Suspense fallback={null}>
        <CalculatorKeyboard
          isOpen={calculator.isOpen}
          currency={calculator.activeField ?? undefined}
          onClose={calculator.closeCalculator}
          onConfirm={calculator.handleConfirm}
          initialValue={calculator.initialValue}
        />
      </Suspense>
    </div>
  );
};
