/**
 * App Information - Single Source of Truth
 *
 * 應用程式基本資訊 SSOT 模組
 * 所有作者、聯繫、授權資訊從此模組導入
 */

/**
 * 品牌原子（Brand Atoms）由 shared/fx/publisher-metadata 提供，與 API 發布者共用同一來源；
 * 其餘所有衍生值（name、page titles、描述等）會自動跟隨。
 */
import { BRAND_SHORT_NAME, BRAND_SUBTITLE } from '../../../shared/fx/publisher-metadata.mjs';

// 品牌標準字拆分（showcase-twincoins SSOT）：前段墨色、後段主色強調。
// 兩段串接必須等於 BRAND_SHORT_NAME。
const BRAND_WORDMARK_PREFIX = 'Hao';
const BRAND_WORDMARK_ACCENT = 'Rate';

export const APP_INFO = {
  /** 應用程式完整名稱（shortName + subtitle 組合） */
  name: `${BRAND_SHORT_NAME} ${BRAND_SUBTITLE}`,

  /** 安裝後顯示的簡短名稱（純品牌） */
  shortName: BRAND_SHORT_NAME,

  /** 品牌標準字拆分（wordmark 視覺）：prefix 墨色 + accent 主色。 */
  wordmarkPrefix: BRAND_WORDMARK_PREFIX,
  wordmarkAccent: BRAND_WORDMARK_ACCENT,

  /** 應用程式副標題 */
  subtitle: BRAND_SUBTITLE,

  /** 開發者/組織名稱 */
  author: 'HaoTool',

  /** 聯繫信箱 */
  email: 'haotool.org@gmail.com',

  /** 社群帳號 */
  socialHandle: '@azlife_1224',

  /** Threads 個人頁 */
  threadsUrl: 'https://www.threads.net/@azlife_1224',

  /** GitHub 倉庫 URL */
  github: 'https://github.com/haotool/app',

  /** 原始碼授權說明頁 */
  licenseUrl: 'https://github.com/haotool/app/blob/main/LICENSE',

  /** 授權類型 */
  license: 'GPL-3.0',

  /** 版權起始年份 */
  copyrightStartYear: 2025,

  /** 組織官網 URL（非 app URL，用於 Organization schema） */
  organizationUrl: 'https://haotool.org',

  /** 網站 URL */
  siteUrl: 'https://app.haotool.org/ratewise/',

  /** 取得圖片授權或使用許可的頁面 */
  imageLicenseContactUrl: 'https://app.haotool.org/ratewise/about/',
} as const;

export const APP_MANIFEST = {
  shortName: APP_INFO.shortName,
  screenshots: [
    {
      src: 'screenshots/mobile-home-v2.png',
      sizes: '1170x2532',
      type: 'image/png',
      formFactor: 'narrow',
      label: `${APP_INFO.name} 首頁 - 即時匯率換算與趨勢圖`,
    },
    {
      src: 'screenshots/mobile-converter-active-v2.png',
      sizes: '1170x2532',
      type: 'image/png',
      formFactor: 'narrow',
      label: '貨幣轉換 - 輸入金額即時顯示匯率結果',
    },
    {
      src: 'screenshots/mobile-features-v2.png',
      sizes: '1170x2532',
      type: 'image/png',
      formFactor: 'narrow',
      label: '常見問題與功能介紹',
    },
    {
      src: 'screenshots/desktop-converter-v2.png',
      sizes: '1920x1080',
      type: 'image/png',
      formFactor: 'wide',
      label: '桌面版 - 完整匯率轉換介面與趨勢圖表',
    },
    {
      src: 'screenshots/desktop-features-v2.png',
      sizes: '1920x1080',
      type: 'image/png',
      formFactor: 'wide',
      label: `桌面版 - 關於 ${APP_INFO.shortName} 與功能說明`,
    },
  ],
} as const;

export const AUTHOR_CONTACT_LINK_MAP = {
  threads: {
    id: 'threads',
    label: 'Threads',
    href: APP_INFO.threadsUrl,
    value: APP_INFO.socialHandle,
    external: true,
  },
  email: {
    id: 'email',
    label: 'Email',
    href: `mailto:${APP_INFO.email}`,
    value: APP_INFO.email,
    external: false,
  },
} as const;

export const AUTHOR_CONTACT_LINKS = [
  AUTHOR_CONTACT_LINK_MAP.threads,
  AUTHOR_CONTACT_LINK_MAP.email,
] as const;

export const SEO_SOCIAL_LINKS = [APP_INFO.threadsUrl, APP_INFO.github] as const;

/**
 * 作者 Person SSOT — 用於 schema.org Person JSON-LD 與 E-E-A-T 信號。
 * About 頁是作者的「主頁」(url)，Threads 為公開社群身份佐證 (sameAs)。
 */
export const AUTHOR_PERSON = {
  name: 'azlife',
  url: APP_INFO.siteUrl + 'about/',
  sameAs: [APP_INFO.threadsUrl, APP_INFO.github] as readonly string[],
  email: APP_INFO.email,
} as const;

/**
 * 取得版權年份字串
 * @returns 格式化的版權年份，如 "2025-2026" 或 "2025"
 */
export function getCopyrightYears(): string {
  const start = APP_INFO.copyrightStartYear;
  const end = new Date().getFullYear();
  if (start === end) {
    return String(start);
  }
  return `${start}-${end}`;
}

/**
 * 取得完整版權聲明
 * @returns 格式化的版權聲明
 */
export function getCopyrightNotice(): string {
  return `© ${getCopyrightYears()} ${APP_INFO.name}`;
}

export type AppInfo = typeof APP_INFO;
export type AuthorContactLink = (typeof AUTHOR_CONTACT_LINKS)[number];
