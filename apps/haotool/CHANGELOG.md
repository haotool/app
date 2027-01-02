# @app/haotool

## 1.5.0

### Minor Changes

- a12c450: Revuelto Drive 新增可預覽的賽道選單、分類賽事與台 21 線海拔圖，改善觸控介面，依公開里程資料更新天冷至長流的橋梁、聚落與路側設備。

## 1.4.0

### Minor Changes

- ba95c2e: 將台 21 線天冷至長流整合至 Revuelto Drive 主引擎。11 款車共用 21 公里全程與三段山道計時，支援挑戰門、影車、重播與離線遊玩。

## 1.3.0

### Minor Changes

- 1983f7a: 新增 Revuelto Drive 台灣公路賽車，提供 11 款車、9 條路線、10 種模式、重播與離線遊玩，另保留台 21 線計時挑戰。

## 1.2.3

### Patch Changes

- a5dfb9c: 修正首次連線載入後，離線重開 HaoTool 首頁可能顯示網路錯誤的問題。
- 1d99112: 更新各應用的測試與覆蓋率工具，確保首次載入及重複執行測試時的驗證結果一致。

## 1.2.2

### Patch Changes

- 9fa5c2a: 更新離線快取與安裝支援，並修正部分預渲染頁面重新載入時的顯示錯誤。

## 1.2.1

### Patch Changes

- 0accf56: 修正相依套件更新後無法安裝測試環境的問題，恢復各應用程式的自動測試與覆蓋率檢查。

## 1.2.0

### Minor Changes

- 49e7def: 新增《雲海守衛》3D 塔防，支援手機橫式操作、離線續戰、三大空域戰役與無盡防守。

## 1.1.10

### Patch Changes

- 54aa714: 頁面「最後更新」日期與搜尋引擎看到的內容更新時間（含幣別與金額頁）改為一致，不再隨重新部署變動；更新 App 安裝與分享用的產品截圖；桌面側欄副標改為「匯率好工具」；好工具首頁的無 JavaScript 版本列出全部上線工具，Markdown 文字版與 AI 文件同步更新。

## 1.1.9

### Patch Changes

- 0c40cf4: 幣別頁匯率日期改為台銀牌告日期，避免週末把舊牌告標示為當日更新。

  重新整理與啟動失敗時的清除按鈕只清除匯率工具自己的快取，保留同站其他工具的離線資料；首次開啟時正確遷移並修復儲存的換算偏好。

  根站更新離線資源時保留各子工具的快取，避免其他工具的離線啟動失效。

  刷新會同步更新啟動用的離線頁，避免沿用舊版畫面。

  儲存空間不足時也會清理舊版匯率工具快取，保留其他工具的離線資料。

## 1.1.8

### Patch Changes

- Updated dependencies [1bf12e8]
- Updated dependencies [1bf12e8]
  - @app/shared@0.1.0

## 1.1.7

### Patch Changes

- Updated dependencies [422cf27]
  - @app/shared@0.0.4

## 1.1.6

### Patch Changes

- Updated dependencies [2447ee9]
  - @app/shared@0.0.3

## 1.1.5

### Patch Changes

- Updated dependencies [4936883]
  - @app/shared@0.0.2

## 1.1.4

### Patch Changes

- 45bb706: 隱私說明移除已停用的 Vercel Web Analytics 描述，與目前僅以 Cloudflare 部署的實際服務一致。

## 1.1.3

### Patch Changes

- 605d024: 首頁與工具總覽上架《A320neo 沉浸式駕駛艙》工具卡（含截圖素材），並將 `/a320-flight-deck/` 加入根站 Service Worker denylist 防止子路徑劫持。

## 1.1.2

### Patch Changes

- aba2ed1: 將多 app 靜態部署與 Cloudflare 邊界設定收斂至可審查的 Pages 流程，並移除對 Vercel Analytics runtime 的依賴。
- Updated dependencies [aba2ed1]
  - @app/shared@0.0.1

## 1.1.1

### Patch Changes

- 921746c: 全 monorepo 接入 Vercel Web Analytics，Vercel 部署後可在 Dashboard 查看各 app 訪客與 page view。

## 1.1.0

### Minor Changes

- 0046c3c: 首頁上架《星噗噗 StarPuff》遊戲卡片（bento 前五曝光、含截圖素材），並將 `/starpuff/` 加入根站 Service Worker denylist 防止子路徑劫持。

### Patch Changes

- 6031296: 首頁星噗噗卡片縮圖更新為 v3 橫式版實戰畫面。
- 72cea62: 新增《紙上交易所 PaperTrade》：串接 Bybit 真實即時行情，以模擬資金零風險練習永續合約交易——行情清單、K 線圖表、市／限價下單、TP/SL/追蹤止損、強平與資產損益全流程，支援安裝為 PWA 離線開啟。haotool 首頁作品集同步上架 PaperTrade 工具卡。
