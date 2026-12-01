import { useState, useSyncExternalStore } from 'react';
import { normalizeThemeBackground, normalizeThemeColor } from '../config/custom-theme';
import {
  applyTheme,
  DEFAULT_THEME_CONFIG,
  loadThemeConfig,
  saveThemeConfig,
  type ThemeConfig,
  type ThemeStyle,
} from '../config/themes';

function subscribeHydrationReady(onStoreChange: () => void): () => void {
  let subscribed = true;
  queueMicrotask(() => {
    if (subscribed) onStoreChange();
  });
  return () => {
    subscribed = false;
  };
}

export function useAppTheme() {
  const [storedConfig, setConfig] = useState(loadThemeConfig);
  // SSG and the first hydrated render must agree on the selected preset.
  const isLoaded = useSyncExternalStore(
    subscribeHydrationReady,
    () => true,
    () => false,
  );
  const config = isLoaded ? storedConfig : DEFAULT_THEME_CONFIG;

  const update = (next: ThemeConfig) => {
    applyTheme(next);
    saveThemeConfig(next);
    setConfig(next);
  };

  return {
    config,
    style: config.style,
    isLoaded,
    setStyle: (style: ThemeStyle) => update({ ...config, style }),
    commitCustomTheme: (primaryInput: string, backgroundInput: string) => {
      const customPrimary = normalizeThemeColor(primaryInput);
      const customBackgroundTone = normalizeThemeBackground(backgroundInput);
      if (customPrimary && customBackgroundTone) {
        update({ style: 'custom', customPrimary, customBackgroundTone });
      }
    },
    resetTheme: () => update(DEFAULT_THEME_CONFIG),
  };
}

export type UseAppThemeReturn = ReturnType<typeof useAppTheme>;
