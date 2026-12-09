/** 匯率 API v3 公開交付 SSOT：canonical 由 security-headers Worker 代理 data 分支；raw 為上游與備援。 */
export const FX_V3_CANONICAL_BASE_URL = 'https://app.haotool.org/ratewise/api/v3/';
export const FX_V3_RAW_BASE_URL =
  'https://raw.githubusercontent.com/haotool/app/data/public/rates/v3/';

/**
 * v2 legacy 端點棄用公告 SSOT。停更日不早於 2026-12-31，且距公告至少 30 日（docs/dev/050 §10 R14）。
 * 停更後 data 分支上的 v2 檔案凍結保留，不再更新。
 */
export const FX_V2_DEPRECATION_ANNOUNCED_AT = '2026-12-07T16:00:00.000Z'; // 2026-12-08 00:00 Asia/Taipei
export const fxV2SunsetAt = (activatedAt) =>
  activatedAt === null
    ? null
    : new Date(
        Math.max(Date.parse('2026-12-31T00:00:00Z'), Date.parse(activatedAt) + 30 * 86400000),
      ).toISOString();
export const FX_V2_SUNSET_AT = fxV2SunsetAt(FX_V2_DEPRECATION_ANNOUNCED_AT);
/** 停更日（Asia/Taipei，YYYY-MM-DD），供公開文件顯示。 */
export const FX_V2_SUNSET_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Taipei',
}).format(new Date(FX_V2_SUNSET_AT));

/**
 * 產品品牌原子 SSOT：App UI（APP_INFO）與 API 發布者共用，改名只改這兩個常數。
 * `/ratewise/` 路徑與 `@app/ratewise` 等技術識別刻意保留，不隨品牌更名。
 */
export const BRAND_SHORT_NAME = 'HaoRate';
export const BRAND_SUBTITLE = '匯率好工具';
const BRAND_NAME = `${BRAND_SHORT_NAME} ${BRAND_SUBTITLE}`;
const PRODUCT_URL = 'https://app.haotool.org/ratewise/';

/** v2／v3 共用的發布者標示 SSOT。 */
export const FX_PUBLISHER = Object.freeze({
  name: BRAND_NAME,
  url: PRODUCT_URL,
  termsUrl: `${PRODUCT_URL}open-data/#api-terms`,
  requiredText: `資料整理：${BRAND_NAME}（${PRODUCT_URL}）`,
});

/**
 * v3 探索連結 SSOT：current.json 的 links、summary.json、Worker Link 標頭與 llms.txt 共用。
 * purpose 寫給 AI agent 與開發者：一般讀取用 summary／convert，需要獨立驗證才走 current → manifest。
 */
export const FX_V3_DISCOVERY_LINKS = Object.freeze({
  summary: {
    href: `${FX_V3_CANONICAL_BASE_URL}summary.json`,
    purpose: '一般讀取首選：全部業者與幣別的買入／賣出牌告精簡表，一次 GET 即可',
  },
  convert: {
    href: `${FX_V3_CANONICAL_BASE_URL}convert?from=TWD&to=JPY&amount=10000&provider=bot&deliveryMethod=cash&channel=branch`,
    purpose: '單筆試算：指定幣別、金額與交付方式，回傳實際可得金額',
  },
  rates: {
    href: `${FX_V3_CANONICAL_BASE_URL}rates?from=TWD&to=JPY`,
    purpose: '依幣對與篩選條件查詢完整報價（含來源欄位）',
  },
  latest: {
    href: `${FX_V3_CANONICAL_BASE_URL}latest.json`,
    purpose: '同一 release 的全部完整報價（體積較大，約 90KB）',
  },
  status: {
    href: `${FX_V3_CANONICAL_BASE_URL}status.json`,
    purpose: '資料來源健康度（是否持續檢查更新），與報價新鮮度分開判斷',
  },
  current: {
    href: `${FX_V3_CANONICAL_BASE_URL}current.json`,
    purpose: '可驗證入口（選用）：manifest.sha256 → provider snapshot 的雜湊鏈',
  },
  contract: {
    href: `${FX_V3_CANONICAL_BASE_URL}contract.schema.json`,
    purpose: 'JSON Schema 資料契約',
  },
  openapi: {
    href: `${PRODUCT_URL}openapi.json`,
    purpose: 'OpenAPI 3.1 機器可讀規格',
  },
  docs: {
    href: `${PRODUCT_URL}open-data/`,
    purpose: '人類可讀說明、使用條款與錯誤碼',
  },
});
