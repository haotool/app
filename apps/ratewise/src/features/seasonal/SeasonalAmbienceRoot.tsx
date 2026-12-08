import { lazy, Suspense } from 'react';
import { NonCriticalLazyBoundary } from '../../components/NonCriticalLazyBoundary';
import { useSeasonalAmbience } from './useSeasonalAmbience';

const SeasonalAmbience = lazy(() => import('./SeasonalAmbience'));

/** 兩種版面（AppLayout、內容頁 Layout）共用的掛載點；未啟用時不下載任何氛圍程式碼。 */
export function SeasonalAmbienceRoot() {
  const { ambience, burst } = useSeasonalAmbience();
  if (!ambience) return null;
  // 裝飾載入失敗（斷線、chunk 404）時只隱藏裝飾，不冒泡到路由錯誤頁。
  return (
    <NonCriticalLazyBoundary resetKey={ambience.id}>
      <Suspense fallback={null}>
        <SeasonalAmbience ambience={ambience} burst={burst} />
      </Suspense>
    </NonCriticalLazyBoundary>
  );
}
