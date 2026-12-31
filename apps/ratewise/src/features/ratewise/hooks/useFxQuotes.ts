import { useEffect, useState, useMemo } from 'react';
import type { ActiveRelease } from '@app/shared/fx/release';
import {
  clearFxV3Storage,
  readActiveRelease,
  refreshActiveRelease,
} from '../../../services/fxSnapshotService';

export type FxProviderStatus = 'ok' | 'failed' | 'carried_forward';

export function useFxQuotes(enabled = true) {
  const active = enabled;
  const [release, setRelease] = useState<ActiveRelease | null>(null);
  const [isLoading, setLoading] = useState(active);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  useEffect(() => {
    if (!active) {
      clearFxV3Storage();
      return;
    }
    let isCurrent = true;
    let pending = false;
    let reconnectRetry: number | undefined;
    const refresh = async (retryOnFailure = false) => {
      if (!isCurrent || pending) return;
      window.clearTimeout(reconnectRetry);
      // 裝置明確離線時保留已驗證快照，不重試兩個遠端來源。上線事件會重新整理。
      if (navigator.onLine === false) {
        setError('offline');
        setLoading(false);
        return;
      }
      pending = true;
      try {
        const next = await refreshActiveRelease();
        if (isCurrent) {
          setRelease(next);
          setError(null);
          setLastFetchedAt(new Date().toISOString());
        }
      } catch (cause) {
        if (!isCurrent) return;
        setError(cause instanceof Error ? cause.message : '匯率暫時無法更新');
        // online 可能比實際連通早到。只在剛恢復的第一次請求失敗後補試一次。
        if (retryOnFailure) reconnectRetry = window.setTimeout(foreground, 1500);
      } finally {
        pending = false;
        if (isCurrent) setLoading(false);
      }
    };
    const reconnect = () => {
      if (document.visibilityState === 'visible') void refresh(true);
    };
    const foreground = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    void readActiveRelease().then((saved) => {
      if (isCurrent && saved) setRelease(saved);
      return refresh();
    });
    const timer = setInterval(() => void refresh(), 5 * 60_000);
    document.addEventListener('visibilitychange', foreground);
    window.addEventListener('online', reconnect);
    return () => {
      isCurrent = false;
      clearInterval(timer);
      window.clearTimeout(reconnectRetry);
      document.removeEventListener('visibilitychange', foreground);
      window.removeEventListener('online', reconnect);
    };
  }, [active]);
  const visibleRelease = active ? release : null;
  const quotes = useMemo(
    () => visibleRelease?.snapshots.flatMap((snapshot) => snapshot.quotes) ?? [],
    [visibleRelease],
  );
  const providerStatuses = useMemo(
    () =>
      new Map<string, FxProviderStatus>(
        visibleRelease?.manifest.providers.map((provider) => [
          provider.providerId,
          provider.checkStatus,
        ]) ?? [],
      ),
    [visibleRelease],
  );
  return {
    quotes,
    providerStatuses,
    releaseId: visibleRelease?.current.releaseId ?? null,
    isLoading: active && isLoading,
    /** 本頁最近一次成功刷新的時間（ISO）；尚未成功刷新為 null。 */
    lastFetchedAt: active ? lastFetchedAt : null,
    error: active ? error : null,
  };
}
