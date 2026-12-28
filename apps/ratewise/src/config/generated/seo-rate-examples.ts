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
 * 匯率時間：2026/12/28 09:24:00
 * 生成日期：2026-12-28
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
    foreignAtCash: 900,
    foreignAtMarketMid: 908,
    foreignAtBankMid: 909,
    diffForeign: 8,
    diffTWD: 273,
    diffPct: 0.9,
    cashSell: 33.35,
    cashBuy: 32.68,
    marketMid: 33.046927,
    bankMid: 33.015,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144370,
    foreignAtMarketMid: 147168,
    foreignAtBankMid: 148957,
    diffForeign: 2798,
    diffTWD: 570,
    diffPct: 1.9,
    cashSell: 0.2078,
    cashBuy: 0.195,
    marketMid: 0.203849,
    bankMid: 0.2014,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 835,
    foreignAtMarketMid: 850,
    foreignAtBankMid: 851,
    diffForeign: 15,
    diffTWD: 511,
    diffPct: 1.7,
    cashSell: 35.92,
    cashBuy: 34.58,
    marketMid: 35.308241,
    bankMid: 35.25,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 694,
    foreignAtMarketMid: 711,
    foreignAtBankMid: 712,
    diffForeign: 17,
    diffTWD: 688,
    diffPct: 2.3,
    cashSell: 43.21,
    cashBuy: 41.09,
    marketMid: 42.219032,
    bankMid: 42.15,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5987,
    foreignAtMarketMid: 6072,
    foreignAtBankMid: 6085,
    diffForeign: 85,
    diffTWD: 421,
    diffPct: 1.4,
    cashSell: 5.011,
    cashBuy: 4.849,
    marketMid: 4.940711,
    bankMid: 4.93,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1115242,
    foreignAtMarketMid: 1210839,
    foreignAtBankMid: 1202405,
    diffForeign: 95597,
    diffTWD: 2369,
    diffPct: 8.6,
    cashSell: 0.0269,
    cashBuy: 0.023,
    marketMid: 0.024776,
    bankMid: 0.02495,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7029,
    foreignAtMarketMid: 7123,
    foreignAtBankMid: 7201,
    diffForeign: 94,
    diffTWD: 397,
    diffPct: 1.3,
    cashSell: 4.268,
    cashBuy: 4.064,
    marketMid: 4.211537,
    bankMid: 4.166,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1369,
    foreignAtMarketMid: 1394,
    foreignAtBankMid: 1394,
    diffForeign: 25,
    diffTWD: 541,
    diffPct: 1.8,
    cashSell: 21.91,
    cashBuy: 21.13,
    marketMid: 21.51463,
    bankMid: 21.52,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1278,
    foreignAtMarketMid: 1304,
    foreignAtBankMid: 1303,
    diffForeign: 26,
    diffTWD: 609,
    diffPct: 2.1,
    cashSell: 23.48,
    cashBuy: 22.57,
    marketMid: 23.003312,
    bankMid: 23.025,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1164,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1185,
    diffForeign: 17,
    diffTWD: 435,
    diffPct: 1.5,
    cashSell: 25.78,
    cashBuy: 24.87,
    marketMid: 25.405859,
    bankMid: 25.325,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 774,
    foreignAtMarketMid: 784,
    foreignAtBankMid: 786,
    diffForeign: 10,
    diffTWD: 383,
    diffPct: 1.3,
    cashSell: 38.75,
    cashBuy: 37.55,
    marketMid: 38.255547,
    bankMid: 38.15,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1649,
    foreignAtMarketMid: 1684,
    foreignAtBankMid: 1689,
    diffForeign: 35,
    diffTWD: 622,
    diffPct: 2.1,
    cashSell: 18.19,
    cashBuy: 17.34,
    marketMid: 17.812929,
    bankMid: 17.765,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29028,
    foreignAtMarketMid: 30901,
    foreignAtBankMid: 31966,
    diffForeign: 1873,
    diffTWD: 1818,
    diffPct: 6.5,
    cashSell: 1.0335,
    cashBuy: 0.8435,
    marketMid: 0.970856,
    bankMid: 0.9385,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51600,
    foreignAtMarketMid: 58201,
    foreignAtBankMid: 58207,
    diffForeign: 6601,
    diffTWD: 3403,
    diffPct: 12.8,
    cashSell: 0.5814,
    cashBuy: 0.4494,
    marketMid: 0.515452,
    bankMid: 0.5154,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16737239,
    foreignAtBankMid: 16853933,
    diffForeign: 2652732,
    diffTWD: 4755,
    diffPct: 18.8,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001792,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3546,
    foreignAtMarketMid: 3780,
    foreignAtBankMid: 3897,
    diffForeign: 234,
    diffTWD: 1860,
    diffPct: 6.6,
    cashSell: 8.461,
    cashBuy: 6.936,
    marketMid: 7.936508,
    bankMid: 7.6985,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23556311,
    foreignAtBankMid: 23904382,
    diffForeign: 3008366,
    diffTWD: 3831,
    diffPct: 14.6,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001274,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/28 09:24:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-28T01:24:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-28T01:24:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-28';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-28';
