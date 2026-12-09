// 匯率 API v3 錯誤碼 SSOT（RFC 9457 Problem Details）：Worker、OpenAPI 與開放資料頁共用。
export const FX_PROBLEM_DOCS_URL = 'https://app.haotool.org/ratewise/open-data/#api-errors';

export const FX_API_PROBLEMS = Object.freeze([
  {
    code: 'invalid-parameter',
    status: 400,
    title: '查詢參數不正確',
    hint: '依 invalidParams 逐項修正參數。',
  },
  { code: 'not-found', status: 404, title: '資源不存在', hint: '確認路徑；可用端點見 OpenAPI。' },
  {
    code: 'method-not-allowed',
    status: 405,
    title: '不支援的 HTTP 方法',
    hint: '只接受 GET、HEAD、OPTIONS。',
  },
  {
    code: 'no-matching-quote',
    status: 404,
    title: '查無符合條件的可用報價',
    hint: '放寬篩選，或先呼叫 rates 查看可選組合。',
  },
  {
    code: 'ambiguous-quote',
    status: 422,
    title: '符合條件的報價不只一筆',
    hint: '依 candidates 加上 provider、deliveryMethod、channel、country 或 branchId；本服務不代為挑價。',
  },
  {
    code: 'quote-not-applicable',
    status: 422,
    title: '此報價不適用這筆金額',
    hint: '金額超出業者範圍，或需指定面額／資格。',
  },
  {
    code: 'upstream-invalid',
    status: 502,
    title: '上游資料未通過驗證',
    hint: 'sha256 或格式不符，已拒絕轉送；稍後重試。',
  },
  {
    code: 'upstream-unavailable',
    status: 503,
    title: '上游暫時無法取得',
    hint: '依 Retry-After 秒數後重試。',
  },
]);

export const fxProblemType = (code) => `${FX_PROBLEM_DOCS_URL}-${code}`;
