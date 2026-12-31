import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useFxQuotes } from './useFxQuotes';
const fx = vi.hoisted(() => ({
  readActiveRelease: vi.fn(),
  refreshActiveRelease: vi.fn(),
  clearFxV3Storage: vi.fn(),
}));
vi.mock('../../../services/fxSnapshotService', () => fx);
const snapshot = (releaseId: string) => ({
  current: { releaseId },
  manifest: { providers: [{ providerId: 'bot', checkStatus: 'ok' }] },
  snapshots: [],
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
});
it.each([true, false])(
  '裝置離線時不發出更新請求，恢復連線後重新檢查。已存快照 %s',
  async (saved) => {
    const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    fx.readActiveRelease.mockResolvedValue(saved ? snapshot('previous') : null);
    fx.refreshActiveRelease.mockResolvedValue(snapshot('new'));
    const { result, unmount } = renderHook(() => useFxQuotes());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(fx.refreshActiveRelease).not.toHaveBeenCalled();
    expect(result.current.releaseId).toBe(saved ? 'previous' : null);
    expect(result.current.error).toBeTruthy();
    expect(result.current.lastFetchedAt).toBeNull();
    online.mockReturnValue(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(result.current.releaseId).toBe('new'));
    expect(result.current.error).toBeNull();
    expect(fx.refreshActiveRelease).toHaveBeenCalledTimes(1);
    unmount();
  },
);

it.each([true, false])('剛上線連線失敗只補試一次，補試成功 %s', async (recovers) => {
  vi.useFakeTimers();
  const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
  fx.readActiveRelease.mockResolvedValue(snapshot('cached'));
  fx.refreshActiveRelease
    .mockRejectedValue(new Error('network'))
    .mockRejectedValueOnce(new Error('not ready'));
  if (recovers) fx.refreshActiveRelease.mockResolvedValueOnce(snapshot('updated'));
  const { result, unmount } = renderHook(() => useFxQuotes());
  try {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    online.mockReturnValue(true);
    await act(async () => {
      window.dispatchEvent(new Event('online'));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fx.refreshActiveRelease).toHaveBeenCalledTimes(1);
    expect(result.current.releaseId).toBe('cached');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1499);
    });
    expect(fx.refreshActiveRelease).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(fx.refreshActiveRelease).toHaveBeenCalledTimes(2);
    expect(result.current.releaseId).toBe(recovers ? 'updated' : 'cached');
    expect(result.current.error).toBe(recovers ? null : 'network');
  } finally {
    unmount();
    vi.useRealTimers();
  }
});
