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
 * 匯率時間：2026/12/23 09:25:00
 * 生成日期：2026-12-23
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
    foreignAtCash: 897,
    foreignAtMarketMid: 906,
    foreignAtBankMid: 906,
    diffForeign: 9,
    diffTWD: 298,
    diffPct: 1,
    cashSell: 33.435,
    cashBuy: 32.765,
    marketMid: 33.102718,
    bankMid: 33.1,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143747,
    foreignAtMarketMid: 146484,
    foreignAtBankMid: 148295,
    diffForeign: 2737,
    diffTWD: 560,
    diffPct: 1.9,
    cashSell: 0.2087,
    cashBuy: 0.1959,
    marketMid: 0.204801,
    bankMid: 0.2023,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 833,
    foreignAtMarketMid: 848,
    foreignAtBankMid: 849,
    diffForeign: 15,
    diffTWD: 505,
    diffPct: 1.7,
    cashSell: 36,
    cashBuy: 34.66,
    marketMid: 35.394471,
    bankMid: 35.33,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 692,
    foreignAtMarketMid: 709,
    foreignAtBankMid: 710,
    diffForeign: 17,
    diffTWD: 685,
    diffPct: 2.3,
    cashSell: 43.33,
    cashBuy: 41.21,
    marketMid: 42.340588,
    bankMid: 42.27,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5993,
    foreignAtMarketMid: 6090,
    foreignAtBankMid: 6091,
    diffForeign: 97,
    diffTWD: 479,
    diffPct: 1.6,
    cashSell: 5.006,
    cashBuy: 4.844,
    marketMid: 4.926108,
    bankMid: 4.925,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1111935,
    foreignAtMarketMid: 1212168,
    foreignAtBankMid: 1198562,
    diffForeign: 100233,
    diffTWD: 2481,
    diffPct: 9,
    cashSell: 0.02698,
    cashBuy: 0.02308,
    marketMid: 0.024749,
    bankMid: 0.02503,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7008,
    foreignAtMarketMid: 7100,
    foreignAtBankMid: 7179,
    diffForeign: 92,
    diffTWD: 390,
    diffPct: 1.3,
    cashSell: 4.281,
    cashBuy: 4.077,
    marketMid: 4.2254,
    bankMid: 4.179,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1366,
    foreignAtMarketMid: 1394,
    foreignAtBankMid: 1391,
    diffForeign: 28,
    diffTWD: 607,
    diffPct: 2.1,
    cashSell: 21.96,
    cashBuy: 21.18,
    marketMid: 21.515556,
    bankMid: 21.57,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1275,
    foreignAtMarketMid: 1300,
    foreignAtBankMid: 1300,
    diffForeign: 25,
    diffTWD: 588,
    diffPct: 2,
    cashSell: 23.53,
    cashBuy: 22.62,
    marketMid: 23.069115,
    bankMid: 23.075,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1162,
    foreignAtMarketMid: 1179,
    foreignAtBankMid: 1183,
    diffForeign: 17,
    diffTWD: 434,
    diffPct: 1.5,
    cashSell: 25.82,
    cashBuy: 24.91,
    marketMid: 25.446588,
    bankMid: 25.365,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 775,
    foreignAtMarketMid: 784,
    foreignAtBankMid: 787,
    diffForeign: 9,
    diffTWD: 344,
    diffPct: 1.2,
    cashSell: 38.72,
    cashBuy: 37.52,
    marketMid: 38.276047,
    bankMid: 38.12,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1645,
    foreignAtMarketMid: 1683,
    foreignAtBankMid: 1684,
    diffForeign: 38,
    diffTWD: 685,
    diffPct: 2.3,
    cashSell: 18.24,
    cashBuy: 17.39,
    marketMid: 17.823406,
    bankMid: 17.815,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28986,
    foreignAtMarketMid: 30881,
    foreignAtBankMid: 31915,
    diffForeign: 1895,
    diffTWD: 1842,
    diffPct: 6.5,
    cashSell: 1.035,
    cashBuy: 0.845,
    marketMid: 0.971457,
    bankMid: 0.94,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51449,
    foreignAtMarketMid: 58286,
    foreignAtBankMid: 58016,
    diffForeign: 6837,
    diffTWD: 3519,
    diffPct: 13.3,
    cashSell: 0.5831,
    cashBuy: 0.4511,
    marketMid: 0.514706,
    bankMid: 0.5171,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16695704,
    foreignAtBankMid: 16853933,
    diffForeign: 2611197,
    diffTWD: 4692,
    diffPct: 18.5,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001797,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3554,
    foreignAtMarketMid: 3785,
    foreignAtBankMid: 3907,
    diffForeign: 231,
    diffTWD: 1834,
    diffPct: 6.5,
    cashSell: 8.442,
    cashBuy: 6.917,
    marketMid: 7.925814,
    bankMid: 7.6795,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23648708,
    foreignAtBankMid: 23904382,
    diffForeign: 3100763,
    diffTWD: 3934,
    diffPct: 15.1,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001269,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/23 09:25:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-23T01:25:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-23T01:25:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-23';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-23';
