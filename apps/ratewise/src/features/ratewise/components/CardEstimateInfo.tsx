import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { formatIsoTimestamp } from '../../../utils/timeFormatter';
import { MAX_CARD_FEE_PERCENT } from '../cardEstimate';
import type { RateType } from '../types';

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
  const publishedAt = sourcePublishedAt
    ? formatIsoTimestamp(sourcePublishedAt, { includeYear: true })
    : null;
  return (
    <div className="relative mx-auto max-w-sm px-4 pb-3 text-center text-xs text-text">
      {basis && (
        <>
          <p>
            {t(
              basis === 'spot' ? 'singleConverter.cardSpotBasis' : 'singleConverter.cardCashBasis',
            )}
          </p>
          <p>
            {usesFallback && `${t('singleConverter.cardFallback')} · `}
            {publishedAt
              ? t('singleConverter.cardPublishedAt', { time: publishedAt })
              : t('singleConverter.cardUnknownTime')}
          </p>
        </>
      )}
      <label className="mx-auto my-1 flex min-h-8 w-fit flex-wrap items-center justify-center gap-x-2 font-semibold">
        {t('singleConverter.cardFee')} {formattedFee}
        <input
          type="range"
          min={0}
          max={MAX_CARD_FEE_PERCENT}
          step={0.1}
          value={feePercent}
          aria-label={t('singleConverter.cardFee')}
          aria-valuetext={formattedFee}
          onChange={(event) => onFeeChange(event.currentTarget.valueAsNumber)}
          className="h-6 w-24 accent-primary"
        />
      </label>
      <p>{t('singleConverter.cardDisclosure')}</p>
      <Link
        to="/card-rate-guide/"
        className="inline-flex min-h-8 items-center font-semibold underline"
      >
        {t('singleConverter.cardGuide')}
      </Link>
    </div>
  );
}
