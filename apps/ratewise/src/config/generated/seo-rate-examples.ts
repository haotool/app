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
 * 匯率時間：2026/12/14 09:22:00
 * 生成日期：2026-12-14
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
    diffTWD: 277,
    diffPct: 0.9,
    cashSell: 33.37,
    cashBuy: 32.7,
    marketMid: 33.062223,
    bankMid: 33.035,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143816,
    foreignAtMarketMid: 146401,
    foreignAtBankMid: 148368,
    diffForeign: 2585,
    diffTWD: 530,
    diffPct: 1.8,
    cashSell: 0.2086,
    cashBuy: 0.1958,
    marketMid: 0.204917,
    bankMid: 0.2022,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 828,
    foreignAtMarketMid: 842,
    foreignAtBankMid: 844,
    diffForeign: 14,
    diffTWD: 473,
    diffPct: 1.6,
    cashSell: 36.22,
    cashBuy: 34.88,
    marketMid: 35.649353,
    bankMid: 35.55,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 687,
    foreignAtMarketMid: 703,
    foreignAtBankMid: 704,
    diffForeign: 16,
    diffTWD: 672,
    diffPct: 2.3,
    cashSell: 43.68,
    cashBuy: 41.56,
    marketMid: 42.702195,
    bankMid: 42.62,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5980,
    foreignAtMarketMid: 6060,
    foreignAtBankMid: 6078,
    diffForeign: 80,
    diffTWD: 398,
    diffPct: 1.3,
    cashSell: 5.017,
    cashBuy: 4.855,
    marketMid: 4.950495,
    bankMid: 4.936,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1100110,
    foreignAtMarketMid: 1202762,
    foreignAtBankMid: 1184834,
    diffForeign: 102652,
    diffTWD: 2560,
    diffPct: 9.3,
    cashSell: 0.02727,
    cashBuy: 0.02337,
    marketMid: 0.024943,
    bankMid: 0.02532,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7019,
    foreignAtMarketMid: 7108,
    foreignAtBankMid: 7191,
    diffForeign: 89,
    diffTWD: 373,
    diffPct: 1.3,
    cashSell: 4.274,
    cashBuy: 4.07,
    marketMid: 4.220798,
    bankMid: 4.172,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1365,
    foreignAtMarketMid: 1391,
    foreignAtBankMid: 1390,
    diffForeign: 26,
    diffTWD: 563,
    diffPct: 1.9,
    cashSell: 21.98,
    cashBuy: 21.2,
    marketMid: 21.567528,
    bankMid: 21.59,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1280,
    foreignAtMarketMid: 1305,
    foreignAtBankMid: 1306,
    diffForeign: 25,
    diffTWD: 568,
    diffPct: 1.9,
    cashSell: 23.43,
    cashBuy: 22.52,
    marketMid: 22.986392,
    bankMid: 22.975,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1160,
    foreignAtMarketMid: 1177,
    foreignAtBankMid: 1181,
    diffForeign: 17,
    diffTWD: 430,
    diffPct: 1.5,
    cashSell: 25.86,
    cashBuy: 24.95,
    marketMid: 25.489396,
    bankMid: 25.405,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 775,
    foreignAtMarketMid: 783,
    foreignAtBankMid: 787,
    diffForeign: 8,
    diffTWD: 312,
    diffPct: 1.1,
    cashSell: 38.72,
    cashBuy: 37.52,
    marketMid: 38.317112,
    bankMid: 38.12,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1649,
    foreignAtMarketMid: 1685,
    foreignAtBankMid: 1689,
    diffForeign: 36,
    diffTWD: 640,
    diffPct: 2.2,
    cashSell: 18.19,
    cashBuy: 17.34,
    marketMid: 17.802147,
    bankMid: 17.765,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28935,
    foreignAtMarketMid: 30809,
    foreignAtBankMid: 31854,
    diffForeign: 1874,
    diffTWD: 1825,
    diffPct: 6.5,
    cashSell: 1.0368,
    cashBuy: 0.8468,
    marketMid: 0.973737,
    bankMid: 0.9418,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51352,
    foreignAtMarketMid: 58149,
    foreignAtBankMid: 57893,
    diffForeign: 6797,
    diffTWD: 3507,
    diffPct: 13.2,
    cashSell: 0.5842,
    cashBuy: 0.4522,
    marketMid: 0.515915,
    bankMid: 0.5182,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16704248,
    foreignAtBankMid: 16853933,
    diffForeign: 2619741,
    diffTWD: 4705,
    diffPct: 18.6,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001796,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3570,
    foreignAtMarketMid: 3785,
    foreignAtBankMid: 3926,
    diffForeign: 215,
    diffTWD: 1708,
    diffPct: 6,
    cashSell: 8.404,
    cashBuy: 6.879,
    marketMid: 7.925437,
    bankMid: 7.6415,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20689655,
    foreignAtMarketMid: 23549618,
    foreignAtBankMid: 24096386,
    diffForeign: 2859963,
    diffTWD: 3643,
    diffPct: 13.8,
    cashSell: 0.00145,
    cashBuy: 0.00104,
    marketMid: 0.001274,
    bankMid: 0.001245,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/14 09:22:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-14T01:22:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-14T01:22:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-14';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-14';
