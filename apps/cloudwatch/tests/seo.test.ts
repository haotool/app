import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE_CONFIG } from '../app.config.mjs';

describe('Cloudwatch 公開 SEO 資源', () => {
  it('sitemap 以正式網址提供繁中與預設語系連結', () => {
    const xml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
    expect(xml).toContain(`<loc>${SITE_CONFIG.url}</loc>`);
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    const links = xml.match(/<xhtml:link\b[^>]*>/g) ?? [];
    expect(links).toHaveLength(2);
    for (const language of ['zh-TW', 'x-default']) {
      const link = links.find((tag) => tag.includes(`hreflang="${language}"`));
      expect(link).toContain('rel="alternate"');
      expect(link).toContain(`href="${SITE_CONFIG.url}"`);
    }
  });

  it('robots 明列 GPTBot 並指向同一份 sitemap', () => {
    const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
    expect(robots).toMatch(/^User-agent: GPTBot$/m);
    expect(robots).toContain(`Sitemap: ${SITE_CONFIG.url}sitemap.xml`);
  });
});
