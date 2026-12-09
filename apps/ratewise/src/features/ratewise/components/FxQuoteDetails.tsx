import type { QuoteSnapshot } from '@app/shared/fx';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { getRateProvider } from '../../../config/rateProviders';
import { formatIsoTimestamp } from '../../../utils/timeFormatter';

interface FxQuoteDetailsProps {
  /** 實際採用的牌告（直接牌告）；推算路由時為 null。 */
  selectedQuote: QuoteSnapshot | null;
  /** 推算路由各腿牌告；直接牌告時為空。 */
  legs: readonly QuoteSnapshot[];
  /** 不影響本次結果可用性的補充說明（見 getSingleFxQuoteNotices details）。 */
  notes: readonly string[];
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

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="shrink-0 text-text-muted">{label}</dt>
      <dd className="text-right font-medium tabular-nums text-text">{children}</dd>
    </div>
  );
}

/**
 * 報價詳情：只列來源、牌告買／賣、更新時間三列。
 * 採用的一側以主文字色呈現，另一側降為次要色，不再用整段方向說明。
 */
export function FxQuoteDetails({ selectedQuote, legs, notes }: FxQuoteDetailsProps) {
  const { t } = useTranslation();
  const source = selectedQuote?.sourceQuote;
  const usesBuy = selectedQuote ? selectedQuote.fromCurrency === source?.subjectCurrency : false;
  // 採用的一側用主文字色，另一側降為次要色；不額外說明。
  const price = (value: string | null, active: boolean) => (
    <span className={active ? 'font-semibold text-text' : 'font-normal text-text-muted'}>
      {value ?? '—'}
    </span>
  );

  return (
    <details
      className="group mx-3 mt-3 rounded-2xl bg-surface text-sm"
      data-testid="fx-quote-details"
    >
      <summary className="flex cursor-pointer select-none list-none items-center justify-between px-4 py-3 font-medium text-text [&::-webkit-details-marker]:hidden">
        {t('fxUi.quoteDetails')}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className="text-text-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="px-4 pb-4">
        <dl className="divide-y divide-border/40">
          {selectedQuote && source && (
            <>
              <Row label={t('fxUi.provider')}>
                {getRateProvider(selectedQuote.providerId)?.label ?? selectedQuote.providerId}
              </Row>
              <Row
                label={t('fxUi.boardRate', {
                  unit: source.unitAmount,
                  currency: source.subjectCurrency,
                })}
              >
                {t('fxUi.buy')} {price(source.providerBuyPrice, usesBuy)}
                <span className="text-text-muted"> · </span>
                {t('fxUi.sell')} {price(source.providerSellPrice, !usesBuy)}
              </Row>
              <Row label={t('fxUi.updated')}>{updatedLabel(source, t)}</Row>
            </>
          )}
          {legs.map((quote) => (
            <Row key={quote.quoteId} label={`${quote.fromCurrency} → ${quote.toCurrency}`}>
              {time(quote.sourceQuote.sourcePublishedAt) ?? t('fxUi.sourceNotProvided')}
            </Row>
          ))}
        </dl>
        <ul className="mt-2 space-y-1 text-xs leading-5 text-text-muted">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
          <li>{t('fxUi.feeDisclaimer')}</li>
        </ul>
      </div>
    </details>
  );
}
