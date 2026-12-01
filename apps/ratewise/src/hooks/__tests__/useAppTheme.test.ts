/**
 * useAppTheme Hook - Unit Tests
 * @file useAppTheme.test.ts
 * @description Plan 014：驗證持久化 legacy 風格值（'ocean'）無感遷移為 'racing'
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useAppTheme } from '../useAppTheme';

const STORAGE_KEY = 'ratewise-theme';

describe('useAppTheme - legacy 風格遷移', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('persisted 舊值 "ocean" 載入後應遷移為 "racing"', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ style: 'ocean' }));

    const { result } = renderHook(() => useAppTheme());

    expect(result.current.style).toBe('racing');
  });

  it('遷移後應回寫 localStorage，後續讀取不再依賴遷移對映', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ style: 'ocean' }));

    renderHook(() => useAppTheme());

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as { style?: string };
    expect(stored.style).toBe('racing');
  });

  it('persisted 現行值（如 "nitro"）不受遷移對映影響', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ style: 'nitro' }));

    const { result } = renderHook(() => useAppTheme());

    expect(result.current.style).toBe('nitro');
  });

  it('無 persisted 值時使用預設風格 "zen"', () => {
    const { result } = renderHook(() => useAppTheme());

    expect(result.current.style).toBe('zen');
  });
});

describe('useAppTheme - custom theme', () => {
  afterEach(() => {
    localStorage.clear();
    const root = document.documentElement;
    root.removeAttribute('data-custom-theme');
    root.removeAttribute('style');
    root.removeAttribute('data-style');
  });

  it('remembers custom selections while a built-in preset is active', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        style: 'custom',
        customPrimary: '#be123c',
        customBackgroundTone: 'midnight',
      }),
    );
    const { result } = renderHook(() => useAppTheme());
    expect(result.current.config).toEqual({
      style: 'custom',
      customPrimary: '#BE123C',
      customBackgroundTone: '#0F172A',
    });

    act(() => result.current.commitCustomTheme('#6366F1', '#000000'));
    expect(document.documentElement.dataset).toMatchObject({ style: 'nitro', customTheme: '' });
    expect(document.documentElement.style.getPropertyValue('--rw-theme-background')).toBe('0 0 0');
    act(() => result.current.setStyle('forest'));

    expect(result.current.config).toEqual({
      style: 'forest',
      customPrimary: '#6366F1',
      customBackgroundTone: '#000000',
    });
    expect(document.documentElement).not.toHaveAttribute('data-custom-theme');
    expect(document.documentElement.style.getPropertyValue('--rw-theme-background')).toBe('');
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain('paint');
  });

  it('ignores an invalid persisted style and malformed custom input', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ style: 'value-not-a-theme' }));
    const { result } = renderHook(() => useAppTheme());
    expect(result.current.style).toBe('zen');
    act(() => result.current.commitCustomTheme('#123;', '#FFFFFF'));
    expect(result.current.style).toBe('zen');
  });
});
