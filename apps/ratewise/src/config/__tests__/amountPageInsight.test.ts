import { describe, expect, it } from 'vitest';
import { buildAmountInsight } from '../amountPageInsight';

const JPY = { cashSell: 0.209, cashBuy: 0.1962, marketMid: 0.205568 };

describe('buildAmountInsight', () => {
  it('外幣→台幣：買入成本進位、換回捨去，浮點尾差不少算一元', () => {
    // 0.209 × 1000 在浮點為 208.99999999999997，須得 209 而非 208。
    expect(buildAmountInsight('JPY', 1000, 'to-twd', JPY)).toEqual({
      direction: 'to-twd',
      amount: 1000,
      result: 209,
      resultAtMid: 206,
      extraTwdVsMid: 3,
      sellBackTwd: 196,
      roundTripLossTwd: 13,
    });
  });

  it('台幣→外幣：外幣依幣別位數捨去，差額以台幣表示', () => {
    expect(buildAmountInsight('JPY', 10000, 'twd-to-foreign', JPY)).toEqual({
      direction: 'twd-to-foreign',
      amount: 10000,
      result: 47846,
      resultAtMid: 48645,
      extraTwdVsMid: 164,
      sellBackTwd: 9387,
      roundTripLossTwd: 613,
    });
  });

  it('兩位小數幣別保留分位', () => {
    const usd = buildAmountInsight('USD', 10000, 'twd-to-foreign', {
      cashSell: 33.25,
      cashBuy: 32.58,
      marketMid: 32.988058,
    });
    expect(usd?.result).toBe(300.75);
  });

  it('無現金買入價時不推估換回金額', () => {
    const insight = buildAmountInsight('VND', 1000000, 'to-twd', {
      cashSell: 0.00143,
      marketMid: 0.001269,
    });
    expect(insight?.result).toBe(1430);
    expect(insight?.sellBackTwd).toBeNull();
    expect(insight?.roundTripLossTwd).toBeNull();
  });

  it.each([0, -1, Number.NaN])('金額 %s 不產生試算', (amount) => {
    expect(buildAmountInsight('JPY', amount, 'to-twd', JPY)).toBeNull();
  });
});
