// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as FxReleaseModule from '@app/shared/fx/release';

const gate = vi.hoisted(() => ({ enabled: true }));
vi.mock('@app/shared/fx/public', () => ({ isFxV3Public: () => gate.enabled }));
vi.mock('@app/shared/fx/release', async (importOriginal) => ({
  ...(await importOriginal<typeof FxReleaseModule>()),
  fetchVerifiedObject: vi.fn(),
  loadRelease: vi.fn(),
  restoreRelease: vi.fn((value: unknown) => Promise.resolve(value)),
}));
vi.mock('@app/shared/fx', () => ({
  // 計價基準換算本身由 shared 測試覆蓋；此處只標記結果以驗證路由與快取隔離。
  applyRateMode: (quote: { rate: string }, mode: string) =>
    mode === 'auto' ? quote : { ...quote, rate: `${mode}:${quote.rate}` },
  compareCodePoints: (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0),
  validateProviderSnapshot: () => true,
}));

import {
  ACTIVE_RELEASE_KEY,
  FX_BASE_URLS,
  fetchVerifiedObject,
  loadRelease,
  restoreRelease,
} from '@app/shared/fx/release';
import {
  clearFxV3Storage,
  fetchFxHistory,
  readActiveRelease,
  refreshActiveRelease,
} from '../fxSnapshotService';

const release = {
  current: { releaseId: 'current' },
  pointerBase: FX_BASE_URLS[0],
  snapshots: [],
  manifest: { providers: [] },
};
const keys = () =>
  Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter(
    (key): key is string => key !== null,
  );
const saveHistory = (key: string, savedAt: number) =>
  localStorage.setItem(key, JSON.stringify({ savedAt, rows: [] }));

beforeEach(() => {
  localStorage.clear();
  clearFxV3Storage();
  gate.enabled = true;
  vi.mocked(loadRelease).mockResolvedValue(release as never);
  vi.mocked(restoreRelease).mockImplementation((value) => Promise.resolve(value as never));
  vi.mocked(fetchVerifiedObject).mockReset();
});
afterEach(() => vi.restoreAllMocks());

it('loads pointer and immutable objects from the canonical base before the raw fallback', async () => {
  await refreshActiveRelease();
  expect(loadRelease).toHaveBeenLastCalledWith(FX_BASE_URLS);
});

describe('FX v3 current pointer fallback', () => {
  const [canonical, fallback] = FX_BASE_URLS;
  const newerStored = {
    ...release,
    current: { releaseId: 'newer' },
    manifest: { generatedAt: '2026-12-01T09:00:00Z' },
  };
  const newerCanonical = { ...newerStored, pointerBase: canonical };
  const olderFallback = {
    ...release,
    current: { releaseId: 'older' },
    manifest: { generatedAt: '2026-12-01T08:00:00Z' },
    pointerBase: fallback,
  };

  it('keeps a newer verified in-memory release when the fallback pointer falls behind', async () => {
    vi.mocked(loadRelease)
      .mockResolvedValueOnce(newerCanonical as never)
      .mockResolvedValueOnce(olderFallback as never);
    await refreshActiveRelease();
    localStorage.removeItem(ACTIVE_RELEASE_KEY);

    await expect(refreshActiveRelease()).resolves.toBe(newerCanonical);
    expect(localStorage.getItem(ACTIVE_RELEASE_KEY)).toBeNull();
  });

  it('keeps a newer verified stored release on a cold start when the fallback pointer falls behind', async () => {
    localStorage.setItem(ACTIVE_RELEASE_KEY, JSON.stringify(newerCanonical));
    vi.mocked(loadRelease).mockResolvedValueOnce(olderFallback as never);
    vi.mocked(restoreRelease).mockResolvedValueOnce(newerStored as never);

    await expect(refreshActiveRelease()).resolves.toBe(newerStored);
    expect(localStorage.getItem(ACTIVE_RELEASE_KEY)).toBe(JSON.stringify(newerCanonical));
  });

  it('converges on the newer release when a fallback refresh races a canonical refresh', async () => {
    localStorage.setItem(ACTIVE_RELEASE_KEY, JSON.stringify(olderFallback));
    let finishRestore: () => void = vi.fn<() => void>();
    const restoring = new Promise<FxReleaseModule.ActiveRelease | null>((resolve) => {
      finishRestore = () => resolve(olderFallback as never);
    });
    const previousRestoreCalls = vi.mocked(restoreRelease).mock.calls.length;
    vi.mocked(restoreRelease).mockReturnValueOnce(restoring);
    vi.mocked(loadRelease)
      .mockResolvedValueOnce(olderFallback as never)
      .mockResolvedValueOnce(newerCanonical as never);

    const fallbackRefresh = refreshActiveRelease();
    await vi.waitFor(() => expect(restoreRelease).toHaveBeenCalledTimes(previousRestoreCalls + 1));
    finishRestore();
    const canonicalRefresh = refreshActiveRelease();

    await Promise.all([fallbackRefresh, canonicalRefresh]);
    // 兩者完成順序不定；不變式是最終 active release 為較新者且不被較舊者覆寫。
    await expect(readActiveRelease()).resolves.toEqual(newerCanonical);
    expect(localStorage.getItem(ACTIVE_RELEASE_KEY)).toBe(JSON.stringify(newerCanonical));
  });

  it('does not roll back on an older pointer even from the canonical base (stale edge cache)', async () => {
    const olderCanonical = { ...olderFallback, pointerBase: canonical };
    vi.mocked(loadRelease)
      .mockResolvedValueOnce(newerCanonical as never)
      .mockResolvedValueOnce(olderCanonical as never);
    await refreshActiveRelease();

    await expect(refreshActiveRelease()).resolves.toBe(newerCanonical);
    expect(localStorage.getItem(ACTIVE_RELEASE_KEY)).toBe(JSON.stringify(newerCanonical));
  });
});

describe('FX v3 storage retention', () => {
  it('keeps the newest four history keys and evicts older entries', async () => {
    saveHistory('ratewise.fx.v3.history:old:series', 0);
    for (let i = 0; i < 6; i++) saveHistory(`ratewise.fx.v3.history:current:series-${i}`, i + 1);

    await refreshActiveRelease();

    const currentKeys = keys();
    expect(currentKeys).toContain('ratewise.fx.v3.active');
    expect(currentKeys.filter((key) => key.startsWith('ratewise.fx.v3.history:'))).toHaveLength(4);
    expect(currentKeys.some((key) => key.includes(':old:'))).toBe(false);
    expect(currentKeys).not.toContain('ratewise.fx.v3.history:current:series-0');
    expect(currentKeys).toContain('ratewise.fx.v3.history:current:series-5');
  });

  it('retains recent history keys across releases within the fixed bound', async () => {
    saveHistory('ratewise.fx.v3.history:old:series', 0);
    for (let i = 1; i <= 3; i++) saveHistory(`ratewise.fx.v3.history:current:series-${i}`, i);

    await refreshActiveRelease();

    expect(keys().filter((key) => key.startsWith('ratewise.fx.v3.history:'))).toHaveLength(4);
    expect(keys()).toContain('ratewise.fx.v3.history:old:series');
  });

  it('evicts oldest history by saved time even when storage enumerates keys out of order', async () => {
    const names = ['a', 'b', 'c', 'd', 'e', 'f'];
    names.forEach((name, index) => saveHistory(`ratewise.fx.v3.history:${name}:series`, index + 1));
    const shuffled = [...names].reverse().map((name) => `ratewise.fx.v3.history:${name}:series`);
    vi.spyOn(localStorage, 'key').mockImplementation((index) => shuffled[index] ?? null);

    await refreshActiveRelease();

    expect(localStorage.getItem('ratewise.fx.v3.history:a:series')).toBeNull();
    expect(localStorage.getItem('ratewise.fx.v3.history:b:series')).toBeNull();
    expect(localStorage.getItem('ratewise.fx.v3.history:c:series')).not.toBeNull();
    expect(localStorage.getItem('ratewise.fx.v3.history:d:series')).not.toBeNull();
    expect(localStorage.getItem('ratewise.fx.v3.history:f:series')).not.toBeNull();
  });

  it('evicts oldest history and retries an active release write after quota', async () => {
    saveHistory('ratewise.fx.v3.history:old:series', 1);
    localStorage.setItem('split-meow-storage', 'settings');
    const setItem = vi.spyOn(localStorage, 'setItem');
    setItem.mockImplementationOnce(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    await expect(refreshActiveRelease()).resolves.toBe(release);
    expect(localStorage.getItem('ratewise.fx.v3.history:old:series')).toBeNull();
    expect(localStorage.getItem('ratewise.fx.v3.active')).toBe(JSON.stringify(release));
    expect(localStorage.getItem('split-meow-storage')).toBe('settings');
  });

  it('keeps the previous active release when quota persists after history eviction', async () => {
    const previous = JSON.stringify({ previous: true });
    localStorage.setItem('ratewise.fx.v3.active', previous);
    saveHistory('ratewise.fx.v3.history:old:series', 1);
    // 舊值僅用於驗證 storage 未被覆寫；restoreRelease 驗證不通過時回 null。
    vi.mocked(restoreRelease).mockResolvedValueOnce(null);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    await expect(refreshActiveRelease()).resolves.toBe(release);

    expect(localStorage.getItem('ratewise.fx.v3.history:old:series')).toBeNull();
    expect(localStorage.getItem('ratewise.fx.v3.active')).toBe(previous);
  });

  it('keeps the previous history window when saving its replacement hits persistent quota', async () => {
    const history = {
      current: { releaseId: 'current' },
      snapshots: [{ quotes: [{ quoteSeriesId: 'series', providerId: 'bot' }] }],
      manifest: {
        history: [{ providerId: 'bot', date: '2026-09-01', snapshot: {} }],
      },
    };
    const key = 'ratewise.fx.v3.history:current:series';
    const previous = JSON.stringify({
      savedAt: 1,
      rows: [{ date: '2026-09-01', rate: '41', quoteId: 'previous', sourcePublishedAt: null }],
    });
    localStorage.setItem('ratewise.fx.v3.active', JSON.stringify(history));
    localStorage.setItem(key, previous);
    vi.mocked(restoreRelease).mockResolvedValue(history as never);
    vi.mocked(fetchVerifiedObject).mockResolvedValue({
      providerId: 'bot',
      quotes: [
        {
          quoteSeriesId: 'series',
          rate: '42',
          quoteId: 'replacement',
          sourceQuote: { sourcePublishedAt: null },
        },
      ],
    } as never);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    await expect(fetchFxHistory('series')).resolves.toMatchObject([{ rate: '42' }]);

    expect(localStorage.getItem(key)).toBe(previous);
  });

  it('serves history from the in-memory release when storage cannot persist it', async () => {
    const history = {
      current: { releaseId: 'memory' },
      snapshots: [{ quotes: [{ quoteSeriesId: 'series', providerId: 'bot' }] }],
      manifest: { history: [{ providerId: 'bot', date: '2026-09-01', snapshot: {} }] },
    };
    vi.mocked(loadRelease).mockResolvedValue(history as never);
    vi.mocked(fetchVerifiedObject).mockResolvedValue({
      providerId: 'bot',
      quotes: [
        {
          quoteSeriesId: 'series',
          rate: '42',
          quoteId: 'q',
          sourceQuote: { sourcePublishedAt: null },
        },
      ],
    } as never);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    await refreshActiveRelease();

    await expect(fetchFxHistory('series')).resolves.toMatchObject([{ rate: '42' }]);
  });

  it('keeps serving the verified release after remount when storage cannot persist it', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    await refreshActiveRelease();
    vi.mocked(restoreRelease).mockResolvedValue(null as never);

    await expect(readActiveRelease()).resolves.toBe(release);
  });

  it('prefers the newer in-memory release over an older entry that storage still holds', async () => {
    const older = { ...release, manifest: { generatedAt: '2026-09-29T00:00:00Z' } };
    const newer = { ...release, manifest: { generatedAt: '2026-09-30T00:00:00Z' } };
    localStorage.setItem('ratewise.fx.v3.active', JSON.stringify(older));
    vi.mocked(loadRelease).mockResolvedValue(newer as never);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    await refreshActiveRelease();
    vi.mocked(restoreRelease).mockResolvedValue(older as never);

    await expect(readActiveRelease()).resolves.toBe(newer);
  });

  it('adopts a newer stored release written by another tab', async () => {
    const older = { ...release, manifest: { generatedAt: '2026-09-29T00:00:00Z' } };
    const newer = { ...release, manifest: { generatedAt: '2026-09-30T00:00:00Z' } };
    vi.mocked(loadRelease).mockResolvedValue(older as never);
    await refreshActiveRelease();
    vi.mocked(restoreRelease).mockResolvedValue(newer as never);

    await expect(readActiveRelease()).resolves.toBe(newer);
  });

  it('clears the v3 namespace on rollback without touching user settings', () => {
    localStorage.setItem('ratewise.fx.v3.active', '{}');
    localStorage.setItem('ratewise.fx.v3.history:old:series', '[]');
    localStorage.setItem('converter-settings', '{}');
    gate.enabled = false;

    clearFxV3Storage();

    expect(keys().some((key) => key.startsWith('ratewise.fx.v3.'))).toBe(false);
    expect(localStorage.getItem('converter-settings')).toBe('{}');
  });
});

it('returns the latest 30 historical dates in ascending chart order, including offline cache', async () => {
  const history = {
    current: { releaseId: 'ordered' },
    snapshots: [{ quotes: [{ quoteSeriesId: 'series', providerId: 'bot' }] }],
    manifest: {
      history: Array.from({ length: 31 }, (_, index) => ({
        providerId: 'bot',
        date: `2026-08-${String(index + 1).padStart(2, '0')}`,
        snapshot: {},
      })),
    },
  };
  vi.mocked(loadRelease).mockResolvedValue(history as never);
  vi.mocked(fetchVerifiedObject).mockResolvedValue({
    providerId: 'bot',
    quotes: [
      {
        quoteSeriesId: 'series',
        rate: '42',
        quoteId: 'q',
        sourceQuote: { sourcePublishedAt: null },
      },
    ],
  } as never);
  await refreshActiveRelease();
  const rows = await fetchFxHistory('series');
  expect(rows).toHaveLength(30);
  expect(rows[0]?.date).toBe('2026-08-02');
  expect(rows.at(-1)?.date).toBe('2026-08-31');
  expect(rows.map((row) => row.date)).toEqual(rows.map((row) => row.date).sort());
  vi.mocked(fetchVerifiedObject).mockRejectedValue(new Error('offline'));
  await expect(fetchFxHistory('series')).resolves.toEqual(rows);
  localStorage.setItem(
    'ratewise.fx.v3.history:ordered:series',
    JSON.stringify({ savedAt: Date.now(), rows: [...rows].reverse() }),
  );
  await expect(fetchFxHistory('series')).resolves.toEqual(rows);
});

it('applies the rate mode to history and caches each basis separately', async () => {
  const history = {
    current: { releaseId: 'modes' },
    snapshots: [{ quotes: [{ quoteSeriesId: 'series', providerId: 'bot' }] }],
    manifest: { history: [{ providerId: 'bot', date: '2026-09-01', snapshot: {} }] },
  };
  vi.mocked(loadRelease).mockResolvedValue(history as never);
  vi.mocked(fetchVerifiedObject).mockResolvedValue({
    providerId: 'bot',
    quotes: [
      {
        quoteSeriesId: 'series',
        rate: '42',
        quoteId: 'q',
        sourceQuote: { sourcePublishedAt: null },
      },
    ],
  } as never);
  await refreshActiveRelease();

  await expect(fetchFxHistory('series', 'mid')).resolves.toMatchObject([{ rate: 'mid:42' }]);
  await expect(fetchFxHistory('series')).resolves.toMatchObject([{ rate: '42' }]);
  expect(localStorage.getItem('ratewise.fx.v3.history:modes:series:mid')).toContain('mid:42');
  expect(localStorage.getItem('ratewise.fx.v3.history:modes:series')).not.toContain('mid:');
});
