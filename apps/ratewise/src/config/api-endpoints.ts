/**
 * API 端點 - Single Source of Truth
 *
 * 台銀匯率資料管線相關 URL 集中管理。
 * 所有 CDN 端點、GitHub Raw 端點、Actions 頁面連結從此模組導入。
 */

import { APP_INFO } from './app-info.ts';
import {
  FX_V3_CANONICAL_BASE_URL,
  FX_V3_RAW_BASE_URL,
} from '../../../shared/fx/publisher-metadata.mjs';
export { FX_V2_SUNSET_DATE } from '../../../shared/fx/publisher-metadata.mjs';

// 資料倉庫常數（從 APP_INFO 解析）
const GITHUB_REPO_PATH = APP_INFO.github.replace('https://github.com/', ''); // 'haotool/app'
const DATA_BRANCH = 'data';

/** jsDelivr CDN 資料根路徑 */
export const CDN_DATA_BASE = `https://cdn.jsdelivr.net/gh/${GITHUB_REPO_PATH}@${DATA_BRANCH}`;

/** GitHub Raw 資料根路徑（備援）*/
export const RAW_DATA_BASE = `https://raw.githubusercontent.com/${GITHUB_REPO_PATH}/${DATA_BRANCH}`;

/** 匯率 JSON 相對路徑 */
const RATES_LATEST_PATH = '/public/rates/latest.json';
const RATES_HISTORY_PATH = (date: string) => `/public/rates/history/${date}.json`;
const FX_V3_CONTRACT_URL = 'https://app.haotool.org/ratewise/api/v3/contract.schema.json';
export const FX_V3_AVAILABILITY_NOTE =
  'v3 是目前啟用的 canonical API：convert／rates／latest.json 一次請求即可使用，current 供 SHA-256 獨立驗證；legacy latest/history 僅供相容讀取，已棄用。';
export const PROVIDER_RATES_PATH = {
  latest: (providerId: string) => `/public/rates/providers/${providerId}/latest.json`,
  history: (providerId: string, date: string) =>
    `/public/rates/providers/${providerId}/history/${date}.json`,
  aggregate: (providerId: string) => `/public/rates/providers/${providerId}/history-30d.json`,
} as const;

const MONEYBOX_LATEST_PATH = PROVIDER_RATES_PATH.latest('moneybox');
const MONEYBOX_HISTORY_PATH = (date: string) => PROVIDER_RATES_PATH.history('moneybox', date);

/** 範例歷史日期（文件用途）— 已驗證生產環境 HTTP 200 */
const EXAMPLE_DATE = '2026-03-19';

/**
 * 匯率 API 端點清單
 */
export const RATES_API = {
  /** 最新匯率 CDN 端點（建議使用）*/
  latestCdn: `${CDN_DATA_BASE}${RATES_LATEST_PATH}`,

  /** 最新匯率 GitHub Raw 備援端點 */
  latestRaw: `${RAW_DATA_BASE}${RATES_LATEST_PATH}`,

  /** 歷史匯率 CDN 端點範例（文件展示用）*/
  historyCdnExample: `${CDN_DATA_BASE}${RATES_HISTORY_PATH(EXAMPLE_DATE)}`,

  /** 歷史匯率 GitHub Raw 備援端點範例（文件展示用）*/
  historyRawExample: `${RAW_DATA_BASE}${RATES_HISTORY_PATH(EXAMPLE_DATE)}`,

  moneyboxCdn: `${CDN_DATA_BASE}${MONEYBOX_LATEST_PATH}`,

  moneyboxRaw: `${RAW_DATA_BASE}${MONEYBOX_LATEST_PATH}`,

  moneyboxHistoryCdnExample: `${CDN_DATA_BASE}${MONEYBOX_HISTORY_PATH(EXAMPLE_DATE)}`,

  moneyboxHistoryRawExample: `${RAW_DATA_BASE}${MONEYBOX_HISTORY_PATH(EXAMPLE_DATE)}`,

  /** v3 current pointer（canonical）；使用前須依 manifest 驗證 SHA-256 objects。 */
  v3Current: `${FX_V3_CANONICAL_BASE_URL}current.json`,
  /** v3 current pointer 備援（GitHub Raw，同一 data 分支路徑）。 */
  v3CurrentFallback: `${FX_V3_RAW_BASE_URL}current.json`,
  v3Directory: FX_V3_CANONICAL_BASE_URL,
  v3AgentOpenApi: `${FX_V3_CANONICAL_BASE_URL}openapi.json`,
  /** 精簡牌告表：全部業者與幣別的買入／賣出原值，一般讀取首選（數 KB）。 */
  v3Summary: `${FX_V3_CANONICAL_BASE_URL}summary.json`,
  /** 一次取得最新 release 全部報價（同一 releaseId 投影）。 */
  v3Latest: `${FX_V3_CANONICAL_BASE_URL}latest.json`,
  /** 資料來源健康度（心跳 + release）。 */
  v3Status: `${FX_V3_CANONICAL_BASE_URL}status.json`,
  /** 依條件查詢報價範例：新台幣買日圓現鈔。 */
  v3RatesExample: `${FX_V3_CANONICAL_BASE_URL}rates?from=TWD&to=JPY&provider=bot&deliveryMethod=cash`,
  /** 單次試算範例：10,000 新台幣買日圓現鈔（臺銀臨櫃）。 */
  v3ConvertExample: `${FX_V3_CANONICAL_BASE_URL}convert?from=TWD&to=JPY&amount=10000&provider=bot&deliveryMethod=cash&channel=branch`,
  v3Contract: FX_V3_CONTRACT_URL,
  v3AvailabilityNote: FX_V3_AVAILABILITY_NOTE,

  /** GitHub Actions 自動同步任務頁面 */
  actionsUrl: `${APP_INFO.github}/actions`,
} as const;
