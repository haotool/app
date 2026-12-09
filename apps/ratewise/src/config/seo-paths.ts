/**
 * SEO 路徑配置 - TypeScript mirror
 *
 * 說明：
 * - `../../seo-paths.config.mjs` 供 Node 腳本與建置流程使用
 * - 本檔提供 app runtime 與 TypeScript 型別
 *
 * 兩者必須保持一致，避免 sitemap / prerender / noindex 規則漂移。
 * seoPaths 僅包含 canonical 索引頁。
 * prerenderPaths 僅包含建置期輸出頁。
 * 任意金額路由可訪問，但不自動納入 sitemap。
 */

import { APP_INFO } from './app-info';
import {
  SUPPORTED_CURRENCY_COUNT,
  SUPPORTED_FOREIGN_CURRENCY_COUNT,
} from '../features/ratewise/constants';

export function normalizeSiteUrl(value: string): string {
  const trimmed = value.trim();
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

/** 公開可索引內容頁（9 個）— 含 /seo-tech/ 技術揭露頁（2026-04-06 新增） */
export const CONTENT_SEO_PATHS = [
  '/',
  '/faq/',
  '/about/',
  '/guide/',
  '/sell-rate-vs-mid-rate/',
  '/cash-vs-spot-rate/',
  '/card-rate-guide/',
  '/open-data/',
  '/seo-tech/',
] as const;

/**
 * Lighthouse CI smoke audit paths.
 *
 * Keep this list small enough for PR latency, but canonical and representative:
 * homepage app shell, FAQ structured-data page, and About E-E-A-T page.
 */
export const LIGHTHOUSE_CI_SMOKE_PATHS = ['/', '/faq/', '/about/'] as const;

/** 法律頁：需預渲染，但維持 noindex，不納入 sitemap。 */
export const LEGAL_SSG_PATHS = ['/privacy/'] as const;

export const CURRENCY_SEO_PATHS = [
  '/aud-twd/',
  '/cad-twd/',
  '/chf-twd/',
  '/cny-twd/',
  '/eur-twd/',
  '/gbp-twd/',
  '/hkd-twd/',
  '/idr-twd/',
  '/jpy-twd/',
  '/krw-twd/',
  '/myr-twd/',
  '/nzd-twd/',
  '/php-twd/',
  '/sgd-twd/',
  '/thb-twd/',
  '/usd-twd/',
  '/vnd-twd/',
] as const;

/** TWD→外幣方向的反向幣別 SEO 落地頁（出國換匯場景）。 */
export const REVERSE_CURRENCY_SEO_PATHS = [
  '/twd-aud/',
  '/twd-cad/',
  '/twd-chf/',
  '/twd-cny/',
  '/twd-eur/',
  '/twd-gbp/',
  '/twd-hkd/',
  '/twd-idr/',
  '/twd-jpy/',
  '/twd-krw/',
  '/twd-myr/',
  '/twd-nzd/',
  '/twd-php/',
  '/twd-sgd/',
  '/twd-thb/',
  '/twd-usd/',
  '/twd-vnd/',
] as const;

/**
 * 外幣→TWD 預渲染金額（歷來曾公開的金額 URL）。全數維持 200，避免既有連結與索引失效；
 * 不在 INDEXABLE 清單者 canonical 回幣對頁且不列入 sitemap（Google 建議以 canonical 合併近似頁）。
 */
export const PRERENDERED_FORWARD_AMOUNTS: Record<string, number[]> = {
  aud: [1, 20, 50, 100, 500, 1000],
  cad: [1, 20, 50, 100, 500, 1000],
  chf: [1, 10, 50, 100, 500, 1000],
  cny: [1, 100, 500, 1000, 5000, 10000],
  eur: [1, 10, 50, 100, 500, 1000],
  gbp: [1, 10, 50, 100, 500, 1000],
  hkd: [1, 100, 500, 1000, 5000, 10000],
  idr: [10000, 50000, 100000, 500000, 1000000, 5000000],
  jpy: [1000, 3000, 5000, 10000, 30000, 50000, 100000],
  krw: [1000, 5000, 10000, 50000, 100000, 300000, 500000],
  myr: [1, 10, 50, 100, 500, 1000],
  nzd: [1, 10, 50, 100, 500, 1000],
  php: [100, 500, 1000, 3000, 5000, 10000],
  sgd: [1, 10, 50, 100, 500, 1000],
  thb: [100, 500, 1000, 3000, 5000, 10000],
  usd: [1, 10, 50, 100, 500, 1000],
  vnd: [10000, 50000, 100000, 500000, 1000000, 5000000],
};

/** TWD→外幣 預渲染金額（同上，為 INDEXABLE_REVERSE_TWD_AMOUNTS 的超集合）。 */
export const PRERENDERED_REVERSE_TWD_AMOUNTS: Record<string, number[]> = {
  aud: [10000, 30000, 50000, 100000, 200000, 300000],
  cad: [10000, 30000, 50000, 100000, 200000, 300000],
  chf: [10000, 30000, 50000, 100000, 200000, 300000],
  cny: [5000, 10000, 30000, 50000, 100000, 200000],
  eur: [10000, 30000, 50000, 100000, 200000, 300000],
  gbp: [10000, 30000, 50000, 100000, 200000, 300000],
  hkd: [5000, 10000, 30000, 50000, 100000, 200000],
  idr: [3000, 5000, 10000, 30000, 50000, 100000],
  jpy: [10000, 30000, 50000, 100000, 200000, 300000],
  krw: [5000, 10000, 30000, 50000, 100000, 200000],
  myr: [3000, 5000, 10000, 30000, 50000, 100000],
  nzd: [10000, 30000, 50000, 100000, 200000, 300000],
  php: [3000, 5000, 10000, 30000, 50000, 100000],
  sgd: [5000, 10000, 30000, 50000, 100000, 200000],
  thb: [5000, 10000, 30000, 50000, 100000, 200000],
  usd: [10000, 30000, 50000, 100000, 200000, 300000],
  vnd: [3000, 5000, 10000, 30000, 50000, 100000],
};

/**
 * 外幣→TWD 可索引金額（sitemap／自我 canonical）。
 * 只保留有搜尋需求的整數金額（Google 自動完成實測：1000 日圓、1 萬韓元、100 美金、100 歐元等）；
 * 金額 1 與幣對頁「1 外幣等於多少台幣」重複，不另設索引頁。須為 PRERENDERED_FORWARD_AMOUNTS 子集合。
 */
export const INDEXABLE_FORWARD_AMOUNTS: Record<string, number[]> = {
  aud: [100, 500, 1000],
  cad: [100, 500, 1000],
  chf: [100, 500, 1000],
  cny: [100, 1000, 10000],
  eur: [100, 500, 1000],
  gbp: [100, 500, 1000],
  hkd: [100, 1000, 10000],
  idr: [100000, 1000000],
  jpy: [1000, 5000, 10000, 50000, 100000],
  krw: [10000, 50000, 100000],
  myr: [100, 500, 1000],
  nzd: [100, 500, 1000],
  php: [1000, 5000, 10000],
  sgd: [100, 500, 1000],
  thb: [100, 1000, 10000],
  usd: [100, 500, 1000],
  vnd: [100000, 1000000],
};

/** TWD→外幣 可索引金額：出國常見預算 1／3／5 萬台幣。須為 PRERENDERED_REVERSE_TWD_AMOUNTS 子集合。 */
export const INDEXABLE_REVERSE_TWD_AMOUNTS: Record<string, number[]> = {
  aud: [10000, 30000, 50000],
  cad: [10000, 30000, 50000],
  chf: [10000, 30000, 50000],
  cny: [10000, 30000, 50000],
  eur: [10000, 30000, 50000],
  gbp: [10000, 30000, 50000],
  hkd: [10000, 30000, 50000],
  idr: [10000, 30000, 50000],
  jpy: [10000, 30000, 50000],
  krw: [10000, 30000, 50000],
  myr: [10000, 30000, 50000],
  nzd: [10000, 30000, 50000],
  php: [10000, 30000, 50000],
  sgd: [10000, 30000, 50000],
  thb: [10000, 30000, 50000],
  usd: [10000, 30000, 50000],
  vnd: [10000, 30000, 50000],
};

/** 外幣→TWD 金額落地頁路徑（路徑型，/usd-twd/500/）。 */
export const INDEXABLE_AMOUNT_SEO_PATHS: string[] = CURRENCY_SEO_PATHS.flatMap((path) => {
  const code = path.replace(/\//g, '').replace('-twd', '');
  return (INDEXABLE_FORWARD_AMOUNTS[code] ?? []).map((a) => `${path}${a}/`);
});

/** TWD→外幣 金額落地頁路徑（路徑型，/twd-usd/50000/）。 */
export const INDEXABLE_REVERSE_AMOUNT_SEO_PATHS: string[] = REVERSE_CURRENCY_SEO_PATHS.flatMap(
  (path) => {
    const code = path.replace(/\//g, '').replace('twd-', '');
    return (INDEXABLE_REVERSE_TWD_AMOUNTS[code] ?? []).map((a) => `${path}${a}/`);
  },
);

/** 只差在 INDEXABLE 之外的預渲染金額。 */
const retiredAmounts = (
  prerendered: Record<string, number[]>,
  indexable: Record<string, number[]>,
  code: string,
) => (prerendered[code] ?? []).filter((a) => !(indexable[code] ?? []).includes(a));

/**
 * 預渲染但不索引的歷來金額頁：維持 200（不讓既有連結 404），canonical 回幣對頁、不列入 sitemap。
 */
export const RETIRED_AMOUNT_PRERENDER_PATHS: string[] = [
  ...CURRENCY_SEO_PATHS.flatMap((path) => {
    const code = path.replace(/\//g, '').replace('-twd', '');
    return retiredAmounts(PRERENDERED_FORWARD_AMOUNTS, INDEXABLE_FORWARD_AMOUNTS, code).map(
      (a) => `${path}${a}/`,
    );
  }),
  ...REVERSE_CURRENCY_SEO_PATHS.flatMap((path) => {
    const code = path.replace(/\//g, '').replace('twd-', '');
    return retiredAmounts(PRERENDERED_REVERSE_TWD_AMOUNTS, INDEXABLE_REVERSE_TWD_AMOUNTS, code).map(
      (a) => `${path}${a}/`,
    );
  }),
];

/** canonical 索引頁。 */
export const INDEXABLE_CANONICAL_PATHS = [
  ...CONTENT_SEO_PATHS,
  ...CURRENCY_SEO_PATHS,
  ...REVERSE_CURRENCY_SEO_PATHS,
  ...INDEXABLE_AMOUNT_SEO_PATHS,
  ...INDEXABLE_REVERSE_AMOUNT_SEO_PATHS,
] as const;

/** 相容別名：公開可索引 SEO 路徑。 */
export const SEO_PATHS = INDEXABLE_CANONICAL_PATHS;

/** 使用者功能頁：允許爬取 + SEOHelmet noindex，但不納入 sitemap。 */
export const APP_ONLY_NOINDEX_PATHS = ['/multi/', '/favorites/', '/settings/'] as const;

/** 開發 / 展示頁：正式 build 不註冊、不預渲染；robots 仍明確 Disallow。 */
export const DEV_ONLY_PATHS = [
  '/theme-showcase/',
  '/color-scheme/',
  '/update-prompt-test/',
  '/ui-showcase/',
] as const;

export const APP_ONLY_PATHS = [...APP_ONLY_NOINDEX_PATHS] as const;

export const APP_ONLY_PRERENDER_PATHS = [...APP_ONLY_NOINDEX_PATHS] as const;

export const PRERENDER_PATHS = [
  ...SEO_PATHS,
  ...RETIRED_AMOUNT_PRERENDER_PATHS,
  ...LEGAL_SSG_PATHS,
  ...APP_ONLY_PRERENDER_PATHS,
] as const;

export const KNOWN_ROUTE_PATHS = [...PRERENDER_PATHS] as const;

export const SEO_FILES = [
  '/sitemap.xml',
  '/robots.txt',
  '/llms.txt',
  '/llms-full.txt',
  '/openapi.json',
  '/api/latest.json',
  '/index.md',
  '/faq.md',
  '/guide.md',
  '/about.md',
  '/privacy.md',
  '/open-data.md',
  '/sell-rate-vs-mid-rate.md',
  '/cash-vs-spot-rate.md',
  '/card-rate-guide.md',
] as const;

export const SHARE_IMAGE = '/og-image.jpg' as const;
export const TWITTER_IMAGE = '/twitter-image.jpg' as const;

export const LEGACY_ASSET_REDIRECTS = {
  '/og-image.png': SHARE_IMAGE,
  '/twitter-image.png': TWITTER_IMAGE,
} as const;

export const IMAGE_RESOURCES = [
  SHARE_IMAGE,
  TWITTER_IMAGE,
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/icons/haorate-icon-192x192.png',
  '/icons/haorate-icon-512x512.png',
  '/icons/haorate-icon-maskable-512x512.png',
] as const;

export const SITE_CONFIG = {
  url: normalizeSiteUrl('https://app.haotool.org/ratewise/'),
  name: APP_INFO.name,
  title: `${APP_INFO.shortName} — 台灣最精準匯率換算器`,
  description: `${APP_INFO.shortName} 是台灣最精準的匯率換算工具，顯示臺灣銀行牌告的實際買入賣出價（非中間價），讓你換匯前清楚知道要付多少台幣。支援 ${SUPPORTED_FOREIGN_CURRENCY_COUNT} 種外幣（共 ${SUPPORTED_CURRENCY_COUNT} 種，含 TWD）即時換算、現金/即期匯率切換、7-30 天歷史趨勢圖、PWA 離線使用，每 5 分鐘自動同步，免費無廣告無註冊。`,
} as const satisfies Readonly<{
  url: string;
  name: string;
  title: string;
  description: string;
}>;

/** 支援的動態金額路由規則。 */
export const DYNAMIC_AMOUNT_ROUTE_PATTERN = /^\/([a-z]{3})-([a-z]{3})\/(\d+(?:\.\d+)?)\/?$/i;
export const SUPPORTED_DYNAMIC_AMOUNT_ROUTE_PATTERNS = [DYNAMIC_AMOUNT_ROUTE_PATTERN] as const;

export const APP_CONFIG = {
  name: 'ratewise',
  displayName: APP_INFO.shortName,
  basePath: {
    development: '/',
    ci: '/',
    production: '/ratewise/',
  },
  seoPaths: SEO_PATHS,
  prerenderPaths: PRERENDER_PATHS,
  supportedDynamicRoutePatterns: SUPPORTED_DYNAMIC_AMOUNT_ROUTE_PATTERNS.map(
    (pattern) => pattern.source,
  ),
  appShellPaths: APP_ONLY_PATHS,
  knownRoutes: KNOWN_ROUTE_PATHS,
  lighthouseSmokePaths: LIGHTHOUSE_CI_SMOKE_PATHS,
  legacyAssetRedirects: LEGACY_ASSET_REDIRECTS,
  siteUrl: SITE_CONFIG.url,
  build: {
    ssg: true,
    pwa: true,
  },
  resources: {
    seoFiles: SEO_FILES,
    images: IMAGE_RESOURCES,
  },
} as const;

export function normalizePath(path: string): string {
  if (path === '/' || path === '') return '/';
  const withLeadingSlash = path.startsWith('/') ? path : `/${path}`;
  const trimmed = withLeadingSlash.replace(/\/+$/, '');
  return trimmed === '' ? '/' : `${trimmed}/`;
}

export function shouldPrerender(path: string): boolean {
  const normalized = normalizePath(path);
  return PRERENDER_PATHS.includes(normalized);
}

export function getIncludedRoutes(paths: string[]): string[] {
  return paths.filter((path) => shouldPrerender(path));
}

export type SEOPath = (typeof SEO_PATHS)[number];
export type SEOFile = (typeof SEO_FILES)[number];
export type ImageResource = (typeof IMAGE_RESOURCES)[number];
export type SiteConfig = typeof SITE_CONFIG;
export type CorePagePath = (typeof CONTENT_SEO_PATHS)[number];
export type CurrencyPagePath = (typeof CURRENCY_SEO_PATHS)[number];
export type ReverseCurrencyPagePath = (typeof REVERSE_CURRENCY_SEO_PATHS)[number];
export type AppOnlyPath = (typeof APP_ONLY_PATHS)[number];

export function isSEOPath(path: string): path is SEOPath {
  return SEO_PATHS.includes(path);
}

export function isCorePagePath(path: string): path is CorePagePath {
  return CONTENT_SEO_PATHS.includes(path as CorePagePath);
}

export function isCurrencyPagePath(path: string): path is CurrencyPagePath {
  return CURRENCY_SEO_PATHS.includes(path as CurrencyPagePath);
}

export function isReverseCurrencyPagePath(path: string): path is ReverseCurrencyPagePath {
  return REVERSE_CURRENCY_SEO_PATHS.includes(path as ReverseCurrencyPagePath);
}

export function isAppOnlyPath(path: string): path is AppOnlyPath {
  return APP_ONLY_PATHS.includes(path as AppOnlyPath);
}

// 動態金額路由支援。

/** 解析動態金額路由。 */
export function parseDynamicAmountRoute(path: string): {
  fromCode: string;
  toCode: string;
  amount: number;
  direction: 'to-twd' | 'twd-to-foreign';
} | null {
  const match = DYNAMIC_AMOUNT_ROUTE_PATTERN.exec(path);
  if (!match) return null;

  const fromCode = match[1];
  const toCode = match[2];
  const amountStr = match[3];

  if (!fromCode || !toCode || !amountStr) return null;

  const amount = parseFloat(amountStr);

  if (!isFinite(amount) || amount <= 0) return null;

  const direction = fromCode.toUpperCase() === 'TWD' ? 'twd-to-foreign' : 'to-twd';

  return {
    fromCode: fromCode.toUpperCase(),
    toCode: toCode.toUpperCase(),
    amount,
    direction,
  };
}

/** 檢查金額是否屬於 canonical 金額集合。 */
export function isIndexableAmount(
  currencyCode: string,
  amount: number,
  direction: 'to-twd' | 'twd-to-foreign',
): boolean {
  const code = currencyCode.toLowerCase();
  const amounts =
    direction === 'to-twd' ? INDEXABLE_FORWARD_AMOUNTS[code] : INDEXABLE_REVERSE_TWD_AMOUNTS[code];
  return amounts?.includes(amount) ?? false;
}

/** 相容別名：保留舊名稱。 */
export const isHotPathAmount = isIndexableAmount;

/** 取得不含金額的基礎幣對路徑。 */
export function getCurrencyPairBasePath(
  currencyCode: string,
  direction: 'to-twd' | 'twd-to-foreign',
): string {
  const code = currencyCode.toLowerCase();
  return direction === 'to-twd' ? `/${code}-twd/` : `/twd-${code}/`;
}

/** 檢查路徑是否為 canonical 金額頁。 */
export function isIndexableAmountPath(path: string): boolean {
  const normalized = normalizePath(path);
  return (
    INDEXABLE_AMOUNT_SEO_PATHS.includes(normalized) ||
    INDEXABLE_REVERSE_AMOUNT_SEO_PATHS.includes(normalized)
  );
}

/** 相容別名：保留舊名稱。 */
export const isPrerenderedAmountPath = isIndexableAmountPath;

/** 檢查路徑是否為非索引金額路由。 */
export function isNonIndexableAmountPath(path: string): boolean {
  const parsed = parseDynamicAmountRoute(path);
  if (!parsed) return false;

  const currencyCode =
    parsed.direction === 'to-twd' ? parsed.fromCode.toLowerCase() : parsed.toCode.toLowerCase();
  return !isIndexableAmount(currencyCode, parsed.amount, parsed.direction);
}

/** 相容別名：保留舊名稱。 */
export const isDynamicAmountPath = isNonIndexableAmountPath;

/** 相容別名：保留舊常數名稱。 */
export const FORWARD_AMOUNTS = INDEXABLE_FORWARD_AMOUNTS;
export const REVERSE_TWD_AMOUNTS = INDEXABLE_REVERSE_TWD_AMOUNTS;
export const CURRENCY_AMOUNT_SEO_PATHS = INDEXABLE_AMOUNT_SEO_PATHS;
export const REVERSE_CURRENCY_AMOUNT_SEO_PATHS = INDEXABLE_REVERSE_AMOUNT_SEO_PATHS;
