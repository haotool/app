import { afterEach, describe, expect, it } from 'vitest';
import { rgbTripletToHex, syncThemeColorMeta } from '../themes';

describe('rgbTripletToHex', () => {
  it('轉換 CSS 變數三元組', () => {
    expect(rgbTripletToHex(' 2 6 23 ')).toBe('#020617');
    expect(rgbTripletToHex('255 250 244')).toBe('#fffaf4');
  });

  it('格式不符回傳 null', () => {
    expect(rgbTripletToHex('')).toBeNull();
    expect(rgbTripletToHex('var(--x)')).toBeNull();
    expect(rgbTripletToHex('256 0 0')).toBeNull();
  });
});

describe('syncThemeColorMeta', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('--color-background');
    document.head.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
  });

  it('theme-color 跟隨目前主題底色，切換時原地更新同一個 meta', () => {
    const root = document.documentElement;
    root.style.setProperty('--color-background', '2 6 23');
    syncThemeColorMeta(root);
    const meta = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    expect(meta?.content).toBe('#020617');

    root.style.setProperty('--color-background', '255 250 244');
    syncThemeColorMeta(root);
    expect(document.head.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1);
    expect(meta?.content).toBe('#fffaf4');
  });

  it('讀不到底色時不改動既有 meta', () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#3182f6';
    document.head.appendChild(meta);
    syncThemeColorMeta(document.documentElement);
    expect(meta.content).toBe('#3182f6');
  });
});
