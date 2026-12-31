# Changelog

## 1.0.17

### Patch Changes

- 1d99112: 更新頁面樣式並保留既有品牌色、主題切換及小螢幕版面，依畫面高度收合換算器的快捷操作。
- 1d99112: 更新各應用的測試與覆蓋率工具，確保首次載入及重複執行測試時的驗證結果一致。

## 1.0.16

### Patch Changes

- 9fa5c2a: 更新離線快取與安裝支援，並修正部分預渲染頁面重新載入時的顯示錯誤。

## 1.0.15

### Patch Changes

- 0accf56: 修正相依套件更新後無法安裝測試環境的問題，恢復各應用程式的自動測試與覆蓋率檢查。

## 1.0.14

### Patch Changes

- 1f31f18: 花火大會彩蛋升級粒子動畫引擎，煙火與彩紙在新版引擎下同時正常播放。

## 1.0.13

### Patch Changes

- Updated dependencies [1bf12e8]
- Updated dependencies [1bf12e8]
  - @app/shared@0.1.0

## 1.0.12

### Patch Changes

- Updated dependencies [422cf27]
  - @app/shared@0.0.4

## 1.0.11

### Patch Changes

- Updated dependencies [2447ee9]
  - @app/shared@0.0.3

## 1.0.10

### Patch Changes

- Updated dependencies [4936883]
  - @app/shared@0.0.2

## 1.0.9

### Patch Changes

- 45bb706: 隱私說明移除已停用的 Vercel Web Analytics 描述，與目前僅以 Cloudflare 部署的實際服務一致。

## 1.0.8

### Patch Changes

- aba2ed1: 將多 app 靜態部署與 Cloudflare 邊界設定收斂至可審查的 Pages 流程，並移除對 Vercel Analytics runtime 的依賴。
- Updated dependencies [aba2ed1]
  - @app/shared@0.0.1

## 1.0.7

### Patch Changes

- 9649c42: 同步 Vercel Web Analytics 隱私揭露：修正 NihonName FAQ/JSON-LD、RateWise 隱私政策與 ParkKeeper 三語文案，消除「零追蹤/零上傳」與實際分析行為的矛盾。

## 1.0.6

### Patch Changes

- 921746c: 全 monorepo 接入 Vercel Web Analytics，Vercel 部署後可在 Dashboard 查看各 app 訪客與 page view。

## 1.0.5

### Patch Changes

- e11be87: 修正 Release workflow 的 tag 推送方式，避免 CI tag push 重複觸發 pre-push hook。

## 1.0.4

### Patch Changes

- 83769aa: 修正 Release workflow 的 tag 建立與快取設定，避免發版卡在 tag 推送並移除 Node 20 action warning。

## 1.0.3

### Patch Changes

- 62bbcf9: 修正 release PR 自動建立流程，刷新 README / root hygiene，並對齊 Vite 8 React plugin 與版本基線，避免 changeset 已累積但版本與 CHANGELOG 未更新。

## 1.0.2

### Patch Changes

- 78c8745: E-E-A-T 強化：新增 author byline、datePublished 可見標記、PrivacyPolicy 與 ContactPage schema

All notable changes to NihonName will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- **SEO**: 修復 robots.txt 引用不存在的 sitemap-index.xml 導致 404 錯誤 ([#SEO-001](docs/SEO_VALIDATION_REPORT_2025-12-05.md))
  - 移除 `sitemap-index.xml` 錯誤引用
  - NihonName 僅 8 頁，不需要 sitemap index
  - SEO 健康分數提升 7.5/10 → 9.0/10

### Changed

- **SEO**: 基於 2025 最新最佳實踐驗證 OG Image 策略
  - 確認 PNG 格式正確（社群媒體最佳相容性）
  - 發現尺寸問題：當前 408x216 → 建議 1200x630
  - 檔案大小 29KB 已達最優（<300KB 建議值）

### Added

- **功能**: 社群分享優化 ([#VIRAL-001](src/components/ShareButtons.tsx))
  - 新增 ShareButtons 組件支援 4 個平台（Twitter, Facebook, Line, 複製連結）
  - 動態生成分享文案：包含姓氏和日本姓氏資訊
  - 整合 Google Analytics 事件追蹤
  - 提升病毒式傳播潛力，邀請朋友一起探索歷史

- **內容**: 專案由來與創作緣由 ([#CONTENT-001](src/pages/About.tsx))
  - 新增「專案由來」章節於 About 頁面
  - 記錄創作者：阿璋 (@azlife_1224)
  - 創作時間：2024年12月（2025年11月底時事觸發）
  - 詳述創作緣由：中國拒認《舊金山和約》引發的社群討論與歷史教育需求
  - 引用新聞來源：中央社、自由時報、NOWnews

### Improved

- **SEO**: Sitemap 動態 lastmod 實作 ([#SEO-002](scripts/generate-sitemap.js))
  - 新增 `getPageLastMod()` 函數，基於檔案實際修改時間生成 lastmod
  - 自動偵測 8 個頁面的來源檔案修改時間
  - 提升搜尋引擎爬取效率，準確反映內容更新狀態
  - Fallback 機制：檔案不存在時使用當前日期

- **內容**: FAQ 頁面擴展 ([#SEO-003](src/pages/FAQ.tsx))
  - 新增「隱私與技術」分類（3 個問題）
  - 資料來源分類新增 2 個問題
  - 涵蓋隱私保護、PWA 離線使用、瀏覽器支援說明
  - 總計 17 個 FAQ items（提升用戶理解與信任度）

### Verified

- **SEO**: 審查 Resource Hints 配置符合 2025 最佳實踐
  - ✅ Preconnect to Google Fonts (關鍵渲染路徑)
  - ✅ 非阻塞字體載入 (media="print" onload 技巧)
  - ✅ 無過度優化（符合「謹慎使用」原則）
  - 參考：[DebugBear Resource Hints](https://www.debugbear.com/blog/resource-hints-rel-preload-prefetch-preconnect)

### Documentation

- **SEO**: 新增 SEO 驗證報告 `docs/SEO_VALIDATION_REPORT_2025-12-05.md`
  - 完整記錄網路驗證結果與實作優化
  - 包含 2025 最新 SEO 最佳實踐引用來源
  - 待辦事項與後續建議清單

---

## [1.0.0] - 2025-12-05

### Added

- ✨ **FAQ 頁面** - 新增常見問題集中頁面 ([#FAQ-001](src/pages/FAQ.tsx))
  - 21 個 FAQ items，分 3 大類別（歷史背景、使用方法、資料來源）
  - FAQPage Schema 完整實作
  - 快速導航與錨點連結
  - Related Links (Guide, About, History)
  - SEO 優化關鍵字

### Improved

- 🎨 **UI 透明度改進** - 提升視覺清晰度與可讀性
  - 結果卡片背景透明度 90% → 95%
  - 諧音梗名字卡片透明度 85% → 90%
  - 來源說明 Accordion 背景透明度 85% → 92%

### Fixed

- 🐛 **測試覆蓋率** - surnameData.ts 測試覆蓋率提升至 100%
  - 補齊 parseSurnameRecord 函數測試
  - 新增邊界條件測試
  - 覆蓋率 80% → 100%

---

## [0.9.0] - 2025-12-04

### Added

- 📜 **歷史專區** - 新增 4 個歷史教育頁面
  - 皇民化運動 (`/history/kominka`)
  - 馬關條約 (`/history/shimonoseki`)
  - 舊金山和約 (`/history/san-francisco`)
  - 歷史專區首頁 (`/history`)
  - 每頁包含 10 個 FAQ items + Article Schema

- 🤖 **AI Crawlers 支援** - llms.txt 與 robots.txt 完善配置
  - llms.txt (124 lines, 4,687 bytes)
  - AI-readable 文檔結構
  - 目標關鍵字清單（主要 + 次要）

### Improved

- 🔍 **SEO 優化** - 完整 Structured Data 實作
  - 6 種 Schema Types (WebApplication, Organization, WebSite, FAQPage, BreadcrumbList, Article)
  - JSON-LD 格式
  - 自動化 sitemap 生成（prebuild script）
  - Canonical URLs 標準化

---

## [0.5.0] - 2025-11-30

### Added

- 🎭 **諧音梗名字功能** - 趣味日本名字生成
  - 500+ 諧音梗資料庫
  - 自訂諧音名功能
  - localStorage 本地儲存
  - 隨機生成與刪除功能

- 📚 **姓氏資料庫** - 1,700+ 筆歷史對照記錄
  - 90+ 台灣常見姓氏
  - 5 種變異法分類（明示法、拆字法、同音法、郡望法、暗示法）
  - 來源說明與歷史文獻引用

### Improved

- ⚡ **效能優化** - Core Web Vitals 達標
  - LCP ≤2.5s
  - FID ≤100ms
  - CLS ≤0.1
  - Lighthouse CI 品質門檻（SEO ≥90%, Accessibility ≥95%）

---

## [0.1.0] - 2025-11-15

### Added

- 🎉 **初始版本** - NihonName 皇民化改姓生成器
  - React 19 + TypeScript + Vite 7
  - Tailwind CSS 和紙質感設計
  - PWA 支援（offline-capable）
  - SSG 預渲染（8 個頁面）

---

[Unreleased]: https://github.com/haotool/app/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/haotool/app/compare/v0.9.0...v1.0.0
[0.9.0]: https://github.com/haotool/app/compare/v0.5.0...v0.9.0
[0.5.0]: https://github.com/haotool/app/compare/v0.1.0...v0.5.0
[0.1.0]: https://github.com/haotool/app/releases/tag/v0.1.0
