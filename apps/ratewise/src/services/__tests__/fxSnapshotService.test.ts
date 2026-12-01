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

const release = { current: { releaseId: 'current' }, snapshots: [], manifest: { providers: [] } };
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

it('checks the short-cache GitHub Raw pointer before CDN while prioritizing CDN for immutable files', async () => {
  const [cdn, raw] = FX_BASE_URLS;
  await refreshActiveRelease();
  expect(loadRelease).toHaveBeenLastCalledWith(FX_BASE_URLS, undefined, {
    currentPointerBases: [raw, cdn],
  });
});

describe('FX v3 current pointer fallback', () => {
  const [cdn, raw] = FX_BASE_URLS;
  const newerStored = {
    ...release,
    current: { releaseId: 'newer' },
    manifest: { generatedAt: '2026-12-01T09:00:00Z' },
  };
  const newerRaw = { ...newerStored, pointerBase: raw };
  const olderCdn = {
    ...release,
    current: { releaseId: 'older' },
    manifest: { generatedAt: '2026-12-01T08:00:00Z' },
    pointerBase: cdn,
  };

  it('keeps a newer verified in-memory release when the CDN pointer falls behind', async () => {
    vi.mocked(loadRelease)
      .mockResolvedValueOnce(newerRaw as never)
      .mockResolvedValueOnce(olderCdn as never);
    await refreshActiveRelease();
    localStorage.removeItem(ACTIVE_RELEASE_KEY);

    await expect(refreshActiveRelease()).resolves.toBe(newerRaw);
    expect(localStorage.getItem(ACTIVE_RELEASE_KEY)).toBeNull();
  });

  it('keeps a newer verified stored release on a cold start when the CDN pointer falls behind', async () => {
    localStorage.setItem(ACTIVE_RELEASE_KEY, JSON.stringify(newerRaw));
    vi.mocked(loadRelease).mockResolvedValueOnce(olderCdn as never);
    vi.mocked(restoreRelease).mockResolvedValueOnce(newerStored as never);

    await expect(refreshActiveRelease()).resolves.toBe(newerStored);
    expect(localStorage.getItem(ACTIVE_RELEASE_KEY)).toBe(JSON.stringify(newerRaw));
  });

  it('keeps a newer Raw refresh that completes while the CDN fallback restores local data', async () => {
    localStorage.setItem(ACTIVE_RELEASE_KEY, JSON.stringify(olderCdn));
    let finishRestore: () => void = vi.fn<() => void>();
    const restoring = new Promise<FxReleaseModule.ActiveRelease | null>((resolve) => {
      finishRestore = () => resolve(olderCdn as never);
    });
    const previousRestoreCalls = vi.mocked(restoreRelease).mock.calls.length;
    vi.mocked(restoreRelease).mockReturnValueOnce(restoring);
    vi.mocked(loadRelease)
      .mockResolvedValueOnce(olderCdn as never)
      .mockResolvedValueOnce(newerRaw as never);

    const cdnRefresh = refreshActiveRelease();
    await vi.waitFor(() => expect(restoreRelease).toHaveBeenCalledTimes(previousRestoreCalls + 1));
    finishRestore();
    const rawRefresh = refreshActiveRelease();

    await expect(Promise.all([cdnRefresh, rawRefresh])).resolves.toEqual([newerRaw, newerRaw]);
    expect(localStorage.getItem(ACTIVE_RELEASE_KEY)).toBe(JSON.stringify(newerRaw));
  });

  it('honors an older pointer from GitHub Raw as an authoritative rollback', async () => {
    const olderRaw = { ...olderCdn, pointerBase: raw };
    vi.mocked(loadRelease)
      .mockResolvedValueOnce(newerRaw as never)
      .mockResolvedValueOnce(olderRaw as never);
    await refreshActiveRelease();

    await expect(refreshActiveRelease()).resolves.toBe(olderRaw);
    expect(localStorage.getItem(ACTIVE_RELEASE_KEY)).toBe(JSON.stringify(olderRaw));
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
