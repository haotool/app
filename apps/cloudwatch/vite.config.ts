import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { APP_CONFIG, SITE_CONFIG as site } from './app.config.mjs';
export default defineConfig(({ command, isPreview }) => {
  const base =
    command === 'serve' && !isPreview
      ? APP_CONFIG.basePath.development
      : APP_CONFIG.basePath.production;
  return {
    base,
    plugins: [
      {
        name: 'cloudwatch-seo',
        transformIndexHtml(html) {
          const schema = {
            '@context': 'https://schema.org',
            '@type': 'VideoGame',
            name: site.name,
            description: site.description,
            url: site.url,
            image: new URL('og-image.jpg', site.url).href,
            genre: 'Tower Defense',
            inLanguage: 'zh-TW',
            gamePlatform: 'Web browser',
            playMode: 'https://schema.org/SinglePlayer',
            isAccessibleForFree: true,
          };
          return html
            .replaceAll('__GAME_TITLE__', site.title)
            .replaceAll('__GAME_DESCRIPTION__', site.description)
            .replaceAll('__GAME_URL__', site.url)
            .replace('__GAME_SCHEMA__', JSON.stringify(schema));
        },
      },
      VitePWA({
        base,
        registerType: 'prompt',
        injectRegister: false,
        workbox: {
          globPatterns: ['**/*.{js,css,html,webp,png}'],
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
          navigateFallbackAllowlist: [/^\/cloudwatch\/(?:index\.html)?(?:\?.*)?$/],
        },
        manifest: {
          name: site.name,
          short_name: site.shortName,
          description: site.description,
          lang: 'zh-TW',
          id: base,
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'landscape',
          theme_color: '#092739',
          background_color: '#092739',
          categories: ['games'],
          icons: [192, 512].map((size) => ({
            src: 'fox-' + size + '.png',
            sizes: size + 'x' + size,
            type: 'image/png',
          })),
        },
      }),
    ],
  };
});
