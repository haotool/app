import { lazy, Suspense } from 'react';
import { useSeasonalAmbience } from './useSeasonalAmbience';

const SeasonalAmbience = lazy(() => import('./SeasonalAmbience'));

/** 兩種版面（AppLayout、內容頁 Layout）共用的掛載點；未啟用時不下載任何氛圍程式碼。 */
export function SeasonalAmbienceRoot() {
  const { ambience, burst } = useSeasonalAmbience();
  if (!ambience) return null;
  return (
    <Suspense fallback={null}>
      <SeasonalAmbience ambience={ambience} burst={burst} />
    </Suspense>
  );
}
