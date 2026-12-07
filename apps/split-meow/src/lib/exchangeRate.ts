import { FxReleaseError, loadRelease } from '@app/shared/fx/release';
import {
  canonicalBranchId,
  freshness,
  MONEYBOX_DEFAULT_BRANCH_ID,
  normalizeMoneyboxSnapshot,
} from '@app/shared/fx';
import { isFxV3Public } from '@app/shared/fx/public';

/** v3 未公開時沿用 main 的 v2 CDN 端點與行為（不請求 v3 current、不顯示參考值提示）。 */
const LEGACY_RATE_URL =
  'https://cdn.jsdelivr.net/gh/haotool/app@data/public/rates/providers/moneybox/latest.json';
const LEGACY_RATE_URLS = [
  LEGACY_RATE_URL,
  'https://raw.githubusercontent.com/haotool/app/data/public/rates/providers/moneybox/latest.json',
] as const;

/** 匯率快照有效期：6 小時。 */
export const RATE_TTL_MS = 6 * 60 * 60 * 1000;

export interface MoneyboxRate {
  /** 使用者支付 1 TWD 可取得的 KRW 牌告金額 */
  krwPerTwd: number;
  updatedAt: string;
  /** 已驗證 v3 的來源發布時間；legacy 擷取時間不冒充發布時間。 */
  updatedAtIso: string | null;
  /** 來源發布時間未知或未經 v3 hash chain 驗證的參考值，必須保持失敗／未知提示。 */
  isFallback?: boolean;
}

/** 快照缺失、不可解析或超過 TTL 視為過期；未來時間（裝置時鐘偏差）不視為過期（與 main 相同）。 */
export function isRateStale(updatedAtIso: string | null, now = Date.now()): boolean {
  if (!updatedAtIso) return true;
  const ts = Date.parse(updatedAtIso);
  return !Number.isFinite(ts) || now - ts > RATE_TTL_MS;
}

interface LegacyMoneyboxResponse {
  timestamp: string;
  updateTime: string;
  rates: Record<string, { buy: number; sell: number; base: number }>;
}

async function fetchLegacyMoneyboxRate(): Promise<MoneyboxRate> {
  const res = await fetch(LEGACY_RATE_URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as LegacyMoneyboxResponse;
  const sell = data.rates['TWD']?.sell;
  if (typeof sell !== 'number' || !Number.isFinite(sell) || sell <= 0) {
    throw new Error('TWD sell rate missing or invalid');
  }
  // timestamp 供 TTL 判斷；缺失或不可解析視為 feed 異常，避免寫入後永遠 stale 造成前景熱迴圈。
  if (typeof data.timestamp !== 'string' || !Number.isFinite(Date.parse(data.timestamp))) {
    throw new Error('timestamp missing or invalid');
  }
  return { krwPerTwd: sell, updatedAt: data.updateTime, updatedAtIso: data.timestamp };
}

export async function fetchMoneyboxRate(now = new Date().toISOString()): Promise<MoneyboxRate> {
  if (!isFxV3Public()) return fetchLegacyMoneyboxRate();
  let release;
  try {
    release = await loadRelease();
  } catch (error) {
    if (!(error instanceof FxReleaseError) || error.kind !== 'unpublished') throw error;
    // 只有 v3 current 明確尚未發布（兩個端點均 404）才沿用舊端點作明示參考。
    let value: unknown = null;
    let lastError: Error | null = null;
    for (const url of LEGACY_RATE_URLS) {
      try {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) {
          lastError = new Error(`Legacy rate HTTP ${response.status}`);
          continue;
        }
        value = await response.json();
        break;
      } catch (cause) {
        lastError = cause instanceof Error ? cause : new Error('Legacy rate unavailable');
      }
    }
    if (value === null) throw lastError ?? new Error('Legacy rate unavailable');
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error('Invalid legacy rate');
    const data = value as Record<string, unknown>;
    if (
      data['base'] !== 'KRW' ||
      typeof data['source'] !== 'string' ||
      !/^MoneyBox(?: \(明洞換匯所聯盟\))?$/.test(data['source']) ||
      (data['schemaVersion'] !== undefined && data['schemaVersion'] !== '2.0')
    )
      throw new Error('Invalid legacy source identity');
    const quote = normalizeMoneyboxSnapshot(value).find(
      (q) => q.fromCurrency === 'TWD' && q.toCurrency === 'KRW' && q.status === 'available',
    );
    const rate = Number(quote?.rate);
    if (!Number.isFinite(rate) || rate <= 0) throw new Error('Legacy TWD to KRW quote unavailable');
    return { krwPerTwd: rate, updatedAt: '', updatedAtIso: null, isFallback: true };
  }
  const provider = release.manifest.providers.find((entry) => entry.providerId === 'moneybox');
  const quote = release.snapshots
    .find((snapshot) => snapshot.providerId === 'moneybox')
    ?.quotes.find(
      (quote) =>
        quote.fromCurrency === 'TWD' &&
        quote.toCurrency === 'KRW' &&
        quote.sourceQuote.deliveryMethod === 'cash' &&
        quote.sourceQuote.channel === 'branch' &&
        canonicalBranchId(quote.sourceQuote.branchId) === MONEYBOX_DEFAULT_BRANCH_ID,
    );
  const publishedAt = quote?.sourceQuote.sourcePublishedAt ?? null;
  const quoteFreshness = quote?.rate ? freshness(quote, now) : null;
  // 合約允許來源不提供發布時間（null）：仍是已驗證報價，但以明示參考值降級，不冒充新鮮度；
  // 發布時間不可解析或晚於現在（裝置時鐘偏差）仍視為不可用。
  const unknownPublication = quoteFreshness === 'unknown' && publishedAt === null;
  if (
    provider?.checkStatus !== 'ok' ||
    !quote?.rate ||
    quote.status !== 'available' ||
    (quoteFreshness !== 'fresh' && !unknownPublication)
  )
    throw new Error('TWD to KRW quote unavailable or stale');
  if (publishedAt === null)
    return { krwPerTwd: Number(quote.rate), updatedAt: '', updatedAtIso: null, isFallback: true };
  // Existing expenses retain their captured numeric rate; only future defaults change.
  return { krwPerTwd: Number(quote.rate), updatedAt: publishedAt, updatedAtIso: publishedAt };
}
