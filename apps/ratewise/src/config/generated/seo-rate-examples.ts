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
 * 匯率時間：2026/12/02 01:49:21
 * 生成日期：2026-12-02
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
    foreignAtMarketMid: 912,
    foreignAtBankMid: 912,
    diffForeign: 9,
    diffTWD: 288,
    diffPct: 1,
    cashSell: 33.215,
    cashBuy: 32.545,
    marketMid: 32.895819,
    bankMid: 32.88,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 143678,
    foreignAtMarketMid: 145442,
    foreignAtBankMid: 148221,
    diffForeign: 1764,
    diffTWD: 364,
    diffPct: 1.2,
    cashSell: 0.2088,
    cashBuy: 0.196,
    marketMid: 0.206268,
    bankMid: 0.2024,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 826,
    foreignAtMarketMid: 838,
    foreignAtBankMid: 842,
    diffForeign: 12,
    diffTWD: 413,
    diffPct: 1.4,
    cashSell: 36.32,
    cashBuy: 34.98,
    marketMid: 35.820468,
    bankMid: 35.65,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 685,
    foreignAtMarketMid: 699,
    foreignAtBankMid: 702,
    diffForeign: 14,
    diffTWD: 617,
    diffPct: 2.1,
    cashSell: 43.81,
    cashBuy: 41.69,
    marketMid: 42.909247,
    bankMid: 42.75,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5990,
    foreignAtMarketMid: 6057,
    foreignAtBankMid: 6089,
    diffForeign: 67,
    diffTWD: 330,
    diffPct: 1.1,
    cashSell: 5.008,
    cashBuy: 4.846,
    marketMid: 4.952947,
    bankMid: 4.927,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1111935,
    foreignAtMarketMid: 1210080,
    foreignAtBankMid: 1198562,
    diffForeign: 98145,
    diffTWD: 2433,
    diffPct: 8.8,
    cashSell: 0.02698,
    cashBuy: 0.02308,
    marketMid: 0.024792,
    bankMid: 0.02503,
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
    foreignAtCash: 7056,
    foreignAtMarketMid: 7142,
    foreignAtBankMid: 7229,
    diffForeign: 86,
    diffTWD: 362,
    diffPct: 1.2,
    cashSell: 4.252,
    cashBuy: 4.048,
    marketMid: 4.200745,
    bankMid: 4.15,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1350,
    foreignAtMarketMid: 1379,
    foreignAtBankMid: 1374,
    diffForeign: 29,
    diffTWD: 644,
    diffPct: 2.2,
    cashSell: 22.23,
    cashBuy: 21.45,
    marketMid: 21.752844,
    bankMid: 21.84,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1276,
    foreignAtMarketMid: 1300,
    foreignAtBankMid: 1301,
    diffForeign: 24,
    diffTWD: 556,
    diffPct: 1.9,
    cashSell: 23.51,
    cashBuy: 22.6,
    marketMid: 23.074438,
    bankMid: 23.055,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1162,
    foreignAtMarketMid: 1177,
    foreignAtBankMid: 1183,
    diffForeign: 15,
    diffTWD: 392,
    diffPct: 1.3,
    cashSell: 25.82,
    cashBuy: 24.91,
    marketMid: 25.482901,
    bankMid: 25.365,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 763,
    foreignAtMarketMid: 767,
    foreignAtBankMid: 775,
    diffForeign: 4,
    diffTWD: 153,
    diffPct: 0.5,
    cashSell: 39.32,
    cashBuy: 38.12,
    marketMid: 39.119039,
    bankMid: 38.72,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1644,
    foreignAtMarketMid: 1680,
    foreignAtBankMid: 1683,
    diffForeign: 36,
    diffTWD: 652,
    diffPct: 2.2,
    cashSell: 18.25,
    cashBuy: 17.4,
    marketMid: 17.853317,
    bankMid: 17.825,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29064,
    foreignAtMarketMid: 30894,
    foreignAtBankMid: 32010,
    diffForeign: 1830,
    diffTWD: 1777,
    diffPct: 6.3,
    cashSell: 1.0322,
    cashBuy: 0.8422,
    marketMid: 0.971067,
    bankMid: 0.9372,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51538,
    foreignAtMarketMid: 58129,
    foreignAtBankMid: 58128,
    diffForeign: 6591,
    diffTWD: 3402,
    diffPct: 12.8,
    cashSell: 0.5821,
    cashBuy: 0.4501,
    marketMid: 0.516097,
    bankMid: 0.5161,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16748556,
    foreignAtBankMid: 17341040,
    diffForeign: 2325479,
    diffTWD: 4165,
    diffPct: 16.1,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001791,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3541,
    foreignAtMarketMid: 3761,
    foreignAtBankMid: 3891,
    diffForeign: 220,
    diffTWD: 1754,
    diffPct: 6.2,
    cashSell: 8.472,
    cashBuy: 6.947,
    marketMid: 7.976644,
    bankMid: 7.7095,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 20979021,
    foreignAtMarketMid: 23504413,
    foreignAtBankMid: 24489796,
    diffForeign: 2525392,
    diffTWD: 3223,
    diffPct: 12,
    cashSell: 0.00143,
    cashBuy: 0.00102,
    marketMid: 0.001276,
    bankMid: 0.001225,
    spotAvailable: false,
  },
} as const;

/** 資料更新時間（台灣銀行） */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/02 01:49:21';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-02';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-02';
