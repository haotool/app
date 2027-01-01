# @app/haotool

HaoTool 好工具 — haotool.org 根站（v2 重建）。免費、開源、不收集個資的台灣網頁工具集入口（Tool Hub）。

- PRD：`docs/superpowers/specs/2026-07-04-haotool-site-rebuild-prd.md`
- 設計 Brief：`docs/superpowers/specs/2026-07-05-haotool-site-design-brief.md`
- 內容盤點 SSOT：`docs/dev/046_haotool_site_content_inventory.md`

## 指令

```bash
pnpm --filter @app/haotool dev              # 開發伺服器（port 3003）
pnpm --filter @app/haotool build            # prebuild（sitemap/robots/llms）→ SSG build → postbuild
pnpm --filter @app/haotool typecheck        # tsc --noEmit
pnpm --filter @app/haotool test -- --run    # Vitest 單次執行
pnpm --filter @app/haotool test:coverage    # 覆蓋率報告
pnpm --filter @app/haotool generate:sitemap # 重新生成 sitemap/robots/llms
```

## 品牌素材再生成（快照制）

素材腳本手動執行、產物 commit 入 repo；build 不抓 live 站。皆為冪等，可重複執行。
瀏覽器自動化使用 monorepo root 既有 `@playwright/test`，零新增依賴（AVIF 轉檔用 macOS 內建 `sips`）。

```bash
node apps/haotool/scripts/generate-icons.mjs       # brand-src/logomark.png SSOT → PWA icons + favicon.ico
node apps/haotool/scripts/generate-og.mjs          # HTML 模板＋logomark → og-image.png（1200×630，≤200KB）
node apps/haotool/scripts/capture-screenshots.mjs  # live 站 7 工具行動截圖 → AVIF+WebP（520px 寬，單張 ≤60KB）
```

素材 SSOT 對照（`brand-src/` = build-time 源檔不入 dist；`public/brand/` = runtime 引用資產）：

- `brand-src/logomark.png`（L1-b 繩結 monogram）：icons 腳本由此輸出全部 PNG 尺寸與 favicon.ico；
  `logomark-512/192.png` 為 sips 降採樣衍生檔（192 供 OG 圖嵌入）。
- `brand-src/illus-desk.png`（L3-b 原檔 1152w）：banner 插畫源檔。
- `public/brand/wordmark.svg`（+ `wordmark-white.svg`）：手寫幾何向量字形，Header/Footer/OG 共用。
- `public/brand/avatar.png`（L2-a 吉祥物，640px）：Home 區 6 與 About 頁作者頭像。
- `public/brand/illus-desk.{avif,webp}`（480w＝240px 渲染 2× 帳）：聯繫 banner 桌面角落裝飾。
- `public/screenshots/<toolId>-mobile.{avif,webp}`：工具清單以 `src/config/tools.ts` 為準。

## 結構

```text
app.config.mjs        路徑/資源 SSOT（SEO_PATHS、resources、lighthouseSmokePaths）
src/config/           品牌原子（app-info.ts）與工具資料（tools.ts）SSOT
src/index.css         Tailwind v4 @theme tokens（色彩 SSOT：RateWise Zen）
src/routes.tsx        4 路由 + 404（vite-react-ssg RouteRecord）
src/pages/            Home / Tools / About / Contact / NotFound
src/seo/              meta-tags.ts + jsonld.ts（@graph，SSG 注入）
scripts/              generate-sitemap.js（prebuild）、postbuild.js
```

## 關鍵治理

- 路由統一尾斜線；SSG `dirStyle: 'nested'`，postbuild 產生 `{page}.html` 與根層 `404.html`。
- Root-scope Service Worker：`navigateFallbackAllowlist` 僅 4 路由，denylist 明列全部子 app（含 split-meow）；`registerType: 'prompt'`。
- SSG HTML 禁止輸出 `mailto:` href（Cloudflare Email Obfuscation 治理）。
- 扁平鐵律：全站禁止漸層與裝飾性陰影（設計 brief §1.1）。

## Revuelto Drive 台灣公路賽車

首頁與工具總覽的「創意」分類可進入 `/revuelto-drive/`。遊戲放在 `public/revuelto-drive/`，以獨立 HTML 和原生 ES 模組執行。開發伺服器可直接開啟 `/revuelto-drive/index.html`。保留根站原有四條 SSG 路由，避免遊戲文件被首頁覆寫。

- 用方向鍵或 WASD 操駕，X 甩尾，空白鍵煞車，Esc 暫停。手機可同時用多指轉向、給油與甩尾，或從油門滑至甩尾鍵。
- 車款與路線由 `catalog.js` 提供。台 21 線使用里程點內插和模擬彎道。十個選項包含全程與三段分段，所有車輛與路況均為遊戲設定。
- `race.js` 以每秒 120 步更新，`records.js` 依車款、路線與乾濕地區分成績。影車每秒取樣十次，支援舊版存檔，瀏覽器停用儲存時沿用當頁紀錄。
- 傾斜控制須在支援的裝置及 HTTPS 下啟用。正式環境需同步套用 `security-headers` Worker 的遊戲文件權限，無感測資料時可使用搖桿。

在倉庫根目錄執行 `node --test apps/haotool/tests/revuelto-drive.test.mjs`，另以 `pnpm --filter @app/haotool test --run` 檢查網站入口。
