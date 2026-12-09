# HaoRate 匯率好工具

> 基於臺灣銀行牌告匯率的即時匯率 PWA 應用，支援 17 種外幣與 TWD 基準幣換算

[![CI](https://github.com/haotool/app/actions/workflows/ci.yml/badge.svg)](https://github.com/haotool/app/actions/workflows/ci.yml)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL%203.0-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)

## 🌟 功能特色

- **即時匯率**：排程約每 5 分鐘檢查臺灣銀行牌告，資料時間依各來源實際發布
- **FX API v3 已公開**：App 與公開 JSON／OpenAPI 使用 `fromCurrency → toCurrency`、來源買賣側、適用條件與 release hash；App 只讀 v3，v2 讀取路徑已移除（回滾以 git revert 執行）。
- **AI／開發者入口**：`/ratewise/api/v3/summary.json` 一次取得全部幣別牌告（數 KB）；`current.json` 的 `links` 列出各端點與用途。
- **API attribution**：公開資料含 `publisher` 標示；使用條款與可複製引用格式見 [/open-data/#api-terms](https://app.haotool.org/ratewise/open-data/#api-terms)
- **雙模式換算**：單幣別與多幣別同時換算
- **刷卡估算**：單幣別換算可切換刷卡估算，以台銀賣出牌告與可調費率試算新臺幣帳單或外幣預算
- **自訂顏色**：在設定用色票或 HEX 色碼預覽、套用主色與背景，重新開啟後會還原
- **收藏管理**：自訂常用貨幣快速存取
- **趨勢圖表**：30 天歷史匯率走勢
- **離線使用**：PWA 技術支援離線存取
- **極致效能**：Lighthouse 目標 Performance 95+（實際分數以 CI / PageSpeed 報告為準）

<!-- SEO_STATUS_START -->

支援 17 種外幣與 TWD；145 個可索引 SEO path；253 個 SSG prerender path（含 104 個僅 canonical 合併、不入 sitemap 的歷來金額頁）。

<!-- SEO_STATUS_END -->

## 📦 技術棧

- **框架**: React 19 + TypeScript
- **建置**: Vite 8.0.10 + vite-react-ssg
- **樣式**: Tailwind CSS 3.4
- **測試**: Vitest + Playwright
- **CI/CD**: GitHub Actions

## 🚀 快速開始

```bash
# 安裝依賴
pnpm install

# 開發模式
pnpm --filter @app/ratewise dev

# 建置
pnpm --filter @app/ratewise build

# 測試
pnpm --filter @app/ratewise test
```

## 📁 專案結構

```
src/
├── features/ratewise/     # 核心功能模組
│   ├── RateWise.tsx       # 主元件
│   ├── components/        # 子元件
│   ├── hooks/             # 自訂 Hooks
│   └── types.ts           # 型別定義
├── components/            # 共用元件
├── pages/                 # 路由頁面
├── services/              # API 服務
└── utils/                 # 工具函數
```

## 📊 品質指標

| 指標       | 數值        |
| ---------- | ----------- |
| 測試數量   | 895+        |
| TypeScript | Strict Mode |
| ESLint     | 0 警告      |
| Lighthouse | 95+ 全類別  |

## 🚢 發版驗證

RateWise 正式站由 Zeabur production deployment 發布，Release 完成後需確認
`https://app.haotool.org/ratewise/` 的 `app-version` 已切到目標版本，並再執行 live
precache 驗證。若 GitHub Release 已建立但正式站仍回舊版，先查 GitHub deployments
的 active SHA，再以 app 範圍 PR 重新觸發最新 main 部署。

## 🧱 Generated Artifact SSOT

RateWise 將 build 產物分成三類，避免 live data、deterministic artifacts 與本機 QA
報告混在同一個 commit：

- `pnpm --filter @app/ratewise refresh:data`：更新 live data snapshot
  （`fx-build-snapshot.json`、`seo-rate-examples.ts`、`rating-snapshot.ts`）。
- `pnpm --filter @app/ratewise refresh:fallback-rates`：驗證 v3 release 後只更新已提交的
  `fx-build-snapshot.json`，供 SSG 金額頁、SEO 範例、首屏與離線冷啟動使用。
- `pnpm --filter @app/ratewise generate:deterministic`：由 repo SSOT 重建 sitemap、
  manifest、offline shell、LLMs text、Markdown mirrors、API JSON 與 OpenAPI。
- `pnpm --filter @app/ratewise verify:artifacts`：驗證 SSOT sync 與圖片資源。

`prebuild` 只執行 deterministic generation、artifact verification 與 rating placeholder
refresh，不會刷新 tracked live rate data。`lighthouse-report.json` 與 `*.tsbuildinfo` 屬本機工具輸出，
必須保持 untracked。QA 截圖集中放 `screenshots/`，正式 SEO/manifest 圖片則保留在
`public/screenshots/`。

## 📄 授權

GPL-3.0 © [haotool](https://app.haotool.org/)

---

**最後更新**: 2026-05-12
