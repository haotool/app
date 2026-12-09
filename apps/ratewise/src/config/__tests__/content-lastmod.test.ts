import { describe, expect, it } from 'vitest';
import { getContentLastmod } from '../seo-metadata';
import { CONTENT_LASTMOD_POLICY } from '../seo-lastmod-policy';

describe('getContentLastmod', () => {
  it('未注入 build map 時退回 seo-lastmod-policy 的 fallbackDate', () => {
    expect(getContentLastmod('/faq/')).toBe(CONTENT_LASTMOD_POLICY['/faq/'].fallbackDate);
  });

  it('路徑正規化：缺少前後斜線仍對應同一頁，根路徑為 /', () => {
    expect(getContentLastmod('faq')).toBe(getContentLastmod('/faq/'));
    expect(getContentLastmod('/')).toBe(CONTENT_LASTMOD_POLICY['/'].fallbackDate);
  });

  it('完整 canonical URL 轉成站內路徑後查詢', () => {
    expect(getContentLastmod('https://app.haotool.org/ratewise/faq/')).toBe(
      getContentLastmod('/faq/'),
    );
  });

  it('未知路徑回傳 YYYY-MM-DD 日期而非完整時間戳', () => {
    expect(getContentLastmod('/no-such-page/')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
