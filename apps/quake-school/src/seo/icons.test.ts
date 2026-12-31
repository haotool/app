/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../..');
const template = readFileSync(resolve(root, 'index.html'), 'utf8');
const head = new DOMParser().parseFromString(template, 'text/html').head;

describe('地震小學堂頁面圖示', () => {
  it.each(['icon', 'apple-touch-icon'])(
    '%s 僅宣告一次，且 Vite 能從本站 public 解析檔案',
    (rel) => {
      const links = head.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`);
      expect(links).toHaveLength(1);
      const href = links[0]?.getAttribute('href') ?? '';
      expect(href).toMatch(/^\/icons\/[\w-]+\.(svg|png)$/);
      const icon = readFileSync(resolve(root, 'public', href.slice(1)));
      if (rel === 'apple-touch-icon') {
        expect(icon.toString('ascii', 1, 4)).toBe('PNG');
        expect(links[0]?.getAttribute('sizes')).toBe(
          `${icon.readUInt32BE(16)}x${icon.readUInt32BE(20)}`,
        );
      } else {
        expect(icon.toString()).toContain('<svg');
      }
    },
  );
});
