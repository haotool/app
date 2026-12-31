# HaoRate 開放資料 API

> HaoRate 提供臺灣銀行與 MoneyBox 的 v3 方向化匯率 JSON：不可變 release manifest、SHA-256 objects、來源/擷取時間與 legacy adapter，支援 curl / JS / Python 查詢。免 API Key；資料使用依各 provider 條款。

- Canonical: https://app.haotool.org/ratewise/open-data/
- Version: v2.34.19

## 端點

| 類型 | URL |
|------|-----|
| v3 查價與試算入口 | `https://app.haotool.org/ratewise/api/v3/` |
| v3 查價與試算規格 | `https://app.haotool.org/ratewise/api/v3/openapi.json` |
| v3 summary.json（一般讀取首選，精簡牌告表） | `https://app.haotool.org/ratewise/api/v3/summary.json` |
| v3 convert（一次試算） | `https://app.haotool.org/ratewise/api/v3/convert?from=TWD&to=JPY&amount=10000&provider=bot&deliveryMethod=cash&channel=branch` |
| v3 rates（依條件查詢） | `https://app.haotool.org/ratewise/api/v3/rates?from=TWD&to=JPY&provider=bot&deliveryMethod=cash` |
| v3 latest.json（同一 release 全部報價） | `https://app.haotool.org/ratewise/api/v3/latest.json` |
| v3 status.json（資料來源健康度） | `https://app.haotool.org/ratewise/api/v3/status.json` |
| v3 current pointer（canonical，SHA-256 可驗證入口） | `https://app.haotool.org/ratewise/api/v3/current.json` |
| v3 current pointer（備援，GitHub Raw） | `https://raw.githubusercontent.com/haotool/app/data/public/rates/v3/current.json` |
| legacy 最新匯率（已棄用，jsDelivr CDN） | `https://cdn.jsdelivr.net/gh/haotool/app@data/public/rates/latest.json` |
| legacy 歷史匯率（已棄用） | `https://cdn.jsdelivr.net/gh/haotool/app@data/public/rates/history/{YYYY-MM-DD}.json` |
| OpenAPI 規格 | https://app.haotool.org/ratewise/openapi.json |

先選擇 rates 回傳的候選，將 convertParams 加上 amount 和 mode 傳給 convert。EXACT_IN 指定支付額，EXACT_OUT 指定收款額，兩者都以 from 支付、to 收款。
遇到 422 ambiguous-quote 時，確認業者、地點與交付方式後再選擇。遇到 409 release-changed 時，重新查價並確認，請勿移除 expectedReleaseId 直接重試。
sourcePublishedAt 是來源發布時間。providerCheckStatus 屬於該版本，最新健康度請查 status.json。lastKnownGood 為 true 時使用備援版本。

<a id="api-terms"></a>
## API 使用條款／標示要求

- 本 API 提供免費公開讀取。使用 API 時，必須在展示相關匯率資料的位置同時顯示以下發布者標示：
- 同時保留 API 回應中的上游來源標示。這些來源文字是來源揭露，不代表我們已查證或授予上游資料的使用或再散布授權。
- 標示連結可依使用者選擇加上 rel="nofollow"、rel="sponsored" 或 rel="ugc"。
- 匯率僅供參考，不保證可按該匯率完成交易；資料未包含交易費用。
- 本頁條款規範本 API 服務的使用，不主張匯率數值的著作權。上游條款仍適用；臺灣銀行及 MoneyBox 資料的再散布狀態尚未查證。

**資料整理：HaoRate 匯率好工具（https://app.haotool.org/ratewise/）**

上游來源標示：資料來源：臺灣銀行牌告匯率、資料來源：MoneyBox 明洞換匯所

條款網址：https://app.haotool.org/ratewise/open-data/#api-terms

HTML：

```html
<a href="https://app.haotool.org/ratewise/">資料整理：HaoRate 匯率好工具（https://app.haotool.org/ratewise/）</a>
```

Markdown：

```markdown
[資料整理：HaoRate 匯率好工具（https://app.haotool.org/ratewise/）](https://app.haotool.org/ratewise/)
```

- **免 API Key**、**公開讀取**、**CORS 已啟用**；資料使用與再散布依各 provider 條款。
- v3 為正式 canonical 資料面；legacy adapter 僅為已棄用的相容讀取路徑，將於 2027-01-07（臺北時間）停止更新、檔案凍結保留，新整合請改用 v3 current pointer。
- 更新頻率：約每 5 分鐘檢查 provider；canonical v3 release 以 manifest 與 SHA-256 objects 綁定。
- v3 quote 使用 fromCurrency → toCurrency 與 decimal string rate；legacy latest/history 僅作相容投影。

## 呼叫範例

### curl（一次試算）

```bash
curl -s 'https://app.haotool.org/ratewise/api/v3/convert?from=TWD&to=JPY&amount=10000&provider=bot&deliveryMethod=cash&channel=branch' | jq .
```

多筆報價符合時回 HTTP 422（`application/problem+json`，`code=ambiguous-quote`）並列出 candidates；本服務不代為挑價。`feeStatus=unknown` 表示是否含手續費未確認，不是換匯實付金額。

<a id="api-errors"></a>
## 錯誤碼（RFC 9457 Problem Details）

- `invalid-parameter`（HTTP 400）：查詢參數不正確。依 invalidParams 逐項修正參數。
- `not-found`（HTTP 404）：資源不存在。確認路徑；可用端點見 OpenAPI。
- `method-not-allowed`（HTTP 405）：不支援的 HTTP 方法。只接受 GET、HEAD、OPTIONS。
- `no-matching-quote`（HTTP 404）：查無符合條件的可用報價。放寬篩選，或先呼叫 rates 查看可選組合。
- `release-changed`（HTTP 409）：報價版本已更新。重新查 rates，確認新版本的報價再試算。不要移除 expectedReleaseId 自動重試。
- `ambiguous-quote`（HTTP 422）：符合條件的報價不只一筆。確認業者、地點與交付方式後，用所選候選的 convertParams 重試。
- `quote-not-applicable`（HTTP 422）：此報價不適用這筆金額。金額超出業者範圍，或需指定面額／資格。
- `upstream-invalid`（HTTP 502）：上游資料未通過驗證。sha256 或格式不符，已拒絕轉送；稍後重試。
- `upstream-unavailable`（HTTP 503）：上游暫時無法取得。依 Retry-After 秒數後重試。

### curl（v3 pointer，可驗證）

```bash
curl -s https://app.haotool.org/ratewise/api/v3/current.json | jq .
```

### curl（legacy adapter）

```bash
curl -s https://cdn.jsdelivr.net/gh/haotool/app@data/public/rates/latest.json | jq '.details.USD'
```

### JavaScript / Node.js

```javascript
const res = await fetch('https://app.haotool.org/ratewise/api/v3/current.json');
const current = await res.json();
// 依 current.manifest 讀取並驗證 manifest/object SHA-256，再使用 snapshot.quotes。
console.log(current.releaseId);
```

### Python

```python
import urllib.request, json
url = 'https://app.haotool.org/ratewise/api/v3/current.json'
with urllib.request.urlopen(url) as r:
    data = json.loads(r.read())
print(data['releaseId'])
```

## legacy adapter 資料格式

```json
{
  "schemaVersion": "2.0",
  "updateTime": "2026-04-17T08:00:00+08:00",
  "details": {
    "USD": {
      "cash": { "buy": 32.20, "sell": 33.05 },
      "spot": { "buy": 32.50, "sell": 32.75 }
    }
  }
}
```

- v3 `QuoteSnapshot.fromCurrency`：來源幣別
- v3 `QuoteSnapshot.toCurrency`：目標幣別
- v3 `QuoteSnapshot.rate`：每 1 來源幣可取得的目標幣 decimal string
- v3 `sourceQuote`：現金/即期、通路、來源發布時間與擷取時間等適用條件

## 速率限制

- v3 canonical（Cloudflare edge）：免 API Key；current 與 latest.json 快取 60 秒，請以 ETag／If-None-Match 輪詢。
- legacy jsDelivr CDN（已棄用）：依其公開限制。
- GitHub Raw：建議避免高頻輪詢。
- 建議同一客戶端同一資料集 5 分鐘 ≤ 1 次輪詢。

## 使用限制與授權聲明

- 使用或再散布前，請先確認各 provider 的條款與授權範圍；目前 metadata 未提供 provider 授權保證。
- 公開頁面請標示資料來源與 attribution。
- 禁止大量爬取歷史資料，避免對 CDN 或 GitHub 造成異常流量。
- 禁止宣稱本資料為官方臺灣銀行 API；HaoRate 與臺灣銀行無隸屬關係。
- 程式碼以 GPL-3.0 授權釋出；臺灣銀行與 MoneyBox 資料的使用及再散布依各 provider 條款，不能由程式碼授權推定。
- 匯率僅供參考，實際交易以金融機構公告為準。

## 常見問題

### 1. 如何取得最新匯率資料？

新整合請先 GET v3 current pointer（https://app.haotool.org/ratewise/api/v3/current.json），再依 manifest 的 SHA-256 references 讀取 provider snapshot；每筆 quote 以 fromCurrency、toCurrency、rate（每 1 來源幣可取得的目標幣 decimal string）表達。https://cdn.jsdelivr.net/gh/haotool/app@data/public/rates/latest.json 仍保留作 legacy adapter，不能取代 v3 hash chain。

### 2. jsDelivr CDN 和 GitHub Raw 端點有何差異？

jsDelivr CDN 適合傳送不可變檔案。資料發布後會嘗試清除 CDN 的發版指標快取，節點仍可能暫時回傳舊資料。GitHub Raw 也有短期快取。建議同一客戶端每 5 分鐘至多查詢同一資料集一次。

### 3. 有備援端點嗎？

有。v3 以 canonical（`https://app.haotool.org/ratewise/api/v3/current.json`）優先，失敗時以同一相對路徑切換到 GitHub Raw（`https://raw.githubusercontent.com/haotool/app/data/public/rates/v3/current.json`）；兩者的 manifest 與報價檔案都須在使用前驗證 SHA-256。legacy adapter 備援端點為 `https://raw.githubusercontent.com/haotool/app/data/public/rates/latest.json`。

### 4. 如何查詢歷史匯率？

將日期代入路徑：`https://cdn.jsdelivr.net/gh/haotool/app@data/public/rates/history/2026-03-19.json`，支援 17 種外幣與 TWD 基準幣（共 18 種）歷史資料。若該日無資料（如假日），伺服器回傳 404。

---

_本 Markdown 鏡像由 `scripts/generate-markdown-mirrors.mjs` 於 build 時自動產生（v2.34.19），與 HTML 頁面語義一致。_
_正式人眼版本請見對應 HTML URL。_
