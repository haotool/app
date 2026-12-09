---
'@app/ratewise': minor
---

開放資料 API 新增一次請求即可使用的端點：`convert` 直接試算金額、`rates` 依幣別與交付方式查詢、`latest.json` 一次取得最新全部報價，結果與 App 換算一致；錯誤回應改為機器可讀的 RFC 9457 格式，開放資料頁新增錯誤碼說明。
