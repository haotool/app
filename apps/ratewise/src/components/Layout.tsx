/**
 * 根佈局元件 — ErrorBoundary + HelmetProvider + 季節氛圍
 *
 * 獨立於 routes.tsx 以確保 Fast Refresh 正常運作
 */

import React from 'react';
// ESM 封裝層：react-helmet-async 在 Vite 8 SSR 下需經相容處理
import { HelmetProvider } from '../utils/react-helmet-async';
import { ErrorBoundary } from './ErrorBoundary';
import { Footer } from './Footer';
import { useUrlNormalization } from '../hooks/useUrlNormalization';
import { NonCriticalLazyBoundary } from './NonCriticalLazyBoundary';
import { PwaAppReadyBeacon } from './PwaAppReadyBeacon';
import { SeasonalAmbienceRoot } from '../features/seasonal/SeasonalAmbienceRoot';

function LayoutLazyGlobalPrompts({ attempt }: { attempt: number }) {
  const LazyOfflineIndicator = React.useMemo(() => {
    void attempt;
    return React.lazy(() =>
      import('./OfflineIndicator').then((m) => ({ default: m.OfflineIndicator })),
    );
  }, [attempt]);
  const LazyUpdatePrompt = React.useMemo(() => {
    void attempt;
    return React.lazy(() => import('./UpdatePrompt').then((m) => ({ default: m.UpdatePrompt })));
  }, [attempt]);

  return (
    <React.Suspense fallback={null}>
      <LazyOfflineIndicator />
      <LazyUpdatePrompt />
    </React.Suspense>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  // 大寫 URL 自動正規化（SEO）。
  useUrlNormalization();

  const isBrowser = typeof window !== 'undefined';

  // SSR 端需提供空 context 避免狀態洩漏；客戶端使用預設值
  const helmetContext = isBrowser ? undefined : {};

  // 標記應用已載入完成，供 E2E 測試偵測
  React.useEffect(() => {
    if (isBrowser) {
      document.body.dataset['appReady'] = 'true';
    }
  }, [isBrowser]);

  return (
    <React.StrictMode>
      <HelmetProvider context={helmetContext}>
        <ErrorBoundary>
          <PwaAppReadyBeacon />
          <div
            data-scroll-container="layout"
            className="h-dvh min-h-0 overflow-y-auto overflow-x-hidden bg-background text-text"
          >
            {/* 狀態列色條（規則見 index.css .status-bar-tint），內容頁與 App 頁共用。 */}
            <div aria-hidden="true" className="status-bar-tint" />

            {/* 主要內容 */}
            <main className="min-h-full [overscroll-behavior-y:contain]">{children}</main>

            {/* 頁尾 - Stage 6：內部連結結構（僅桌面版顯示） */}
            <div className="hidden md:block">
              <Footer />
            </div>
          </div>
        </ErrorBoundary>

        {/* 全域 PWA/離線狀態提示：延遲載入，不影響首次 LCP */}
        <NonCriticalLazyBoundary>
          {(attempt) => <LayoutLazyGlobalPrompts attempt={attempt} />}
        </NonCriticalLazyBoundary>

        {/* 季節氛圍（12 月或計算機彩蛋時才動態載入） */}
        <SeasonalAmbienceRoot />
      </HelmetProvider>
    </React.StrictMode>
  );
}

export default Layout;
