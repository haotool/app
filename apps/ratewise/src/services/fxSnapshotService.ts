import {
  ACTIVE_RELEASE_KEY,
  FX_BASE_URLS,
  restoreRelease,
  loadRelease,
  type ActiveRelease,
} from '@app/shared/fx/release';
import type { FxRateMode } from '@app/shared/fx';
import { isFxV3Public } from '@app/shared/fx/public';

const FX_CACHE_PREFIX = 'ratewise.fx.v3.';
const HISTORY_CACHE_PREFIX = `${FX_CACHE_PREFIX}history:`;
// auto 沿用既有鍵，其他模式另存，避免不同計價基準共用快取。
const historyCacheKey = (releaseId: string, quoteSeriesId: string, rateMode: FxRateMode) =>
  `${HISTORY_CACHE_PREFIX}${releaseId}:${quoteSeriesId}${rateMode === 'auto' ? '' : `:${rateMode}`}`;
const MAX_HISTORY_CACHE_KEYS = 4;
const getStorage = (): Storage | null => {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
};
const storageKeys = () => {
  const storage = getStorage();
  return storage
    ? Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
        (key): key is string => key !== null,
      )
    : [];
};

// 儲存空間不可用（隱私模式、配額已滿）時，已驗證 release 仍要能供歷史載入使用。
let memoryRelease: ActiveRelease | null = null;

export function clearFxV3Storage(): void {
  memoryRelease = null;
  try {
    for (const key of storageKeys()) {
      if (key.startsWith(FX_CACHE_PREFIX)) getStorage()?.removeItem(key);
    }
  } catch {
    // Storage may be unavailable in privacy mode.
  }
}

function pruneHistoryCache(): void {
  try {
    const keys = storageKeys()
      .filter((key) => key.startsWith(HISTORY_CACHE_PREFIX))
      .map((key) => {
        let savedAt = 0;
        try {
          const entry: unknown = JSON.parse(getStorage()?.getItem(key) ?? 'null');
          if (
            entry !== null &&
            typeof entry === 'object' &&
            typeof (entry as { savedAt?: unknown }).savedAt === 'number'
          )
            savedAt = (entry as { savedAt: number }).savedAt;
        } catch {
          // Invalid/legacy entries are treated as oldest.
        }
        return { key, savedAt };
      })
      .sort((a, b) => a.savedAt - b.savedAt || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    for (const { key } of keys.slice(0, Math.max(0, keys.length - MAX_HISTORY_CACHE_KEYS)))
      getStorage()?.removeItem(key);
  } catch {
    // Storage may be unavailable in privacy mode.
  }
}

function oldestHistoryCacheKey(exclude?: string): string | undefined {
  return storageKeys()
    .filter((key) => key.startsWith(HISTORY_CACHE_PREFIX) && key !== exclude)
    .map((key) => {
      let savedAt = 0;
      try {
        const entry: unknown = JSON.parse(getStorage()?.getItem(key) ?? 'null');
        if (
          entry !== null &&
          typeof entry === 'object' &&
          typeof (entry as { savedAt?: unknown }).savedAt === 'number'
        )
          savedAt = (entry as { savedAt: number }).savedAt;
      } catch {
        // Invalid/legacy entries are treated as oldest.
      }
      return { key, savedAt };
    })
    .sort((a, b) => a.savedAt - b.savedAt || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))[0]?.key;
}

function saveCache(key: string, value: string): void {
  const storage = getStorage();
  if (!storage) return;
  for (;;) {
    try {
      storage.setItem(key, value);
      return;
    } catch (error) {
      const quotaError = error as { name?: string; code?: number };
      if (
        quotaError?.name !== 'QuotaExceededError' &&
        quotaError?.code !== 22 &&
        quotaError?.code !== 1014
      )
        return;
      const oldest = oldestHistoryCacheKey(key);
      if (!oldest) return;
      storage.removeItem(oldest);
    }
  }
}

// 啟動時回滾旗標會清除 v3 快取，不碰使用者設定。
if (!isFxV3Public()) clearFxV3Storage();

interface HistoryRow {
  date: string;
  rate: string | null;
  quoteId: string;
  sourcePublishedAt: string | null;
}

interface CachedHistory {
  savedAt: number;
  rows: HistoryRow[];
}

function isCachedHistoryRows(value: unknown, dates: readonly string[]): value is HistoryRow[] {
  return (
    Array.isArray(value) &&
    value.length === dates.length &&
    value.every((candidate, index) => {
      if (candidate === null || typeof candidate !== 'object') return false;
      const row = candidate as Record<string, unknown>;
      return (
        row['date'] === dates[index] &&
        (row['rate'] === null ||
          (typeof row['rate'] === 'string' && /^\d+(\.\d+)?$/.test(row['rate']))) &&
        typeof row['quoteId'] === 'string' &&
        (row['sourcePublishedAt'] === null || typeof row['sourcePublishedAt'] === 'string')
      );
    })
  );
}

const publishedAt = (release: ActiveRelease) => Date.parse(release.manifest.generatedAt) || 0;

export async function readActiveRelease(): Promise<ActiveRelease | null> {
  try {
    const value: unknown = JSON.parse(getStorage()?.getItem(ACTIVE_RELEASE_KEY) ?? 'null');
    const stored = await restoreRelease(value);
    if (stored) {
      // 持續 quota 時 storage 可能仍是舊版；只有 storage 版本較新（例如其他分頁寫入）才取代記憶體版本。
      if (!memoryRelease || publishedAt(stored) > publishedAt(memoryRelease))
        memoryRelease = stored;
      pruneHistoryCache();
    }
    return memoryRelease;
  } catch {
    return memoryRelease;
  }
}
export async function refreshActiveRelease(): Promise<ActiveRelease> {
  // 指標與內容雜湊物件皆以 canonical（edge 短快取）優先，raw 為備援。
  const release = await loadRelease(FX_BASE_URLS);
  // 任一來源的快取都可能落後；新鮮度不由 host 決定，已驗證的較新發布一律保留。
  // 正式回滾須以新的 generatedAt 重新發布舊物件。
  await readActiveRelease();
  const previous = memoryRelease;
  if (previous && publishedAt(previous) > publishedAt(release)) return previous;
  memoryRelease = release;
  // 只有整個 latest atomic unit 通過結構、語意與 hash 驗證才持久化。
  try {
    saveCache(ACTIVE_RELEASE_KEY, JSON.stringify(release));
    pruneHistoryCache();
  } catch {
    /* memory remains usable */
  }
  return release;
}

/** History is a separate atomic unit; unavailable history never invalidates latest. */
export async function fetchFxHistory(quoteSeriesId: string, rateMode: FxRateMode = 'auto') {
  const { fetchVerifiedObject } = await import('@app/shared/fx/release');
  const { applyRateMode, validateProviderSnapshot, compareCodePoints } =
    await import('@app/shared/fx');
  const release = memoryRelease ?? (await readActiveRelease());
  if (!release) throw new Error('尚無已驗證的匯率快照');
  const selected = release.snapshots
    .flatMap((snapshot) => snapshot.quotes)
    .find((quote) => quote.quoteSeriesId === quoteSeriesId);
  if (!selected) throw new Error('找不到指定牌告系列');
  const refs = release.manifest.history
    .filter((entry) => entry.providerId === selected.providerId)
    .sort((a, b) => compareCodePoints(b.date, a.date))
    .slice(0, 30)
    .reverse(); // 圖表需要日期遞增；先取最近 30 日，再反轉。
  if (!refs.length) throw new Error('尚無此來源的已驗證歷史');
  const key = historyCacheKey(release.current.releaseId, quoteSeriesId, rateMode);
  try {
    const rows = await Promise.all(
      refs.map(async (entry) => {
        const snapshot = await fetchVerifiedObject(entry.snapshot);
        if (!validateProviderSnapshot(snapshot) || snapshot.providerId !== selected.providerId)
          throw new Error('Invalid historical snapshot');
        const quote = snapshot.quotes.find((quote) => quote.quoteSeriesId === quoteSeriesId);
        return {
          date: entry.date,
          rate: quote ? applyRateMode(quote, rateMode).rate : null,
          quoteId: quote?.quoteId ?? '',
          sourcePublishedAt: quote?.sourceQuote.sourcePublishedAt ?? null,
        };
      }),
    );
    try {
      saveCache(key, JSON.stringify({ savedAt: Date.now(), rows } satisfies CachedHistory));
      pruneHistoryCache();
    } catch {
      /* quota: keep in memory */
    }
    return rows;
  } catch (error) {
    // This namespace only contains complete windows that passed object validation.
    const saved: unknown = JSON.parse(getStorage()?.getItem(key) ?? 'null');
    const cachedRows = Array.isArray(saved)
      ? saved
      : saved !== null && typeof saved === 'object'
        ? (saved as { rows?: unknown }).rows
        : null;
    const dates = refs.map((entry) => entry.date);
    if (isCachedHistoryRows(cachedRows, dates)) return cachedRows;
    // 舊版快取為遞減日期；保留完整窗口驗證，再轉為圖表所需的遞增順序。
    if (isCachedHistoryRows(cachedRows, [...dates].reverse())) return [...cachedRows].reverse();
    throw error;
  }
}
