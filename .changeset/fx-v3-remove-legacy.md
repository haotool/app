---
'@app/ratewise': patch
'@app/split-meow': patch
---

移除舊版匯率資料路徑，換算、趨勢與換錢所資訊一律使用已驗證的 v3 匯率資料；回訪用戶的舊版匯率離線快取會在更新後自動清除。
