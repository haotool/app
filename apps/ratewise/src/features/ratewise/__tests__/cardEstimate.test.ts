import { describe, expect, it } from 'vitest';
import { normalizeBankSnapshot } from '@app/shared/fx';
import { calculateCardAmount, getCardEstimate } from '../cardEstimate';

// 以 v3 臺銀報價表示同一組牌告，確保遷移後數值不變。
const board = (details: Record<string, unknown>) =>
  normalizeBankSnapshot({ timestamp: '2026-12-01T00:00:00.000Z', details });
const details = board({
  USD: { spot: { buy: 29, sell: 30 }, cash: { buy: 28, sell: 33 } },
  KRW: { spot: { buy: null, sell: null }, cash: { buy: 0.021, sell: 0.025 } },
});

describe('card estimate', () => {
  it('uses the spot midpoint plus fee in both directions for a TWD bill', () => {
    const purchase = getCardEstimate('USD', 'TWD', details, 1.5);
    const budget = getCardEstimate('TWD', 'USD', details, 1.5);
    expect(purchase?.basis).toBe('spot');
    // (29 + 30) / 2 × 1.015
    expect(purchase?.rate).toBeCloseTo(29.9425);
    expect(budget?.rate).toBeCloseTo(1 / 29.9425);
  });

  it('falls back to the cash midpoint when either spot side is missing and reports that basis', () => {
    expect(getCardEstimate('KRW', 'TWD', details, 0)?.rate).toBeCloseTo(0.023);
    expect(getCardEstimate('KRW', 'TWD', details, 0)?.basis).toBe('cash');
    const oneSided = board({ USD: { spot: { buy: null, sell: 30 }, cash: { buy: 28, sell: 33 } } });
    expect(getCardEstimate('USD', 'TWD', oneSided, 0)).toEqual({ rate: 30.5, basis: 'cash' });
  });

  it('rejects missing prices, unsupported pairs and out-of-range fees', () => {
    expect(getCardEstimate('EUR', 'TWD', details, 1.5)).toBeNull();
    expect(getCardEstimate('USD', 'KRW', details, 1.5)).toBeNull();
    expect(getCardEstimate('TWD', 'TWD', details, 1.5)).toBeNull();
    expect(getCardEstimate('USD', 'TWD', details, 3.1)).toBeNull();
  });

  it('preserves zero and avoids a fabricated result when the quote is unavailable', () => {
    expect(calculateCardAmount('0', 30, 'TWD', 'from')).toBe('0.00');
    expect(calculateCardAmount('100', null, 'TWD', 'from')).toBe('');
    expect(calculateCardAmount('', 30, 'TWD', 'from')).toBe('');
  });

  it('rounds bill costs up and never exceeds an input budget', () => {
    expect(calculateCardAmount('100', 1 / 0.6, 'JPY', 'from')).toBe('166');
    expect(calculateCardAmount('10', 0.6255, 'TWD', 'from')).toBe('6.26');
    expect(calculateCardAmount('100', 1 / 30.6, 'TWD', 'to')).toBe('3060.00');
  });
});
