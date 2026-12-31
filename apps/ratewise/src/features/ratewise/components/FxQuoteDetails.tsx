import type { QuoteSnapshot } from '@app/shared/fx';
import { Check, Clock3, ReceiptText } from 'lucide-react';
import type { RateMode } from '../types';
import { providerLabel } from '../providerLabel';
import { FxDisclosure } from './FxDisclosure';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { formatIsoTimestamp } from '../../../utils/timeFormatter';

interface FxQuoteDetailsProps {
  /** 實際採用的牌告（直接牌告）；推算路由時為 null。 */
  selectedQuote: QuoteSnapshot | null;
  /** 推算路由各腿牌告；直接牌告時為空。 */
  legs: readonly QuoteSnapshot[];
  /** 不影響本次結果可用性的補充說明（見 getSingleFxQuoteNotices details）。 */
  notes: readonly string[];
  rateMode: RateMode;
  available: boolean;
}

// 當年省略年份；跨年（例如過期資料）才補上，避免誤讀。
const time = (iso: string | null | undefined) => {
  if (!iso) return null;
  const includeYear = new Date(iso).getFullYear() !== new Date().getFullYear();
  return formatIsoTimestamp(iso, { includeYear }) || null;
};

/** 發布時間優先；來源未提供時退回最後檢查時間；建置快照備援沒有真實時間，只標示性質。 */
function updatedLabel(source: QuoteSnapshot['sourceQuote'], t: TFunction) {
  if (source.dataKind === 'fixed_fallback') return t('singleConverter.cardFallback');
  const checkedAt = time(source.lastSuccessfulCheckAt);
  return (
    time(source.sourcePublishedAt) ?? (checkedAt ? t('fxUi.checkedAt', { time: checkedAt }) : '—')
  );
}

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <dt className="text-text-muted">{label}</dt>
      <dd className="ml-auto text-right font-semibold tabular-nums text-text">{children}</dd>
    </div>
  );
}

function Price({
  label,
  value,
  applied,
}: {
  label: string;
  value: string | null;
  applied: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div data-applied={applied} className="fx-price">
      <dt>{label}</dt>
      <dd>{value ?? '—'}</dd>
      {applied && (
        <dd className="fx-price-caption">
          <Check size={13} aria-hidden="true" />
          {t('fxUi.applied')}
        </dd>
      )}
    </div>
  );
}

export function FxQuoteDetails({
  selectedQuote,
  legs,
  notes,
  rateMode,
  available,
}: FxQuoteDetailsProps) {
  const { t } = useTranslation();
  const source = selectedQuote?.sourceQuote;
  const provider = selectedQuote ? providerLabel(selectedQuote.providerId) : '';
  // 報價採用原始牌告。中間價是推算值，不能將任一買賣價標成成交基準。
  const usesBuy = rateMode === 'auto' && selectedQuote?.fromCurrency === source?.subjectCurrency;
  const markSide = available && rateMode !== 'mid';
  const side = markSide ? t(usesBuy ? 'fxUi.providerBuys' : 'fxUi.providerSells') : null;
  return (
    <FxDisclosure
      icon={ReceiptText}
      title={t('fxUi.quoteDetails')}
      testId="fx-quote-details"
      preview={
        provider
          ? [provider, side].filter(Boolean).join(' · ')
          : legs.length
            ? t('fxUi.crossRate')
            : t('fxUi.noBoardRate')
      }
    >
      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-1 text-sm font-semibold">
            <span>
              {t('fxUi.boardRate', { unit: source.unitAmount, currency: source.subjectCurrency })}
            </span>
            <span className="text-xs font-medium text-text-muted">{source.priceCurrency}</span>
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-2">
            <Price
              label={t('fxUi.providerBuys')}
              value={source.providerBuyPrice}
              applied={markSide && usesBuy}
            />
            <Price
              label={t('fxUi.providerSells')}
              value={source.providerSellPrice}
              applied={markSide && !usesBuy}
            />
          </dl>
          {available && rateMode === 'mid' && (
            <p className="mt-2 text-xs font-medium text-primary">{t('rateBasis.mid')}</p>
          )}
          <dl className="mt-3 text-sm">
            <Row
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 size={14} aria-hidden="true" />
                  {t('fxUi.updated')}
                </span>
              }
            >
              {updatedLabel(source, t)}
            </Row>
          </dl>
        </>
      )}
      {legs.length > 0 && (
        <dl className="grid gap-3 text-sm">
          {legs.map((quote) => (
            <Row key={quote.quoteId} label={`${quote.fromCurrency} → ${quote.toCurrency}`}>
              <span className="block">{providerLabel(quote.providerId)}</span>
              <span className="text-xs font-normal text-text-muted">
                {updatedLabel(quote.sourceQuote, t)}
              </span>
            </Row>
          ))}
        </dl>
      )}
      <ul className="fx-panel-notes">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
        <li>{t('fxUi.feeDisclaimer')}</li>
      </ul>
    </FxDisclosure>
  );
}
