// 匯率 API v3 錯誤碼 SSOT（RFC 9457 Problem Details）：Worker、OpenAPI 與開放資料頁共用。
export const FX_PROBLEM_DOCS_URL = 'https://app.haotool.org/ratewise/open-data/#api-errors';

export const FX_API_PROBLEMS = Object.freeze([
  {
    code: 'invalid-parameter',
    nextAction: 'correct_parameters',
    status: 400,
    title: '查詢參數不正確',
    hint: '依 invalidParams 逐項修正參數。',
  },
  {
    code: 'not-found',
    nextAction: 'check_path',
    status: 404,
    title: '資源不存在',
    hint: '確認路徑；可用端點見 OpenAPI。',
  },
  {
    code: 'method-not-allowed',
    nextAction: 'use_get',
    status: 405,
    title: '不支援的 HTTP 方法',
    hint: '只接受 GET、HEAD、OPTIONS。',
  },
  {
    code: 'no-matching-quote',
    nextAction: 'check_filters',
    status: 404,
    title: '查無符合條件的可用報價',
    hint: '放寬篩選，或先呼叫 rates 查看可選組合。',
  },
  {
    code: 'release-changed',
    nextAction: 'refresh_rates',
    status: 409,
    title: '報價版本已更新',
    hint: '重新查 rates，確認新版本的報價再試算。不要移除 expectedReleaseId 自動重試。',
  },
  {
    code: 'ambiguous-quote',
    nextAction: 'choose_quote',
    status: 422,
    title: '符合條件的報價不只一筆',
    hint: '確認業者、地點與交付方式後，用所選候選的 convertParams 重試。',
  },
  {
    code: 'quote-not-applicable',
    nextAction: 'check_conditions',
    status: 422,
    title: '此報價不適用這筆金額',
    hint: '金額超出業者範圍，或需指定面額／資格。',
  },
  {
    code: 'upstream-invalid',
    nextAction: 'check_status',
    status: 502,
    title: '上游資料未通過驗證',
    hint: 'sha256 或格式不符，已拒絕轉送；稍後重試。',
  },
  {
    code: 'upstream-unavailable',
    nextAction: 'retry_later',
    status: 503,
    title: '上游暫時無法取得',
    hint: '依 Retry-After 秒數後重試。',
  },
]);

export const fxProblemType = (code) => `${FX_PROBLEM_DOCS_URL}-${code}`;
