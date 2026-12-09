import { Link } from 'react-router-dom';
import type { CommonAmountEntry } from '../config/seo-metadata';
import {
  buildAmountInsight,
  type AmountDirection,
  type AmountRates,
} from '../config/amountPageInsight';

interface AmountConversionTableProps {
  entries: CommonAmountEntry[];
  rates: AmountRates;
  direction: AmountDirection;
  currencyCode: string;
  currencyName: string;
  /** 幣對頁路徑（不含尾斜線，例：/jpy-twd）。 */
  pathname: string;
  /** 目前金額頁的金額；幣對頁為 null。 */
  currentAmount: number | null;
}

const fmt = (n: number) => n.toLocaleString('zh-TW');

/**
 * 常見金額對照表：每列同時列出臺銀現金賣出試算與中間價換算，並連到各金額頁。
 * 以表格輸出實際數字（而非只放連結），讓搜尋與 AI 讀者在靜態 HTML 即可取得答案。
 */
export function AmountConversionTable({
  entries,
  rates,
  direction,
  currencyCode,
  currencyName,
  pathname,
  currentAmount,
}: AmountConversionTableProps) {
  const toTwd = direction === 'to-twd';
  const rows = entries.flatMap((entry) => {
    const insight = buildAmountInsight(currencyCode, entry.amount, direction, rates);
    return insight ? [{ entry, insight }] : [];
  });
  if (rows.length === 0) return null;

  return (
    <section className="mb-6 sm:mb-8" aria-labelledby="amount-table-heading">
      <h2 id="amount-table-heading" className="px-1 mb-2 text-[13px] font-semibold text-text-muted">
        {toTwd ? `常見${currencyName}金額要付多少台幣` : `常見台幣預算可換多少${currencyName}`}
      </h2>
      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-text-muted border-b border-border">
              <th scope="col" className="px-4 py-2 font-medium">
                {toTwd ? currencyCode : 'TWD'}
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                臺銀現金賣出
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                中間價
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ entry, insight }) => {
              const isCurrent = entry.amount === currentAmount;
              const result = toTwd
                ? `NT$ ${fmt(insight.result)}`
                : `${fmt(insight.result)} ${currencyCode}`;
              const mid = toTwd
                ? `NT$ ${fmt(insight.resultAtMid)}`
                : `${fmt(insight.resultAtMid)} ${currencyCode}`;
              return (
                <tr
                  key={entry.amount}
                  className={`border-b border-border last:border-0 ${isCurrent ? 'bg-primary/5' : ''}`}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  <th scope="row" className="px-4 py-2 font-medium text-left">
                    {isCurrent ? (
                      <span className="text-primary-on-surface">{entry.label}</span>
                    ) : (
                      <Link
                        to={`${pathname}/${entry.amount}/`}
                        className="text-primary hover:underline"
                      >
                        {entry.label}
                      </Link>
                    )}
                  </th>
                  <td className="px-4 py-2 tabular-nums font-semibold text-text">{result}</td>
                  <td className="px-4 py-2 tabular-nums text-text-muted">{mid}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="px-1 mt-2 text-xs text-text-muted">
        中間價為 Google、XE 等工具顯示的參考價，臨櫃換現鈔無法以此價格成交。
      </p>
    </section>
  );
}
