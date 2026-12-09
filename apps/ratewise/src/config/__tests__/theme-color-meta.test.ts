import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resampleStatusBarTint, rgbTripletToHex, syncThemeColorMeta } from '../themes';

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

describe('resampleStatusBarTint', () => {
  it('暫改 theme-color 觸發重新取樣，下一幀還原為原色', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#020617';
    document.head.appendChild(meta);

    resampleStatusBarTint();
    expect(meta.content).not.toBe('#020617');
    frames.forEach((cb) => cb(0));
    expect(meta.content).toBe('#020617');
    meta.remove();
    vi.restoreAllMocks();
  });
});

describe('狀態列色條 CSS 契約（iOS 26+ 取樣頂端 fixed 不透明元素）', () => {
  const css = readFileSync(resolve(__dirname, '../../index.css'), 'utf-8');
  const rule = /\.status-bar-tint \{([^}]+)\}/.exec(css)?.[1] ?? '';

  it('色條為最上層、不透明主題底色、fixed 置頂', () => {
    expect(rule).toMatch(/position: fixed/);
    expect(rule).toMatch(/top: 0/);
    expect(rule).toMatch(/z-index: 70/);
    expect(rule).toMatch(/background-color: rgb\(var\(--color-background\)\)/);
  });

  it('已安裝行動版（status-bar-style=default 時 safe-area 為 0）仍有可取樣高度', () => {
    expect(css).toMatch(
      /html\[data-display-mode='standalone'\] \{\s*--status-bar-tint-height: max\(env\(safe-area-inset-top, 0px\), 12px\);/,
    );
  });
});
