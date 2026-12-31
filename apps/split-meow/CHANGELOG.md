# @app/split-meow

## 0.3.11

### Patch Changes

- 1d99112: 更新各應用的測試與覆蓋率工具，確保首次載入及重複執行測試時的驗證結果一致。

## 0.3.10

### Patch Changes

- 9fa5c2a: 更新離線快取與安裝支援，並修正部分預渲染頁面重新載入時的顯示錯誤。

## 0.3.9

### Patch Changes

- 0accf56: 修正相依套件更新後無法安裝測試環境的問題，恢復各應用程式的自動測試與覆蓋率檢查。

## 0.3.8

### Patch Changes

- 4519243: 移除舊版匯率資料路徑，換算、趨勢與換錢所資訊一律使用已驗證的 v3 匯率資料；回訪用戶的舊版匯率離線快取會在更新後自動清除。

## 0.3.7

### Patch Changes

- df84f3a: 恢復明洞換匯所（MoneyBox）匯率更新：改接官方新網站的臨櫃牌價並更新來源連結；分店改用官方代碼，已儲存的「明洞」選擇會自動沿用。
- Updated dependencies [df84f3a]
  - @app/shared@0.1.3

## 0.3.6

### Patch Changes

- 1bf12e8: 匯率 v3 報價正式對外啟用；補齊 AED、RUB 小數位數，換錢所全部報價不可用時視為無效快照。分帳喵紀錄只在實際顯示換算金額時標示備援匯率。
- Updated dependencies [1bf12e8]
- Updated dependencies [1bf12e8]
  - @app/shared@0.1.0

## 0.3.5

### Patch Changes

- Updated dependencies [422cf27]
  - @app/shared@0.0.4

## 0.3.4

### Patch Changes

- 2447ee9: 為匯率 v3 正式啟用預作準備（效能、快取保留、費用匯率快照一致（僅啟用後）與回滾清理）；啟用前使用者可見行為不變。
- Updated dependencies [2447ee9]
  - @app/shared@0.0.3

## 0.3.3

### Patch Changes

- 4936883: 為匯率 v3 切換預作準備；正式公開前分帳喵的匯率來源、換算與過期提示均與現行版本相同。
- Updated dependencies [4936883]
  - @app/shared@0.0.2

## 0.3.2

### Patch Changes

- aba2ed1: 將多 app 靜態部署與 Cloudflare 邊界設定收斂至可審查的 Pages 流程，並移除對 Vercel Analytics runtime 的依賴。
- Updated dependencies [aba2ed1]
  - @app/shared@0.0.1

## 0.3.1

### Patch Changes

- 921746c: 全 monorepo 接入 Vercel Web Analytics，Vercel 部署後可在 Dashboard 查看各 app 訪客與 page view。

## 0.3.0

### Minor Changes

- 621dcc4: 行動優先 UX 極致化：貨幣切換後金額按匯率正確顯示與換算，並防止無匯率時誤算；修復小螢幕與橫向裝置的內容遮蔽，觸控目標全面達 44px；刪除等破壞性操作改用品牌化確認對話框；離線與更新橫幅不再遮擋底部操作列；已安裝的 PWA 回到前景即檢查更新並可一鍵套用新版；鍵盤操作與讀屏可達性全面補齊。

## 0.2.2

### Patch Changes

- 5ca5122: 修正 KRW 上線前、localStorage 舊支出缺 currency 欄位時，切換全域幣別後歷史金額仍誤顯示為韓元；舊帳目改固定以台幣解析。

## 0.2.1

### Patch Changes

- 109ac4b: 每筆支出記錄記帳當下的幣別與匯率，切換顯示幣別後歷史金額不再被錯誤換算；以韓元（₩）記帳的支出會同時顯示對應的台幣參考金額。
- e655ff3: 修正混幣行程的結算金額：當同一行程混用多種幣別時，總額、各人餘額與結算不再把不同幣別的數字直接相加，改為僅顯示混幣警告並隱藏「各人結算」區塊，避免誤導金額。編輯既有費用時改用該筆記帳當下的幣別符號。
- 9de159a: 修正混幣行程（同一行程記到多種幣別）會把不同幣別金額直接相加、顯示錯誤總額與結算的問題；偵測到多幣別時改顯示警告並隱藏無效的總額與結算（含分享文字），引導使用者改用單一幣別記帳。
- 513a9c1: 切換幣別或記帳若會使同一行程混用多種幣別，改在當下以確認對話框提示；編輯舊費用時改以行程主導幣別解析符號，避免顯示錯誤幣別。時區自動偵測幣別若會造成混幣則靜默跳過，不再覆寫使用者幣別。

## 0.2.0

### Minor Changes

- 3ce2ccf: 新增 KRW 幣別支援與換錢所匯率整合（timezone 自動偵測、手動切換、換算提示），並以固定底部面板取代 BottomSheet 解決 iOS 鍵盤遮擋計算機問題

## 0.1.4

### Patch Changes

- e11be87: 修正 Release workflow 的 tag 推送方式，避免 CI tag push 重複觸發 pre-push hook。

## 0.1.3

### Patch Changes

- 83769aa: 修正 Release workflow 的 tag 建立與快取設定，避免發版卡在 tag 推送並移除 Node 20 action warning。

## 0.1.2

### Patch Changes

- 62bbcf9: 修正 release PR 自動建立流程，刷新 README / root hygiene，並對齊 Vite 8 React plugin 與版本基線，避免 changeset 已累積但版本與 CHANGELOG 未更新。

## 0.0.2

### Patch Changes

- 修復 Service Worker 三個 PWA 離線 bug：setCatchHandler 導覽回退改用 matchPrecache 解決 revision-keyed 快取鍵查詢失敗、補上 JS/CSS chunk 三層快取回退避免離線黑屏、新增 clientsClaim 確保首次安裝後立即控制已開啟頁面。
