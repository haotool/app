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
