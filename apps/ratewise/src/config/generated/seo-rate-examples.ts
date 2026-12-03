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
 * 匯率時間：2026/12/02 18:38:04
 * 生成日期：2026-12-03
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
    foreignAtMarketMid: 910,
    foreignAtBankMid: 910,
    diffForeign: 9,
    diffTWD: 299,
    diffPct: 1,
    cashSell: 33.29,
    cashBuy: 32.62,
    marketMid: 32.958703,
    bankMid: 32.955,
    spotAvailable: true,
  },
  JPY: {
    exampleTWD: 30000,
    foreignAtCash: 144092,
    foreignAtMarketMid: 146305,
    foreignAtBankMid: 148662,
    diffForeign: 2213,
    diffTWD: 454,
    diffPct: 1.5,
    cashSell: 0.2082,
    cashBuy: 0.1954,
    marketMid: 0.205052,
    bankMid: 0.2018,
    spotAvailable: true,
  },
  EUR: {
    exampleTWD: 30000,
    foreignAtCash: 824,
    foreignAtMarketMid: 838,
    foreignAtBankMid: 840,
    diffForeign: 14,
    diffTWD: 497,
    diffPct: 1.7,
    cashSell: 36.39,
    cashBuy: 35.05,
    marketMid: 35.787138,
    bankMid: 35.72,
    spotAvailable: true,
  },
  GBP: {
    exampleTWD: 30000,
    foreignAtCash: 683,
    foreignAtMarketMid: 699,
    foreignAtBankMid: 700,
    diffForeign: 16,
    diffTWD: 680,
    diffPct: 2.3,
    cashSell: 43.91,
    cashBuy: 41.79,
    marketMid: 42.914771,
    bankMid: 42.85,
    spotAvailable: true,
  },
  CNY: {
    exampleTWD: 30000,
    foreignAtCash: 5975,
    foreignAtMarketMid: 6072,
    foreignAtBankMid: 6073,
    diffForeign: 97,
    diffTWD: 480,
    diffPct: 1.6,
    cashSell: 5.021,
    cashBuy: 4.859,
    marketMid: 4.940711,
    bankMid: 4.94,
    spotAvailable: true,
  },
  KRW: {
    exampleTWD: 30000,
    foreignAtCash: 1110289,
    foreignAtMarketMid: 1207193,
    foreignAtBankMid: 1196649,
    diffForeign: 96904,
    diffTWD: 2408,
    diffPct: 8.7,
    cashSell: 0.02702,
    cashBuy: 0.02312,
    marketMid: 0.024851,
    bankMid: 0.02507,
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
    foreignAtCash: 7041,
    foreignAtMarketMid: 7130,
    foreignAtBankMid: 7213,
    diffForeign: 89,
    diffTWD: 377,
    diffPct: 1.3,
    cashSell: 4.261,
    cashBuy: 4.057,
    marketMid: 4.207515,
    bankMid: 4.159,
    spotAvailable: true,
  },
  AUD: {
    exampleTWD: 30000,
    foreignAtCash: 1346,
    foreignAtMarketMid: 1372,
    foreignAtBankMid: 1370,
    diffForeign: 26,
    diffTWD: 564,
    diffPct: 1.9,
    cashSell: 22.28,
    cashBuy: 21.5,
    marketMid: 21.86079,
    bankMid: 21.89,
    spotAvailable: true,
  },
  CAD: {
    exampleTWD: 30000,
    foreignAtCash: 1272,
    foreignAtMarketMid: 1296,
    foreignAtBankMid: 1297,
    diffForeign: 24,
    diffTWD: 552,
    diffPct: 1.9,
    cashSell: 23.59,
    cashBuy: 22.68,
    marketMid: 23.155652,
    bankMid: 23.135,
    spotAvailable: true,
  },
  SGD: {
    exampleTWD: 30000,
    foreignAtCash: 1161,
    foreignAtMarketMid: 1178,
    foreignAtBankMid: 1181,
    diffForeign: 17,
    diffTWD: 434,
    diffPct: 1.5,
    cashSell: 25.85,
    cashBuy: 24.94,
    marketMid: 25.476409,
    bankMid: 25.395,
    spotAvailable: true,
  },
  CHF: {
    exampleTWD: 30000,
    foreignAtCash: 764,
    foreignAtMarketMid: 772,
    foreignAtBankMid: 776,
    diffForeign: 8,
    diffTWD: 335,
    diffPct: 1.1,
    cashSell: 39.28,
    cashBuy: 38.08,
    marketMid: 38.840985,
    bankMid: 38.68,
    spotAvailable: true,
  },
  NZD: {
    exampleTWD: 30000,
    foreignAtCash: 1639,
    foreignAtMarketMid: 1677,
    foreignAtBankMid: 1678,
    diffForeign: 38,
    diffTWD: 682,
    diffPct: 2.3,
    cashSell: 18.3,
    cashBuy: 17.45,
    marketMid: 17.883969,
    bankMid: 17.875,
    spotAvailable: true,
  },
  THB: {
    exampleTWD: 30000,
    foreignAtCash: 29101,
    foreignAtMarketMid: 30962,
    foreignAtBankMid: 32055,
    diffForeign: 1861,
    diffTWD: 1804,
    diffPct: 6.4,
    cashSell: 1.0309,
    cashBuy: 0.8409,
    marketMid: 0.96892,
    bankMid: 0.9359,
    spotAvailable: true,
  },
  PHP: {
    exampleTWD: 30000,
    foreignAtCash: 51564,
    foreignAtMarketMid: 58262,
    foreignAtBankMid: 58162,
    diffForeign: 6698,
    diffTWD: 3449,
    diffPct: 13,
    cashSell: 0.5818,
    cashBuy: 0.4498,
    marketMid: 0.514919,
    bankMid: 0.5158,
    spotAvailable: false,
  },
  IDR: {
    exampleTWD: 30000,
    foreignAtCash: 14423077,
    foreignAtMarketMid: 16771140,
    foreignAtBankMid: 17341040,
    diffForeign: 2348063,
    diffTWD: 4200,
    diffPct: 16.3,
    cashSell: 0.00208,
    cashBuy: 0.00138,
    marketMid: 0.001789,
    bankMid: 0.00173,
    spotAvailable: false,
  },
  MYR: {
    exampleTWD: 30000,
    foreignAtCash: 3558,
    foreignAtMarketMid: 3787,
    foreignAtBankMid: 3912,
    diffForeign: 229,
    diffTWD: 1814,
    diffPct: 6.4,
    cashSell: 8.431,
    cashBuy: 6.906,
    marketMid: 7.921106,
    bankMid: 7.6685,
    spotAvailable: false,
  },
  VND: {
    exampleTWD: 30000,
    foreignAtCash: 21126761,
    foreignAtMarketMid: 23747232,
    foreignAtBankMid: 24691358,
    diffForeign: 2620471,
    diffTWD: 3310,
    diffPct: 12.4,
    cashSell: 0.00142,
    cashBuy: 0.00101,
    marketMid: 0.001263,
    bankMid: 0.001215,
    spotAvailable: false,
  },
} as const;

/** 資料更新時間（台灣銀行） */
export const SEO_RATE_EXAMPLES_UPDATE_TIME = '2026/12/02 18:38:04';

export const SEO_RATE_EXAMPLES_BOARD_DATE: string | null = '2026-12-02';

/** 生成日期 */
export const SEO_RATE_EXAMPLES_DATE = '2026-12-03';
