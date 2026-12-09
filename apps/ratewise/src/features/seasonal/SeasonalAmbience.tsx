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
    // 避開狀態列色條：透明疊層若蓋到頂端，iOS 會取樣失敗改疊系統模糊。
    // 各疊層自身為 position: fixed，transform 讓容器成為其包含區塊，top-0 才會落在色條下方。
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 top-[var(--status-bar-tint-height)] z-30 [transform:translateZ(0)]"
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
