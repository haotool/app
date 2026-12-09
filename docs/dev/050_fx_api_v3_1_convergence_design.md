# 匯率 API v3.1 收斂設計：單一交付、上游遷移、legacy 清除與信用卡匯率

> **建立時間**: 2026-12-07T23:30:00+08:00
> **版本**: v0.3（已經 Codex gpt-6.2-sol high 對抗式審查；§10 的裁決優先於 §2–§8 原文；§11 記錄 2026-12-08 進度）
> **上位文件**: `docs/dev/049_exchange_rate_api_semantics_v3_prd.md`（v11.8）、`.pm-conductor/decisions/2026-09-29-s4-activation.md`
> **契約 SSOT**: `apps/shared/fx/schema.json`

## 0. 目標與成功標準

讓接入公開 API 的人類開發者與 AI agent **只讀一份文件、打一個網址**，就能正確算出金額，不會誤用方向、單位或過期資料。同時刪除所有 v2 與 legacy 實作，只保留一條 v3 資料鏈。

驗收（全部要能自動化）：

1. **單一 canonical base**：`https://app.haotool.org/ratewise/api/v3/`。所有公開文件、OpenAPI、llms.txt、JSON-LD 只出現這個 base（raw 只列為備援）。
2. **零 console error**：正式站首頁與幣別頁冷啟動時，不出現任何 4xx 資源錯誤。E2E `restored-layout` 改用 mock 後必須穩定通過。
3. **agent 一次請求即可換算**：`GET .../latest.json` 回傳攤平的 quotes。依 `quoteSeriesId` 樣板查到 `rate` 後套用 `toAmount = fromAmount × rate`，不需要理解 release 與 object 的雜湊鏈。
4. **全面清除 legacy**：repo 內不再出現 `semanticFieldMapping`、`customerBuyForeignRate`、`api-semantics-v2`、`useLegacyCurrencyConverter`、`FX_V3_PUBLIC`、`exportLegacyRates`、`details.{CCY}.cash`（data branch 上凍結的 v2 檔案除外，見 §6）。
5. **MoneyBox 恢復更新**，由新上游供應，`checkStatus=ok`。
6. **SEO 產生器、OpenData、OpenAPI、llms、markdown mirrors、Dataset JSON-LD 全部由 v3 產生**。

## 1. 現況證據（2026-12-07 實測）

| #   | 問題                         | 證據                                                                                                                                                                                          |
| --- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | jsDelivr 對 v3 回 403        | data 分支 2,882 檔、55.15 MiB，超過 jsDelivr 50 MB；403 本身會被快取 `s-maxage=43200`；E2E run 47720973026 的 trace 中唯一一個 403，是 `cdn.jsdelivr.net/.../v3/objects/b9fa8262…`            |
| E2  | jsDelivr 分支快取 12 小時    | `x-jsd-version-type: branch`，`s-maxage=43200`；split-meow 的預設 pointer 讀 jsDelivr，可能落後半天                                                                                           |
| E3  | MoneyBox 停更 11 天          | `moneybox-exchange.com/api/rates` 301 → `global.m-box.com`；manifest `checkStatus=failed`、`lastSuccessfulCheckAt=2026-11-26`                                                                 |
| E4  | v3 生產端寄生於 v2           | `publish-fx-release.mjs:347-352` 讀 v2 latest；`migrate-fx-history.mjs` 每次從 v2 history 重新遷移。✅ #1315 已移除 migrate 與 gate、原生寫入歷史；publisher 仍以 v2 latest 為輸入（Phase F） |
| E5  | App 在 v3 模式仍讀 v2        | `useExchangeRates`、`useMoneyBoxRates*`、`legacyFallbackQuotes`、`getCardEstimate(details)`、`build-time-rates.json`。✅ #1316、#1319 已移除                                                  |
| E6  | S5 從未執行，sunset 從未宣告 | `deprecation.activatedAt` 恆為 null（`publish-fx-release.mjs:265`）；049 承諾 v2 sunset 不早於 2026-12-31                                                                                     |
| E7  | 公開文件仍以 v2 為主         | OpenData、llms、Dataset JSON-LD `distribution` 只列 v2；OpenAPI 宣告的 v2 欄位在台銀檔裡根本不存在                                                                                            |

## 2. 交付架構（修 E1、E2）

### 2.1 Canonical URL 與快取

由現有的 `security-headers` Worker 攔截 `/ratewise/api/v3/{current.json,latest.json,releases/*,objects/*,history/*}`，以 raw.githubusercontent.com 為上游，搭配 edge cache。`contract.schema.json` 維持由 Pages 提供。

| 路徑                                        | Cache-Control                                                                       | ETag            |
| ------------------------------------------- | ----------------------------------------------------------------------------------- | --------------- |
| `current.json`、`latest.json`               | `public, max-age=30, s-maxage=60, stale-while-revalidate=300, stale-if-error=86400` | `"<releaseId>"` |
| `releases/<sha>.json`、`objects/<sha>.json` | `public, max-age=31536000, immutable`（只快取 200；404 用 `max-age=60`）            | `"<sha256>"`    |
| `history/index.json`                        | 同 current                                                                          | `"<releaseId>"` |

- 路徑白名單用嚴格 regex（sha256 64 hex；date `YYYY-MM-DD`），不允許任意代理。
- 統一加 `Content-Type: application/json; charset=utf-8`、`Access-Control-Allow-Origin: *`、`X-Content-Type-Options: nosniff`。
- Client 的 `FX_BASE_URLS` 改為 `[canonical, raw]`；v3 完全移除 jsDelivr。v2 檔案在 sunset 前繼續走 jsDelivr，不在本次改動範圍。
- 第二階段（不在本次範圍）：若 raw 出現速率或可用性問題，上游改用 R2 binding，對外網址不變。

### 2.2 data 分支清理

刪除 data 分支上的雜項（`.playwright-mcp/`、`apps/`、`pnpm-lock.yaml`、`tsbuildinfo` 等約 1.5 MiB），以及只有遷移才需要的 `v3/migration.json`（1.33 MiB）。**不做**物件 GC：內容定址的物件是歷史查詢的基礎（§3.3）。

## 3. 契約 v3.1（只做相容新增；tolerant reader 原則不變）

### 3.1 MoneyBox 新上游對應（修 E3）

上游：`GET https://user-api.m-box.com/api/user/assets/{branchCode}`（官方網站分店頁本身會呼叫的公開端點，不需登入）。回應 `data.{exchangeRates,reservationExchangeRates,onlineExchangeRates}[]`，每列為 `{currencyCode,buyRate,sellRate,excludedFromPurchase,excludedFromSale,sameDayPickupUnavailable}`。

| v3                                       | 來源                                                                                                                    |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `branchId`                               | `myeongdong-main`（新 series）；舊的 `myeongdong` series 停在 2026-11-26，不改寫歷史                                    |
| `channel: branch`                        | `exchangeRates`（臨櫃）                                                                                                 |
| `channel: reservation`（**新增 enum**）  | `reservationExchangeRates`（線上預約、到店取現）                                                                        |
| `channel: online`                        | `onlineExchangeRates`                                                                                                   |
| `deliveryMethod`                         | 三者都是 `cash`                                                                                                         |
| `providerBuyPrice` / `providerSellPrice` | `buyRate` / `sellRate`（業者買入／賣出 `subjectCurrency`；方向與現行 `moneybox-2` 相同）                                |
| 單側停供                                 | `excludedFromPurchase=true` → 業者不收該外幣 → `providerBuyUnavailableReason=suppressed`；`excludedFromSale` 對應賣出側 |
| `unitAmount`                             | 依幣別定義（JPY／VND／IDR 為 100）；`originalUnitAmount` 保留                                                           |
| `sourcePublishedAt`                      | **不輸出**（上游沒有；依「缺的就是缺的」原則，不用 `fetchedAt` 回填）；`quoteId` 改以 `fetchedAt` 為時間鍵              |
| `mappingVersion`                         | `moneybox-3`                                                                                                            |
| `amountRange`                            | 本次不輸出（上游 `customerSellDailyLimitUsd` 是銷售上限，語意待確認）                                                   |

Schema 變更：`channel` enum 加入 `reservation`；`quoteSeriesId` regex 同步。
UI 預設維持 `branch`（臨櫃），與現有產品敘事「到店換錢」一致。

上游風險：這是沒有文件的內部 API。對策：

1. 嚴格驗證 schema。
2. 數值熔斷沿用（TWD 30–70）。
3. 以 `/zh-hant/rates` 頁面的 SSR `asOf` 與同一分店數值交叉比對，不一致就拒寫。
4. `redistributionStatus` 維持 `unknown`。

### 3.2 攤平的 `latest.json`（agent 與 SEO 的單請求入口）

每次 release 同時發佈 `latest.json`：

```jsonc
{
  "$schema": ".../contract.schema.json#/$defs/LatestView",
  "schemaVersion": "3.1",
  "releaseId": "<sha256>", // 想驗證時：current.json → releases/<releaseId>.json
  "generatedAt": "...",
  "calculationRule": "toAmount = fromAmount × rate",
  "quoteAvailability": "indicative_not_transaction_guarantee",
  "providers": [
    /* 與 manifest 相同的 Provider + checkStatus + lastSuccessfulCheckAt */
  ],
  "quotes": [
    /* 全部 provider 的 QuoteSnapshot，逐字複製 */
  ],
}
```

- `quotes` 與 release 內的物件**逐字相同**（以測試鎖住），不另外定義語意。
- 消費者如需完整性驗證，就走 `current.json` 的雜湊鏈；不需要驗證的，一個請求就夠。
- 查找規則公開為 `quoteSeriesId` 樣板，例如台灣旅客在臺銀用台幣買美元現鈔：`fx3:bot:cash:branch:TW:-:TWD-USD`。

### 3.3 長期歷史（補 v2 的承諾）

- 發佈器每天以台北／首爾日期，原生寫入 `history/index.json`：`{date → {providerId → ObjectReference}}`，只增不刪。
- 另發佈 `history/30d.json`（攤平近 30 日的收盤 quotes），讓趨勢圖一次請求就能畫，取代 v2 的 `history-30d.json`。
- `HISTORY_WINDOW_DAYS` 只限制 30d 視圖，不限制 index。

### 3.4 Manifest

- `deprecation.activatedAt = 2026-09-29T…+08:00`；`sunsetAt = 2026-12-31T23:59:59+08:00`；`replacement = canonical base`。
- schema `$id` 與 `schemaVersion` 升為 `3.1`。

### 3.5 信用卡匯率（只做設計，暫不實作 schema）

調研結論：

- Visa 公開計算器 API 技術上可取得，但條款限個人非商業使用。
- Mastercard 的公開端點被 Akamai 擋下，官方 API 只開放給發卡會員。
- 開源 repo 都靠繞過防護取得，不採用。
- 目前沒有合規的免費管道。

等拿到 Visa 書面授權後，以相容新增的方式加入：

| 欄位                     | 值                                                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `Provider.kind`          | `card_network`                                                                                                                      |
| `redistributionStatus`   | `verified`（取得授權後）                                                                                                            |
| `deliveryMethod`         | `card`（新增）                                                                                                                      |
| `channel`                | `unknown`                                                                                                                           |
| quote 方向               | `fromCurrency` = 消費幣別、`toCurrency` = 帳單幣別（TWD）；兩個方向**各自抓取**（實測兩邊不互為倒數，差 0.09%）                     |
| `SourceQuote`            | `providerSellPrice` = 網路匯率（`fxRateVisa` 原字串）；`providerBuyPrice` = null；`dataKind` = `reference`；`feeStatus` = `unknown` |
| 新增選填區塊 `cardTerms` | `{ network, rateDate, rateDateBasis: "authorization_date", issuerFeeIncluded: false }`                                              |

`rateDate` 是匯率生效的交易日，和 `sourcePublishedAt`（例如 Visa 約 23:50 UTC 發布）分開記錄。

**現在就做的部分**：刷卡估算繼續在 client 端以臺銀即期賣出 ×（1 + 發卡行費率）計算，但改吃 v3 bot `account` quote，不再讀 v2 `details`。公開 API 不發佈估算值，因為它不是來源報價，而是公式；公式寫在 OpenData 與 llms，並連結到 Visa 官方計算器。

## 4. 生產端獨立（修 E4）

```
fetch-taiwan-bank-rates ─┐                      ┌→ releases/<sha>.json、objects/<sha>.json
                         ├→ .fx-staging/*.json ─→ publish-fx-release ─┼→ current.json、latest.json
fetch-moneybox-rates ────┘   (SourceQuote，非公開)│                      └→ history/index.json、history/30d.json
                                                  └→ 舊 v2 檔：sunset 前由同一發佈器投影（唯讀凍結格式）
```

- fetch 腳本只輸出 staging 檔，不再寫公開路徑；`api-semantics-v2` 依賴移除。
- v2 檔案在 sunset 前由 `publish-fx-release` 從 v3 投影產生（單向），之後停寫並保留凍結檔。
- 移除 `migrate-fx-history.mjs`（只保留一次性遷移的結果）、`RATEWISE_FX_V3_ENABLED` gate（✅ #1315：publisher 原生寫入歷史、v3 常駐發布）、`update-historical-rates.yml`（待 v2 停更後，Phase F）。
- 新鮮度守門統一看 manifest 的 `lastSuccessfulCheckAt`（台銀 36h、MoneyBox 24h）。

## 5. App 只讀 v3（修 E5）

> ✅ 已完成：D1 #1316（建置快照、金額頁 v3 語意、MoneyBox 無固定 fallback）、D2 #1319（刪除 flag、vite plugin 與 v2 App 模組，SW activate 清除舊 v2 快取）。

- **建置快照**：`prebuild` 從 v3 `latest.json` 產生 `src/config/generated/fx-build-snapshot.json`，取代 `build-time-rates.json`，供 SSG 金額頁、首屏與離線冷啟動使用。
- **代表匯率規則**：在 `apps/shared/fx` 新增 `selectDisplayQuote(quotes, currency, context)`，給 `CurrencyList` 與 `FavoritesList` 使用。規則是：依目前情境（provider / deliveryMethod / channel）挑 `TWD→X` 的 quote；沒有就回 null，顯示「無報價」。
- **刪除**：`useExchangeRates`、`exchangeRateService`、`exchangeRateHistoryService`、`useMoneyBoxRates*`、`moneyboxRateService`、`useLegacyCurrencyConverter`、`rateProviderQuoteAdapters`、`exchangeRateCalculation`、`roundTripCost`、`exchangeShopProviders` 的 getter 與固定 fallback（46.0／46.7）、flag 與 vite plugin、rollback 測試。
- **換錢所顯示名稱**：搬到 `apps/shared/fx/provider-metadata.mjs`。
- **MoneyBox 不可用時**：顯示「暫無報價」與最後成功時間。**不使用**固定 fallback，理由是 v3 政策禁止 fixed fallback 進入推薦，而 46.0 已偏離現價 15%。
- **split-meow**：`unpublished` 時直接報錯，不再退回 legacy。
- **SW**：只保留 `/ratewise/api/v3/` 的 NetworkOnly（pointer）與 CacheFirst（immutable 物件）；舊 cache 名稱列入清除清單。

## 6. Legacy 清除與 sunset（修 E6）

| 階段 | 內容                                                                                             | 時間            |
| ---- | ------------------------------------------------------------------------------------------------ | --------------- |
| L1   | App、SEO、文件只讀 v3；repo 內刪除所有 v2 程式碼與文件段落；v2 公開檔改由 v3 投影產生            | 本次            |
| L2   | 停止投影 v2 檔：data branch 的 v2 檔加 `deprecated:true` 與 `replacement` 後凍結；移除投影程式碼 | 2026-12-31 之後 |

## 7. SEO 與文件（修 E7）

- **`update-seo-rate-examples.mjs`**：改在 Node 端讀 v3 `latest.json`。`AlternativeProvider.rate/rateBuy` 改名為方向化的 `twdToKrwRate` / `krwToTwdRate`，`rateInverse` 刪除。
- **Dataset JSON-LD `distribution`**：改列 `latest.json`（主要）、`current.json`（可驗證），以及 `contract.schema.json`。
- **OpenAPI**：移除 v2 schemas 與 paths，只留 v3 與新增的 `LatestView`、`HistoryIndex`；每個欄位附 example。
- **llms.txt / llms-full.txt**：改寫成以 v3 為主的「三步驟接入」：
  1. 取得 `latest.json`。
  2. 依樣板組出 `quoteSeriesId`。
  3. 套用 `toAmount = fromAmount × rate`。
     並附可直接執行的 curl + jq 範例，以及常見誤用清單（不要自己取倒數、不要把 `unitAmount` 當成匯率）。
- **OpenData 欄位表**：從 `schema.json` 的 `description` 自動產生，消除第二份事實來源。
- **pair JSON**：`rateFieldPath` 改為 `quoteSeriesId`（雙向各一）。

## 8. PR 切分

| PR  | 範圍                                                                                                   | 依賴 |
| --- | ------------------------------------------------------------------------------------------------------ | ---- |
| A   | 交付：Worker v3 路由與快取、`FX_BASE_URLS`、對外 URL、E2E mock、data branch 雜項清理                   | —    |
| B   | MoneyBox 新上游 ingest（併入 `codex/moneybox-upstream` 的 hardening）、schema 3.1 `reservation`        | —    |
| C   | 生產端獨立：staging、原生 history、`latest.json`、30d、deprecation 欄位、v2 投影、刪除 migrate 與 gate | B    |
| D   | App 只讀 v3：建置快照、`selectDisplayQuote`、刪除 v2 hooks/services/flag                               | A、C |
| E   | SEO 與文件 v3 化：產生器、JSON-LD、OpenAPI、llms、OpenData、mirrors；刪除 `api-semantics-v2.ts`        | C、D |
| F   | 2026-12-31 後：停止 v2 投影並凍結                                                                      | E    |

## 9. 待審查的開放問題

1. `latest.json` 會不會和 `current.json` 形成第二份事實來源？目前的緩解是逐字複製並以測試鎖住。
2. `reservation` 是否應該用 `channel`，還是 `qualifications`（例如 `advance_booking`）來表達？
3. MoneyBox 新 series 的歷史斷點：趨勢圖要不要把 `myeongdong` 和 `myeongdong-main` 接起來顯示？若要，必須在 UI 標示來源切換。
4. Worker 代理 raw 時，GitHub raw 的 `text/plain` 與速率限制，是否需要第一天就上 R2？
5. 信用卡 schema 要不要現在先加 enum？目前傾向不加（YAGNI，相容新增零成本）。

## 10. 對抗式審查裁決（2026-12-08，優先於 §2–§8）

Codex（gpt-6.2-sol，reasoning high）審查本草案與 PR A 實作，主要結論：**3.0 契約凍結**，PR A 先拆出 Worker 單獨上線。下表列出已採納的修訂；§2–§8 原文若與此表衝突，以此表為準。

| #   | 原草案                                                                                    | 裁決                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 狀態          |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| R1  | 在既有 payload 改 `schemaVersion: "3.1"`、加 `reservation` enum、省略 `sourcePublishedAt` | **否決**。現行 validator 會拒絕這三項，屬破壞性變更。既有 URL 一律維持 3.0。新增欄位只能走新資源或 opt-in 的新 schema `$id`                                                                                                                                                                                                                                                                                                                                                                                                                | 採納          |
| R2  | MoneyBox `sourcePublishedAt` 省略、改以 `fetchedAt` 判斷新鮮度                            | 輸出 `sourcePublishedAt: null`，新鮮度標 `unknown`；擷取健康由 `checkStatus` 表達。ID 規則維持 B3 的 `sourcePublishedAt ?? fetchedAt`                                                                                                                                                                                                                                                                                                                                                                                                      | 採納          |
| R3  | 三組報價都發布                                                                            | **已取證（2026-12-08）**：官網今日匯率頁（附 `asOf`）的 JPY 100 = ₩816.12，對應 API 的 `exchangeRates.buyRate` 8.1593，證實 API 為 per-1、`buyRate` 為業者買入外幣，且這組就是公開牌價；`reservationExchangeRates` 與它逐值相同；`onlineExchangeRates` 依分店頁註明是線上申請價、可能與現場不同。**B1 只發布 `exchangeRates`**，對應 `branch`／`cash`。`excludedFrom*` 視角未驗證，任一為 true 時兩側都清為 null；`sameDayPickupUnavailable` 不影響價格。Golden fixture：`scripts/__tests__/fixtures/moneybox-assets-myeongdong-main.json` | 已實作        |
| R4  | `branchId` 改成 `myeongdong-main`                                                         | **已裁決（2026-12-08，使用者）**：後端採用官方 slug `myeongdong-main`（`MONEYBOX_DEFAULT_BRANCH_ID`），前端標籤一律顯示「明洞」。舊 ID 經 `canonicalBranchId()` 對照：已存偏好在 hydrate 時遷移，split-meow 新舊 ID 都接受，`branchLabels` 保留舊 ID 供已發布的歷史資料顯示。新舊 series 各自獨立，趨勢圖在切換點分段                                                                                                                                                                                                                      | 已實作        |
| R5  | S4 裁決涵蓋新上游                                                                         | 新增的報價類別、分店與歷史留存，須另行確認再散布範圍                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 待確認        |
| R6  | `latest.json` 攤平投影                                                                    | 保留，但須能定位自己的 release（附 immutable manifest 連結）；驗證以重建後語意等值為準，不要求位元組相同                                                                                                                                                                                                                                                                                                                                                                                                                                   | 採納（PR C2） |
| R7  | agent 自組 `quoteSeriesId`                                                                | 範例改為以欄位篩選 provider／delivery／channel／country／branch。須涵蓋零筆、多筆、單側 null、時間未知、過期等情況，並附 EXACT_OUT 依原始買賣側計算、以 ISO 4217 minor unit 向上取整的範例                                                                                                                                                                                                                                                                                                                                                 | 採納（PR E）  |
| R8  | Worker 以 `cf.cacheTtlByStatus` 快取上游                                                  | **已修（Worker v7.0）**：上游子請求 `cacheTtl: -1` 不快取。先驗證 pointer 結構（releaseId 與 manifest.path、sha256 一致）與物件 sha256，通過後才寫入 `caches.default`。另加上 `redirect: manual`、8 秒逾時、4 MiB 上限；404／429／5xx 分別回 404／503（附 `Retry-After`）／502，皆為 no-store                                                                                                                                                                                                                                              | 已實作        |
| R9  | 304 只比對單一強 ETag                                                                     | **已修**：`If-None-Match` 依 RFC 9110 做弱比較，並支援清單與 `*`                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 已實作        |
| R10 | 路由只看 pathname                                                                         | **已修**：只在 `app.haotool.org` 生效；前綴內未列名路徑回 404，只有 `contract.schema.json` 交給 Pages                                                                                                                                                                                                                                                                                                                                                                                                                                      | 已實作        |
| R11 | canonical 指標可作權威回滾                                                                | **已修**：所有來源一律套用單調規則，已驗證的較新發布不會被取代。正式回滾須以新的 `generatedAt` 重新發布舊物件                                                                                                                                                                                                                                                                                                                                                                                                                              | 已實作        |
| R12 | split-meow CSP 未允許 Raw                                                                 | **已修**：`connect-src` 加入 `raw.githubusercontent.com`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 已實作        |
| R13 | 部署順序                                                                                  | PR A 拆成 A1（Worker）與 A2（client、SW、文件）。A1 上線後，以無 mock 的 smoke 走完 canonical 的 `current → manifest → object`，確認 CORS 與雜湊都正確，A2 才合併。長期 origin 改用 R2 binding                                                                                                                                                                                                                                                                                                                                             | 採納          |
| R14 | §6 回填 2026-09-29 為棄用日、12-31 停更                                                   | 以實際公告日起算至少 30 天，沿用 publisher 現行規則。若今天（2026-12-08）公告，最早可停更日為 2027-01-07，12-31 無法達成                                                                                                                                                                                                                                                                                                                                                                                                                   | 採納（PR E）  |
| R15 | §5 刪除清單                                                                               | 補上漏列的入口：SSG 金額頁讀 `build-time-rates.json`，且兩個方向都用 `cashSell`；首頁、Footer、Favorites、多幣、刷卡估算仍有 legacy 讀取。D1 先遷移，D2 在正式環境與回滾驗收後才刪除                                                                                                                                                                                                                                                                                                                                                       | 採納          |
| R16 | §3.5 卡片匯率塞進 `providerSellPrice`                                                     | 改用方向化的 card reference 型別，並保留網路、交易類別與費用組成；授權確認前不定版                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 採納（另案）  |
| R17 | 全量 `history/index.json`、公開 `30d.json`                                                | 延後，等有明確客戶端需求再做；先確保有界趨勢可用                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 採納          |

修訂後 PR 順序：**A1 → A2**；**B0 → B1**（B0 可和 A1 並行）；**C1 → C2**；**D1 → D2**；**E → F**；信用卡另案。

## 11. 進度（2026-12-08）

| 階段 | 狀態                                                                                                                                                                                                                                                                                                                                               |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1   | ✅ #1300 Worker 交付 v3 canonical 網址                                                                                                                                                                                                                                                                                                             |
| A2   | ✅ #1305 client 以 canonical 為主、Raw 備援                                                                                                                                                                                                                                                                                                        |
| B    | ✅ #1303 MoneyBox 改接 m-box.com 新上游、官方 slug 分店                                                                                                                                                                                                                                                                                            |
| E4   | ✅ #1315（Phase C）publisher 原生 upsert `v3/history-index.json`（台銀＝台北發布日、MoneyBox＝首爾掛牌日；僅最新日期可取代；台銀視窗為空時以當日 bootstrap），建立 30 日 `manifest.history`；刪除 migrate 與 gate                                                                                                                                  |
| D1   | ✅ #1316 App 讀 v3 建置快照 `fx-build-snapshot.json`；KRW MoneyBox SEO 比較於上游缺發布時間期間省略                                                                                                                                                                                                                                                |
| D2   | ✅ #1319 刪除 `FX_V3_PUBLIC`、vite plugin 與 v2 App 模組；回滾改 git revert                                                                                                                                                                                                                                                                        |
| R14  | ✅ #1308 公告 v2 棄用，停更日 2027-01-07（Asia/Taipei，`FX_V2_SUNSET_AT`）                                                                                                                                                                                                                                                                         |
| C2   | ✅ Worker v7.1 查詢層：`latest.json`、`rates`、`convert` 皆由同一個已驗證 release 即時投影（不另存資料），選價與試算呼叫 FX Core；多筆符合回 422 `ambiguous-quote` 不代為挑價；錯誤一律 RFC 9457 `application/problem+json`，錯誤碼 SSOT 為 `apps/shared/fx/api-problems.mjs`                                                                      |
| C3   | ✅ 資料來源健康度：每次排程檢查（release 未變亦然）寫入孤兒分支 `fx-status` 的心跳（單一 commit、force push，不累積歷史）；Worker `status.json` 合併心跳與 manifest 判定 healthy／delayed／degraded／unavailable／unknown（門檻 SSOT `apps/shared/fx/health.mjs`），與報價 freshness 分離；`fx-api-monitor.yml` 每 30 分鐘端到端驗證並要求 healthy |

**剩餘 Phase F（2027-01-07 之後）**：

1. 凍結 data branch v2 檔案，加註 `deprecated`／`replacement`（§6 L2；#1315 已延後至此）。
2. 移除 v2 writers（`update-historical-rates.yml` 等）與 publisher 的 v2 latest 輸入依賴。
3. 刪除 `apps/ratewise/src/config/api-semantics-v2.ts`（現仍供 `fetch-moneybox-rates.js` 與生成器使用）、`exportLegacyRates`／`legacyPayload`。
4. 移除生成器中的 v2 投影與 deprecated v2 端點文件。

## 附錄 A：Visa 匯率公開散布調研（2026-12-07）

- **條款**：美國站 visa.com/en-us/legal 與台灣站 visa.com.tw/legal.html 都規定：任何公開或商業目的的散布、發佈、傳輸、顯示，都要 Visa 書面同意。免費服務不算例外。
- **技術**：
  - `www.visa.com/en-us/api/currency-exchange` 不需註冊，回 200，可查 1 年內資料。
  - 沒有 CORS；計算器頁面有 `X-Frame-Options: SAMEORIGIN`；頁面不讀 URL 參數預填幣別與金額。
  - 結論：瀏覽器端直連、嵌入計算器、帶參數的 deep link 都不可行。
- **Visa Developer FX API**：上線前要經過 Solution Approval（Developer Terms §5.1.3）；個人申請需另簽書面文件（§5.4.1 iii）；費用以書面個別通知；§6.5.2 禁止再散布。必填欄位含收單 BIN。
- **法律（非法律意見）**：
  - 著作權：匯率數字屬事實（Feist 案；台灣著作權法第 9、10-1 條），著作權風險低。
  - 主要風險是違反網站條款。hiQ 案最後以違約和解收場；Meta v. Bright Data 認定條款只約束登入使用者；Visa 條款屬 browsewrap，但我方已明知條款內容。
  - 台灣：最高法院 112 台上 585（Ubee 案）發回重審，公平法第 25 條的適用以競爭關係為核心。
- **申請管道**：
  - `developer@visa.com`（Developer Terms §5.1.1）
  - 聯絡表單 `usa.visa.com/Forms/contact-us-form.html`
  - 法律通知：Visa Worldwide Pte. Ltd. Legal Department，副本寄 `LegalNotice@visa.com`
- **決策**：取得書面核准前，不輸出 Visa 數值（provider 若建立，`redistributionStatus=restricted`）；不使用 Visa logo。UI 只提供臺銀代理估算，加上 Visa 官方計算器連結。
