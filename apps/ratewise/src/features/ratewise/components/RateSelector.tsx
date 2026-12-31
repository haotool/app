import { AnimatePresence, motion } from 'motion/react';
import { Banknote, CreditCard, Store, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { segmentedSwitch } from '../../../config/animations';
import { singleConverterLayoutTokens } from '../../../config/design-tokens';
import { RateTypeTooltip } from '../../../components/RateTypeTooltip';
import type { RateSource, RateType } from '../types';
import type { RateTypeAvailability } from '../fxRateAvailability';

interface RateSelectorProps {
  rateType: RateType;
  rateSource: RateSource;
  rateTypeAvailability: RateTypeAvailability;
  hasExchangeShop: boolean;
  cardSelected?: boolean;
  onCardSelect?: () => void;
  onRateTypeChange: (type: RateType) => void;
  onRateSourceChange: (source: RateSource) => void;
}

interface BankRateOption {
  value: RateType;
  label: string;
  ariaLabel: string;
  unavailableMessage: string;
  icon: typeof TrendingUp;
}

export const RateSelector = ({
  rateType,
  rateSource,
  rateTypeAvailability,
  hasExchangeShop,
  cardSelected = false,
  onCardSelect,
  onRateTypeChange,
  onRateSourceChange,
}: RateSelectorProps) => {
  const { t, i18n } = useTranslation();
  const optionCountClass = onCardSelect
    ? hasExchangeShop
      ? 'grid-cols-4 w-[18rem]'
      : 'grid-cols-3 w-[14.5rem]'
    : hasExchangeShop
      ? 'grid-cols-3 w-[12.5rem] compact:w-[12rem] tiny:w-[11.25rem] micro:w-[10.75rem]'
      : 'grid-cols-2 w-[8.75rem] compact:w-[8.5rem] tiny:w-[8rem] micro:w-[7.5rem]';
  const bankRateOptions: BankRateOption[] = [
    {
      value: 'spot',
      label: t('singleConverter.spotRate'),
      ariaLabel: t('singleConverter.switchToSpot'),
      unavailableMessage: t('singleConverter.rateTypeUnavailable', {
        rateType: t('singleConverter.spotRate'),
      }),
      icon: TrendingUp,
    },
    {
      value: 'cash',
      label: t('singleConverter.cashRate'),
      ariaLabel: t('singleConverter.switchToCash'),
      unavailableMessage: t('singleConverter.rateTypeUnavailable', {
        rateType: t('singleConverter.cashRate'),
      }),
      icon: Banknote,
    },
  ];

  // 實底 pill 使用主色深階（zen 定義 --color-primary-strong），確保白字 WCAG AA 對比。
  const renderIndicator = (isActive: boolean) => (
    <AnimatePresence>
      {isActive && (
        <motion.div
          layoutId="rate-selector-indicator"
          className="absolute inset-0 rounded-full bg-[rgb(var(--color-primary-strong,var(--color-primary)))] shadow-md"
          transition={segmentedSwitch.indicator}
        />
      )}
    </AnimatePresence>
  );

  const renderSourceOption = (
    Icon: typeof Store,
    label: string,
    ariaLabel: string,
    isActive: boolean,
    onClick: () => void,
  ) => (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={segmentedSwitch.item.whileHover}
      whileTap={segmentedSwitch.item.whileTap}
      className={`flex h-6 min-h-0 min-w-0 items-center justify-center gap-0.5 whitespace-nowrap leading-none ${singleConverterLayoutTokens.rateCard.rateTypeButton} rounded-full font-semibold relative ${isActive ? 'text-white' : 'text-text'}`}
      aria-pressed={isActive}
      aria-label={ariaLabel}
    >
      {renderIndicator(isActive)}
      <motion.span
        className="relative z-10 inline-flex"
        animate={{ scale: isActive ? segmentedSwitch.activeIconScale : 1 }}
      >
        <Icon className={singleConverterLayoutTokens.rateCard.rateTypeIcon} aria-hidden="true" />
      </motion.span>
      <span className="relative z-10 leading-none">{label}</span>
    </motion.button>
  );

  return (
    <div
      className={`fx-rate-tabs grid h-7 ${optionCountClass} max-w-[calc(100%_-_1.5rem)] bg-background/80 backdrop-blur-md rounded-full p-0.5 shadow-sm border border-border/60 ${singleConverterLayoutTokens.rateCard.rateTypeContainer}`}
      data-options={onCardSelect && hasExchangeShop ? 4 : undefined}
      lang={i18n?.resolvedLanguage ?? i18n?.language}
      role="group"
      aria-label={t('singleConverter.rateTypeGroup')}
    >
      {bankRateOptions.map((option) => {
        const Icon = option.icon;
        const isActive = !cardSelected && rateSource === 'bank' && rateType === option.value;
        const isUnavailable = !rateTypeAvailability[option.value];
        const optionButton = (
          <motion.button
            key={option.value}
            type="button"
            onClick={() => {
              if (isUnavailable) return;
              onRateSourceChange('bank');
              onRateTypeChange(option.value);
            }}
            whileHover={isUnavailable ? undefined : segmentedSwitch.item.whileHover}
            whileTap={isUnavailable ? undefined : segmentedSwitch.item.whileTap}
            className={`flex h-6 min-h-0 min-w-0 items-center justify-center gap-0.5 whitespace-nowrap leading-none ${singleConverterLayoutTokens.rateCard.rateTypeButton} rounded-full font-semibold relative ${
              isActive ? 'text-white' : 'text-text'
            } ${isUnavailable ? 'cursor-not-allowed' : ''}`}
            aria-label={option.ariaLabel}
            aria-pressed={isActive}
            // 用 aria-disabled 而非原生 disabled：原生 disabled 會吞掉點擊，
            // RateTypeTooltip 的禁用原因提示將永遠無法觸發（onClick guard 已阻擋切換）。
            aria-disabled={isUnavailable || undefined}
          >
            {renderIndicator(isActive)}
            <motion.span
              className="relative z-10 inline-flex"
              animate={{ scale: isActive ? segmentedSwitch.activeIconScale : 1 }}
            >
              <Icon
                className={singleConverterLayoutTokens.rateCard.rateTypeIcon}
                aria-hidden="true"
              />
            </motion.span>
            <span className="relative z-10 leading-none">{option.label}</span>
          </motion.button>
        );

        if (!isUnavailable) {
          return optionButton;
        }

        return (
          <RateTypeTooltip key={option.value} message={option.unavailableMessage} isDisabled={true}>
            {optionButton}
          </RateTypeTooltip>
        );
      })}

      {hasExchangeShop &&
        renderSourceOption(
          Store,
          t('singleConverter.exchangeShopRate'),
          t('singleConverter.switchToExchangeShop'),
          !cardSelected && rateSource === 'exchange-shop',
          () => onRateSourceChange('exchange-shop'),
        )}
      {onCardSelect &&
        renderSourceOption(
          CreditCard,
          t('singleConverter.cardRate'),
          t('singleConverter.cardRate'),
          cardSelected,
          onCardSelect,
        )}
    </div>
  );
};
