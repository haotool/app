import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import dns from 'node:dns';
// root-scope SW allow/denylist SSOT：與行為測試共用（046 §5 防護）。
import { HAOTOOL_NAVIGATE_FALLBACK_ALLOWLIST, SIBLING_APP_DENYLIST } from './src/config/sw-routes';
import { TOOLS } from './src/config/tools';
import { APP_INFO } from './src/config/app-info';

// 確保 localhost 解析一致性（Node.js v17+ DNS 變更）。
dns.setDefaultResultOrder('verbatim');

const __dirname = dirname(fileURLToPath(import.meta.url));

function readPackageVersion(): string {
  const packageJson = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'));
  return packageJson.version;
}

// F2「正在打造」列（motion-deep-dive §3 F2）：build-time 讀 ratewise 版本，零 runtime fetch。
function readRatewiseVersion(): string {
  const packageJson = JSON.parse(
    readFileSync(resolve(__dirname, '../ratewise/package.json'), 'utf-8'),
  );
  return packageJson.version;
}

function generateVersion(): string {
  const baseVersion = readPackageVersion();

  if (!process.env['CI'] && process.env['NODE_ENV'] !== 'production') {
    try {
      const commitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim();
      return `${baseVersion}+sha.${commitHash}`;
    } catch {
      return baseVersion;
    }
  }

  return baseVersion;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** noscript 工具清單由 TOOLS SSOT 產生，避免與實際上線工具數量漂移。 */
function renderNoscriptTools(): string {
  const live = TOOLS.filter((tool) => tool.status === 'live');
  const items = live
    .map((tool) => {
      const href = new URL(tool.path.replace(/^\//, ''), APP_INFO.appsHostUrl).toString();
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(tool.name)}</a> — ${escapeHtml(tool.description)}</li>`;
    })
    .join('');
  return `<h2>${live.length} 個上線工具</h2><ul>${items}</ul>`;
}

// 首頁有 Vary: Accept；Workbox 的 directoryIndex 會帶入瀏覽器導覽標頭，
// 與安裝時的快取鍵不符。僅首頁改用獨立的預快取網址，讓 NavigationRoute
// 以相同的 HTML 請求讀取。其他 SSG 頁仍保留自己的 index.html。
const homeShell = 'index.html?__pwa=home';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const appVersion = generateVersion();
  const buildTime = new Date().toISOString();

  // haotool 為根站，三環境 base 預設 /（SSOT：app.config.mjs basePath）。
  const base = env['VITE_HAOTOOL_BASE_PATH'] ?? process.env['VITE_HAOTOOL_BASE_PATH'] ?? '/';

  const manifestScope = base.endsWith('/') ? base : `${base}/`;

  return {
    base,
    server: {
      port: 3003,
      strictPort: false,
      open: true,
      host: '0.0.0.0',
    },
    preview: {
      port: 4175,
      strictPort: false,
    },
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __BUILD_TIME__: JSON.stringify(buildTime),
      __LATEST_SHIP__: JSON.stringify(readRatewiseVersion()),
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion),
      'import.meta.env.VITE_BUILD_TIME': JSON.stringify(buildTime),
    },
    resolve: {
      alias: {
        '@app/haotool': resolve(__dirname, './src'),
      },
    },
    plugins: [
      tailwindcss(),
      react(),
      {
        name: 'inject-version-meta',
        transformIndexHtml(html) {
          return html
            .replace(/__APP_VERSION__/g, appVersion)
            .replace(/__BUILD_TIME__/g, buildTime)
            .replace(/<!-- NOSCRIPT_TOOLS[^>]*-->/, renderNoscriptTools());
        },
      },
      VitePWA({
        base,
        // prompt 模式：新 SW 進入 waiting 狀態，防止版本撕裂導致 Load failed（對齊 RateWise 治理）。
        registerType: 'prompt',
        injectRegister: 'auto',
        workbox: {
          globPatterns: ['**/*.{js,css,html,json,ico,png,svg,woff,woff2,avif,webp}'],
          globIgnores: ['**/node_modules/**', 'revuelto-drive/**'],
          ignoreURLParametersMatching: [/^utm_/, /^fbclid$/],
          modifyURLPrefix: { 'index.html': homeShell },
          navigateFallback: homeShell,
          navigateFallbackAllowlist: HAOTOOL_NAVIGATE_FALLBACK_ALLOWLIST,
          navigateFallbackDenylist: SIBLING_APP_DENYLIST,
          // root scope 的 includes 會誤刪子 app；同 cache 的舊條目仍由 precache activate 清理。
          // ponytail: 保留舊 Workbox 不相容 cache；真有容量壓力再做完整 scope 清理。
          cleanupOutdatedCaches: false,
          navigationPreload: false,
          runtimeCaching: [
            {
              urlPattern: /\.html$/,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'html-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24,
                },
                networkTimeoutSeconds: 5,
              },
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|avif|ico)$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'image-cache',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
            {
              urlPattern: /\.(?:woff|woff2|ttf|otf|eot)$/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'font-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
              },
            },
          ],
        },
        manifest: {
          id: manifestScope,
          name: 'HaoTool 好工具',
          short_name: 'HaoTool',
          description: '免費、開源、不收集個資的台灣網頁工具集。',
          theme_color: '#3182F6',
          background_color: '#F8FAFC',
          display: 'standalone',
          orientation: 'portrait',
          scope: manifestScope,
          start_url: manifestScope,
          categories: ['utilities', 'productivity'],
          lang: 'zh-TW',
          icons: [
            {
              src: 'icons/icon-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/icon-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/maskable-icon-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
      }),
    ],
    build: {
      target: 'es2020',
      minify: 'esbuild',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            // SSR build 跳過 manualChunks（react 為 external）。
            if (typeof process !== 'undefined' && process.env['SSR'] === 'true') {
              return undefined;
            }
            if (id.includes('node_modules')) {
              // react-router-dom 與 react 合併同一 chunk，避免 createContext 載入順序問題。
              // 以套件路徑段精確比對：避免 motion/framer-motion（pnpm 路徑含 react peer 字串）
              // 被吞進 vendor，破壞 LazyMotion features 的 async 按需載入。
              const vendorPattern =
                /node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?(?:react|react-dom|scheduler|react-router-dom|react-router|@remix-run)\//;
              if (vendorPattern.test(id)) {
                return 'vendor';
              }
            }
            return undefined;
          },
        },
      },
      chunkSizeWarningLimit: 600,
    },
    ssgOptions: {
      // defer：確保 vite-react-ssg hydration data 在 React bootstrap 前就緒（park-keeper 先例）。
      script: 'defer',
      // formatting none：避免 Hydration Failed errors。
      formatting: 'none',
      // nested dirStyle：產出 /path/index.html，配合尾斜線 SEO 策略。
      dirStyle: 'nested',
      // 停用 beasties：Tailwind v4 @layer utilities 無法被正確抽取（park-keeper 先例）。
      beastiesOptions: false,
      // 從 SSOT (app.config.mjs) 動態導入路由；/404 額外預渲染供 nginx error_page 使用。
      async includedRoutes() {
        const { SEO_PATHS } = await import('./app.config.mjs');
        const seoRoutes = SEO_PATHS.map((path: string) =>
          path === '/' ? path : path.replace(/\/$/, ''),
        );
        return [...seoRoutes, '/404'];
      },
      // onPageRendered：先清除 index.html 靜態 SEO 標籤再注入 per-route meta + JSON-LD（防重複）。
      async onPageRendered(route, renderedHTML) {
        const { getJsonLdForRoute, jsonLdToScriptTags } = await import('./src/seo/jsonld');
        const { getMetaTagsForRoute } = await import('./src/seo/meta-tags');

        const metaTags = getMetaTagsForRoute(route, buildTime);
        const jsonLd = getJsonLdForRoute(route, buildTime);
        const scriptTags = jsonLdToScriptTags(jsonLd);

        let html = renderedHTML;
        html = html.replace(/<title>[^<]*<\/title>/gi, '');
        html = html.replace(/<meta[^>]*name="description"[^>]*>/gis, '');
        html = html.replace(/<meta[^>]*name="keywords"[^>]*>/gis, '');
        html = html.replace(/<meta[^>]*name="robots"[^>]*>/gis, '');
        html = html.replace(/<meta[^>]*name="author"[^>]*>/gis, '');
        html = html.replace(/<link[^>]*rel="canonical"[^>]*>/gis, '');
        html = html.replace(/<meta[^>]*property="og:[^"]*"[^>]*>/gis, '');
        html = html.replace(/<meta[^>]*name="twitter:[^"]*"[^>]*>/gis, '');
        html = html.replace(/<!-- SEO Meta Tags -->/gi, '');

        return html.replace('</head>', `${metaTags}\n${scriptTags}</head>`);
      },
    },
  };
});
