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
 * 匯率時間：2026/12/05 13:48:57
 * 生成日期：2026-12-05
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
    foreignAtCash: 902,
    foreignAtMarketMid: 909,
    foreignAtBankMid: 911,
    diffForeign: 7,
    diffTWD: 225,
    diffPct: 0.8,
    cashSell: 33.265,
    cashBuy: 32.595,
    marketMid: 33.015286,
    bankMid: 32.93,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143541,
    foreignAtMarketMid: 145921,
    foreignAtBankMid: 148075,
    diffForeign: 2380,
    diffTWD: 489,
    diffPct: 1.7,
    cashSell: 0.209,
    cashBuy: 0.1962,
    marketMid: 0.205591,
    bankMid: 0.2026,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 827,
    foreignAtMarketMid: 839,
    foreignAtBankMid: 843,
    diffForeign: 12,
    diffTWD: 406,
    diffPct: 1.4,
    cashSell: 36.26,
    cashBuy: 34.92,
    marketMid: 35.769217,
    bankMid: 35.59,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 685,
    foreignAtMarketMid: 699,
    foreignAtBankMid: 702,
    diffForeign: 14,
    diffTWD: 610,
    diffPct: 2.1,
    cashSell: 43.79,
    cashBuy: 41.67,
    marketMid: 42.900043,
    bankMid: 42.73,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5981,
    foreignAtMarketMid: 6069,
    foreignAtBankMid: 6079,
    diffForeign: 88,
    diffTWD: 436,
    diffPct: 1.5,
    cashSell: 5.016,
    cashBuy: 4.854,
    marketMid: 4.943154,
    bankMid: 4.935,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1103347,
    foreignAtMarketMid: 1197174,
    foreignAtBankMid: 1188590,
    diffForeign: 93827,
    diffTWD: 2351,
    diffPct: 8.5,
    cashSell: 0.02719,
    cashBuy: 0.02329,
    marketMid: 0.025059,
    bankMid: 0.02524,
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
    foreignAtCash: 7042,
    foreignAtMarketMid: 7119,
    foreignAtBankMid: 7215,
    diffForeign: 77,
    diffTWD: 323,
    diffPct: 1.1,
    cashSell: 4.26,
    cashBuy: 4.056,
    marketMid: 4.214182,
    bankMid: 4.158,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1356,
    foreignAtMarketMid: 1379,
    foreignAtBankMid: 1381,
    diffForeign: 23,
    diffTWD: 490,
    diffPct: 1.7,
    cashSell: 22.12,
    cashBuy: 21.34,
    marketMid: 21.758524,
    bankMid: 21.73,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1271,
    foreignAtMarketMid: 1292,
    foreignAtBankMid: 1296,
    diffForeign: 21,
    diffTWD: 479,
    diffPct: 1.6,
    cashSell: 23.6,
    cashBuy: 22.69,
    marketMid: 23.22287,
    bankMid: 23.145,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1163,
    foreignAtMarketMid: 1177,
    foreignAtBankMid: 1184,
    diffForeign: 14,
    diffTWD: 357,
    diffPct: 1.2,
    cashSell: 25.8,
    cashBuy: 24.89,
    marketMid: 25.493295,
    bankMid: 25.345,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 767,
    foreignAtMarketMid: 774,
    foreignAtBankMid: 779,
    diffForeign: 7,
    diffTWD: 253,
    diffPct: 0.9,
    cashSell: 39.1,
    cashBuy: 37.9,
    marketMid: 38.770209,
    bankMid: 38.5,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1656,
    foreignAtMarketMid: 1688,
    foreignAtBankMid: 1695,
    diffForeign: 32,
    diffTWD: 571,
    diffPct: 1.9,
    cashSell: 18.12,
    cashBuy: 17.27,
    marketMid: 17.77525,
    bankMid: 17.695,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29061,
    foreignAtMarketMid: 30847,
    foreignAtBankMid: 32007,
    diffForeign: 1786,
    diffTWD: 1737,
    diffPct: 6.1,
    cashSell: 1.0323,
    cashBuy: 0.8423,
    marketMid: 0.972534,
    bankMid: 0.9373,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51573,
    foreignAtMarketMid: 58312,
    foreignAtBankMid: 58173,
    diffForeign: 6739,
    diffTWD: 3467,
    diffPct: 13.1,
    cashSell: 0.5817,
    cashBuy: 0.4497,
    marketMid: 0.514476,
    bankMid: 0.5157,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16729745,
    foreignAtBankMid: 17341040,
    diffForeign: 2306668,
    diffTWD: 4136,
    diffPct: 16,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001793,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3581,
    foreignAtMarketMid: 3802,
    foreignAtBankMid: 3939,
    diffForeign: 221,
    diffTWD: 1749,
    diffPct: 6.2,
    cashSell: 8.378,
    cashBuy: 6.853,
    marketMid: 7.889671,
    bankMid: 7.6155,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23653653,
    foreignAtBankMid: 24489796,
    diffForeign: 2674632,
    diffTWD: 3392,
    diffPct: 12.7,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001268,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 資料更新時間（台灣銀行） */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/05 13:48:57';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-05';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-05';
