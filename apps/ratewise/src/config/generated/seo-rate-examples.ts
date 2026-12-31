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
 * 匯率時間：2026/12/31 09:07:00
 * 生成日期：2026-12-31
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
    foreignAtCash: 899,
    foreignAtMarketMid: 906,
    foreignAtBankMid: 908,
    diffForeign: 7,
    diffTWD: 228,
    diffPct: 0.8,
    cashSell: 33.365,
    cashBuy: 32.695,
    marketMid: 33.111486,
    bankMid: 33.03,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144648,
    foreignAtMarketMid: 147352,
    foreignAtBankMid: 149254,
    diffForeign: 2704,
    diffTWD: 551,
    diffPct: 1.9,
    cashSell: 0.2074,
    cashBuy: 0.1946,
    marketMid: 0.203594,
    bankMid: 0.201,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 843,
    foreignAtMarketMid: 855,
    foreignAtBankMid: 859,
    diffForeign: 12,
    diffTWD: 436,
    diffPct: 1.5,
    cashSell: 35.59,
    cashBuy: 34.25,
    marketMid: 35.072952,
    bankMid: 34.92,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 699,
    foreignAtMarketMid: 714,
    foreignAtBankMid: 716,
    diffForeign: 15,
    diffTWD: 633,
    diffPct: 2.2,
    cashSell: 42.94,
    cashBuy: 40.82,
    marketMid: 42.034468,
    bankMid: 41.88,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5959,
    foreignAtMarketMid: 6057,
    foreignAtBankMid: 6057,
    diffForeign: 98,
    diffTWD: 483,
    diffPct: 1.6,
    cashSell: 5.034,
    cashBuy: 4.872,
    marketMid: 4.952947,
    bankMid: 4.953,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1111111,
    foreignAtMarketMid: 1208822,
    foreignAtBankMid: 1197605,
    diffForeign: 97711,
    diffTWD: 2425,
    diffPct: 8.8,
    cashSell: 0.027,
    cashBuy: 0.0231,
    marketMid: 0.024818,
    bankMid: 0.02505,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7029,
    foreignAtMarketMid: 7111,
    foreignAtBankMid: 7201,
    diffForeign: 82,
    diffTWD: 347,
    diffPct: 1.2,
    cashSell: 4.268,
    cashBuy: 4.064,
    marketMid: 4.218662,
    bankMid: 4.166,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1376,
    foreignAtMarketMid: 1400,
    foreignAtBankMid: 1401,
    diffForeign: 24,
    diffTWD: 515,
    diffPct: 1.7,
    cashSell: 21.81,
    cashBuy: 21.03,
    marketMid: 21.435768,
    bankMid: 21.42,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1285,
    foreignAtMarketMid: 1309,
    foreignAtBankMid: 1310,
    diffForeign: 24,
    diffTWD: 544,
    diffPct: 1.8,
    cashSell: 23.35,
    cashBuy: 22.44,
    marketMid: 22.92684,
    bankMid: 22.895,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1165,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1186,
    diffForeign: 16,
    diffTWD: 414,
    diffPct: 1.4,
    cashSell: 25.75,
    cashBuy: 24.84,
    marketMid: 25.394891,
    bankMid: 25.295,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 780,
    foreignAtMarketMid: 787,
    foreignAtBankMid: 792,
    diffForeign: 7,
    diffTWD: 283,
    diffPct: 1,
    cashSell: 38.47,
    cashBuy: 37.27,
    marketMid: 38.106852,
    bankMid: 37.87,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1662,
    foreignAtMarketMid: 1692,
    foreignAtBankMid: 1702,
    diffForeign: 30,
    diffTWD: 531,
    diffPct: 1.8,
    cashSell: 18.05,
    cashBuy: 17.2,
    marketMid: 17.730811,
    bankMid: 17.625,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29025,
    foreignAtMarketMid: 30843,
    foreignAtBankMid: 31962,
    diffForeign: 1818,
    diffTWD: 1769,
    diffPct: 6.3,
    cashSell: 1.0336,
    cashBuy: 0.8436,
    marketMid: 0.972659,
    bankMid: 0.9386,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51635,
    foreignAtMarketMid: 58223,
    foreignAtBankMid: 58252,
    diffForeign: 6588,
    diffTWD: 3395,
    diffPct: 12.8,
    cashSell: 0.581,
    cashBuy: 0.449,
    marketMid: 0.51526,
    bankMid: 0.515,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16756417,
    foreignAtBankMid: 16853933,
    diffForeign: 2671910,
    diffTWD: 4784,
    diffPct: 19,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.00179,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3554,
    foreignAtMarketMid: 3779,
    foreignAtBankMid: 3907,
    diffForeign: 225,
    diffTWD: 1789,
    diffPct: 6.3,
    cashSell: 8.441,
    cashBuy: 6.916,
    marketMid: 7.937768,
    bankMid: 7.6785,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23537226,
    foreignAtBankMid: 23904382,
    diffForeign: 2989281,
    diffTWD: 3810,
    diffPct: 14.5,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001275,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/31 09:07:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-31T01:07:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-31T01:07:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-31';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-31';
