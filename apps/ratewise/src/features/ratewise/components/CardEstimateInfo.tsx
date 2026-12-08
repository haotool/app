import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { formatIsoTimestamp } from '../../../utils/timeFormatter';
import { MAX_CARD_FEE_PERCENT } from '../cardEstimate';
import type { RateType } from '../types';

/** 刷卡試算補充：一行依據、一列手續費、一行入帳提醒；細節交給刷卡匯率指南。 */
export function CardEstimateInfo({
  basis,
  feePercent,
  sourcePublishedAt,
  usesFallback,
  onFeeChange,
}: {
  basis?: RateType;
  feePercent: number;
  sourcePublishedAt: string | null;
  usesFallback: boolean;
  onFeeChange: (percent: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const formattedFee = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(feePercent / 100);
  const publishedAt = formatIsoTimestamp(sourcePublishedAt, { includeYear: true }) || null;
  const meta = basis
    ? [
        t(basis === 'spot' ? 'singleConverter.cardSpotBasis' : 'singleConverter.cardCashBasis'),
        publishedAt ?? t('singleConverter.cardUnknownTime'),
        usesFallback ? t('singleConverter.cardFallback') : null,
      ].filter(Boolean)
    : [];
  return (
    <div className="relative mx-auto max-w-sm space-y-2 px-4 pb-3 text-xs text-text-muted">
      {meta.length > 0 && <p className="text-center">{meta.join(' · ')}</p>}
      <label className="flex items-center gap-3 rounded-xl bg-surface-elevated px-3 py-1.5 text-text">
        <span className="shrink-0">{t('singleConverter.cardFee')}</span>
        <input
          type="range"
          min={0}
          max={MAX_CARD_FEE_PERCENT}
          step={0.1}
          value={feePercent}
          aria-label={t('singleConverter.cardFee')}
          aria-valuetext={formattedFee}
          onChange={(event) => onFeeChange(event.currentTarget.valueAsNumber)}
          className="h-6 min-w-0 flex-1 accent-primary"
        />
        <span className="w-10 shrink-0 text-right font-semibold tabular-nums">{formattedFee}</span>
      </label>
      <p className="flex flex-wrap items-center justify-center gap-x-1">
        <span>{t('singleConverter.cardDisclosure')}</span>
        <span aria-hidden="true">·</span>
        <Link
          to="/card-rate-guide/"
          className="inline-flex min-h-8 items-center font-medium text-primary"
        >
          {t('singleConverter.cardGuide')}
          <ChevronRight size={12} aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}
