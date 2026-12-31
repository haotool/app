# @app/quake-school

## 1.0.13

### Patch Changes

- 1a2d29b: 修正地震知識小學堂的分頁與主畫面圖示，避免開啟測驗時題目突然切換。

## 1.0.12

### Patch Changes

- 1d99112: 更新頁面樣式並保留既有品牌色、主題切換及小螢幕版面，依畫面高度收合換算器的快捷操作。
- 1d99112: 更新各應用的測試與覆蓋率工具，確保首次載入及重複執行測試時的驗證結果一致。

## 1.0.11

### Patch Changes

- 9fa5c2a: 更新離線快取與安裝支援，並修正部分預渲染頁面重新載入時的顯示錯誤。

## 1.0.10

### Patch Changes

- 0accf56: 修正相依套件更新後無法安裝測試環境的問題，恢復各應用程式的自動測試與覆蓋率檢查。

## 1.0.9

### Patch Changes

- Updated dependencies [1bf12e8]
- Updated dependencies [1bf12e8]
  - @app/shared@0.1.0

## 1.0.8

### Patch Changes

- Updated dependencies [422cf27]
  - @app/shared@0.0.4

## 1.0.7

### Patch Changes

- Updated dependencies [2447ee9]
  - @app/shared@0.0.3

## 1.0.6

### Patch Changes

- Updated dependencies [4936883]
  - @app/shared@0.0.2

## 1.0.5

### Patch Changes

- aba2ed1: 將多 app 靜態部署與 Cloudflare 邊界設定收斂至可審查的 Pages 流程，並移除對 Vercel Analytics runtime 的依賴。
- Updated dependencies [aba2ed1]
  - @app/shared@0.0.1

## 1.0.4

### Patch Changes

- 921746c: 全 monorepo 接入 Vercel Web Analytics，Vercel 部署後可在 Dashboard 查看各 app 訪客與 page view。

## 1.0.3

### Patch Changes

- e11be87: 修正 Release workflow 的 tag 推送方式，避免 CI tag push 重複觸發 pre-push hook。

## 1.0.2

### Patch Changes

- 83769aa: 修正 Release workflow 的 tag 建立與快取設定，避免發版卡在 tag 推送並移除 Node 20 action warning。

## 1.0.1

### Patch Changes

- 62bbcf9: 修正 release PR 自動建立流程，刷新 README / root hygiene，並對齊 Vite 8 React plugin 與版本基線，避免 changeset 已累積但版本與 CHANGELOG 未更新。
