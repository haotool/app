---
'@app/ratewise': minor
---

開放資料 API 新增 `status.json` 資料來源健康度：即使匯率沒有變動，也能看出系統是否仍在正常檢查上游（healthy／delayed／degraded／unavailable／unknown），與報價本身的新鮮度分開判斷；開放資料的結構化資料改以 v3 端點為主要下載入口；上游暫時中斷時改回最後一次驗證通過的資料並明確標示。
