import { boardMidpoint, type QuoteSnapshot } from '@app/shared/fx';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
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

const time = (iso: string | null | undefined) =>
  formatIsoTimestamp(iso ?? null, { includeYear: true }) || null;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="shrink-0 text-text-muted">{label}</dt>
      <dd className="text-right font-medium tabular-nums text-text">{children}</dd>
    </div>
  );
}

/**
 * 報價詳情：以「標籤／數值」列呈現採用的牌告，取代整段說明文字。
 * 使用者實際採用的一側（業者買入或賣出）以強調色標示，不再用「業者買入 TWD」這類方向語句。
 */
export function FxQuoteDetails({ selectedQuote, legs, notes }: FxQuoteDetailsProps) {
  const { t } = useTranslation();
  const source = selectedQuote?.sourceQuote;
  const usesBuy = selectedQuote ? selectedQuote.fromCurrency === source?.subjectCurrency : false;
  const price = (value: string | null, active: boolean) => (
    <span className={active ? 'text-primary' : 'text-text-muted'}>{value ?? '—'}</span>
  );

  return (
    <details
      className="group mx-3 mt-3 rounded-2xl bg-surface-elevated text-sm"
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
              <Row label="來源">
                {getRateProvider(selectedQuote.providerId)?.label ?? selectedQuote.providerId}
              </Row>
              <Row label={`牌告（每 ${source.unitAmount} ${source.subjectCurrency}）`}>
                買入 {price(source.providerBuyPrice, usesBuy)}
                {' · '}賣出 {price(source.providerSellPrice, !usesBuy)} {source.priceCurrency}
              </Row>
              <Row label="買賣平均">
                {boardMidpoint(source) ?? '—'} {source.priceCurrency}
              </Row>
              {/* 建置快照備援沒有真實檢查時間（fetchedAt 為執行當下），只標示來源性質。 */}
              {source.dataKind === 'fixed_fallback' ? (
                <Row label="資料">備援牌告</Row>
              ) : (
                <>
                  <Row label="發布時間">{time(source.sourcePublishedAt) ?? '來源未提供'}</Row>
                  <Row label="最後檢查">{time(source.lastSuccessfulCheckAt) ?? '—'}</Row>
                </>
              )}
            </>
          )}
          {legs.map((quote) => (
            <Row key={quote.quoteId} label={`${quote.fromCurrency} → ${quote.toCurrency}`}>
              {time(quote.sourceQuote.sourcePublishedAt) ?? '來源未提供'}
            </Row>
          ))}
        </dl>
        <ul className="mt-3 space-y-1 text-xs leading-5 text-text-muted">
          {selectedQuote && <li>強調色為本次試算採用的一側；買賣平均非市場中價。</li>}
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
          <li>依牌告試算，未含其他費用；實際以櫃台或銀行為準。</li>
        </ul>
      </div>
    </details>
  );
}
