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
 * 匯率時間：2026/12/29 09:25:00
 * 生成日期：2026-12-29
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
    foreignAtCash: 901,
    foreignAtMarketMid: 906,
    foreignAtBankMid: 910,
    diffForeign: 5,
    diffTWD: 173,
    diffPct: 0.6,
    cashSell: 33.305,
    cashBuy: 32.635,
    marketMid: 33.112583,
    bankMid: 32.97,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 145208,
    foreignAtMarketMid: 147464,
    foreignAtBankMid: 149850,
    diffForeign: 2256,
    diffTWD: 459,
    diffPct: 1.6,
    cashSell: 0.2066,
    cashBuy: 0.1938,
    marketMid: 0.203439,
    bankMid: 0.2002,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 838,
    foreignAtMarketMid: 850,
    foreignAtBankMid: 854,
    diffForeign: 12,
    diffTWD: 410,
    diffPct: 1.4,
    cashSell: 35.78,
    cashBuy: 34.44,
    marketMid: 35.290796,
    bankMid: 35.11,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 695,
    foreignAtMarketMid: 710,
    foreignAtBankMid: 713,
    diffForeign: 15,
    diffTWD: 637,
    diffPct: 2.2,
    cashSell: 43.14,
    cashBuy: 41.02,
    marketMid: 42.22438,
    bankMid: 42.08,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5988,
    foreignAtMarketMid: 6066,
    foreignAtBankMid: 6086,
    diffForeign: 78,
    diffTWD: 386,
    diffPct: 1.3,
    cashSell: 5.01,
    cashBuy: 4.848,
    marketMid: 4.945598,
    bankMid: 4.929,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1113999,
    foreignAtMarketMid: 1211275,
    foreignAtBankMid: 1200961,
    diffForeign: 97276,
    diffTWD: 2409,
    diffPct: 8.7,
    cashSell: 0.02693,
    cashBuy: 0.02303,
    marketMid: 0.024767,
    bankMid: 0.02498,
    spotAvailable: false,
  },
  HKD: {
    exampleTWD: 30000,
    foreignAtCash: 7039,
    foreignAtMarketMid: 7111,
    foreignAtBankMid: 7212,
    diffForeign: 72,
    diffTWD: 302,
    diffPct: 1,
    cashSell: 4.262,
    cashBuy: 4.058,
    marketMid: 4.219035,
    bankMid: 4.16,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1369,
    foreignAtMarketMid: 1391,
    foreignAtBankMid: 1393,
    diffForeign: 22,
    diffTWD: 493,
    diffPct: 1.7,
    cashSell: 21.92,
    cashBuy: 21.14,
    marketMid: 21.560088,
    bankMid: 21.53,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1280,
    foreignAtMarketMid: 1303,
    foreignAtBankMid: 1306,
    diffForeign: 23,
    diffTWD: 510,
    diffPct: 1.7,
    cashSell: 23.43,
    cashBuy: 22.52,
    marketMid: 23.031922,
    bankMid: 22.975,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1166,
    foreignAtMarketMid: 1181,
    foreignAtBankMid: 1187,
    diffForeign: 15,
    diffTWD: 379,
    diffPct: 1.3,
    cashSell: 25.73,
    cashBuy: 24.82,
    marketMid: 25.405213,
    bankMid: 25.275,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 778,
    foreignAtMarketMid: 785,
    foreignAtBankMid: 790,
    diffForeign: 7,
    diffTWD: 267,
    diffPct: 0.9,
    cashSell: 38.58,
    cashBuy: 37.38,
    marketMid: 38.236531,
    bankMid: 37.98,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1653,
    foreignAtMarketMid: 1685,
    foreignAtBankMid: 1693,
    diffForeign: 32,
    diffTWD: 572,
    diffPct: 1.9,
    cashSell: 18.15,
    cashBuy: 17.3,
    marketMid: 17.804049,
    bankMid: 17.725,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29061,
    foreignAtMarketMid: 30903,
    foreignAtBankMid: 32007,
    diffForeign: 1842,
    diffTWD: 1788,
    diffPct: 6.3,
    cashSell: 1.0323,
    cashBuy: 0.8423,
    marketMid: 0.970773,
    bankMid: 0.9373,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51831,
    foreignAtMarketMid: 58307,
    foreignAtBankMid: 58502,
    diffForeign: 6476,
    diffTWD: 3332,
    diffPct: 12.5,
    cashSell: 0.5788,
    cashBuy: 0.4468,
    marketMid: 0.514519,
    bankMid: 0.5128,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14084507,
    foreignAtMarketMid: 16729282,
    foreignAtBankMid: 16853933,
    diffForeign: 2644775,
    diffTWD: 4743,
    diffPct: 18.8,
    cashSell: 0.00213,
    cashBuy: 0.00143,
    marketMid: 0.001793,
    bankMid: 0.00178,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3559,
    foreignAtMarketMid: 3781,
    foreignAtBankMid: 3913,
    diffForeign: 222,
    diffTWD: 1757,
    diffPct: 6.2,
    cashSell: 8.429,
    cashBuy: 6.904,
    marketMid: 7.935248,
    bankMid: 7.6665,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20547945,
    foreignAtMarketMid: 23562215,
    foreignAtBankMid: 23904382,
    diffForeign: 3014270,
    diffTWD: 3838,
    diffPct: 14.7,
    cashSell: 0.00146,
    cashBuy: 0.00105,
    marketMid: 0.001273,
    bankMid: 0.001255,
    spotAvailable: false,
  },
} as const;

/** 牌告時間（台北時間，YYYY/MM/DD HH:mm:ss）：臺銀發布時間；來源未提供時為本站檢查時間 */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/29 09:25:00';

/** 與 SEO_RATE_EXAMPLES_UPDATE_TIME 同一時間點的 ISO 8601，供 <time dateTime> */
export const SEO_RATE_EXAMPLES_UPDATE_TIME_ISO = '2026-12-29T01:25:00.000Z';

/** 臺灣銀行牌告發布時間（ISO 8601，供 <time dateTime>；來源未提供時為 null） */
export const SEO_RATE_EXAMPLES_SOURCE_PUBLISHED_AT: string | null = '2026-12-29T01:25:00.000Z';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-29';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-29';
