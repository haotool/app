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
 * 匯率時間：2026/12/07 18:58:50
 * 生成日期：2026-12-07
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
    foreignAtMarketMid: 908,
    foreignAtBankMid: 912,
    diffForeign: 5,
    diffTWD: 180,
    diffPct: 0.6,
    cashSell: 33.23,
    cashBuy: 32.56,
    marketMid: 33.030553,
    bankMid: 32.895,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143472,
    foreignAtMarketMid: 145980,
    foreignAtBankMid: 148002,
    diffForeign: 2508,
    diffTWD: 516,
    diffPct: 1.7,
    cashSell: 0.2091,
    cashBuy: 0.1963,
    marketMid: 0.205507,
    bankMid: 0.2027,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 826,
    foreignAtMarketMid: 839,
    foreignAtBankMid: 842,
    diffForeign: 13,
    diffTWD: 472,
    diffPct: 1.6,
    cashSell: 36.32,
    cashBuy: 34.98,
    marketMid: 35.748758,
    bankMid: 35.65,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 685,
    foreignAtMarketMid: 700,
    foreignAtBankMid: 702,
    diffForeign: 15,
    diffTWD: 608,
    diffPct: 2.1,
    cashSell: 43.77,
    cashBuy: 41.65,
    marketMid: 42.883486,
    bankMid: 42.71,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5987,
    foreignAtMarketMid: 6069,
    foreignAtBankMid: 6085,
    diffForeign: 82,
    diffTWD: 406,
    diffPct: 1.4,
    cashSell: 5.011,
    cashBuy: 4.849,
    marketMid: 4.943154,
    bankMid: 4.93,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1100514,
    foreignAtMarketMid: 1196461,
    foreignAtBankMid: 1185302,
    diffForeign: 95947,
    diffTWD: 2406,
    diffPct: 8.7,
    cashSell: 0.02726,
    cashBuy: 0.02336,
    marketMid: 0.025074,
    bankMid: 0.02531,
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
    foreignAtCash: 7049,
    foreignAtMarketMid: 7112,
    foreignAtBankMid: 7222,
    diffForeign: 63,
    diffTWD: 264,
    diffPct: 0.9,
    cashSell: 4.256,
    cashBuy: 4.052,
    marketMid: 4.218519,
    bankMid: 4.154,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1355,
    foreignAtMarketMid: 1379,
    foreignAtBankMid: 1379,
    diffForeign: 24,
    diffTWD: 527,
    diffPct: 1.8,
    cashSell: 22.14,
    cashBuy: 21.36,
    marketMid: 21.750952,
    bankMid: 21.75,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1271,
    foreignAtMarketMid: 1292,
    foreignAtBankMid: 1296,
    diffForeign: 21,
    diffTWD: 506,
    diffPct: 1.7,
    cashSell: 23.61,
    cashBuy: 22.7,
    marketMid: 23.21155,
    bankMid: 23.155,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1162,
    foreignAtMarketMid: 1176,
    foreignAtBankMid: 1183,
    diffForeign: 14,
    diffTWD: 371,
    diffPct: 1.3,
    cashSell: 25.82,
    cashBuy: 24.91,
    marketMid: 25.500446,
    bankMid: 25.365,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 767,
    foreignAtMarketMid: 775,
    foreignAtBankMid: 779,
    diffForeign: 8,
    diffTWD: 303,
    diffPct: 1,
    cashSell: 39.11,
    cashBuy: 37.91,
    marketMid: 38.714673,
    bankMid: 38.51,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1651,
    foreignAtMarketMid: 1689,
    foreignAtBankMid: 1691,
    diffForeign: 38,
    diffTWD: 671,
    diffPct: 2.3,
    cashSell: 18.17,
    cashBuy: 17.32,
    marketMid: 17.763882,
    bankMid: 17.745,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28966,
    foreignAtMarketMid: 30861,
    foreignAtBankMid: 31891,
    diffForeign: 1895,
    diffTWD: 1842,
    diffPct: 6.5,
    cashSell: 1.0357,
    cashBuy: 0.8457,
    marketMid: 0.972091,
    bankMid: 0.9407,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51751,
    foreignAtMarketMid: 58212,
    foreignAtBankMid: 58400,
    diffForeign: 6461,
    diffTWD: 3330,
    diffPct: 12.5,
    cashSell: 0.5797,
    cashBuy: 0.4477,
    marketMid: 0.515361,
    bankMid: 0.5137,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16717044,
    foreignAtBankMid: 17341040,
    diffForeign: 2293967,
    diffTWD: 4117,
    diffPct: 15.9,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001795,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3563,
    foreignAtMarketMid: 3803,
    foreignAtBankMid: 3918,
    diffForeign: 240,
    diffTWD: 1895,
    diffPct: 6.7,
    cashSell: 8.42,
    cashBuy: 6.895,
    marketMid: 7.888239,
    bankMid: 7.6575,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23672915,
    foreignAtBankMid: 24489796,
    diffForeign: 2693894,
    diffTWD: 3414,
    diffPct: 12.8,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001267,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 資料更新時間（台灣銀行） */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/07 18:58:50';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-07';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-07';
