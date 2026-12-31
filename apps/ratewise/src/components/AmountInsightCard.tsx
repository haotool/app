import { Link } from 'react-router-dom';
import { ArrowLeft, Calculator } from 'lucide-react';
import type { AmountInsight } from '../config/amountPageInsight';

interface AmountInsightCardProps {
  insight: AmountInsight;
  currencyCode: string;
  currencyName: string;
  cashSell: number;
  cashBuy?: number | undefined;
  converterHref: string;
}

const fmt = (n: number) => n.toLocaleString('zh-TW');

/**
 * 金額頁專屬試算卡：同一金額的實付、與中間價差額、換回金額與來回損失。
 * 數字全由 buildAmountInsight 產生，SSG 與 hydration 一致。
 */
export function AmountInsightCard({
  insight,
  currencyCode,
  currencyName,
  cashSell,
  cashBuy,
  converterHref,
}: AmountInsightCardProps) {
  const toTwd = insight.direction === 'to-twd';
  const amountLabel = toTwd
    ? `${fmt(insight.amount)} ${currencyCode}`
    : `${fmt(insight.amount)} TWD`;
  const resultLabel = toTwd
    ? `NT$ ${fmt(insight.result)}`
    : `${fmt(insight.result)} ${currencyCode}`;
  const midLabel = toTwd
    ? `NT$ ${fmt(insight.resultAtMid)}`
    : `${fmt(insight.resultAtMid)} ${currencyCode}`;

  const rows: { label: string; value: string }[] = [
    { label: '參考中間價換算', value: midLabel },
    {
      label: toTwd ? '比中間價多付' : '折合台幣多付',
      value: `NT$ ${fmt(Math.max(insight.extraTwdVsMid, 0))}`,
    },
  ];
  if (insight.sellBackTwd !== null && insight.roundTripLossTwd !== null) {
    rows.push(
      {
        label: '全數換回台幣',
        value: `NT$ ${fmt(insight.sellBackTwd)}`,
      },
      { label: '換出再換回的來回損失', value: `NT$ ${fmt(insight.roundTripLossTwd)}` },
    );
  }

  return (
    <section className="mb-6 sm:mb-8" aria-labelledby="amount-insight-heading">
      <div className="fx-amount-card card p-4 sm:p-6">
        <h2
          id="amount-insight-heading"
          className="flex items-center gap-2 mb-3 text-sm font-semibold text-primary-on-surface"
        >
          <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
          {toTwd
            ? `買 ${amountLabel} 現鈔要付多少台幣`
            : `${amountLabel} 可換多少${currencyName}現鈔`}
        </h2>
        <p className="flex items-baseline gap-2 flex-wrap mb-1">
          <span className="text-sm text-text-muted">{amountLabel}</span>
          <span className="text-text-muted text-sm">≈</span>
          <strong className="text-2xl sm:text-3xl font-black text-primary">{resultLabel}</strong>
        </p>
        <p className="text-sm text-text-muted leading-relaxed mb-4">
          以臺灣銀行現金賣出 1 {currencyCode} = {cashSell} TWD 計算
          {toTwd ? '，台幣無條件進位至元' : `，${currencyName}依最小單位捨去`}
          。未含手續費，實際以臨櫃牌告為準。
        </p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm mb-4">
          {rows.map((row) => (
            <div key={row.label} className="rounded-xl bg-background px-3 py-2">
              <dt className="text-xs text-text-muted">{row.label}</dt>
              <dd className="font-semibold text-text tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
        {cashBuy !== undefined && (
          <p className="text-sm text-text-muted leading-relaxed mb-4">
            換回使用臺灣銀行現金買入 1 {currencyCode} = {cashBuy} TWD；
            買賣價差即為來回損失，建議依行程估算需求，避免換太多。
          </p>
        )}
        <p className="mb-2 text-xs leading-relaxed text-text-muted">
          換算器會沿用你的來源與匯率設定，結果可能與此處的台銀現金試算不同。
        </p>
        <Link
          to={converterHref}
          className="inline-flex items-center justify-center w-full sm:w-auto gap-2 px-5 py-3 bg-primary-strong text-white rounded-xl text-sm font-semibold hover:brightness-95 transition-[filter]"
        >
          在換算器查看最新匯率
          <ArrowLeft className="w-4 h-4 rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
