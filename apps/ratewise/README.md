# HaoRate 匯率好工具

> 基於臺灣銀行牌告匯率的即時匯率 PWA 應用，支援 17 種外幣與 TWD 基準幣換算

[![CI](https://github.com/haotool/app/actions/workflows/ci.yml/badge.svg)](https://github.com/haotool/app/actions/workflows/ci.yml)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL%203.0-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)

## 🌟 功能特色

- **即時匯率**：排程約每 5 分鐘檢查臺灣銀行牌告，資料時間依各來源實際發布
- **FX API v3 已公開**：App 與公開 JSON／OpenAPI 使用 `fromCurrency → toCurrency`、來源買賣側、適用條件與 release hash；App 只讀 v3，v2 讀取路徑已移除（回滾以 git revert 執行）。
- **AI／開發者入口**：`/ratewise/api/v3/summary.json` 一次取得全部幣別牌告（數 KB）；`current.json` 的 `links` 列出各端點與用途。
- **API attribution**：公開資料含 `publisher` 標示；使用條款與可複製引用格式見 [/open-data/#api-terms](https://app.haotool.org/ratewise/open-data/#api-terms)
- **雙模式換算**：支援單幣別與多幣別換算。展開「報價詳情」可對照業者買賣價，在「換匯條件」查看地點與來源。
- **切換幣別**：點國旗或代碼開啟清單。新台幣與常用貨幣置頂，可用代碼、名稱或「美金」「日幣」等別名搜尋。選到另一側幣別時會交換方向。桌機也可直接點選右側幣別，只有星號會變更收藏。
- **鍵盤選幣**：焦點移到幣別後直接打字搜尋，以方向鍵移動、Enter 選取。搜尋時按 Esc 清除文字，再按一次取消選幣。
- **刷卡估算**：單幣別換算可切換刷卡估算，以台銀即期中間價與可調費率試算新臺幣帳單或外幣預算。即期買賣價不全時改用現金中間價，實際入帳依發卡行為準。輸入外幣看預估台幣帳單，輸入台幣預算看可用外幣金額。兩端都是外幣時，選「以台幣估算」會保留最後輸入的一端。手續費可按加減鍵微調、重設為 1.5%，或以滑桿調整。複製時只複製試算出的金額。
- **自訂顏色**：在設定用色票或 HEX 色碼預覽、套用主色與背景，重新開啟後會還原
- **計算機**：點選任一金額可編輯。手機直放時鍵盤靠下，橫放時算式與按鍵並排，桌機使用置中的視窗。鍵盤輸入算式後按 Enter 套用，Esc 取消。多幣別會把編輯的幣別移到第一列。
- **換算記錄**：點「加入歷史記錄」才會儲存在裝置上。「重新轉換」會帶回原本指定的付款或收款金額，依目前報價重算另一側。「複製」保留當時的金額。清除全部前可取消，清除不影響常用貨幣。
- **收藏管理**：以代碼或幣名搜尋常用貨幣及歷史。清空搜尋後可拖曳排列常用幣別。
- **趨勢圖表**：依可用的最近 30 筆歷史資料顯示起訖日與區間漲跌幅。變更計價方式時會重新載入對應序列。
- **離線使用**：主畫面在頁首提示離線狀態。裝置回報離線時保留本機報價，恢復連線後重新檢查。
- **極致效能**：Lighthouse 目標 Performance 95+（實際分數以 CI / PageSpeed 報告為準）

<!-- SEO_STATUS_START -->

支援 17 種外幣與 TWD；145 個可索引 SEO path；253 個 SSG prerender path（含 104 個僅 canonical 合併、不入 sitemap 的歷來金額頁）。

<!-- SEO_STATUS_END -->

## 台銀牌告時間與提示

HaoRate 約每 5 分鐘檢查一次臺灣銀行資料，畫面上的牌告時間取自銀行。銀行未更動牌價時，重新整理不會改寫這個時間。

- 介面依台北時間判斷。在銀行營業日 23:00 到翌日 09:00 之間，以及週末和銀行休假日，台銀報價若已通過驗證且發布於最近營業日 15:30 之後（含），單幣別、多幣別和刷卡估算會保留牌告時間，省略該來源的更新警示。
- 台銀已驗證牌告若發布未超過 20 分鐘（來源檢查延遲門檻），單次排程失敗仍保留牌告時間。超過門檻且來源仍異常時提示。刷卡估算以實際採用的即期或現金牌告判斷。上游明確拒絕或限流時，排程停止該輪請求並記錄失敗。
- 09:00 到 23:00 是產品的提示時段。臺銀另有[非營業時間匯率](https://rate.bot.com.tw/xrt?mode=desktop)，也提供[夜間結匯服務](https://www.bot.com.tw/tw/footer/related-links/faq?faqCategoryId=9516e607-3188-ee11-a6eb-98f2b3145f40&mainCategoryId=7a6dd078-eb28-ed11-bd3f-d6349fe3548c)。牌告仍可能變動，實際交易以銀行報價為準。
- 遺漏最近營業日、無法驗證、來源時間不明、無法換算或使用固定備援時，不適用上述省略規則。其他業者、報價排名、API 的檢查狀態與後台監測維持原判定。
- [2026 年](https://law.banking.gov.tw/chi/GetLawFile.ashx?FileID=0000399248)與 [2027 年](https://law.banking.gov.tw/Chi/GetLawFile.ashx?FileID=0000419744)的銀行休假日依金管會公告，集中於 `src/features/ratewise/bankQuoteWindow.ts`。新年度須依公告補入，未收錄的年份只套用週末與夜間規則。

## 公開 API 查價與試算

從 [API 入口](https://app.haotool.org/ratewise/api/v3/) 或 [OpenAPI 3.1](https://app.haotool.org/ratewise/api/v3/openapi.json) 取得操作清單。完整規格和查詢版共用同一個產生器。

1. 用 `rates?from=TWD&to=JPY` 查價。付款幣別固定為 `from`，收款幣別固定為 `to`。確認業者、交付方式、地點及分店，無候選時請調整條件。
2. 將所選候選的 `convertParams` 加入十進位字串 `amount` 和 `mode`，以 URLSearchParams 編碼送至 `convert`。指定付款額用 `EXACT_IN`，指定收款額用 `EXACT_OUT`。後者會將應付金額向上取至幣別最小單位。
3. 若回傳 `422 ambiguous-quote`，須確認選擇後再試算。`422 quote-not-applicable` 須先修正金額或條件。`409 release-changed` 須重新查價並確認，請保留版本檢查。
4. 回報來源發布時間、買賣側、費用狀態、報價新鮮度與備援狀態。即時排程健康度請讀 `status.json`，版本內的 `providerCheckStatus` 只對應該版本。

## 📦 技術棧

- **框架**: React 19 + TypeScript
- **建置**: Vite 8 + vite-react-ssg
- **樣式**: Tailwind CSS 4.3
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
