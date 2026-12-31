<div align="center">

# haotool Apps

**Modern React Applications Monorepo**

[![CI](https://github.com/haotool/app/actions/workflows/ci.yml/badge.svg)](https://github.com/haotool/app/actions/workflows/ci.yml)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL%203.0-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.2-61dafb?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646cff?logo=vite)](https://vitejs.dev/)
[![pnpm](https://img.shields.io/badge/pnpm-9.10.0-yellow?logo=pnpm)](https://pnpm.io/)

[English](#english) · [繁體中文](#繁體中文)

</div>

---

## 繁體中文

### 專案概述

haotool Apps 是一個專業的 pnpm Monorepo，包含多個高品質的 React 19 應用程式。所有應用程式共享統一的工程標準、CI/CD 管線和開發工具鏈。

「HAO」取自中文「好」的拼音，我們的核心理念是打造真正的「好工具」。

### 應用程式

| 應用                                                | 描述                                           | 狀態 | 連結                                                                  |
| --------------------------------------------------- | ---------------------------------------------- | ---- | --------------------------------------------------------------------- |
| **[HaoRate 匯率好工具](./apps/ratewise/)**          | 台銀即時匯率換算 PWA，支援 17 種外幣與 TWD     | Live | [app.haotool.org/ratewise](https://app.haotool.org/ratewise/)         |
| **[NihonName](./apps/nihonname/)**                  | 日本名字產生器，探索皇民化歷史                 | Live | [app.haotool.org/nihonname](https://app.haotool.org/nihonname/)       |
| **[Quake-School](./apps/quake-school/)**            | 互動式地震科學教育平台                         | Live | [app.haotool.org/quake-school](https://app.haotool.org/quake-school/) |
| **[Park Keeper](./apps/park-keeper/)**              | 停車場導航工具，GPS 指引 + 多語言（i18n）      | Live | [app.haotool.org/park-keeper](https://app.haotool.org/park-keeper/)   |
| **[Split Meow](./apps/split-meow/)**                | 貓咪主題旅遊帳單分攤計算機，支援費用分類與分享 | Live | [app.haotool.org/split-meow](https://app.haotool.org/split-meow/)     |
| **[A320neo Flight Deck](./apps/a320-flight-deck/)** | 物理驅動的 A320neo 互動駕駛艙飛行模擬（WebGL） | Dev  | 本機 `pnpm --filter @app/a320-flight-deck dev`                        |
| **[Cloudwatch](./apps/cloudwatch/)**                | 雲海守衛：手機橫式遊玩的 3D 離線塔防遊戲       | Live | [app.haotool.org/cloudwatch](https://app.haotool.org/cloudwatch/)     |
| **[StarPuff](./apps/starpuff/)**                    | 吸入果凍怪、擊敗果凍王的直向 Boss Rush 小遊戲  | Live | [app.haotool.org/starpuff](https://app.haotool.org/starpuff/)         |
| **[PaperTrade](./apps/papertrade/)**                | 零風險模擬合約交易所，串接真實加密貨幣行情     | Live | [app.haotool.org/papertrade](https://app.haotool.org/papertrade/)     |
| **[haotool](./apps/haotool/)**                      | 專案展示平台，3D 互動首頁                      | Live | [app.haotool.org](https://app.haotool.org/)                           |

### 應用特色

#### HaoRate 匯率好工具（`apps/ratewise`）

> 產品名稱為 HaoRate 匯率好工具；`ratewise` 僅為保留相容的技術識別（URL 路徑、套件名稱、PWA scope）。

HaoRate 以臺灣銀行與換錢所的牌告換算金額，支援離線查看上次取得的報價。

- 展開「報價詳情」可查看業者的買入價、賣出價與報價時間。參考中間價另行標示。
- 「換匯條件」顯示地點與來源。台銀在深夜或銀行休假日沿用最近營業日傍晚以後的已驗證牌告時，畫面保留牌告時間，不顯示更新失敗警示。詳細時段見 [HaoRate 使用說明](./apps/ratewise/README.md#台銀牌告時間與提示)。
- 單幣別可搜尋或直接切換幣別，選到另一側時交換方向。桌機點幣別換算、點星號收藏。多幣別、收藏和歷史共用幣別搜尋。
- 計算機可用觸控或鍵盤輸入，手機橫放時算式與按鍵並排。從歷史重新換算會帶回原本指定的金額與方向，依目前可用報價重算。
- 刷卡估算可微調手續費並複製結果。兩端都是外幣時，可保留剛輸入的金額，將另一端改為台幣。
- 從金額頁進入換算器時會保留要買的外幣金額，並沿用換算器內的匯率偏好。
- 17 種外幣與 TWD、4 種匯率類型（現金/即期買入賣出）
- 匯率排程：約每 5 分鐘透過[臺銀牌告頁](https://rate.bot.com.tw/xrt)的下載功能檢查 CSV。官網可在非營業時間更新，檢查是否成功請看[來源健康度](https://app.haotool.org/ratewise/api/v3/status.json)及各筆掛牌時間。
- 刷卡估算：在單幣別換算選擇「刷卡估算」，以台銀即期中間價與可調手續費試算。即期買賣價不全時改用現金中間價，實際入帳依發卡行為準。
- 自訂顏色：在設定選擇色票或輸入 HEX 色碼，預覽主色與背景後套用
- 匯率 API v3 已公開：以支付幣別 → 取得幣別表達方向，保留來源買賣側、條件與 SHA-256 release manifest。Open Data 與 App 的牌告換算只使用 v3；v3 資料發布常駐執行，v2 公開 JSON 持續更新至停更日後凍結
- API 探索：一般讀取用 `https://app.haotool.org/ratewise/api/v3/summary.json`（全部幣別買入／賣出精簡表）；`current.json` 附 `generatedAt` 與 `links` 端點目錄，回應帶 RFC 8631 `Link` 標頭，SHA-256 驗證為選用
- [查價與試算入口](https://app.haotool.org/ratewise/api/v3/)及[精簡 OpenAPI](https://app.haotool.org/ratewise/api/v3/openapi.json)提供公開 GET 操作。從 `rates` 選價，將 `convertParams` 帶入 `convert`。若版本變更，請依 409 回應重新查價並確認。
- 趨勢圖表：單幣別換算在輸入與結果之間呈現 30 天走勢。
- PWA 支援：可安裝至手機。裝置離線時保留本機報價，連線後自動重新檢查。重新整理與錯誤恢復會驗證離線資源，網路失敗時保留原有副本與同站其他工具的資料。
- 收藏管理：自訂常用貨幣快速存取
- 程序化 SEO：145 個可索引 SEO path（幣對頁 + 102 個熱門金額頁）

#### NihonName - 皇民化改姓生成器

探索 1940 年代台灣皇民化運動的歷史改姓對照

- 姓名變換所：查詢歷史上的日式改姓對照
- 歷史專區：皇民化運動、馬關條約、舊金山和約
- 諧音梗名字：500+ 趣味諧音日本名
- 和紙質感 UI：日式傳統美學設計

#### Quake-School - 地震知識小學堂

互動式地震科學教育網站

- 地震模擬器：互動式調整規模與深度，即時視覺化影響
- 分級課程：幼兒園到進階程度的地震知識
- 知識測驗：頁面載入後隨機抽出 5 題，每次重新挑戰都會重新抽題
- 震度視覺化：台灣震度分級圖表
- 地震波動畫：P 波、S 波視覺化展示

#### Park Keeper - 停車場導航

GPS 輔助的停車場路徑指引工具

- GPS 即時定位：指引回到停車位的方向與步數
- 羅盤導航：設備方向感測器驅動的視覺化方向指示
- 多語言支援：繁體中文、英文、日文（i18n）
- Leaflet 地圖整合：停車紀錄與地圖標記

#### Split Meow - 分帳計算機

貓咪主題的旅遊帳單分攤工具

- 費用分類標籤：Emoji 分類（餐飲、交通、住宿等）
- 行程摘要分享：Web Share API + 剪貼簿備援
- 貓咪互動夥伴：爪印粒子效果 + 慶祝動畫
- 結清標記：追蹤已結算費用

#### haotool - 專案平台

3D 互動展示平台，介紹所有專案

- Three.js 3D 效果：沉浸式視覺體驗
- 響應式設計：完美適配各種裝置
- 極致效能：Lighthouse 95+ 全類別

---

### 技術棧

| 類別         | 技術                          |
| ------------ | ----------------------------- |
| **框架**     | React 19.2 + TypeScript 5.9   |
| **建置工具** | Vite 8.0 + vite-react-ssg     |
| **樣式**     | Tailwind CSS 4.3              |
| **測試**     | Vitest 5.1 + Playwright 1.57  |
| **套件管理** | pnpm 9.10.0 (Monorepo)        |
| **CI/CD**    | GitHub Actions (13 workflows) |
| **部署**     | Cloudflare Pages + Worker     |
| **安全**     | Gitleaks CLI + Trivy + SARIF  |

### 品質指標

| 指標           | 數值           |
| -------------- | -------------- |
| **測試數量**   | 1700+          |
| **測試覆蓋率** | 92%+           |
| **TypeScript** | Strict Mode    |
| **ESLint**     | 0 警告         |
| **Lighthouse** | 95+ 全類別     |
| **CI 管線**    | 13 個 workflow |

### 快速開始

#### 環境需求

- **Node.js**: >= 24.0.0
- **pnpm**: >= 9.10.0

#### 安裝與開發

```bash
# 複製儲存庫
git clone https://github.com/haotool/app.git
cd app

# 安裝依賴
pnpm install

# 啟動所有應用開發模式
pnpm dev

# 或啟動特定應用
pnpm --filter @app/ratewise dev      # HaoRate (http://localhost:4173)
pnpm --filter @app/nihonname dev     # NihonName (http://localhost:3002)
pnpm --filter @app/quake-school dev  # Quake-School (http://localhost:3003)
pnpm --filter @app/park-keeper dev   # Park Keeper (http://localhost:3004)
pnpm --filter @app/split-meow dev    # Split Meow (http://localhost:3005)
pnpm --filter @app/a320-flight-deck dev  # A320neo Flight Deck (http://localhost:3010)
pnpm --filter @app/starpuff dev      # StarPuff (http://localhost:3007)
pnpm --filter @app/papertrade dev    # PaperTrade (http://localhost:5173)
pnpm --filter @app/haotool dev       # haotool (http://localhost:3000)
```

#### 建置與測試

```bash
# 建置所有應用
pnpm build

# 執行測試
pnpm test

# TypeScript 檢查
pnpm typecheck

# ESLint 檢查
pnpm lint
```

#### 版本與發版

```bash
# 每個 PR 都要建立 changeset，描述使用者可見影響
pnpm changeset

# release PR 由 GitHub Actions 自動建立
pnpm changeset:status
```

Release workflow 以 `pnpm changeset:version` 作為版本 SSOT，並由
`scripts/get-release-metadata.mjs --changed` 產生 release tag 與 GitHub
release 清單。禁止手動修改版本號、手動編輯 CHANGELOG，或在 CI 內直接呼叫
`pnpm changeset tag` 建 tag；CI 內部 tag push 會以 `HUSKY=0` 單次推送，避免重複觸發
pre-push hook。

release PR 由 `release.yml` 全自動合併：因 `GITHUB_TOKEN` 建立的 PR 其
`pull_request` CI 停在 approval-required 狀態（GitHub 防遞迴），workflow 會核准
pending 的 `pull_request` run、等待 `Quality Checks` 通過後直接合併（仍受 branch
protection 把關），並補派 main 上的 `release.yml` / `ci.yml` 完成 tags 與部署，
全程無需人工介入。若設定 `RELEASE_PAT` secret（fine-grained PAT，Actions/Contents/
Pull requests Read&Write），changesets 會改以 PAT 開 PR，CI 全原生觸發。

Production Lighthouse 排程量測通過後，以 `chore/lighthouse-production-baseline` 分支
提出 baseline 更新 PR；需審查量測結果、確認必要 checks 並合併後才會更新 main。
工作流程優先使用 `RELEASE_PAT`。Lighthouse 與 committed SEO 同步流程使用
`GITHUB_TOKEN` 建立或更新 PR 時，會依分支和提交 SHA 核准待執行的 CI。
量測失敗時不提出 baseline 更新 PR。
Desktop 導覽量測使用 Total Blocking Time（TBT）且上限為 150 ms。
舊基準首次遷移時，以硬門檻驗收 TBT，保留其他指標的基準比較。
真實使用者的 INP 由現場 Core Web Vitals 資料判讀。

Dependabot 的 minor／patch 更新由主支在 CI 完成後核對提交簽章與檢查結果，再以相同 SHA 申請合併。
重大升級留待人工審查。Vitest 和覆蓋率套件須同版更新，vite-react-ssg 則須同步驗證既有修補檔。

AJV 更新獨立分組。若匯率驗證器有差異，使用 `pnpm generate:fx` 重新產生，並以 `pnpm generate:fx --check` 和 `pnpm test:fx` 驗證。

PWA 建置使用 `vite-plugin-pwa` v2。升級時以各應用的正式子路徑驗證 manifest、Service Worker 作用域與離線重載。根站首頁使用獨立的 HTML 預快取鍵，保留線上 Markdown 協商。建置並啟動根站預覽後，可用 `QA_BASE_URL=http://127.0.0.1:4175/ node apps/haotool/tests/pwa-cache-isolation.mjs` 驗證離線導覽與子應用快取隔離。

正式站由 GitHub Actions `Deploy Cloudflare Pages` 在 main push 時自動部署至 Cloudflare Pages
`haotool-static`，並經 `security-headers` Worker 的 `STATIC_ORIGIN` 對外提供。合併一般 PR 後若會再合併
changesets release PR，需先確認較早的 production deployment 已完成，避免舊 SHA 在 release
SHA 之後才變成 active，造成正式站版本回退。Release 後以
`app-version`、GitHub deployment status 與 live precache 驗證作為完成證據。

Live precache 驗證涵蓋全部 SW 清單，僅原始 URL 404 以 15/30/60/75 秒間隔重試（最多 5 次）；最終失敗輸出原 URL 與 querystring 狀態，querystring 成功仍判失敗。每個 HTTP 請求上限 10 秒。

Cloudflare Pages 的公開流量均先經 `security-headers` Worker；Pages main push
會先部署 candidate branch，通過 contract-only parity 後才更新 production。只有完成 Preview
與 Production parity 驗證後，才設定 Worker 的 `STATIC_ORIGIN`。Cloudflare `rating-api`
與 KV 維持獨立；Pages GitHub Actions 的 Cloudflare API token 僅在實際部署 step 使用。

### 專案結構

```
haotool-app/
├── apps/
│   ├── ratewise/         # 匯率換算工具
│   ├── nihonname/        # 日本名字產生器
│   ├── quake-school/     # 地震知識小學堂
│   ├── park-keeper/      # 停車場導航工具
│   ├── split-meow/       # 貓咪分帳計算機
│   ├── a320-flight-deck/ # A320neo 飛行模擬（React + three.js）
│   ├── starpuff/         # 直向 Boss Rush 小遊戲
│   ├── papertrade/       # 模擬合約交易所
│   ├── haotool/          # 專案展示平台
│   └── shared/           # 共用模組
├── docs/                 # 文檔
├── scripts/              # 自動化腳本
├── .github/
│   └── workflows/        # CI/CD 管線
│       ├── ci.yml                      # 主要 CI 流程
│       ├── release.yml                 # 版本發布
│       ├── seo-audit.yml               # SEO 審查
│       ├── seo-production.yml          # 生產環境 SEO
│       ├── ratewise-production-governance.yml # RateWise 生產治理檢查
│       ├── update-committed-seo-files.yml # SEO 產出物同步
│       ├── update-historical-rates.yml # 歷史匯率更新
│       ├── update-latest-rates.yml     # 最新匯率更新
│       ├── update-moneybox-rates.yml   # MoneyBox 匯率更新
│       ├── publish-fx-v3.yml           # 匯率 v3 發布（reusable，預設關閉）
│       └── update-seo-rate-examples.yml # SEO 範例匯率更新
├── package.json          # Monorepo 根配置
├── pnpm-workspace.yaml   # pnpm workspace 配置
└── tsconfig.base.json    # 共用 TypeScript 配置
```

### 文檔

| 文檔                                           | 描述                 |
| ---------------------------------------------- | -------------------- |
| [AGENTS.md](./AGENTS.md)                       | Agent 工具與工作流程 |
| [LINUS_GUIDE.md](./LINUS_GUIDE.md)             | Linus 風格開發指南   |
| [CONTRIBUTING.md](./CONTRIBUTING.md)           | 貢獻指南             |
| [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)     | 行為準則             |
| [SECURITY.md](./SECURITY.md)                   | 安全政策             |
| [COMMIT_CONVENTION.md](./COMMIT_CONVENTION.md) | 提交規範             |

### 貢獻

歡迎提交 Issue 和 Pull Request！請先閱讀 [貢獻指南](./CONTRIBUTING.md)。

### 授權

本專案採用 [GPL-3.0](./LICENSE) 授權。

### 團隊

- **作者**: [haotool](https://haotool.org)
- **Threads**: [@azlife_1224](https://www.threads.net/@azlife_1224)
- **Email**: haotool.org@gmail.com

---

## English

### Overview

haotool Apps is a professional pnpm Monorepo containing multiple high-quality React 19 applications. All applications share unified engineering standards, CI/CD pipelines, and development toolchains.

"HAO" comes from the Chinese word "好" (good). Our core philosophy is to build truly **good tools**.

### Applications

| App                                                 | Description                                                 | Status | Link                                                                  |
| --------------------------------------------------- | ----------------------------------------------------------- | ------ | --------------------------------------------------------------------- |
| **[HaoRate](./apps/ratewise/)**                     | Taiwan Bank exchange rate PWA, 17 foreign currencies + TWD  | Live   | [app.haotool.org/ratewise](https://app.haotool.org/ratewise/)         |
| **[NihonName](./apps/nihonname/)**                  | Japanese name generator, historical exploration             | Live   | [app.haotool.org/nihonname](https://app.haotool.org/nihonname/)       |
| **[Quake-School](./apps/quake-school/)**            | Interactive earthquake science education                    | Live   | [app.haotool.org/quake-school](https://app.haotool.org/quake-school/) |
| **[Park Keeper](./apps/park-keeper/)**              | Parking lot navigator with GPS compass + i18n               | Live   | [app.haotool.org/park-keeper](https://app.haotool.org/park-keeper/)   |
| **[Split Meow](./apps/split-meow/)**                | Cat-themed trip expense splitter with share + emoji         | Live   | [app.haotool.org/split-meow](https://app.haotool.org/split-meow/)     |
| **[A320neo Flight Deck](./apps/a320-flight-deck/)** | Physics-driven interactive A320neo flight simulator (WebGL) | Dev    | local `pnpm --filter @app/a320-flight-deck dev`                       |
| **[Cloudwatch](./apps/cloudwatch/)**                | Cloud defense game with mobile landscape and offline play   | Live   | [app.haotool.org/cloudwatch](https://app.haotool.org/cloudwatch/)     |
| **[StarPuff](./apps/starpuff/)**                    | Vertical boss-rush action mini game with Phaser             | Live   | [app.haotool.org/starpuff](https://app.haotool.org/starpuff/)         |
| **[PaperTrade](./apps/papertrade/)**                | Risk-free crypto perpetual paper-trading exchange           | Live   | [app.haotool.org/papertrade](https://app.haotool.org/papertrade/)     |
| **[haotool](./apps/haotool/)**                      | Project showcase with 3D interactive homepage               | Live   | [app.haotool.org](https://app.haotool.org/)                           |

### Tech Stack

- **Framework**: React 19.2 + TypeScript 5.9
- **Build**: Vite 8.0 + vite-react-ssg
- **Styling**: Tailwind CSS 4.3
- **Testing**: Vitest 5.1 + Playwright 1.57
- **Package Manager**: pnpm 9.10.0 (Monorepo)
- **CI/CD**: GitHub Actions (13 workflows)
- **Deployment**: Cloudflare Pages + Worker
- **Security**: Gitleaks CLI + Trivy + SARIF

### Quick Start

```bash
# Clone repository
git clone https://github.com/haotool/app.git
cd app

# Install dependencies
pnpm install

# Start development
pnpm dev
```

### Release

Every PR must include a changeset. GitHub Actions creates the release PR with
`pnpm changeset:version`; release tags and GitHub releases are generated from
`scripts/get-release-metadata.mjs --changed`.

Production is deployed automatically to Cloudflare Pages `haotool-static` by the
`Deploy Cloudflare Pages` GitHub Actions workflow on every main push, and served through the
`security-headers` Worker `STATIC_ORIGIN`. Before merging a release PR
right after another main PR, confirm the earlier production deployment has
finished so an older SHA cannot become active after the release SHA.

### Generated Artifacts

RateWise generated files are bucketed by package scripts:
`prebuild` runs deterministic generation and verification only,
`refresh:data` explicitly updates live snapshots, and
`refresh:fallback-rates` is the only script that writes the committed v3 build
snapshot (`fx-build-snapshot.json`, verified via the v3 release client). Local tool output such as `lighthouse-report.json` and
`*.tsbuildinfo` must remain untracked.

### License

This project is licensed under [GPL-3.0](./LICENSE).

---

<div align="center">

**Built with ❤️ by [haotool](https://app.haotool.org/)**

[Website](https://haotool.org) · [GitHub](https://github.com/haotool/app) · [Threads](https://www.threads.net/@azlife_1224)

</div>

### Playwright OS 套件安裝逾時

共用 `setup-playwright` 的 OS 套件安裝必須等待 `install-deps` 完整結束後才重試；禁止以非 root 的外層 `timeout` 中斷 root apt，避免遺留鎖。CI 呼叫步驟使用 `timeout-minutes: 15`，逾時直接失敗，不繼續重試。瀏覽器下載沿用 Playwright 原生 120 秒 socket 逾時，禁止以整體下載秒數中斷仍有進度的安裝。共用 action 變更必須觸發全部使用它的 app PR smoke。依據：[GitHub step timeout](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepstimeout-minutes)。

### 完整跨瀏覽器 E2E 環境

其他 app 的 PR smoke 與 main/full E2E 使用固定版 `mcr.microsoft.com/playwright:v1.61.1-noble`，沿用預裝瀏覽器及 OS 套件，避免臨時 apt mirror 安裝阻斷。image 版本必須與鎖定的 Playwright 版本一致，由 root 回歸測試守門；CI workflow 變更觸發全部受影響 app smoke。依據：[Playwright Docker](https://playwright.dev/docs/docker)。
