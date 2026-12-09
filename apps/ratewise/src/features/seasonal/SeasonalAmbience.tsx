import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type ComponentType,
  type LazyExoticComponent,
} from 'react';
import type { ChristmasAmbience, SeasonalLayer } from './season';
import './seasonal.css';

/** 每一層各自分包，只下載當天氛圍用到的層。 */
const LAYERS: Record<
  SeasonalLayer,
  LazyExoticComponent<ComponentType<{ density: number; burst: number }>>
> = {
  snow: lazy(() => import('./layers/SnowCanvas')),
  lights: lazy(() => import('./layers/FairyLights')),
  frost: lazy(() => import('./layers/FrostCrystals')),
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/**
 * 季節氛圍疊層：不攔截點擊、置於內容之上但低於導覽與對話框。
 * 減少動態效果時不下雪，裝飾層維持靜態。
 */
export default function SeasonalAmbience({
  ambience,
  burst,
}: {
  ambience: ChristmasAmbience;
  burst: number;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const layers = ambience.layers.filter((layer) => !(reducedMotion && layer === 'snow'));
  return (
    // 避開狀態列安全區域：頂端留給不透明頁首，iOS 才會以頁首底色鋪滿狀態列。
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 top-[env(safe-area-inset-top,0px)] z-30"
      data-seasonal-ambience={ambience.id}
    >
      <Suspense fallback={null}>
        {layers.map((layer) => {
          const Layer = LAYERS[layer];
          return <Layer key={layer} density={ambience.snow} burst={burst} />;
        })}
      </Suspense>
    </div>
  );
}
