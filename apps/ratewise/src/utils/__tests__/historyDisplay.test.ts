import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatConversionForCopy } from '../clipboard';
import { getRelativeTimeString } from '../timeFormatter';

describe('formatConversionForCopy', () => {
  it('依幣別顯示位數輸出：IDR 0 位，與畫面一致', () => {
    expect(
      formatConversionForCopy({
        from: 'TWD',
        to: 'IDR',
        amount: '1000',
        result: '507432.68',
        time: '',
        timestamp: 0,
      }),
    ).toBe('1,000.00 TWD = 507,433 IDR');
  });
});

describe('getRelativeTimeString', () => {
  afterEach(() => vi.useRealTimers());

  it('以日曆日判斷：昨晚 23:00 在今早 08:00 顯示為昨天', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 10, 8, 0));
    expect(getRelativeTimeString(new Date(2026, 11, 9, 23, 0).getTime())).toMatch(/^昨天 /);
    expect(getRelativeTimeString(new Date(2026, 11, 10, 0, 5).getTime())).toMatch(/^今天 /);
    expect(getRelativeTimeString(new Date(2026, 11, 8, 23, 0).getTime())).not.toMatch(
      /^(今天|昨天)/,
    );
  });
});
