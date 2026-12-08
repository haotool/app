# @app/shared

## 0.1.5

### Patch Changes

- 24251b1: 公告匯率 API v2（legacy latest/history JSON）已棄用，將於 2027-01-07（臺北時間）停止更新、檔案凍結保留；開放資料頁、OpenAPI、llms 與 v3 發版清單同步標示停更日，新整合請改用 v3。

## 0.1.4

### Patch Changes

- 1dd2781: 匯率 API v3 改以 `app.haotool.org/ratewise/api/v3/` 為正式網址，App、開放資料頁、OpenAPI 與 llms.txt 同步更新，GitHub Raw 保留為備援；App 不再因邊緣快取落後而退回較舊的匯率；開放資料 Dataset 一併宣告 v3 發版指標。

## 0.1.3

### Patch Changes

- df84f3a: 恢復明洞換匯所（MoneyBox）匯率更新：改接官方新網站的臨櫃牌價並更新來源連結；分店改用官方代碼，已儲存的「明洞」選擇會自動沿用。

## 0.1.2

### Patch Changes

- 05c2a1d: 減少 RateWise 顯示舊匯率的時間，優先從快取時間較短的來源檢查最新匯率發布版本。

## 0.1.1

### Patch Changes

- 2c3186f: 讓臺灣銀行牌告的來源網址在匯率版本資訊、開放資料與文件中維持一致。

## 0.1.0

### Minor Changes

- 1bf12e8: 匯率 v3 報價正式對外啟用；補齊 AED、RUB 小數位數，換錢所全部報價不可用時視為無效快照。分帳喵紀錄只在實際顯示換算金額時標示備援匯率。

### Patch Changes

- 1bf12e8: 跨幣別（經台幣兩段換算）的試算改為逐段計算：指定收到金額時保證付款足額不短少，指定付款金額時與實際分兩段兌換的結果一致；即期報價不足時整條路線一併改用現鈔並提示。

## 0.0.4

### Patch Changes

- 422cf27: 匯率 v3 歷史資料遷移補強首爾日期對帳，為正式啟用前的資料管線準備；各 App 行為不變。

## 0.0.3

### Patch Changes

- 2447ee9: 為匯率 v3 正式啟用預作準備（效能、快取保留、報價新鮮度、離線快照保留、報價先驗證後讀取與回滾清理）；啟用前使用者可見行為不變。

## 0.0.2

### Patch Changes

- 4936883: 新增尚未公開的匯率 v3 核心與建置期公開閘門；在正式公開前各 App 的換算、資料來源與頁面內容不變。

## 0.0.1

### Patch Changes

- aba2ed1: 將多 app 靜態部署與 Cloudflare 邊界設定收斂至可審查的 Pages 流程，並移除對 Vercel Analytics runtime 的依賴。
