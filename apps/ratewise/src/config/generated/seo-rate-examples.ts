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
 * 匯率時間：2026/12/12 09:25:00
 * 生成日期：2026-12-13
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
    diffTWD: 258,
    diffPct: 0.9,
    cashSell: 33.36,
    cashBuy: 32.69,
    marketMid: 33.073158,
    bankMid: 33.025,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143747,
    foreignAtMarketMid: 146280,
    foreignAtBankMid: 148295,
    diffForeign: 2533,
    diffTWD: 520,
    diffPct: 1.8,
    cashSell: 0.2087,
    cashBuy: 0.1959,
    marketMid: 0.205086,
    bankMid: 0.2023,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 828,
    foreignAtMarketMid: 840,
    foreignAtBankMid: 844,
    diffForeign: 12,
    diffTWD: 435,
    diffPct: 1.5,
    cashSell: 36.22,
    cashBuy: 34.88,
    marketMid: 35.695163,
    bankMid: 35.55,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 686,
    foreignAtMarketMid: 702,
    foreignAtBankMid: 704,
    diffForeign: 16,
    diffTWD: 644,
    diffPct: 2.2,
    cashSell: 43.7,
    cashBuy: 41.58,
    marketMid: 42.762455,
    bankMid: 42.64,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5981,
    foreignAtMarketMid: 6060,
    foreignAtBankMid: 6079,
    diffForeign: 79,
    diffTWD: 392,
    diffPct: 1.3,
    cashSell: 5.016,
    cashBuy: 4.854,
    marketMid: 4.950495,
    bankMid: 4.935,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1105787,
    foreignAtMarketMid: 1202304,
    foreignAtBankMid: 1191422,
    diffForeign: 96517,
    diffTWD: 2408,
    diffPct: 8.7,
    cashSell: 0.02713,
    cashBuy: 0.02323,
    marketMid: 0.024952,
    bankMid: 0.02518,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7018,
    foreignAtMarketMid: 7102,
    foreignAtBankMid: 7189,
    diffForeign: 84,
    diffTWD: 358,
    diffPct: 1.2,
    cashSell: 4.275,
    cashBuy: 4.071,
    marketMid: 4.224043,
    bankMid: 4.173,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1365,
    foreignAtMarketMid: 1390,
    foreignAtBankMid: 1390,
    diffForeign: 25,
    diffTWD: 540,
    diffPct: 1.8,
    cashSell: 21.98,
    cashBuy: 21.2,
    marketMid: 21.584287,
    bankMid: 21.59,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1280,
    foreignAtMarketMid: 1303,
    foreignAtBankMid: 1306,
    diffForeign: 23,
    diffTWD: 530,
    diffPct: 1.8,
    cashSell: 23.43,
    cashBuy: 22.52,
    marketMid: 23.016019,
    bankMid: 22.975,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1161,
    foreignAtMarketMid: 1176,
    foreignAtBankMid: 1181,
    diffForeign: 15,
    diffTWD: 398,
    diffPct: 1.3,
    cashSell: 25.85,
    cashBuy: 24.94,
    marketMid: 25.506951,
    bankMid: 25.395,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 774,
    foreignAtMarketMid: 782,
    foreignAtBankMid: 787,
    diffForeign: 8,
    diffTWD: 288,
    diffPct: 1,
    cashSell: 38.74,
    cashBuy: 37.54,
    marketMid: 38.368568,
    bankMid: 38.14,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1649,
    foreignAtMarketMid: 1685,
    foreignAtBankMid: 1689,
    diffForeign: 36,
    diffTWD: 636,
    diffPct: 2.2,
    cashSell: 18.19,
    cashBuy: 17.34,
    marketMid: 17.804366,
    bankMid: 17.765,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 28955,
    foreignAtMarketMid: 30813,
    foreignAtBankMid: 31878,
    diffForeign: 1858,
    diffTWD: 1809,
    diffPct: 6.4,
    cashSell: 1.0361,
    cashBuy: 0.8461,
    marketMid: 0.973629,
    bankMid: 0.9411,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51458,
    foreignAtMarketMid: 58166,
    foreignAtBankMid: 58027,
    diffForeign: 6708,
    diffTWD: 3460,
    diffPct: 13,
    cashSell: 0.583,
    cashBuy: 0.451,
    marketMid: 0.515768,
    bankMid: 0.517,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16701757,
    foreignAtBankMid: 17341040,
    diffForeign: 2278680,
    diffTWD: 4093,
    diffPct: 15.8,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001796,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3559,
    foreignAtMarketMid: 3781,
    foreignAtBankMid: 3913,
    diffForeign: 222,
    diffTWD: 1759,
    diffPct: 6.2,
    cashSell: 8.429,
    cashBuy: 6.904,
    marketMid: 7.934745,
    bankMid: 7.6665,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23622423,
    foreignAtBankMid: 24489796,
    diffForeign: 2643402,
    diffTWD: 3357,
    diffPct: 12.6,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.00127,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/12 09:25:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-12T01:25:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-12T01:25:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-12';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-13';
