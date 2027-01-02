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

首頁與工具總覽的遊戲卡片開啟 `/revuelto-drive/`。遊戲 5.3 提供 11 款車、10 條路線、14 種賽事選項，另有 5 公里極速測試直道。9 條環狀路線可使用隨機車流。台 21 線採單向山道計時，與其他路線共用車庫、WebGL 2、物理、天候、操控與重播。

- 「選車」可點縮圖、隨機預覽或用左右方向鍵比較外觀與規格，按「選用座駕」才會換車。按 Esc 取消，原車與賽事不變。
- 「設定」可切換高對比，首次使用時讀取系統對比偏好。駕駛時以弧形轉速表、檔位與速度為主，進度和轉向預告留在上方。
- 「選擇賽道」先預覽遊戲實拍與道路的立體投影，按「選用賽道」才會套用。選台 21 線會進入全程，從山道切回其他路線時恢復自由計時。
- 「賽事模式」分為山道計時、自由與對決、特色挑戰。山道卡片依各段海拔範圍縮放，數字為起訖海拔，白點為中途計時點。賽道預覽依目前模式顯示單圈或零碰撞全程最佳。自由與對決會顯示適用的環狀路線，點選車流量即選用對應自由計時。特色挑戰會套用卡片所列道路。
- 用方向鍵或 WASD 操駕，空白鍵甩尾，Esc 暫停。手機建議橫握，可同時操作轉向、油門和甩尾。傾斜操控需 HTTPS、感測器與使用者授權，並須同步部署 security-headers Worker 的文件權限。
- 分享網址如 `/revuelto-drive/?car=emira&track=west&event=race` 會還原車款、路線和模式。社群預覽共用一張封面。若裝置繪圖效能不足，可開啟 `/revuelto-drive/?lite` 使用 Canvas。
- 主遊戲的 Service Worker 限於遊戲目錄。首次連線載入後，待安裝說明顯示離線就緒即可斷網重開。舊書籤 `time-trial/` 會導向主遊戲的台 21 線。成績存在目前瀏覽器，舊 Sites 網域的本機紀錄無法跨網域讀取。

### 台 21 線山道計時

- 全程 `?track=tw21&event=tw21` 從天冷至長流，於 7、14、21 公里計時。分段 `tw21-rise`、`tw21-bends`、`tw21-valley` 分別行駛 0–7、7–14、14–21 公里，於各段的 2、5、7 公里計時。
- 通過綠門各減 3 秒，碰撞護欄各加 2 秒，另列挑戰成績。實際時間、挑戰與影車依車款、賽段與乾濕地分開儲存。主遊戲保留最近 90 秒重播，山道影車上限為 40 分鐘。重置位置或途中切換路況會使該場成績失效。
- 六車版獨立遊戲已退役。同網域舊成績可在賽道選單查閱。兩版使用不同線形與物理，舊版影車和秒數不參與新紀錄。
- 道路線形依內政部國土測繪中心[國道及省道道路中線](https://data.gov.tw/dataset/73232)（2026-11-10，[政府資料開放授權條款第 1 版](https://data.gov.tw/license)）加工。以 TWD97 / TM2 121 取出約 20.97 公里中線，對齊里程、平滑急彎後按 10 公尺取方向，遊戲每 2.5 公尺取樣。兩端各有 200 公尺緩衝，不計入 21 公里賽程。
- 沿用[交通小幫手里程牌](https://taiwanhelper.com/road/tw21?km=7)的 22 個海拔值，以單調三次插值重建坡度。部分急彎放寬後與原中線偏差可達約 51 公尺。實際行駛採遊戲線形。山谷、店面、路牌、植被及挑戰門為遊戲美術，並非逐棟測繪，請勿用於導航。
- 以中線的 `BRITUNNAME` 欄位與里程牌推估 14 處橋段，對齊遊戲道路取樣。參照[臺中市政府福興吊橋紀錄](https://www.taichung.gov.tw/941403/post)、[沿線影像](https://mnya.tw/yo/word/899.html)、[公路局白冷圳五號渡槽](https://drivetaiwan.thb.gov.tw/tw/cp-3-7691-4263f-1.html)重建天福大橋旁的人行吊橋與約 1.1 公里的渡槽。影像僅供比對，不隨遊戲發布。
- 依[公路總局 109 年年報，頁 34](https://ws.thb.gov.tw/Download.ashx?n=MTA55bm05bm05aCxLnBkZg%3D%3D&u=LzAwMS9VcGxvYWQvNDU4L3JlbGZpbGUvMTMzNDIvNzM1NjQvODliMjAxNDEtZmI4MC00NWFhLTk5NTQtMGEzODhiZjE4OTI0LnBkZg%3D%3D#page=35)、[林業署白毛山林道](https://www.forest.gov.tw/0003326)及[公路局景觀路段](https://thbu2.thb.gov.tw/cp.aspx?n=4569)比對休憩驛站、林道岔路、花帶與長福橋。林道入口依起點座標投影在遊戲 7.325 公里，與文字描述的 7.5 公里有差距。縣界牌位置為示意。公里牌左右側參照[沿線照片](https://www.mobile01.com/topicdetail.php?f=416&t=5708670)，缺少 11 公里的對照影像，該處沿用右側。
- 依[公路局省道交控路側設備資料](https://data.gov.tw/dataset/29817)的 RoadID 300210 放置 0.350、17.400 公里的路況攝影機。2027-01-02 核對[警政署測速執法設置點](https://data.gov.tw/dataset/7320)，本段未比對到固定測速桿。長福國小附近的腳架參考[埔里分局歷史測速公告](https://www.ncpd.gov.tw/sub/latestevent/Details.aspx?Parser=9,23,959,305,332,,4404)及[縣警局非固定式測照表](https://www.ncpd.gov.tw/df_ufiles/c/%E5%9B%BA%E5%AE%9A%E5%BC%8F%2B%E9%9D%9E%E5%9B%BA%E5%AE%9A%E5%BC%8F%E7%B8%BD%E8%A1%A81081202.pdf#page=2)，以 17.9 公里模擬 17.9–18 公里區域。設備僅供場景辨識，沒有實況串流或執法功能。

### 開發與驗證

在倉庫根目錄執行 `pnpm --filter @app/haotool dev`，開啟 `/revuelto-drive/index.html`。變更遊戲原始碼後，執行 `node apps/haotool/scripts/build-game.mjs` 並重新載入。正式建置使用 `pnpm --filter @app/haotool build`。

- 主遊戲維護於 `game/`，由 esbuild 產生獨立 HTML、帶內容指紋的 JS 和 CSS，以及離線資源清單。輸出至 `public/revuelto-drive/`，子目錄 `time-trial/` 只保留相容舊書籤的 HTML 轉址。
- `node --test apps/haotool/tests/revuelto*.test.mjs` 驗證賽事、重播、分享、操控及紀錄。`pnpm --filter @app/haotool test --run` 驗證網站入口。
