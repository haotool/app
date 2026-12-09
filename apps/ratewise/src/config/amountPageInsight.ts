/**
 * 金額頁專屬試算（SSG 與 hydration 同源的純函式）。
 *
 * 每個金額頁以「該金額」實際算出：買入成本、與中間價的差額、用不完換回的金額與來回損失，
 * 讓頁面提供 Google、XE 等中間價工具看不到的資訊，而非只替換數字的範本頁。
 * 牌告為臺灣銀行現金價；臨櫃台幣以元計價，故台幣支出無條件進位、台幣收入與外幣收入無條件捨去。
 */
import { CURRENCY_DEFINITIONS } from '../features/ratewise/constants';
import type { CurrencyCode } from '../features/ratewise/types';

export type AmountDirection = 'to-twd' | 'twd-to-foreign';

/** 計算所需的牌告欄位（每 1 單位外幣 = N 台幣）。 */
export interface AmountRates {
  cashSell: number;
  cashBuy?: number | undefined;
  marketMid: number;
}

export interface AmountInsight {
  direction: AmountDirection;
  amount: number;
  /** to-twd：買入 amount 外幣需付的台幣；twd-to-foreign：amount 台幣可換到的外幣。 */
  result: number;
  /** 以市場中間價（Google／XE 顯示）換算的同一結果。 */
  resultAtMid: number;
  /** 相對中間價多付的台幣（皆以台幣表示，正數＝比中間價吃虧）。 */
  extraTwdVsMid: number;
  /** 全部換回台幣可得的金額（無現金買入價時為 null）。 */
  sellBackTwd: number | null;
  /** 換匯後原封不動換回的台幣損失（無現金買入價時為 null）。 */
  roundTripLossTwd: number | null;
}

/** 消除浮點尾差後再取整，避免 0.209 × 1000 = 208.99999999999997 被捨成 208。 */
function settle(value: number, decimals: number, mode: 'ceil' | 'floor' | 'round'): number {
  const scale = 10 ** decimals;
  const cleaned = Math.round(value * scale * 1e6) / 1e6;
  return Math[mode](cleaned) / scale;
}

const decimalsOf = (code: string) => CURRENCY_DEFINITIONS[code as CurrencyCode]?.decimals ?? 2;

export function buildAmountInsight(
  code: string,
  amount: number,
  direction: AmountDirection,
  rates: AmountRates,
): AmountInsight | null {
  const { cashSell, cashBuy, marketMid } = rates;
  if (!(amount > 0) || !(cashSell > 0) || !(marketMid > 0)) return null;
  const hasBuy = cashBuy !== undefined && cashBuy > 0;

  if (direction === 'to-twd') {
    const result = settle(amount * cashSell, 0, 'ceil');
    const resultAtMid = settle(amount * marketMid, 0, 'round');
    const sellBackTwd = hasBuy ? settle(amount * cashBuy, 0, 'floor') : null;
    return {
      direction,
      amount,
      result,
      resultAtMid,
      extraTwdVsMid: result - resultAtMid,
      sellBackTwd,
      roundTripLossTwd: sellBackTwd === null ? null : result - sellBackTwd,
    };
  }

  const decimals = decimalsOf(code);
  const result = settle(amount / cashSell, decimals, 'floor');
  const resultAtMid = settle(amount / marketMid, decimals, 'floor');
  // 同樣的台幣若按中間價計，可少付多少：拿到的外幣 × 中間價 與實付台幣的差。
  const extraTwdVsMid = settle(amount - result * marketMid, 0, 'round');
  const sellBackTwd = hasBuy ? settle(result * cashBuy, 0, 'floor') : null;
  return {
    direction,
    amount,
    result,
    resultAtMid,
    extraTwdVsMid,
    sellBackTwd,
    roundTripLossTwd: sellBackTwd === null ? null : amount - sellBackTwd,
  };
}
