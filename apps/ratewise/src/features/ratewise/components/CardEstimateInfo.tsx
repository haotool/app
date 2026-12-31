import { ChevronRight, Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { formatIsoTimestamp } from '../../../utils/timeFormatter';
import { DEFAULT_CARD_FEE_PERCENT, MAX_CARD_FEE_PERCENT } from '../cardEstimate';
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
  const formatFee = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const formattedFee = formatFee.format(feePercent / 100);
  const step = 0.1;
  const adjust = (direction: 1 | -1) =>
    onFeeChange(Number((feePercent + direction * step).toFixed(1)));
  const publishedAt = formatIsoTimestamp(sourcePublishedAt, { includeYear: true }) || null;
  const meta = basis
    ? [
        t(basis === 'spot' ? 'singleConverter.cardSpotBasis' : 'singleConverter.cardCashBasis'),
        publishedAt ?? t('singleConverter.cardUnknownTime'),
        usesFallback ? t('singleConverter.cardFallback') : null,
      ].filter(Boolean)
    : [];
  return (
    <div className="fx-card-info space-y-2 text-xs text-text-muted">
      {meta.length > 0 && <p className="fx-card-source">{meta.join(' · ')}</p>}
      {basis && (
        <div className="fx-card-fee">
          <div className="fx-fee-heading">
            <span>
              {t('singleConverter.cardFee')}{' '}
              <strong className="tabular-nums">{formattedFee}</strong>
            </span>
            <button
              type="button"
              disabled={feePercent === DEFAULT_CARD_FEE_PERCENT}
              onClick={() => onFeeChange(DEFAULT_CARD_FEE_PERCENT)}
            >
              {t('fxUi.resetFee', { fee: formatFee.format(DEFAULT_CARD_FEE_PERCENT / 100) })}
            </button>
          </div>
          <div className="fx-fee-controls">
            <button
              className="fx-fee-step"
              type="button"
              aria-label={t('fxUi.feeDown')}
              disabled={feePercent <= 0}
              onClick={() => adjust(-1)}
            >
              <Minus size={18} aria-hidden="true" />
            </button>
            <input
              type="range"
              min={0}
              max={MAX_CARD_FEE_PERCENT}
              step={step}
              value={feePercent}
              aria-label={t('singleConverter.cardFee')}
              aria-valuetext={formattedFee}
              onChange={(event) => onFeeChange(event.currentTarget.valueAsNumber)}
              className="min-w-0 accent-primary"
            />
            <button
              className="fx-fee-step"
              type="button"
              aria-label={t('fxUi.feeUp')}
              disabled={feePercent >= MAX_CARD_FEE_PERCENT}
              onClick={() => adjust(1)}
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <p className="flex flex-wrap items-center justify-center gap-x-1">
        <span>{t('singleConverter.cardDisclosure')}</span>
        <span aria-hidden="true">·</span>
        <Link
          to="/card-rate-guide/"
          className="inline-flex min-h-8 items-center font-medium text-primary-on-surface"
        >
          {t('singleConverter.cardGuide')}
          <ChevronRight size={12} aria-hidden="true" />
        </Link>
      </p>
    </div>
  );
}
