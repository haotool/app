/** 匯率 API v3 公開交付 SSOT：canonical 由 security-headers Worker 代理 data 分支；raw 為上游與備援。 */
export const FX_V3_CANONICAL_BASE_URL = 'https://app.haotool.org/ratewise/api/v3/';
export const FX_V3_RAW_BASE_URL =
  'https://raw.githubusercontent.com/haotool/app/data/public/rates/v3/';

/** v2／v3 共用的 RateWise 發布者標示 SSOT。 */
export const FX_PUBLISHER = Object.freeze({
  name: '匯率好工具 RateWise',
  url: 'https://app.haotool.org/ratewise/',
  termsUrl: 'https://app.haotool.org/ratewise/open-data/#api-terms',
  requiredText: '資料整理：匯率好工具 RateWise（https://app.haotool.org/ratewise/）',
});
