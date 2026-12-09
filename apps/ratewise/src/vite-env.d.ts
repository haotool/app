/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

// 版本管理全局變數
declare const __APP_VERSION__: string;
declare const __BUILD_TIME__: string;

interface ImportMetaEnv {
  readonly VITE_APP_VERSION?: string;
  readonly VITE_BUILD_TIME?: string;
  /** 各公開路徑 lastmod（YYYY-MM-DD），與 sitemap 同源；僅 build 時注入。 */
  readonly VITE_CONTENT_LASTMOD?: Readonly<Record<string, string>>;
  readonly VITE_GA_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
