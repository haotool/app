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
 * 匯率時間：2026/12/11 16:22:00
 * 生成日期：2026-12-11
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
    foreignAtMarketMid: 907,
    foreignAtBankMid: 908,
    diffForeign: 8,
    diffTWD: 257,
    diffPct: 0.9,
    cashSell: 33.36,
    cashBuy: 32.69,
    marketMid: 33.074252,
    bankMid: 33.025,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143472,
    foreignAtMarketMid: 146404,
    foreignAtBankMid: 148002,
    diffForeign: 2932,
    diffTWD: 601,
    diffPct: 2,
    cashSell: 0.2091,
    cashBuy: 0.1963,
    marketMid: 0.204912,
    bankMid: 0.2027,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 825,
    foreignAtMarketMid: 838,
    foreignAtBankMid: 841,
    diffForeign: 13,
    diffTWD: 453,
    diffPct: 1.5,
    cashSell: 36.36,
    cashBuy: 35.02,
    marketMid: 35.811488,
    bankMid: 35.69,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 685,
    foreignAtMarketMid: 699,
    foreignAtBankMid: 702,
    diffForeign: 14,
    diffTWD: 575,
    diffPct: 2,
    cashSell: 43.78,
    cashBuy: 41.66,
    marketMid: 42.94057,
    bankMid: 42.72,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5976,
    foreignAtMarketMid: 6066,
    foreignAtBankMid: 6074,
    diffForeign: 90,
    diffTWD: 445,
    diffPct: 1.5,
    cashSell: 5.02,
    cashBuy: 4.858,
    marketMid: 4.945598,
    bankMid: 4.939,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1106195,
    foreignAtMarketMid: 1206166,
    foreignAtBankMid: 1191895,
    diffForeign: 99971,
    diffTWD: 2487,
    diffPct: 9,
    cashSell: 0.02712,
    cashBuy: 0.02322,
    marketMid: 0.024872,
    bankMid: 0.02517,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7019,
    foreignAtMarketMid: 7109,
    foreignAtBankMid: 7191,
    diffForeign: 90,
    diffTWD: 380,
    diffPct: 1.3,
    cashSell: 4.274,
    cashBuy: 4.07,
    marketMid: 4.219837,
    bankMid: 4.172,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1367,
    foreignAtMarketMid: 1391,
    foreignAtBankMid: 1391,
    diffForeign: 24,
    diffTWD: 516,
    diffPct: 1.8,
    cashSell: 21.95,
    cashBuy: 21.17,
    marketMid: 21.572181,
    bankMid: 21.56,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1279,
    foreignAtMarketMid: 1301,
    foreignAtBankMid: 1304,
    diffForeign: 22,
    diffTWD: 514,
    diffPct: 1.7,
    cashSell: 23.46,
    cashBuy: 22.55,
    marketMid: 23.057945,
    bankMid: 23.005,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1160,
    foreignAtMarketMid: 1174,
    foreignAtBankMid: 1180,
    diffForeign: 14,
    diffTWD: 379,
    diffPct: 1.3,
    cashSell: 25.87,
    cashBuy: 24.96,
    marketMid: 25.543437,
    bankMid: 25.415,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 770,
    foreignAtMarketMid: 780,
    foreignAtBankMid: 782,
    diffForeign: 10,
    diffTWD: 386,
    diffPct: 1.3,
    cashSell: 38.96,
    cashBuy: 37.76,
    marketMid: 38.45858,
    bankMid: 38.36,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1649,
    foreignAtMarketMid: 1690,
    foreignAtBankMid: 1689,
    diffForeign: 41,
    diffTWD: 715,
    diffPct: 2.4,
    cashSell: 18.19,
    cashBuy: 17.34,
    marketMid: 17.756312,
    bankMid: 17.765,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28905,
    foreignAtMarketMid: 30779,
    foreignAtBankMid: 31817,
    diffForeign: 1874,
    diffTWD: 1827,
    diffPct: 6.5,
    cashSell: 1.0379,
    cashBuy: 0.8479,
    marketMid: 0.974702,
    bankMid: 0.9429,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51449,
    foreignAtMarketMid: 58217,
    foreignAtBankMid: 58016,
    diffForeign: 6768,
    diffTWD: 3487,
    diffPct: 13.2,
    cashSell: 0.5831,
    cashBuy: 0.4511,
    marketMid: 0.515316,
    bankMid: 0.5171,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16698541,
    foreignAtBankMid: 17341040,
    diffForeign: 2275464,
    diffTWD: 4088,
    diffPct: 15.8,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001797,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3554,
    foreignAtMarketMid: 3763,
    foreignAtBankMid: 3907,
    diffForeign: 209,
    diffTWD: 1667,
    diffPct: 5.9,
    cashSell: 8.441,
    cashBuy: 6.916,
    marketMid: 7.972002,
    bankMid: 7.6785,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23588202,
    foreignAtBankMid: 24489796,
    diffForeign: 2609181,
    diffTWD: 3318,
    diffPct: 12.4,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001272,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/11 16:22:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-11T08:22:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-11T08:22:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-11';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-11';
