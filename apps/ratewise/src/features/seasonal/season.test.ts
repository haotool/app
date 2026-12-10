import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import {
  CHRISTMAS_AMBIENCES,
  SEASONAL_STORAGE_KEY,
  getChristmasAmbience,
  isChristmasExpression,
  setSeasonalEnabled,
  triggerSeasonalBurst,
} from './season';
import { useSeasonalAmbience } from './useSeasonalAmbience';

describe('getChristmasAmbience', () => {
  it('12 月以外不啟用', () => {
    expect(getChristmasAmbience(new Date(2026, 10, 30))).toBeNull();
    expect(getChristmasAmbience(new Date(2027, 0, 1))).toBeNull();
  });

  it('12 月每日輪替落雪與燈串，24–25 日為完整節日版', () => {
    const ids = new Set(
      Array.from({ length: 23 }, (_, i) => getChristmasAmbience(new Date(2026, 11, i + 1))?.id),
    );
    expect(ids).toEqual(new Set(CHRISTMAS_AMBIENCES.map((a) => a.id)));
    expect(getChristmasAmbience(new Date(2026, 11, 24))?.id).toBe('holiday');
    expect(getChristmasAmbience(new Date(2026, 11, 25))?.layers).toContain('snow');
  });
});

it('isChristmasExpression 接受空白與斜線寫法', () => {
  expect(isChristmasExpression('106575 / 1225')).toBe(true);
  expect(isChristmasExpression('106575÷1226')).toBe(false);
});

describe('useSeasonalAmbience', () => {
  beforeEach(() => {
    localStorage.removeItem(SEASONAL_STORAGE_KEY);
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('12 月啟用、關閉偏好後卸載', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 9) });
    const { result } = renderHook(() => useSeasonalAmbience());
    expect(result.current.ambience).not.toBeNull();
    act(() => setSeasonalEnabled(false));
    expect(localStorage.getItem(SEASONAL_STORAGE_KEY)).toBe('off');
    expect(result.current.ambience).toBeNull();
  });

  it('localStorage 寫入失敗時，關閉偏好仍於本次工作階段生效', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 9) });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { result } = renderHook(() => useSeasonalAmbience());
    act(() => setSeasonalEnabled(false));
    expect(result.current.ambience).toBeNull();
    setItem.mockRestore();
  });

  it('季節外彩蛋暫時掛上落雪，9 秒後卸載', () => {
    vi.useFakeTimers({ now: new Date(2026, 6, 1) });
    const { result } = renderHook(() => useSeasonalAmbience());
    expect(result.current.ambience).toBeNull();
    act(() => triggerSeasonalBurst());
    expect(result.current.ambience?.layers).toContain('snow');
    expect(result.current.burst).toBe(1);
    act(() => {
      vi.advanceTimersByTime(9000);
    });
    expect(result.current.ambience).toBeNull();
  });
});
