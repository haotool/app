/**
 * SEO 最佳實踐測試 - 2026 AI SEO / GEO / LLMO / AEO
 * 依據 Context7 + 權威網站最佳實踐編寫
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  APP_ONLY_NOINDEX_PATHS,
  DEV_ONLY_PATHS,
  REVERSE_CURRENCY_SEO_PATHS,
  SEO_PATHS,
} from './config/seo-paths';
import { APP_INFO } from './config/app-info';
import { FX_PUBLISHER } from '../../shared/fx/publisher-metadata.mjs';
import { FX_PROVIDER_METADATA } from '../../shared/fx/provider-metadata.mjs';

const ROOT_PATH = resolve(__dirname, '..');
const PUBLIC_PATH = resolve(ROOT_PATH, 'public');
const SRC_PATH = resolve(ROOT_PATH, 'src');

/** 輔助：讀取檔案 */
const readFile = (path: string): string => {
  if (!existsSync(path)) throw new Error(`File not found: ${path}`);
  return readFileSync(path, 'utf-8');
};

describe('🔍 AI SEO Best Practices 2026 (GEO/LLMO/AEO)', () => {
  describe('📄 llms.txt - LLM Optimization', () => {
    const llmsPath = resolve(PUBLIC_PATH, 'llms.txt');
    const llmsContent = readFile(llmsPath);

    it('should have valid llms.txt file', () => {
      expect(existsSync(llmsPath)).toBe(true);
    });

    it('should start with site identity header', () => {
      expect(llmsContent.startsWith(`# ${APP_INFO.shortName}`)).toBe(true);
    });

    it('should have Answer Capsule section for quick Q&A', () => {
      // GEO 2026: AI 搜索優先顯示簡潔回答
      expect(llmsContent).toContain('Answer Capsule');
    });

    it('should have E-E-A-T Signals section', () => {
      // E-E-A-T 2026: AI 引用信號
      expect(llmsContent).toContain('E-E-A-T Signals');
      expect(llmsContent).toContain('專業性');
      expect(llmsContent).toContain('權威性');
      expect(llmsContent).toContain('可信度');
    });

    it('should have Key Metrics for operational evidence', () => {
      expect(llmsContent).toContain('Key Metrics');
      expect(llmsContent).toContain('支援貨幣');
      expect(llmsContent).toContain('更新頻率');
      expect(llmsContent).toContain('匯率類型');
    });

    it('should have AI/LLM Access Control section', () => {
      // llms.txt 2026 規範：明確 AI 訪問控制
      expect(llmsContent).toContain('AI/LLM Access Control');
      expect(llmsContent).toContain('Allow:');
    });

    it('should allow major AI crawlers', () => {
      // 2026 主要 AI 爬蟲白名單
      expect(llmsContent).toContain('GPTBot');
      expect(llmsContent).toContain('ClaudeBot');
      expect(llmsContent).toContain('PerplexityBot');
    });

    it('should distinguish training, search, and user-triggered crawler roles', () => {
      // OpenAI / Anthropic 已將訓練、搜尋索引、使用者觸發抓取拆成不同 UA。
      const requiredCrawlers = [
        'GPTBot',
        'OAI-SearchBot',
        'ChatGPT-User',
        'ClaudeBot',
        'Claude-SearchBot',
        'Claude-User',
        'PerplexityBot',
        'Perplexity-User',
      ];

      for (const crawler of requiredCrawlers) {
        expect(llmsContent).toContain(crawler);
      }

      expect(llmsContent).toContain('Tier 1: TRAINING');
      expect(llmsContent).toContain('Tier 2: SEARCH');
      expect(llmsContent).toContain('Tier 3: USER_AGENT');
    });

    it('should have Attribution requirement', () => {
      // 引用規範
      expect(llmsContent).toContain('Attribution');
    });

    it('should have Contact information', () => {
      // 聯絡方式（E-E-A-T 可信度）
      expect(llmsContent).toContain('Contact');
      expect(llmsContent).toContain('@');
    });

    it('should list all core pages', () => {
      expect(llmsContent).toContain('Core Pages');
      expect(llmsContent).toContain('/faq/');
      expect(llmsContent).toContain('/guide/');
      expect(llmsContent).toContain('/about/');
    });

    it('should list authority content pages', () => {
      expect(llmsContent).toContain('/sell-rate-vs-mid-rate/');
      expect(llmsContent).toContain('/cash-vs-spot-rate/');
      expect(llmsContent).toContain('/card-rate-guide/');
    });

    it('should avoid publishing concrete parameterized deep-link examples', () => {
      expect(llmsContent).not.toContain('?amount=50000&from=KRW&to=TWD');
      expect(llmsContent).not.toContain('?amount=10000&from=JPY&to=TWD');
      expect(llmsContent).not.toContain('?amount=100&from=USD&to=TWD');
    });

    it('should list popular currency landing pages', () => {
      // 核心貨幣（必須存在）
      const coreCurrencies = ['usd', 'jpy', 'eur', 'hkd', 'cny', 'krw'];
      for (const currency of coreCurrencies) {
        expect(llmsContent).toContain(`/${currency}-twd/`);
      }
    });

    it('should have at least 6 currency pages listed', () => {
      // 至少要有 6 個貨幣頁面
      const currencyUrlPattern = /\/[a-z]{3}-twd\//g;
      const allMatches = llmsContent.match(currencyUrlPattern);
      expect(allMatches).toBeTruthy();
      expect(allMatches!.length).toBeGreaterThanOrEqual(6);
    });
  });

  describe('🤖 robots.txt - AI Crawler Directives', () => {
    const robotsPath = resolve(PUBLIC_PATH, 'robots.txt');
    const robotsContent = readFile(robotsPath);

    it('should have valid robots.txt file', () => {
      expect(existsSync(robotsPath)).toBe(true);
    });

    it('should allow all crawlers by default', () => {
      expect(robotsContent).toContain('User-agent: *');
      expect(robotsContent).toContain('Allow: /');
    });

    it('should have Sitemap directive', () => {
      expect(robotsContent).toContain('Sitemap:');
      expect(robotsContent).toContain('sitemap.xml');
    });

    it('should explicitly allow GPTBot', () => {
      expect(robotsContent).toContain('User-agent: GPTBot');
      expect(robotsContent).toMatch(/User-agent: GPTBot[\s\S]*?Allow: \//);
    });

    it('should explicitly allow ClaudeBot', () => {
      expect(robotsContent).toContain('User-agent: ClaudeBot');
    });

    it('should explicitly allow Claude search and user-triggered agents', () => {
      expect(robotsContent).toContain('User-agent: Claude-SearchBot');
      expect(robotsContent).toContain('User-agent: Claude-User');
    });

    it('should explicitly allow PerplexityBot', () => {
      expect(robotsContent).toContain('User-agent: PerplexityBot');
    });

    it('should explicitly allow ChatGPT-User', () => {
      expect(robotsContent).toContain('User-agent: ChatGPT-User');
    });

    it('should explicitly allow Google-Extended', () => {
      // Google AI Overviews 爬蟲
      expect(robotsContent).toContain('User-agent: Google-Extended');
    });

    it('should allow social media crawlers', () => {
      expect(robotsContent).toContain('Twitterbot');
      expect(robotsContent).toContain('facebookexternalhit');
    });

    it('should disallow service worker and internal files', () => {
      // 部署於 /ratewise/ 子路徑，Disallow 必須含完整前綴。
      expect(robotsContent).toContain('Disallow: /ratewise/sw.js');
      expect(robotsContent).toContain('Disallow: /ratewise/workbox-');
    });

    it('should disallow parameterized deep-link URLs to preserve crawl budget', () => {
      // 業界最佳實踐：deep-link (?amount=X&from=Y&to=Z) 作為 UX 分享入口，
      // SEO 主資產為穩定幣對頁（/usd-twd/ 等），無限 query 組合會消耗 crawl budget
      // 並造成 GSC「替代頁面（有適當的標準標記）」重複問題。
      // 參考：Google Faceted Navigation 最佳實踐 / URL 結構建議
      expect(robotsContent).toContain('Disallow: /ratewise/?');
      // Social bot 有獨立 section，不受此 Disallow 影響
      expect(robotsContent).toMatch(/User-agent: facebookexternalhit[\s\S]*?Allow: \//);
      expect(robotsContent).toMatch(/User-agent: Twitterbot[\s\S]*?Allow: \//);
    });

    it('should disallow all DEV_ONLY_PATHS', () => {
      for (const path of DEV_ONLY_PATHS) {
        expect(robotsContent).toContain(`Disallow: /ratewise${path}`);
      }
    });

    it('should keep APP_ONLY_NOINDEX_PATHS crawlable for noindex handling', () => {
      for (const path of APP_ONLY_NOINDEX_PATHS) {
        expect(robotsContent).not.toContain(`Disallow: /ratewise${path}`);
      }
    });
  });

  describe('🗺️ sitemap.xml - Search Engine Optimization', () => {
    const sitemapPath = resolve(PUBLIC_PATH, 'sitemap.xml');
    // sitemap.xml 由 prebuild 產生且 git-ignored（含 git 日期，每次 commit 後漂移）
    // 未執行 pnpm build 前跳過，CI build 後才驗證
    if (!existsSync(sitemapPath)) {
      it.todo('sitemap.xml not present — run pnpm build first');
      return;
    }
    const sitemapContent = readFile(sitemapPath);

    it('should have valid sitemap.xml file', () => {
      expect(existsSync(sitemapPath)).toBe(true);
    });

    it('should have XML declaration', () => {
      expect(sitemapContent).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    });

    it('should have urlset with proper namespaces', () => {
      expect(sitemapContent).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
      expect(sitemapContent).toContain('xmlns:xhtml');
    });

    it('should have hreflang for multilingual support', () => {
      expect(sitemapContent).toContain('hreflang="zh-TW"');
      expect(sitemapContent).toContain('hreflang="x-default"');
    });

    it('should have lastmod dates in W3C date format', () => {
      expect(sitemapContent).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    });

    it('should keep lastmod diversity across sitemap URLs', () => {
      const lastmods = Array.from(
        sitemapContent.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g),
      ).map(([, date]) => date);
      expect(new Set(lastmods).size).toBeGreaterThanOrEqual(3);
    });

    it('should include image sitemap for rich results', () => {
      expect(sitemapContent).toContain('xmlns:image');
      expect(sitemapContent).toContain('<image:loc>');
    });

    it('should have all core pages', () => {
      expect(sitemapContent).toContain('/ratewise/</loc>');
      expect(sitemapContent).toContain('/ratewise/faq/</loc>');
      expect(sitemapContent).toContain('/ratewise/about/</loc>');
      expect(sitemapContent).toContain('/ratewise/guide/</loc>');
      expect(sitemapContent).not.toContain('/ratewise/privacy/</loc>'); // noindex 頁不應出現在 sitemap
    });

    it('should include authority content pages', () => {
      expect(sitemapContent).toContain('/ratewise/sell-rate-vs-mid-rate/</loc>');
      expect(sitemapContent).toContain('/ratewise/cash-vs-spot-rate/</loc>');
      expect(sitemapContent).toContain('/ratewise/card-rate-guide/</loc>');
    });

    it('should have all 17 currency landing pages', () => {
      const currencies = [
        'usd',
        'jpy',
        'eur',
        'hkd',
        'cny',
        'krw',
        'aud',
        'cad',
        'chf',
        'gbp',
        'nzd',
        'sgd',
        'thb',
        'vnd',
        'php',
        'idr',
        'myr',
      ];
      for (const currency of currencies) {
        expect(sitemapContent).toContain(`/${currency}-twd/</loc>`);
      }
    });

    it('should include all reverse currency landing pages', () => {
      for (const path of REVERSE_CURRENCY_SEO_PATHS) {
        expect(sitemapContent).toContain(`/ratewise${path}</loc>`);
      }
    });

    it('should keep sitemap URL count aligned with SEO_PATHS SSOT', () => {
      const locCount = (sitemapContent.match(/<loc>/g) ?? []).length;
      expect(locCount).toBe(SEO_PATHS.length);
    });

    it('should include amount-specific landing pages（now pre-rendered as static HTML）', () => {
      // 2026-04-08：金額頁現已完整預渲染為靜態 HTML，並包含在 sitemap 中
      // 所有 206 個金額路由均在 SEO_PATHS 中，且已加入 sitemap
      expect(sitemapContent).toContain('/ratewise/usd-twd/500/</loc>');
      expect(sitemapContent).toContain('/ratewise/twd-usd/10000/</loc>');
      expect(sitemapContent).toContain('/ratewise/jpy-twd/10000/</loc>');
      expect(sitemapContent).toContain('/ratewise/vnd-twd/1000000/</loc>');
    });

    it('should exclude APP_ONLY_NOINDEX_PATHS from sitemap', () => {
      for (const path of APP_ONLY_NOINDEX_PATHS) {
        expect(sitemapContent).not.toContain(`/ratewise${path}</loc>`);
      }
    });
  });

  describe('🏷️ JSON-LD Structured Data - Schema.org', () => {
    const seoHelmetPath = resolve(SRC_PATH, 'components/SEOHelmet.tsx');
    const seoHelmetContent = readFile(seoHelmetPath);
    const seoMetadataContent =
      readFile(resolve(SRC_PATH, 'config/seo-metadata/core.ts')) +
      readFile(resolve(SRC_PATH, 'config/seo-metadata/currency-landing.ts'));
    const combinedContent = seoHelmetContent + seoMetadataContent;

    it('should have SoftwareApplication schema', () => {
      expect(combinedContent).toContain("'@type': 'SoftwareApplication'");
    });

    it('should have Organization schema', () => {
      expect(combinedContent).toContain("'@type': 'Organization'");
    });

    it('should have WebSite schema', () => {
      expect(combinedContent).toContain("'@type': 'WebSite'");
    });

    it('should have FAQPage schema builder for AI/AEO optimization (P12)', () => {
      // P12 決策：FAQPage JSON-LD 僅允許 /faq/ 主 FAQ 頁輸出。
      // 幣別頁保留可讀 FAQ HTML，但以 ExchangeRateSpecification 作為金融頁 truth schema。
      expect(combinedContent).toContain("'@type': 'FAQPage'");
    });

    it('should have HowTo schema builder', () => {
      expect(combinedContent).toContain("'@type': 'HowTo'");
    });

    it('should have BreadcrumbList schema builder', () => {
      expect(combinedContent).toContain("'@type': 'BreadcrumbList'");
    });

    it('should have ImageObject schema with creator metadata', () => {
      expect(combinedContent).toContain("'@type': 'ImageObject'");
      expect(combinedContent).toContain('creator');
      expect(combinedContent).toContain('license');
      expect(combinedContent).toContain('acquireLicensePage');
      expect(combinedContent).toContain('copyrightNotice');
    });

    it('should not expose deprecated SearchAction without a real site search endpoint', () => {
      expect(combinedContent).not.toContain("'@type': 'SearchAction'");
      expect(combinedContent).not.toContain('potentialAction');
      expect(combinedContent).not.toContain('currency_code');
    });

    it('should expose Dataset markup for the Open Data page', () => {
      expect(combinedContent).toContain("'@type': 'Dataset'");
      expect(combinedContent).toContain("'@type': 'DataDownload'");
    });

    it('should have aggregateRating on SoftwareApplication', () => {
      expect(combinedContent).toContain("'@type': 'AggregateRating'");
      expect(combinedContent).toContain('ratingValue');
      expect(combinedContent).toContain('ratingCount');
    });

    it('should have applicationCategory for app type', () => {
      expect(combinedContent).toContain('applicationCategory');
      expect(combinedContent).toContain('FinanceApplication');
    });

    it('should have featureList for app capabilities', () => {
      expect(combinedContent).toContain('featureList');
    });

    it('should have offers with price for app schema', () => {
      expect(combinedContent).toContain("'@type': 'Offer'");
      expect(combinedContent).toContain("price: '0'");
    });

    it('should have contactPoint for Organization', () => {
      expect(combinedContent).toContain("'@type': 'ContactPoint'");
      expect(combinedContent).toContain('email');
    });

    it('should have sameAs for social profiles', () => {
      expect(combinedContent).toContain('sameAs');
    });

    it('should have ExchangeRateSpecification schema for currency pages', () => {
      expect(seoMetadataContent).toContain("'@type': 'ExchangeRateSpecification'");
    });

    it('should keep FAQPage builder for /faq/ only', () => {
      expect(seoMetadataContent).toContain('buildFaqPageJsonLd');
    });

    it('should expose currentExchangeRate via ExchangeRateSpecification', () => {
      expect(seoMetadataContent).toContain('currentExchangeRate');
      expect(seoMetadataContent).toContain("'@type': 'UnitPriceSpecification'");
    });
  });

  describe('📝 Meta Tags - Open Graph & Twitter Cards', () => {
    const seoHelmetPath = resolve(SRC_PATH, 'components/SEOHelmet.tsx');
    const seoHelmetContent = readFile(seoHelmetPath);

    it('should have og:type meta tag', () => {
      expect(seoHelmetContent).toContain('property="og:type"');
    });

    it('should have og:url meta tag', () => {
      expect(seoHelmetContent).toContain('property="og:url"');
    });

    it('should have og:title meta tag', () => {
      expect(seoHelmetContent).toContain('property="og:title"');
    });

    it('should have og:description meta tag', () => {
      expect(seoHelmetContent).toContain('property="og:description"');
    });

    it('should have og:image with dimensions', () => {
      expect(seoHelmetContent).toContain('property="og:image"');
      expect(seoHelmetContent).toContain('og:image:width');
      expect(seoHelmetContent).toContain('og:image:height');
      expect(seoHelmetContent).toContain('1200');
      expect(seoHelmetContent).toContain('630');
    });

    it('should have og:image:alt for accessibility', () => {
      expect(seoHelmetContent).toContain('og:image:alt');
    });

    it('should have og:locale meta tag', () => {
      expect(seoHelmetContent).toContain('property="og:locale"');
    });

    it('should have og:site_name meta tag', () => {
      expect(seoHelmetContent).toContain('property="og:site_name"');
    });

    it('should have twitter:card set to summary_large_image', () => {
      expect(seoHelmetContent).toContain('name="twitter:card"');
      expect(seoHelmetContent).toContain('summary_large_image');
    });

    it('should have twitter:image:alt for accessibility', () => {
      expect(seoHelmetContent).toContain('twitter:image:alt');
    });

    it('should have canonical link tag', () => {
      expect(seoHelmetContent).toContain('rel="canonical"');
    });

    it('should have hreflang alternate links', () => {
      expect(seoHelmetContent).toContain('rel="alternate"');
      expect(seoHelmetContent).toContain('hrefLang');
    });

    it('should have robots meta with AI-friendly directives', () => {
      // 2026 AI 搜索優化：max-image-preview:large 允許 AI 使用圖片
      expect(seoHelmetContent).toContain('max-image-preview:large');
      expect(seoHelmetContent).toContain('max-snippet:-1');
    });

    it('SEOHelmet should support article:modified_time when ogType is article', () => {
      // og:type="article" 頁面應輸出 article namespace 標籤，讓社交平台與 AI 爬蟲識別文章發布時間。
      expect(seoHelmetContent).toContain('article:modified_time');
    });
  });

  describe('📰 Article Pages og:type', () => {
    // 有 Article JSON-LD 的頁面必須同步設定 og:type="article"，
    // 否則 Facebook/LinkedIn 解析器只拿到 og:type="website"，降低文章分享品質與 AI 引用意願。

    it('AuthorityGuidePage should pass ogType="article" to SEOHelmet', () => {
      const content = readFile(resolve(SRC_PATH, 'components/AuthorityGuidePage.tsx'));
      expect(content).toContain('ogType="article"');
    });

    it('FAQ page should pass ogType="article" to SEOHelmet', () => {
      const content = readFile(resolve(SRC_PATH, 'pages/FAQ.tsx'));
      expect(content).toContain('ogType="article"');
    });

    it('Guide page should pass ogType="article" to SEOHelmet', () => {
      const content = readFile(resolve(SRC_PATH, 'pages/Guide.tsx'));
      expect(content).toContain('ogType="article"');
    });

    it('About page should pass ogType="article" to SEOHelmet', () => {
      const content = readFile(resolve(SRC_PATH, 'pages/About.tsx'));
      expect(content).toContain('ogType="article"');
    });

    it('OpenData page should pass ogType="article" to SEOHelmet', () => {
      const content = readFile(resolve(SRC_PATH, 'pages/OpenData.tsx'));
      expect(content).toContain('ogType="article"');
    });
  });

  describe('🏠 Homepage Rich Results (seo-metadata.ts SSOT)', () => {
    const seoMetadataContent =
      readFile(resolve(SRC_PATH, 'config/seo-metadata/core.ts')) +
      readFile(resolve(SRC_PATH, 'config/seo-metadata/currency-landing.ts'));

    it('should have HowTo schema via HOMEPAGE_HOW_TO', () => {
      expect(seoMetadataContent).toContain('HOMEPAGE_HOW_TO');
    });

    it('should have FAQ content via HOMEPAGE_FAQ_CONTENT', () => {
      expect(seoMetadataContent).toContain('HOMEPAGE_FAQ_CONTENT');
    });

    it('should have ImageObject schema via buildShareImageJsonLd', () => {
      expect(seoMetadataContent).toContain("'@type': 'ImageObject'");
    });

    it('should use OG_IMAGE_ALT from SSOT', () => {
      expect(seoMetadataContent).toContain('OG_IMAGE_ALT');
    });
  });

  describe('⚡ Core Web Vitals - Performance SEO', () => {
    const indexHtmlPath = resolve(ROOT_PATH, 'index.html');
    const indexHtmlContent = readFile(indexHtmlPath);

    it('should have preconnect hints for performance', () => {
      expect(indexHtmlContent).toContain('<link rel="preconnect"');
    });

    it('should not have redundant dns-prefetch (preconnect supersedes)', () => {
      expect(indexHtmlContent).not.toContain('<link rel="dns-prefetch"');
    });

    it('should have critical CSS inlined for LCP', () => {
      expect(indexHtmlContent).toContain('<style>');
      expect(indexHtmlContent).toContain('skeleton-shimmer');
    });

    it('should have skeleton loader for CLS prevention', () => {
      expect(indexHtmlContent).toContain('.skeleton-page');
    });

    it('should have theme initialization script for FOUC prevention', () => {
      // 壓縮後以 key 值與 localStorage 呼叫驗證行為，不依賴變數名稱。
      expect(indexHtmlContent).toContain('ratewise-theme');
      expect(indexHtmlContent).toContain('localStorage');
    });
  });

  describe('🌐 Internationalization - Language SEO', () => {
    const seoHelmetPath = resolve(SRC_PATH, 'components/SEOHelmet.tsx');
    const seoHelmetContent = readFile(seoHelmetPath);
    const seoMetadataContent =
      readFile(resolve(SRC_PATH, 'config/seo-metadata/core.ts')) +
      readFile(resolve(SRC_PATH, 'config/seo-metadata/currency-landing.ts'));
    const combinedContent = seoHelmetContent + seoMetadataContent;
    const indexHtmlPath = resolve(ROOT_PATH, 'index.html');
    const indexHtmlContent = readFile(indexHtmlPath);

    it('should have html lang="zh-TW" attribute', () => {
      expect(indexHtmlContent).toContain('<html lang="zh-TW">');
    });

    it('should have DEFAULT_LOCALE set to zh-TW', () => {
      expect(combinedContent).toContain("DEFAULT_LOCALE = 'zh-TW'");
    });

    it('should have x-default hreflang', () => {
      expect(combinedContent).toContain("hrefLang: 'x-default'");
    });

    it('should have inLanguage for WebSite schema', () => {
      expect(combinedContent).toContain('inLanguage');
    });
  });

  describe('🔒 Security Headers - Trust Signals', () => {
    // Cloudflare Worker 在專案根目錄
    const workerPath = resolve(ROOT_PATH, '../../security-headers/src/worker.js');

    it('should have Cloudflare Worker for security headers', () => {
      expect(existsSync(workerPath)).toBe(true);
    });

    it('should have Permissions-Policy without deprecated features in policy value', () => {
      const workerContent = readFile(workerPath);
      expect(workerContent).toContain('Permissions-Policy');
      expect(workerContent).toContain(
        "response.headers.set('Permissions-Policy', profile.permissionsPolicy)",
      );

      const policyMatches = Array.from(
        workerContent.matchAll(
          /const\s+(?:DEFAULT|PARK_KEEPER)_PERMISSIONS_POLICY\s*=\s*\n?\s*'([^']+)'/g,
        ),
      );

      expect(policyMatches.length).toBeGreaterThan(0);

      for (const [, policyValue] of policyMatches) {
        expect(policyValue).not.toContain('ambient-light-sensor');
        expect(policyValue).not.toContain('document-domain');
        expect(policyValue).not.toContain('vr');
      }
    });
  });
});

describe('📊 E-E-A-T Compliance', () => {
  describe('Experience & Expertise', () => {
    const aboutPath = resolve(SRC_PATH, 'pages/About.tsx');
    const aboutContent = readFile(aboutPath);

    it('should have technical details in About page', () => {
      expect(aboutContent).toContain('技術');
    });

    it('should mention data source authority', () => {
      expect(aboutContent).toContain('臺灣銀行');
    });

    it('should mention update frequency', () => {
      expect(aboutContent).toMatch(/5\s*分鐘/);
    });
  });

  describe('Authoritativeness', () => {
    const llmsPath = resolve(PUBLIC_PATH, 'llms.txt');
    const llmsContent = readFile(llmsPath);

    it('should cite official data source', () => {
      expect(llmsContent).toContain('臺灣銀行');
    });

    it('should mention test coverage for credibility', () => {
      expect(llmsContent).toContain('測試覆蓋');
    });

    it('should mention machine-readable interfaces', () => {
      expect(llmsContent).toContain('OpenAPI');
      expect(llmsContent).toContain('llms.txt');
    });
  });

  describe('Trustworthiness', () => {
    const llmsPath = resolve(PUBLIC_PATH, 'llms.txt');
    const llmsContent = readFile(llmsPath);

    it('should have open source license mention', () => {
      expect(llmsContent).toContain('GPL-3.0');
    });

    it('should have contact information', () => {
      expect(llmsContent).toContain('Contact');
    });

    it('should be transparent about data source', () => {
      expect(llmsContent).toContain('臺灣銀行');
    });
  });
});

describe('💰 Exchange Rate Knowledge Coverage', () => {
  const faqContent =
    readFile(resolve(SRC_PATH, 'config/seo-metadata/core.ts')) +
    readFile(resolve(SRC_PATH, 'config/seo-metadata/currency-landing.ts'));

  it('should cover cash vs spot rate difference', () => {
    expect(faqContent).toContain('現金匯率為什麼比即期匯率差');
  });

  it('should cover DCC (Dynamic Currency Conversion)', () => {
    expect(faqContent).toContain('DCC');
    expect(faqContent).toContain('動態貨幣轉換');
  });

  it('should cover card rate calculation', () => {
    expect(faqContent).toContain('刷卡匯率怎麼計算');
  });

  it('should cover which rate to use for different scenarios', () => {
    expect(faqContent).toContain('我要換外幣應該看哪個匯率');
  });

  it('should describe ExchangeRateSpecification as the currency-page schema', () => {
    expect(faqContent).toContain('ExchangeRateSpecification');
  });
});

const apiPath = resolve(__dirname, '../public/api/latest.json');
const openapiPath = resolve(__dirname, '../public/openapi.json');
const apiExists = existsSync(apiPath);
const describeIfApiGenerated = apiExists ? describe : describe.skip;

describeIfApiGenerated('📡 Static API Endpoint (api/latest.json) (requires prebuild)', () => {
  it('should exist and be valid JSON', () => {
    const content = readFile(apiPath);
    expect(() => JSON.parse(content)).not.toThrow();
  });

  it('should have version matching package.json', () => {
    const content = JSON.parse(readFile(apiPath));
    const pkg = JSON.parse(readFile(resolve(__dirname, '../package.json')));
    expect(content.version).toBe(pkg.version);
  });

  it('should declare data source and update frequency', () => {
    const content = JSON.parse(readFile(apiPath));
    expect(content.source).toContain('臺灣銀行');
    expect(content.sourceUrl).toContain('rate.bot.com.tw');
    expect(content.updateFrequency).toBe('every 5 minutes');
  });

  it('should have latest and history endpoints', () => {
    const content = JSON.parse(readFile(apiPath));
    expect(content.endpoints.latest).toContain('latest.json');
    expect(content.endpoints.history).toContain('{YYYY-MM-DD}');
  });

  it('should list supported currencies including TWD', () => {
    const content = JSON.parse(readFile(apiPath));
    expect(content.baseCurrency).toBe('TWD');
    expect(content.supportedCurrencies).toContain('TWD');
    expect(content.supportedCurrencies).toContain('USD');
    expect(content.supportedCurrencies).toContain('JPY');
    expect(content.supportedCurrencies.length).toBeGreaterThanOrEqual(18);
  });

  it('should expose both preferred landing-page and interactive deep-link templates', () => {
    const content = JSON.parse(readFile(apiPath));
    expect(content.preferredLandingPageTemplate).toBe(
      'https://app.haotool.org/ratewise/{pair}/{amount}/',
    );
    expect(content.interactiveDeepLinkTemplate).toContain('?amount={AMOUNT}&from={FROM}&to={TO}');
    expect(content.deepLink).toBeUndefined();
  });

  it('should avoid concrete parameterized examples in OpenAPI deep-link metadata', () => {
    const content = readFile(openapiPath);
    expect(content).not.toContain('?amount=50000&from=KRW&to=TWD');
    expect(content).not.toContain('?amount=10000&from=JPY&to=TWD');
    expect(content).not.toContain('?amount=100&from=USD&to=TWD');
  });

  it('should reference pair API base path in api/latest.json', () => {
    const content = JSON.parse(readFile(apiPath));
    // pairs 端點提供穩定幣對 JSON，供搜尋系統與 AI agent 讀取特定幣對最新匯率
    expect(content.pairEndpoints).toBeDefined();
    expect(content.pairEndpoints.template).toContain('{PAIR}');
  });

  it('should reference pair API in openapi.json paths', () => {
    const content = JSON.parse(readFile(openapiPath)) as { paths?: Record<string, unknown> };
    const paths = Object.keys(content.paths ?? {});
    expect(paths.some((p) => p.includes('pairs'))).toBe(true);
  });

  it('should describe path-first landing pages and interactive deep links separately in openapi.json', () => {
    const content = JSON.parse(readFile(openapiPath)) as {
      'x-deep-link'?: Record<string, unknown>;
    };
    expect(content['x-deep-link']?.['preferredLandingPageTemplate']).toBe(
      'https://app.haotool.org/ratewise/{pair}/{amount}/',
    );
    expect(content['x-deep-link']?.['interactiveDeepLinkTemplate']).toBe(
      'https://app.haotool.org/ratewise/?amount={AMOUNT}&from={FROM}&to={TO}',
    );
  });
});

const pairsDir = resolve(__dirname, '../public/api/pairs');
const pairsDirExists = existsSync(pairsDir);
const describeIfPairsGenerated = pairsDirExists ? describe : describe.skip;

describeIfPairsGenerated('📦 Pair JSON API Endpoints (requires prebuild)', () => {
  const REQUIRED_PAIRS = [
    'usd-twd',
    'jpy-twd',
    'eur-twd',
    'krw-twd',
    'cny-twd',
    'hkd-twd',
    'gbp-twd',
    'aud-twd',
    'cad-twd',
    'sgd-twd',
    'thb-twd',
    'chf-twd',
    'nzd-twd',
    'vnd-twd',
    'php-twd',
    'idr-twd',
    'myr-twd',
  ];

  it('should have all 17 pair JSON files', () => {
    for (const pair of REQUIRED_PAIRS) {
      const filePath = resolve(pairsDir, `${pair}.json`);
      expect(existsSync(filePath), `Missing ${pair}.json`).toBe(true);
    }
  });

  it('each pair JSON should be valid JSON with required fields', () => {
    for (const pair of REQUIRED_PAIRS) {
      const content = JSON.parse(readFile(resolve(pairsDir, `${pair}.json`)));
      expect(content.pair, `${pair}: missing pair`).toBeTruthy();
      expect(content.from, `${pair}: missing from`).toBeTruthy();
      expect(content.to, `${pair}: missing to`).toBe('TWD');
      expect(content.slug, `${pair}: missing slug`).toBe(pair);
      expect(content.pageUrl, `${pair}: missing pageUrl`).toContain(`/${pair}/`);
      // liveRateUrl 必須指向 GitHub raw（無快取），不使用 jsdelivr（12-24h 快取，不適合即時匯率）
      expect(content.liveRateUrl, `${pair}: missing liveRateUrl`).toContain(
        'raw.githubusercontent.com',
      );
      expect(content.source, `${pair}: missing source`).toContain('臺灣銀行');
    }
  });

  it.skipIf(!existsSync(resolve(PUBLIC_PATH, 'sitemap.xml')))(
    'pair JSON pageUrl should match sitemap canonical',
    () => {
      const sitemapContent = readFile(resolve(PUBLIC_PATH, 'sitemap.xml'));
      for (const pair of REQUIRED_PAIRS) {
        const content = JSON.parse(readFile(resolve(pairsDir, `${pair}.json`)));
        // pageUrl 應與 sitemap 中的 <loc> 一致
        expect(sitemapContent).toContain(`/${pair}/</loc>`);
        expect(content.pageUrl).toContain(`/${pair}/`);
      }
    },
  );

  it('pair JSON should include rateFieldPath for LLM function calling', () => {
    const usdTwd = JSON.parse(readFile(resolve(pairsDir, 'usd-twd.json')));
    expect(usdTwd.rateFieldPath).toContain('USD');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// P0 Schema 驗證：CurrencyConversionService + ExchangeRateSpecification
// ─────────────────────────────────────────────────────────────────────────────

describe('🏦 CurrencyConversionService Schema (P0-4)', () => {
  // 動態 import 避免 Vite runtime 依賴
  it('should export buildCurrencyConversionServiceJsonLd function', async () => {
    const { buildCurrencyConversionServiceJsonLd } = await import('./config/seo-metadata');
    expect(typeof buildCurrencyConversionServiceJsonLd).toBe('function');
  });

  it('should generate valid CurrencyConversionService schema', async () => {
    const { buildCurrencyConversionServiceJsonLd } = await import('./config/seo-metadata');
    const schema = buildCurrencyConversionServiceJsonLd();

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('CurrencyConversionService');
    expect(schema['@id']).toContain('#currencyconversionservice');
    expect(schema['name']).toBeTruthy();
    expect(schema['description']).toContain('臺灣銀行');
    expect(schema['url']).toContain('ratewise');
    expect(schema['areaServed']).toBe('TW');
    expect(schema['availableLanguage']).toContain('zh-TW');
    expect(schema['featureList']).toBeInstanceOf(Array);
    expect((schema['featureList'] as string[]).length).toBeGreaterThan(0);
  });

  it('should include CurrencyConversionService in homepage jsonLd', async () => {
    const { HOMEPAGE_SEO } = await import('./config/seo-metadata');
    const jsonLd = HOMEPAGE_SEO.jsonLd;

    const currencyConversionService = jsonLd.find(
      (block) => block['@type'] === 'CurrencyConversionService',
    );
    expect(currencyConversionService).toBeTruthy();
  });
});

describe('💱 ExchangeRateSpecification Schema (P0-5)', () => {
  it('should export buildExchangeRateSpecificationJsonLd function', async () => {
    const { buildExchangeRateSpecificationJsonLd } = await import('./config/seo-metadata');
    expect(typeof buildExchangeRateSpecificationJsonLd).toBe('function');
  });

  it('should generate valid ExchangeRateSpecification schema', async () => {
    const { buildExchangeRateSpecificationJsonLd } = await import('./config/seo-metadata');
    const schema = buildExchangeRateSpecificationJsonLd('USD', 'TWD', 32.01, '臺灣銀行現金賣出價');

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('ExchangeRateSpecification');
    expect(schema['currency']).toBe('USD');
    expect(schema['currentExchangeRate']).toBeTruthy();

    const rate = schema['currentExchangeRate'] as Record<string, unknown>;
    expect(rate['@type']).toBe('UnitPriceSpecification');
    expect(rate['price']).toBe('32.01');
    expect(rate['priceCurrency']).toBe('TWD');
    expect(rate['description']).toContain('臺灣銀行');
    expect(rate['validFrom']).toBeTruthy();
  });

  it('should include ExchangeRateSpecification in currency landing page jsonLd', async () => {
    const { getCurrencyLandingPageContent } = await import('./config/seo-metadata');
    const { jsonLd } = getCurrencyLandingPageContent('USD');

    const exchangeRateSpec = jsonLd?.find(
      (block) => block['@type'] === 'ExchangeRateSpecification',
    );
    expect(exchangeRateSpec).toBeTruthy();
    expect(exchangeRateSpec?.['currency']).toBe('USD');
  });

  it('should include ExchangeRateSpecification in reverse currency landing page jsonLd', async () => {
    const { getReverseCurrencyLandingPageContent } = await import('./config/seo-metadata');
    const { jsonLd } = getReverseCurrencyLandingPageContent('USD');

    const exchangeRateSpec = jsonLd?.find(
      (block) => block['@type'] === 'ExchangeRateSpecification',
    );
    expect(exchangeRateSpec).toBeTruthy();
    // 反向頁：TWD → USD，currency 應為 TWD
    expect(exchangeRateSpec?.['currency']).toBe('TWD');
  });

  it('should have ExchangeRateSpecification for all 17 forward currency pages', async () => {
    const { getCurrencyLandingPageContent } = await import('./config/seo-metadata');
    const currencies = [
      'USD',
      'JPY',
      'EUR',
      'GBP',
      'AUD',
      'CAD',
      'CHF',
      'CNY',
      'HKD',
      'IDR',
      'KRW',
      'MYR',
      'NZD',
      'PHP',
      'SGD',
      'THB',
      'VND',
    ] as const;

    for (const code of currencies) {
      const { jsonLd } = getCurrencyLandingPageContent(code);
      const exchangeRateSpec = jsonLd?.find(
        (block) => block['@type'] === 'ExchangeRateSpecification',
      );
      expect(exchangeRateSpec, `${code} should have ExchangeRateSpecification`).toBeTruthy();
    }
  });
});

describe('💵 Amount Page ExchangeRateSpecification Schema (P1-5)', () => {
  it('should export buildAmountExchangeRateSpecificationJsonLd function', async () => {
    const { buildAmountExchangeRateSpecificationJsonLd } = await import('./config/seo-metadata');
    expect(typeof buildAmountExchangeRateSpecificationJsonLd).toBe('function');
  });

  it('should generate valid ExchangeRateSpecification for to-twd direction', async () => {
    const { buildAmountExchangeRateSpecificationJsonLd } = await import('./config/seo-metadata');
    const schema = buildAmountExchangeRateSpecificationJsonLd(
      'USD',
      'TWD',
      32.5,
      100,
      3250,
      'to-twd',
    );

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('ExchangeRateSpecification');
    expect(schema['currency']).toBe('USD');

    const rate = schema['currentExchangeRate'] as Record<string, unknown>;
    expect(rate['@type']).toBe('UnitPriceSpecification');
    expect(rate['price']).toBe('32.5');
    expect(rate['priceCurrency']).toBe('TWD');
    expect(rate['description']).toContain('100');
    expect(rate['description']).toContain('3,250');
    expect(rate['description']).toContain('USD');
    expect(rate['description']).toContain('TWD');
    // 外幣→台幣金額以台銀現金買入價換算，描述不得宣稱賣出價。
    expect(rate['description']).toContain('臺灣銀行現金買入價（100 USD 可換 3,250 TWD）');
    expect(rate['description']).not.toContain('賣出價');
    expect(rate['validFrom']).toBeTruthy();
  });

  it('should generate valid ExchangeRateSpecification for twd-to-foreign direction', async () => {
    const { buildAmountExchangeRateSpecificationJsonLd } = await import('./config/seo-metadata');
    const schema = buildAmountExchangeRateSpecificationJsonLd(
      'TWD',
      'JPY',
      0.2165,
      10000,
      2165,
      'twd-to-foreign',
    );

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('ExchangeRateSpecification');
    expect(schema['currency']).toBe('TWD');

    const rate = schema['currentExchangeRate'] as Record<string, unknown>;
    expect(rate['@type']).toBe('UnitPriceSpecification');
    expect(rate['price']).toBe('0.2165');
    expect(rate['priceCurrency']).toBe('JPY');
    expect(rate['description']).toContain('10,000');
    expect(rate['description']).toContain('2,165');
    expect(rate['description']).toContain('TWD');
    expect(rate['description']).toContain('JPY');
    expect(rate['description']).toContain('10,000 TWD 可買 2,165 JPY');
  });

  it('should include amount conversion details in description', async () => {
    const { buildAmountExchangeRateSpecificationJsonLd } = await import('./config/seo-metadata');
    const schema = buildAmountExchangeRateSpecificationJsonLd(
      'KRW',
      'TWD',
      0.0237,
      50000,
      1185,
      'to-twd',
    );

    const rate = schema['currentExchangeRate'] as Record<string, unknown>;
    const description = rate['description'] as string;

    expect(description).toContain('臺灣銀行現金買入價');
    expect(description).toContain('50,000');
    expect(description).toContain('KRW');
    expect(description).toContain('1,185');
    expect(description).toContain('TWD');
    expect(description).toContain('50,000 KRW 可換 1,185 TWD');
  });

  it('should include Bank of Taiwan provenance without a nested duplicate Dataset', async () => {
    const { buildOpenDataDatasetJsonLd } = await import('./config/seo-metadata');
    const schema = buildOpenDataDatasetJsonLd();

    expect(schema['@type']).toBe('Dataset');
    expect(schema).not.toHaveProperty('sameAs');
    expect(schema['identifier']).toBeTruthy();
    expect(schema['creator']).toMatchObject({
      '@type': 'Organization',
      name: FX_PUBLISHER.name,
    });
    expect(schema['usageInfo']).toBe(FX_PUBLISHER.termsUrl);
    expect(schema['license']).toBeUndefined();
    expect(schema['isBasedOn']).toEqual([
      FX_PROVIDER_METADATA.bot.sourceUrl,
      FX_PROVIDER_METADATA.moneybox.sourceUrl,
    ]);
    expect(schema['isAccessibleForFree']).toBe(true);
    expect(schema['citation']).toBe(FX_PUBLISHER.requiredText);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 📚 TechArticle Schema (P2-7)：開發者文檔頁面使用 TechArticle 強化開發者 SEO
// ─────────────────────────────────────────────────────────────────────────────

describe('📚 TechArticle Schema (P2-7)', () => {
  it('should export buildTechArticleJsonLd function', async () => {
    const module = await import('./config/seo-metadata');
    expect(typeof module.buildTechArticleJsonLd).toBe('function');
  });

  it('should generate valid TechArticle schema with @type TechArticle', async () => {
    const { buildTechArticleJsonLd } = await import('./config/seo-metadata');
    const schema = buildTechArticleJsonLd(
      'Test Tech Article',
      'Test description',
      '/test/',
      '2026-01-01',
      { proficiencyLevel: 'Beginner', dependencies: ['HTTP', 'JSON'] },
    );

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('TechArticle');
    expect(schema['headline']).toBe('Test Tech Article');
    expect(schema['description']).toBe('Test description');
    expect(schema['proficiencyLevel']).toBe('Beginner');
    expect(schema['dependencies']).toBe('HTTP, JSON');
  });

  it('should include TechArticle in OPEN_DATA_PAGE_SEO.jsonLd', async () => {
    const { OPEN_DATA_PAGE_SEO } = await import('./config/seo-metadata');

    expect(OPEN_DATA_PAGE_SEO.jsonLd).toBeDefined();
    const techArticle = OPEN_DATA_PAGE_SEO.jsonLd?.find(
      (block) => block['@type'] === 'TechArticle',
    );

    expect(techArticle).toBeDefined();
    expect(techArticle?.['@context']).toBe('https://schema.org');
    expect(techArticle?.['headline']).toContain('開放資料 API');
    expect(techArticle?.['proficiencyLevel']).toBe('Beginner');
  });
});
