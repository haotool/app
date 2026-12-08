import { useEffect, useState } from 'react';
import {
  CHRISTMAS_AMBIENCES,
  SEASONAL_BURST_EVENT,
  SEASONAL_TOGGLE_EVENT,
  clearLegacySeasonalKeys,
  getChristmasAmbience,
  isSeasonalEnabled,
  type ChristmasAmbience,
} from './season';

/** 彩蛋在季節外觸發時，暫時顯示落雪的時間。 */
const TRANSIENT_MS = 9000;

/**
 * 決定目前要顯示的季節氛圍（僅客戶端）。
 * 計算機彩蛋全年有效：季節外會暫時掛上落雪，結束後卸載。
 */
export function useSeasonalAmbience() {
  const [seasonal, setSeasonal] = useState<ChristmasAmbience | null>(null);
  const [transient, setTransient] = useState(false);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    clearLegacySeasonalKeys();
    const apply = (enabled: boolean) =>
      setSeasonal(enabled ? getChristmasAmbience(new Date()) : null);
    // 以事件攜帶的偏好為準：storage 寫入失敗時，本次工作階段仍能關閉效果。
    const onToggle = (event: Event) => apply((event as CustomEvent<boolean>).detail !== false);
    apply(isSeasonalEnabled());
    window.addEventListener(SEASONAL_TOGGLE_EVENT, onToggle);
    return () => window.removeEventListener(SEASONAL_TOGGLE_EVENT, onToggle);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onBurst = () => {
      setBurst((count) => count + 1);
      setTransient(true);
      clearTimeout(timer);
      timer = setTimeout(() => setTransient(false), TRANSIENT_MS);
    };
    window.addEventListener(SEASONAL_BURST_EVENT, onBurst);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(SEASONAL_BURST_EVENT, onBurst);
    };
  }, []);

  const ambience = seasonal ?? (transient ? (CHRISTMAS_AMBIENCES[0] ?? null) : null);
  return { ambience, burst };
}
