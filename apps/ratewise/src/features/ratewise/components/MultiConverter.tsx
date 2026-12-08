import type { EstimateResult } from '@app/shared/fx';
import { Suspense, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { Star } from 'lucide-react';
import { activeHighlight } from '../../../config/animations';
import { CURRENCY_DEFINITIONS, CURRENCY_QUICK_AMOUNTS, DEFAULT_RATE_SOURCE } from '../constants';
import type { CurrencyCode, MultiAmountsState, RateMode, RateSource, RateType } from '../types';
import type { RateDetails } from '../hooks/useExchangeRates';
import {
  formatExchangeRate,
  formatAmountDisplay,
  formatUnitRateDisplay,
} from '../../../utils/currencyFormatter';
import { RateTypeTooltip } from '../../../components/RateTypeTooltip';
import { useCalculatorModal } from '../hooks/useCalculatorModal';
import {
  getPairRateTypeAvailability,
  resolveRateTypeByAvailability,
  getUnitExchangeRate,
} from '../../../utils/exchangeRateCalculation';
import {
  getExchangeShopRateForPair,
  type ExchangeShopRatesByCurrency,
} from '../../../services/moneyboxRateService';
import { CalculatorKeyboard } from '../../calculator/components/CalculatorKeyboard';
import type { FxContextSubstitution } from '../fxEffectiveContext';
import { summarizeFxSubstitutions } from '../fxSubstitutionText';
import type { FxRateAvailability, FxRateOption } from '../fxRateAvailability';

interface MultiConverterProps {
  estimatePair?: (amount: string, from: CurrencyCode, to: CurrencyCode) => EstimateResult;
  contextSubstitutions?: FxContextSubstitution[];
  getRateAvailability?: (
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
  details?: Record<string, RateDetails>;
  exchangeShopRatesByCurrency?: ExchangeShopRatesByCurrency;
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
  details,
  exchangeShopRatesByCurrency = {},
  favorites,
  onAmountChange,
  onQuickAmount,
  onRateTypeChange,
  onRateSourceChange,
  onBaseCurrencyChange,
  onToggleFavorite,
}: MultiConverterProps) => {
  const { t } = useTranslation();
  const inputRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const calculator = useCalculatorModal<CurrencyCode>({
    onConfirm: (currency, result) => {
      onAmountChange(currency, result.toString());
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
    const availability = getRateAvailability?.(
      baseCurrency,
      currency,
      multiAmounts[baseCurrency] || '0',
    );
    const bankAvailability =
      availability ?? getPairRateTypeAvailability(baseCurrency, currency, details);
    const hasExchangeShop =
      availability?.exchangeShop ??
      getExchangeShopRateForPair(baseCurrency, currency, exchangeShopRatesByCurrency) !== null;
    const resolvedRateType = resolveRateTypeByAvailability(rateType, bankAvailability);

    let current: FxRateOption = resolvedRateType;
    if (rateSource === 'exchange-shop' && hasExchangeShop) current = 'exchange-shop';
    if (availability?.current) current = availability.current;

    const availableCount =
      (bankAvailability.spot ? 1 : 0) + (bankAvailability.cash ? 1 : 0) + (hasExchangeShop ? 1 : 0);

    return {
      spot: bankAvailability.spot,
      cash: bankAvailability.cash,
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

    if (estimatePair) {
      const result = estimatePair('1', baseCurrency, currency);
      return result.rate
        ? `1 ${baseCurrency} = ${formatUnitRateDisplay(result.rate)} ${currency}`
        : t('multiConverter.noData');
    }
    const hasCurrencyDetails = (code: CurrencyCode) => code === 'TWD' || Boolean(details?.[code]);
    if (!hasCurrencyDetails(baseCurrency) || !hasCurrencyDetails(currency)) {
      return t('multiConverter.calculating');
    }

    const exchangeShopRate = getExchangeShopRateForPair(
      baseCurrency,
      currency,
      exchangeShopRatesByCurrency,
    );
    const unitRate = getUnitExchangeRate(
      baseCurrency,
      currency,
      details,
      rateType,
      rateMode,
      null,
      {
        rateSource,
        exchangeShopRate,
      },
    );
    if (!unitRate) return t('multiConverter.noData');

    return `1 ${baseCurrency} = ${formatExchangeRate(unitRate)} ${currency}`;
  };

  const substitutionNotices = useMemo(
    () => summarizeFxSubstitutions(contextSubstitutions),
    [contextSubstitutions],
  );

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {substitutionNotices.length > 0 && (
        <div
          role="status"
          aria-label="換算條件調整"
          className="mb-2 space-y-0.5 px-3 text-xs leading-relaxed text-neutral-text-secondary"
        >
          {substitutionNotices.map((notice) => (
            <p key={notice}>{notice}</p>
          ))}
        </div>
      )}
      {rateMode !== 'auto' && (
        <p data-testid="rate-basis" className="mb-2 px-3 text-xs text-text-muted">
          {t(`rateBasis.${rateMode}`)}
        </p>
      )}
      <div className="flex gap-2 mb-4 min-w-0 overflow-x-auto scrollbar-hide [overflow-y:hidden] [-webkit-overflow-scrolling:touch]">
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
              className="
                flex-shrink-0 px-3 py-1.5 rounded-xl text-sm font-semibold
                bg-surface-elevated text-text/70
                hover:bg-primary/10 hover:text-primary
                active:bg-primary/20 active:text-primary
                transition-all duration-200 ease-out
                hover:scale-[1.03] active:scale-[0.97]
                hover:shadow-md active:shadow-sm
              "
            >
              {amount.toLocaleString()}
            </button>
          ),
        )}
      </div>

      <div
        className="flex-1 space-y-2 -m-0.5 p-0.5"
        tabIndex={0}
        role="region"
        aria-label={t('multiConverter.currencyListLabel')}
        data-testid="multi-currency-list"
      >
        <AnimatePresence>
          {sortedCurrencies.map((code) => {
            const isBase = code === baseCurrency;
            return (
              <div
                key={code}
                onClick={() => {
                  if (!isBase) {
                    onBaseCurrencyChange(code);
                  }
                }}
                className={`${activeHighlight.itemBaseClass} transition-colors duration-200 ${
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
                <div className="relative z-10 flex items-center gap-2 flex-shrink-0 min-w-0">
                  <div className="w-6 flex-shrink-0 flex items-center justify-center">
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
                        className="p-0.5 transition-transform hover:scale-110"
                        aria-label={t('favorites.removeFavorite')}
                      >
                        <Star className="w-4 h-4 text-favorite fill-favorite" />
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(code);
                        }}
                        className="p-0.5 opacity-30 hover:opacity-60 transition-opacity"
                        aria-label={t('favorites.addFavorite')}
                      >
                        <Star className="w-4 h-4 text-text-muted" />
                      </button>
                    )}
                  </div>
                  <span className="text-xl flex-shrink-0 w-7 text-center leading-none">
                    {CURRENCY_DEFINITIONS[code].flag}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm leading-tight">{code}</div>
                    <div className="text-[11px] font-medium text-text leading-tight truncate">
                      {t(`currencies.${code}`)}
                    </div>
                  </div>
                </div>

                <div className="relative z-10 flex-1 min-w-0 ml-2">
                  <div
                    ref={(el) => {
                      inputRefs.current[code] = el;
                    }}
                    role="button"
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
                    className="text-right text-base font-bold leading-tight cursor-pointer transition hover:opacity-80"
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
                  <div className="text-[11px] text-right leading-tight text-text mt-0.5">
                    {(() => {
                      const availability = getUnifiedRateAvailability(code);
                      const nextOption = getNextAvailableOption(availability);
                      const canToggle = availability.availableCount > 1 && nextOption !== null;

                      return canToggle ? (
                        // 負 margin 讓 44px 觸控目標不撐高列高（WCAG 2.5.8）。
                        // -my-[15px] = (min-h-11 44px − 行高 14px) / 2；行高 = text-[11px] × leading-tight 1.25。
                        // 改 min-h、字級或 leading 時需同步重算，否則列高會被撐開。
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnifiedToggle(code);
                          }}
                          className="group/ratetype relative -my-[15px] inline-flex min-h-11 min-w-11 items-center justify-center align-middle focus-visible:outline-none"
                          aria-label={`${getOptionLabel(availability.current)}: ${t(
                            'multiConverter.switchToNextRate',
                            {
                              next: getOptionLabel(nextOption),
                            },
                          )}`}
                        >
                          <span className="inline-flex items-center whitespace-nowrap rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary-dark transition-all group-hover/ratetype:bg-primary/15 group-hover/ratetype:text-primary-darker group-active/ratetype:scale-95 group-focus-visible/ratetype:ring-2 group-focus-visible/ratetype:ring-primary/50">
                            {getOptionLabel(availability.current)}
                          </span>
                        </button>
                      ) : (
                        <RateTypeTooltip
                          message={t('multiConverter.onlyOneRateAvailable')}
                          isDisabled={true}
                        >
                          <button
                            className="font-medium text-text cursor-help"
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

      <Suspense fallback={null}>
        <CalculatorKeyboard
          isOpen={calculator.isOpen}
          onClose={calculator.closeCalculator}
          onConfirm={calculator.handleConfirm}
          initialValue={calculator.initialValue}
        />
      </Suspense>
    </div>
  );
};
