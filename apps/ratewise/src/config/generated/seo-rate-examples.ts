/**
 * SEO 匯差範例數據（自動生成）
 *
 * 由 scripts/update-seo-rate-examples.mjs 生成，請勿手動編輯。
 * 每日由 GitHub Actions 自動更新並提交。
 *
 * 資料來源：
 *   - 台灣銀行牌告匯率（現金買入/賣出）
 *   - open.er-api.com 市場中間價（與 Google Morningstar / XE / Wise / Apple Yahoo Finance 基準一致）
 * 雙重驗證：open.er-api.com 中間價 vs 台銀自身 (買入+賣出)/2 中間價，差距須在 2% 以內。
 * 匯率時間：2026/12/03 20:53:11
 * 生成日期：2026-12-04
 */

/** 替代換匯管道資訊（如明洞換匯所） */
export interface AlternativeProvider {
  /** 換匯所名稱（繁體中文） */
  name: string;
  /** 換匯所英文名稱 */
  nameEn: string;
  /** 匯率：1 TWD 可換得多少外幣（以 KRW 為例：46.0 表示 1 TWD = 46 KRW） */
  rate: number;
  /** 反向匯率：1 單位外幣 = N TWD（= 1/rate，計算值，非換匯所實際買入報價） */
  rateInverse: number;
  /** 換匯所實際買入報價：持外幣換 TWD 的到手匯率（KRW→TWD 方向使用此欄位） */
  rateBuy?: number;
  /** 資料來源名稱 */
  source: string;
  /** 資料來源 URL */
  sourceUrl: string;
  /** 匯率更新日期（YYYY-MM-DD） */
  rateDate: string;
  /** 適用說明備注 */
  note: string;
}

export interface RateExample {
  /** 換匯情境用的台幣金額（固定 30000） */
  exampleTWD: number;
  /** 以台銀現金賣出匯率可兌換的外幣數量（實際到手） */
  foreignAtCash: number;
  /** 以市場中間價換算的外幣數量（Google/XE/Wise/Apple 等工具顯示） */
  foreignAtMarketMid: number;
  /** 以台銀自身中間價換算的外幣數量（雙重驗證用，null 代表無現金買入資料） */
  foreignAtBankMid: number | null;
  /** 中間價高估的外幣數量（foreignAtMarketMid - foreignAtCash，使用者預期多換到但實際拿不到） */
  diffForeign: number;
  /** 現金賣出 vs 市場中間價，等值多付約 N 元新台幣 */
  diffTWD: number;
  /** 差距百分比（四捨五入到小數一位） */
  diffPct: number;
  /** 台灣銀行現金賣出匯率（每 1 單位外幣 = N 台幣） */
  cashSell: number;
  /** 台灣銀行現金買入匯率（未提供時省略） */
  cashBuy?: number;
  /** 市場中間匯率（open.er-api.com，每 1 單位外幣 = N 台幣） */
  marketMid: number;
  /** 台銀自身現金中間價（(買入+賣出)/2，雙重驗證用，null 代表無現金買入資料） */
  bankMid: number | null;
  /** 台灣銀行是否提供即期賣出匯率（true = 有即期報價；false = 現金專屬幣別） */
  spotAvailable: boolean;
  /** 替代換匯管道（如明洞換匯所），僅特定幣別有此欄位 */
  alternativeProviders?: AlternativeProvider[];
}

/** 各幣別匯差範例：換 3 萬元新台幣，台銀現金賣出 vs 市場中間價（Google/XE/Wise/Apple）差距 */
export const SEO_RATE_EXAMPLES: Record<string, RateExample> = {
  USD: {
    exampleTWD: 30000,
    foreignAtCash: 903,
    foreignAtMarketMid: 911,
    foreignAtBankMid: 912,
    diffForeign: 8,
    diffTWD: 255,
    diffPct: 0.9,
    cashSell: 33.22,
    cashBuy: 32.55,
    marketMid: 32.938076,
    bankMid: 32.885,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143403,
    foreignAtMarketMid: 146385,
    foreignAtBankMid: 147929,
    diffForeign: 2982,
    diffTWD: 611,
    diffPct: 2.1,
    cashSell: 0.2092,
    cashBuy: 0.1964,
    marketMid: 0.204939,
    bankMid: 0.2028,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 828,
    foreignAtMarketMid: 842,
    foreignAtBankMid: 844,
    diffForeign: 14,
    diffTWD: 482,
    diffPct: 1.6,
    cashSell: 36.22,
    cashBuy: 34.88,
    marketMid: 35.637919,
    bankMid: 35.55,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 686,
    foreignAtMarketMid: 702,
    foreignAtBankMid: 704,
    diffForeign: 16,
    diffTWD: 661,
    diffPct: 2.3,
    cashSell: 43.7,
    cashBuy: 41.58,
    marketMid: 42.736869,
    bankMid: 42.64,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5982,
    foreignAtMarketMid: 6060,
    foreignAtBankMid: 6080,
    diffForeign: 78,
    diffTWD: 386,
    diffPct: 1.3,
    cashSell: 5.015,
    cashBuy: 4.853,
    marketMid: 4.950495,
    bankMid: 4.934,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1107011,
    foreignAtMarketMid: 1201639,
    foreignAtBankMid: 1192843,
    diffForeign: 94628,
    diffTWD: 2362,
    diffPct: 8.5,
    cashSell: 0.0271,
    cashBuy: 0.0232,
    marketMid: 0.024966,
    bankMid: 0.02515,
    spotAvailable: false,
    alternativeProviders: [
      {
        name: '明洞換匯所',
        nameEn: 'Myeongdong Exchange',
        rate: 40.8,
        rateBuy: 41.1,
        rateInverse: 0.02451,
        source: 'MoneyBox',
        sourceUrl: 'https://moneybox-exchange.com/zh-CHT/exchange',
        rateDate: '2026-11-26',
        note: '歷史牌告範例，現場匯率請向換匯所確認',
      },
    ],
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7052,
    foreignAtMarketMid: 7129,
    foreignAtBankMid: 7225,
    diffForeign: 77,
    diffTWD: 324,
    diffPct: 1.1,
    cashSell: 4.254,
    cashBuy: 4.05,
    marketMid: 4.208117,
    bankMid: 4.152,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1351,
    foreignAtMarketMid: 1376,
    foreignAtBankMid: 1375,
    diffForeign: 25,
    diffTWD: 552,
    diffPct: 1.9,
    cashSell: 22.21,
    cashBuy: 21.43,
    marketMid: 21.801217,
    bankMid: 21.82,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1276,
    foreignAtMarketMid: 1299,
    foreignAtBankMid: 1301,
    diffForeign: 23,
    diffTWD: 533,
    diffPct: 1.8,
    cashSell: 23.51,
    cashBuy: 22.6,
    marketMid: 23.092555,
    bankMid: 23.055,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1162,
    foreignAtMarketMid: 1178,
    foreignAtBankMid: 1183,
    diffForeign: 16,
    diffTWD: 397,
    diffPct: 1.3,
    cashSell: 25.81,
    cashBuy: 24.9,
    marketMid: 25.468623,
    bankMid: 25.355,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 764,
    foreignAtMarketMid: 774,
    foreignAtBankMid: 776,
    diffForeign: 10,
    diffTWD: 366,
    diffPct: 1.2,
    cashSell: 39.25,
    cashBuy: 38.05,
    marketMid: 38.771712,
    bankMid: 38.65,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1649,
    foreignAtMarketMid: 1689,
    foreignAtBankMid: 1689,
    diffForeign: 40,
    diffTWD: 711,
    diffPct: 2.4,
    cashSell: 18.19,
    cashBuy: 17.34,
    marketMid: 17.758835,
    bankMid: 17.765,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28972,
    foreignAtMarketMid: 30815,
    foreignAtBankMid: 31898,
    diffForeign: 1843,
    diffTWD: 1795,
    diffPct: 6.4,
    cashSell: 1.0355,
    cashBuy: 0.8455,
    marketMid: 0.973556,
    bankMid: 0.9405,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51715,
    foreignAtMarketMid: 58447,
    foreignAtBankMid: 58354,
    diffForeign: 6732,
    diffTWD: 3455,
    diffPct: 13,
    cashSell: 0.5801,
    cashBuy: 0.4481,
    marketMid: 0.513285,
    bankMid: 0.5141,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16799568,
    foreignAtBankMid: 17341040,
    diffForeign: 2376491,
    diffTWD: 4244,
    diffPct: 16.5,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001786,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3569,
    foreignAtMarketMid: 3797,
    foreignAtBankMid: 3925,
    diffForeign: 228,
    diffTWD: 1802,
    diffPct: 6.4,
    cashSell: 8.405,
    cashBuy: 6.88,
    marketMid: 7.900142,
    bankMid: 7.6425,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 21126761,
    foreignAtMarketMid: 23709326,
    foreignAtBankMid: 24691358,
    diffForeign: 2582565,
    diffTWD: 3268,
    diffPct: 12.2,
    cashSell: 0.00142,
    cashBuy: 0.00101,
    marketMid: 0.001265,
    bankMid: 0.001215,
    spotAvailable: false,
  },
} as const;

/** 資料更新時間（台灣銀行） */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/03 20:53:11';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-03';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-04';
