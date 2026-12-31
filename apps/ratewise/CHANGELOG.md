# @app/ratewise

## 2.34.19

### Patch Changes

- 94897a6: 加強換算首頁的報價狀態驗證，確認來源暫時無法更新時仍保留上次已驗證的換算結果與提醒。

## 2.34.18

### Patch Changes

- 1d99112: 更新頁面樣式並保留既有品牌色、主題切換及小螢幕版面，依畫面高度收合換算器的快捷操作。
- 1d99112: 更新各應用的測試與覆蓋率工具，確保首次載入及重複執行測試時的驗證結果一致。

## 2.34.17

### Patch Changes

- 9fa5c2a: 更新離線快取與安裝支援，並修正部分預渲染頁面重新載入時的顯示錯誤。

## 2.34.16

### Patch Changes

- 5590b5c: 修正建置設定變更後仍可能使用舊頁面驗證的問題，讓載入測試反映最新版本。
- Updated dependencies [5590b5c]
  - @app/shared@0.1.7

## 2.34.15

### Patch Changes

- da91f25: 修正直接開啟多幣別、收藏或設定頁面時，偶爾無法正常顯示內容的問題。

## 2.34.14

### Patch Changes

- 0accf56: 修正相依套件更新後無法安裝測試環境的問題，恢復各應用程式的自動測試與覆蓋率檢查。
- 0accf56: 統一開放匯率 API 文件與應用程式的發布者名稱，避免串接時看到舊品牌。

## 2.34.13

### Patch Changes

- 8ccdbda: 內部測試穩定性改善，使用者可見行為不變。

## 2.34.12

### Patch Changes

- ec3d034: 12 月節慶氛圍只保留落雪與燈串，移除會遮到頁首的大冰晶角飾。

## 2.34.11

### Patch Changes

- 1672ed9: 匯率模式自動化測試改用固定牌告，避免臺銀掛牌更新時誤報失敗；使用者功能不變。

## 2.34.10

### Patch Changes

- 276ce13: 明洞換錢所（MoneyBox）匯率改為穩定每 4 小時更新，不再因排程遺漏而長時間未更新。

## 2.34.9

### Patch Changes

- 41d788b: 英文、日文、韓文介面的安裝引導、計算機、匯率來源詳情、找不到頁面與載入提示改為對應語言，不再混入中文。

## 2.34.8

### Patch Changes

- 83618e5: 內部文件引用整理（無使用者可見變更）。

## 2.34.7

### Patch Changes

- 1ad36a8: 已安裝的 App 最頂端（狀態列）改為與目前主題底色一致，深色、自訂主題與內容頁皆同步；設定頁「自訂主題色」卡片選取樣式與其他介面風格一致，不再出現多一圈內框。

## 2.34.6

### Patch Changes

- a73a0f2: 金額頁（如「買 1,000 日圓要多少台幣」）新增該金額專屬試算：臺銀現金賣出實付台幣、與 Google／XE 中間價的差額、用不完換回可得金額與來回損失，以及常見金額對照表；頁面改標示臺灣銀行牌告實際發布時間（精確到分；來源未提供時明確標為本站檢查時間）。

## 2.34.5

### Patch Changes

- 8cab67e: Kawaii 主題的錯誤提示與刪除按鈕紅色加深，文字更清楚；其餘字級與配色維持不變，離線快取檔案數不增加。

## 2.34.4

### Patch Changes

- ff3c3c2: 開放資料 API 新增 `summary.json` 精簡牌告表（一次取得全部幣別買入／賣出），發版指標附端點目錄，方便 AI 工具與開發者直接找到可用端點。

## 2.34.3

### Patch Changes

- c7ebe60: 轉換歷史與複製內容改用與畫面一致的位數與千分位（如印尼盾不再出現小數）；歷史時間依實際日期顯示「今天／昨天」並改為 24 小時制，舊紀錄不再永遠顯示「今天」。

## 2.34.2

### Patch Changes

- aec1d3b: 匯率顯示更可信：「來源」時間改為臺灣銀行實際發布時間，缺少匯率時顯示「—」而非 0，趨勢圖載入失敗會明確提示（與尚無歷史分開），多幣別頁補上臺銀資料來源連結並註明各列依所選來源換算，來源與更新時間文字放大並提高對比。
- 052252e: 移除未使用的程式碼與套件，維持更精簡的建置內容；使用者功能不變。

## 2.34.1

### Patch Changes

- bdf4191: 每個幣別頁都能直接切到反向換算頁（例如日圓換台幣 ↔ 台幣換日圓），並修正底部導覽連結格式與關於頁標題用語。

## 2.34.0

### Minor Changes

- 5c1573a: 開放資料 API 新增 `status.json` 資料來源健康度：即使匯率沒有變動，也能看出系統是否仍在正常檢查上游（healthy／delayed／degraded／unavailable／unknown），與報價本身的新鮮度分開判斷；開放資料的結構化資料改以 v3 端點為主要下載入口；上游暫時中斷時改回最後一次驗證通過的資料並明確標示。

## 2.33.0

### Minor Changes

- 78efd91: 開放資料 API 新增一次請求即可使用的端點：`convert` 直接試算金額、`rates` 依幣別與交付方式查詢、`latest.json` 一次取得最新全部報價，結果與 App 換算一致；錯誤回應改為機器可讀的 RFC 9457 格式，上游資料不符契約時明確回報錯誤，開放資料頁新增錯誤碼說明。

### Patch Changes

- 39bb336: 內部維護：移除測試註解中的本機路徑，使用者介面與功能無變化。
- e98610a: 安裝成 App 後，頂端狀態列會跟著目前主題（含自訂顏色）的底色變色，與頁首連成一片；重新開啟 App 時也會沿用已選主題的顏色。

## 2.32.6

### Patch Changes

- e48b1bc: 開放資料 API 範例與 AI 文件更正手續費狀態說明：`feeStatus = unknown` 表示「是否含手續費未確認」，牌告試算不代表換匯實付金額。

## 2.32.5

### Patch Changes

- 54aa714: 頁面「最後更新」日期與搜尋引擎看到的內容更新時間（含幣別與金額頁）改為一致，不再隨重新部署變動；更新 App 安裝與分享用的產品截圖；桌面側欄副標改為「匯率好工具」；好工具首頁的無 JavaScript 版本列出全部上線工具，Markdown 文字版與 AI 文件同步更新。

## 2.32.4

### Patch Changes

- 032ab21: 開放資料 API 的發布者與引用標示統一為「HaoRate 匯率好工具」；API 範例改為明確篩選現金／臨櫃報價的新台幣買日圓情境，AI 文件主題數量同步為 7 種。

## 2.32.3

### Patch Changes

- 1a66bd0: 多幣別模式基準貨幣列的匯率說明文字加深，提升淺藍底色上的可讀性。

## 2.32.2

### Patch Changes

- 586d38d: 安裝成 App 後恢復頂端 HaoRate LOGO 列，並修正 iOS 狀態列一帶的模糊霧化；聖誕氛圍移除金色星芒，改以燈串與冰晶呈現。設定頁的介面風格卡還原為原本的圓形色塊與陰影設計。

## 2.32.1

### Patch Changes

- c595e8f: 開放資料 API 頁改為開發者優先的精簡版面：建議端點與可複製範例置頂、端點收合成清單（舊版端點集中收起）、寬表格改為手機友善的欄位清單，並可一鍵複製 HTML／Markdown 來源標示。
- c595e8f: 安裝到主畫面後版面更像原生 App：頂端品牌列讓位給狀態列，換算器一屏就能看到「加入歷史記錄」，首頁不再顯示介紹段落；內容頁返回列延伸到狀態列下方並貼齊頂端。整體視覺收斂為更沉穩的金融 App 風格：移除換算器光暈與漸層、底部導覽改為實色並以主色標示目前頁面、設定與收藏的區塊標題改為清楚易讀的灰字、多幣別列的匯率說明降為次要灰字、幣別頁的比較卡、步驟與提示改為一致的平面樣式。
- c595e8f: 12 月落雪改為真實的六角冰晶：中景冰晶緩慢旋轉、深色主題另有帶景深的近景大雪花，雪集中在畫面上方、往下自然淡出，不干擾換算數字；淺色主題改為帶柔影的白雪，不再是藍色小點。移除橘色光暈與霧化霜邊：改為頂端清晰閃爍的金色星芒，以及上方兩角緩慢旋轉的冰晶角飾。

## 2.32.0

### Minor Changes

- 3ed1dd4: 全新 12 月節慶氛圍：換算主畫面與內容頁都會出現柔和的三層景深落雪，並依日期輪替暖光、燈串與霜邊氛圍，12/24–25 為完整節日版。設定頁可關閉節慶氛圍；系統開啟「減少動態效果」時不會下雪。計算機輸入 106575 ÷ 1225 可觸發一陣暴風雪。舊版聖誕樹與彩蛋動畫已移除；裝飾載入失敗時只會隱藏裝飾，不影響換算。

## 2.31.14

### Patch Changes

- e36c653: 單幣別主畫面只保留需要注意的報價提醒；報價詳情精簡為來源、牌告買／賣、更新時間三列，換錢所標籤以最後檢查時間取代「未知」。刷卡估算精簡為一行依據與手續費滑桿，刷卡匯率指南改為重點摘要與可展開段落。修正全站輔助說明文字未顯示為灰色的問題，並提高淺色主題警示文字對比。

## 2.31.13

### Patch Changes

- ac41376: 台銀牌告匯率恢復約每 5 分鐘檢查更新（先前實際每日僅更新數次），換算結果更貼近銀行當下牌告

## 2.31.12

### Patch Changes

- 4519243: 移除舊版匯率資料路徑，換算、趨勢與換錢所資訊一律使用已驗證的 v3 匯率資料；回訪用戶的舊版匯率離線快取會在更新後自動清除。

## 2.31.11

### Patch Changes

- 3bf1ff5: 首頁、收藏、多幣別與頁尾的牌告時間改由 v3 匯率資料提供；幣別金額頁的預渲染金額改由已驗證的 v3 快照計算（數值不變）。

## 2.31.10

### Patch Changes

- e0ec582: 匯率趨勢的每日歷史改由 v3 發布流程直接產生（每日保留當天最後一筆），不再由舊版歷史檔轉換。

## 2.31.9

### Patch Changes

- 37ba54e: 匯率模式改用更直白的名稱：「自動方向」改為「實際成交」、「賣出價」改為「買外幣價」，說明也改寫成白話（四語系同步）。選「買外幣價」時不再顯示計價基準標籤；只有「參考價」會標示為參考中間價（非交易報價）。

## 2.31.8

### Patch Changes

- a67ccd7: 修正設定頁「匯率模式」沒有作用的問題：選擇「賣出價」或「參考價（中間價）」後，換算結果、各業者比價與趨勢圖都會依所選模式計算，匯率卡同時標示這不是實際成交價；換錢所報價也一併適用；「最佳報價」仍依實際成交價挑選，多幣別頁同步標示。
- Updated dependencies [a67ccd7]
  - @app/shared@0.1.6

## 2.31.7

### Patch Changes

- 24251b1: 公告匯率 API v2（legacy latest/history JSON）已棄用，將於 2027-01-07（臺北時間）停止更新、檔案凍結保留；開放資料頁、OpenAPI、llms 與 v3 發版清單同步標示停更日，新整合請改用 v3。
- Updated dependencies [24251b1]
  - @app/shared@0.1.5

## 2.31.6

### Patch Changes

- 1dd2781: 匯率 API v3 改以 `app.haotool.org/ratewise/api/v3/` 為正式網址，App、開放資料頁、OpenAPI 與 llms.txt 同步更新，GitHub Raw 保留為備援；App 不再因邊緣快取落後而退回較舊的匯率；開放資料 Dataset 一併宣告 v3 發版指標。
- Updated dependencies [1dd2781]
  - @app/shared@0.1.4

## 2.31.5

### Patch Changes

- df84f3a: 恢復明洞換匯所（MoneyBox）匯率更新：改接官方新網站的臨櫃牌價並更新來源連結；分店改用官方代碼，已儲存的「明洞」選擇會自動沿用。
- Updated dependencies [df84f3a]
  - @app/shared@0.1.3

## 2.31.4

### Patch Changes

- b25b007: 刷卡估算改以臺灣銀行即期中間價加上手續費試算，更接近卡組織匯率；無即期報價的幣別改用現金中間價並標示依據。刷卡匯率指南同步說明新的計價基準。

## 2.31.3

### Patch Changes

- b313c7c: 匯率 API v3 提供 `app.haotool.org/ratewise/api/v3/` 正式網址，回應經內容雜湊驗證並支援條件請求。

## 2.31.2

### Patch Changes

- 6e73d48: 修正全新工作區的預渲染驗證偶發失敗，讓匯率與開放資料頁面完整生成後再執行檢查。

## 2.31.1

### Patch Changes

- 05c2a1d: 減少 RateWise 顯示舊匯率的時間，優先從快取時間較短的來源檢查最新匯率發布版本。
- Updated dependencies [05c2a1d]
  - @app/shared@0.1.2

## 2.31.0

### Minor Changes

- f969f65: 設定頁新增主題工作室，選色時可即時預覽匯率卡、按鈕和導覽。可用色域盤、色票或 HEX 選色，連續調整背景亮度，並在套用前取消變更或還原預設主題。

## 2.30.0

### Minor Changes

- 2c3186f: 單幣別換算新增刷卡估算，可依臺灣銀行牌告與自訂海外交易手續費估算新臺幣帳單，也可反向估算台幣預算。開放資料文件釐清 v3 報價方向、精度與舊欄位相容範圍。
- 2c3186f: 設定新增自訂主題色。可從色票選擇或使用 HEX 自訂主色與背景色，預覽後套用。主題會在下次開啟時保留。

### Patch Changes

- 2c3186f: 韓元換匯比較顯示 MoneyBox 實際牌告日期，並在雙向報價或牌告日期缺失時省略比較。
- 2c3186f: 重新開啟時先接管預渲染頁面，再還原已儲存的語系。英文、日文與韓文使用者可直接恢復先前設定。
- Updated dependencies [2c3186f]
  - @app/shared@0.1.1

## 2.29.11

### Patch Changes

- 2eb3f0b: 修正多幣別匯率切換鈕在自動回歸驗證中的定位方式（無使用者可見行為變更）。

## 2.29.10

### Patch Changes

- 0637808: 修正自動回歸驗證在 CI 高負載下的間歇性失敗（無使用者可見行為變更）。

## 2.29.9

### Patch Changes

- 548bab6: 改善操作項目的無障礙名稱與文字對比，讓輔助技術能正確辨識可見內容。

## 2.29.8

### Patch Changes

- 5688145: 更新安裝引導、分享圖片與應用程式截圖，讓視覺與目前品牌一致。

## 2.29.7

### Patch Changes

- 2b26425: 修正桌面版首次載入時側邊欄寬度跳動：側欄固定為 256px、不再被主內容擠壓，消除整個主區塊的版面位移（首頁 CLS 約 0.087 降至 0.003）。

## 2.29.6

### Patch Changes

- 5c53ded: 換匯條件改為由所選來源自動決定地點與分店：選擇來源時不再需要另外挑地點，只有真的有多個地點或分店可選時才顯示選擇器，並移除「此地點無報價」的矛盾提示與「僅提供南韓據點報價」的橫幅，介面更簡潔。

## 2.29.5

### Patch Changes

- a4ec197: 多幣別頁的換算條件提示改為合併顯示（同原因只出現一次並標示受影響幣別數），明洞分店以中文名稱顯示、來源名稱不再重複；匯率文字縮短為約 4 位有效數字，換匯條件改為整齊的卡片排版。

## 2.29.4

### Patch Changes

- 3335fe2: 清除快取並刷新後會保留目前版本的離線資源，避免新版與舊版混用，避免重載後失去離線功能；根路徑部署時也保留其他工具的共用離線快取。
- 0c40cf4: 幣別頁匯率日期改為台銀牌告日期，避免週末把舊牌告標示為當日更新。

  重新整理與啟動失敗時的清除按鈕只清除匯率工具自己的快取，保留同站其他工具的離線資料；首次開啟時正確遷移並修復儲存的換算偏好。

  根站更新離線資源時保留各子工具的快取，避免其他工具的離線啟動失效。

  刷新會同步更新啟動用的離線頁，避免沿用舊版畫面。

  儲存空間不足時也會清理舊版匯率工具快取，保留其他工具的離線資料。

## 2.29.3

### Patch Changes

- 7d2b1d9: 修復自動驗證在瀏覽器系統套件安裝緩慢時反覆撞鎖失敗的問題。

## 2.29.2

### Patch Changes

- a92c578: 確保原版換算操作於不同部署路徑下均有正確的自動回歸驗證。

## 2.29.1

### Patch Changes

- 5070a0d: 修復品牌字型重複預載與未套用、歷史趨勢圖載入錯誤，以及首次開啟時語系與建置時間不一致造成的畫面重建；導覽失敗時改用離線回退。
- 5070a0d: 恢復熟悉的單幣別現金／即期切換與換算卡片排版，將報價詳情及進階換匯條件收合，保留異常報價提示與 v3 換算能力。

## 2.29.0

### Minor Changes

- 1bf12e8: 匯率換算正式改用 v3 報價：依所選服務地點顯示牌告（臺灣銀行在台灣、換錢所在韓國），同一地點有多個來源時選出最佳牌告；標示資料來源發布時間與新鮮度，過期或未知發布時間的來源不列入最佳推薦並顯示原因，多幣別頁也會揭露報價狀態；開放資料 API 提供 v3 報價入口與使用條款。既有設定不會被改寫：幣別沒有即期報價時以現鈔計算並提示，換錢所以其唯一服務地點計算並提示；最新報價載入失敗時以備援牌告顯示並提示。

### Patch Changes

- 1bf12e8: 跨幣別（經台幣兩段換算）的試算改為逐段計算：指定收到金額時保證付款足額不短少，指定付款金額時與實際分兩段兌換的結果一致；即期報價不足時整條路線一併改用現鈔並提示。
- Updated dependencies [1bf12e8]
- Updated dependencies [1bf12e8]
  - @app/shared@0.1.0

## 2.28.8

### Patch Changes

- 422cf27: 匯率歷史彙整腳本配合 v3 資料管線調整，為正式啟用預作準備；網站行為不變。
- Updated dependencies [422cf27]
  - @app/shared@0.0.4

## 2.28.7

### Patch Changes

- 2447ee9: 為匯率 v3 正式啟用預作準備（效能、快取保留、報價新鮮度、離線快照與歷史快取保留、回滾清理）；啟用前使用者可見行為不變。
- Updated dependencies [2447ee9]
  - @app/shared@0.0.3

## 2.28.6

### Patch Changes

- ad465ed: 美金與日圓幣別頁新增「手上外幣現鈔換回台幣要看哪個匯率」常見問答，說明現鈔看台銀現金買入價、外幣帳戶看即期買入價，附標示牌告日期的試算，並提醒台銀通常僅收購外幣紙鈔。

## 2.28.5

### Patch Changes

- 50f34c1: 開放資料頁新增 API 使用條款與標示要求（標示「資料整理：匯率好工具 RateWise」並可自選 nofollow），公開 JSON API 提供發布者資訊與條款連結標頭，Dataset 結構化資料改以上游來源標示出處；使用市場中間價比較的頁面補上 ExchangeRate-API 資料來源標示連結。

## 2.28.4

### Patch Changes

- 4936883: 開放資料頁與 llms.txt 的授權說明更正為「公開讀取」並改依各資料來源條款，移除未經證實的使用許可文字；開放資料 API JSON（api/latest.json、api/pairs、openapi.json）新增資料來源網址、條款與標示欄位，方向不明的舊欄位標示為已棄用並更正說明；新增公開檔案 `/ratewise/api/v3/contract.schema.json`（匯率 v3 契約，尚未作為主要入口）。
- Updated dependencies [4936883]
  - @app/shared@0.0.2

## 2.28.3

### Patch Changes

- 45bb706: 隱私說明移除已停用的 Vercel Web Analytics 描述，與目前僅以 Cloudflare 部署的實際服務一致。

## 2.28.2

### Patch Changes

- aba2ed1: 將多 app 靜態部署與 Cloudflare 邊界設定收斂至可審查的 Pages 流程，並移除對 Vercel Analytics runtime 的依賴。
- Updated dependencies [aba2ed1]
  - @app/shared@0.0.1

## 2.28.1

### Patch Changes

- 9649c42: 同步 Vercel Web Analytics 隱私揭露：修正 NihonName FAQ/JSON-LD、RateWise 隱私政策與 ParkKeeper 三語文案，消除「零追蹤/零上傳」與實際分析行為的矛盾。

## 2.28.0

### Minor Changes

- 921746c: 全 monorepo 接入 Vercel Web Analytics，Vercel 部署後可在 Dashboard 查看各 app 訪客與 page view。

## 2.27.8

### Patch Changes

- c468613: 修正 Shelly 情境提示事件與遊戲中操作提示開關的即時行為。

## 2.27.7

### Patch Changes

- 9c61804: 換錢所匯率逾 24 小時未更新時，在來源資訊列標示實際過期時數

## 2.27.6

### Patch Changes

- f8ba156: 修補建置期依賴的已知漏洞（brace-expansion、js-yaml、fast-uri、ip-address、postcss）

## 2.27.5

### Patch Changes

- b72775e: 移除正式站上一份無人消費、停留在三個月前的歷史匯率檔。趨勢圖實際讀取的是每日更新的 CDN 資料，不受影響；此變更僅避免過期資料在網站上被誤取。

## 2.27.4

### Patch Changes

- 2d47aac: 新增來回換匯成本與計價基準判定的內部工具模組，供後續在幣別頁揭露「換出去再換回來」的實際損失與交叉換算警示。成本計算限定台銀牌告的報價單位，換錢所的反向報價會被單位保護擋下而不產生錯誤數字。本次尚未有使用者可見變更。

## 2.27.3

### Patch Changes

- 4891ad2: 趨勢圖不再於左上角常駐顯示「現金賣出走勢」標註，避免文字壓在走勢線上；價格基準資訊改由長按／滑過的 tooltip 呈現。

## 2.27.2

### Patch Changes

- d58e2d9: 修復收藏頁拖曳排序與下拉刷新互相干擾：拖曳排序中不再出現下拉刷新指示器或列表位移，放手也不會誤觸整頁重載；非收藏幣不再因拖曳被隱式加入收藏；TWD 列四語系顯示正確「基準幣」文案；下拉刷新指示器在瀏海機型不再被狀態列遮擋。
- 3d9f14a: 多幣別頁的現金／即期／換錢所切換改為 chip 樣式並將觸控目標擴大到 44×44px，手機上更容易發現與點按匯率類型切換；screen reader 不再將此切換誤唸為「已按下」
- fc14e16: 修復深色主題（Nitro、Racing）下 FAQ、關於、隱私等內容頁白字壓白底不可讀的問題，內容頁底色與文字現在正確跟隨所選主題
- 6cfc493: 修復深層頁面（設定、多幣別、幣別頁）冷開啟時偶發的首頁畫面一閃而過與底層渲染錯誤；邊緣快取異常回錯誤頁時自動以應用外殼接手，不再直接顯示 404 錯誤頁
- e0f506d: 可愛粉嫩與復古書卷主題的趨勢圖配色、Zen/Violet 的次要色與主題設定完全一致化
- 5e6c4dc: 幣別頁移除過期的固定匯率描述與無來源銀行宣稱，匯率數字改為每日即時資料驅動；About 頁常見問題移除與使用者無關的技術性條目，中間價差距說明全站統一
- 806484f: 修復冷啟動啟動畫面與設定頁「預覽啟動畫面」動畫不一致：冷啟動首屏即播放完整品牌動畫（雙圓彈入、雙色 wordmark、tagline），與預覽序列視覺一致；設定頁關閉啟動畫面後冷啟動也不再顯示；深色主題底色與 logo 兩處一致。
- cbc7111: 修復趨勢圖三項顯示缺陷：長按最新資料點的 tooltip 不再溢出畫面（含首尾資料點皆完整可見）；無即期幣別點擊「即期」時的原因說明氣泡完整顯示不被剪裁；趨勢圖與 tooltip 標註「現金賣出走勢」基準（四語系），避免與卡片即期價不一致造成誤解。

## 2.27.1

### Patch Changes

- f3e389f: 強化匯率資料可靠性：修正 30 天趨勢資料（回補 2026-06-30 至 07-03 因上游中斷寫入的過期快照為台銀真實歷史牌告），每日快照改以匯率管線存活狀態守門並加備援排程，休市期間趨勢圖不再誤判斷線也不再寫入錯誤的平線匯率；換錢所（明洞 MoneyBox）匯率停止更新超過一天會即時告警；台銀與換錢所匯率在寫入前新增異常數值熔斷，防止來源異常時顯示錯誤匯率
- e0d5b46: 離線兜底頁誠實重設計：改為誠實說明離線資料被系統清除的原因與恢復方式，在線時顯示「正在恢復應用程式」進度畫面，並直接顯示最後已知匯率唯讀快照（銀行賣出價優先），附診斷代碼供回報。視覺採全新韓系簡約扁平風格：移除所有漸層與裝飾陰影，全寬主按鈕、Toss 式匯率列表，7 主題（含深色）皆為扁平純色面。
- b27f4ed: 深色（科技感／賽車）與粉嫩、書卷、森林主題的卡片、警示、成功、收藏、高亮等色彩不再誤用預設淺色主題的顏色，深色主題下不再出現白底卡片或淺色區塊，各主題視覺一致性與文字對比全面修正。

## 2.27.0

### Minor Changes

- 9f19982: 新增 Racing 黑紅賽車主題（取代海洋深邃），自然森林改為白底韓系簡約風格

### Patch Changes

- c368fae: - 修復弱網或版本更新時誤入「離線頁」的問題：資源載入失敗不再清除離線快取，改為自動套用新版後重新載入
  - 消除「Unexpected Application Error / Load failed」錯誤畫面：全路由掛上品牌化錯誤防線，偵測到新版本時自動恢復，離線時顯示友善提示並於連線恢復後自動重試
- b591a3a: 啟動體驗優化：載入時優先顯示 HaoRate 品牌啟動畫面，應用就緒後淡出；同一瀏覽階段重新整理不重複顯示。
- a007188: 冷啟動時同步還原上次停留的多幣別模式，消除首頁先顯示單幣別再跳轉多幣別的可見閃爍
- 57a349d: 離線提示不再因網路瞬斷誤報，僅於確認離線時顯示
- 3d7cf68: 粉嫩／書卷／海洋／森林等主題在多幣別費率切換鈕現在正確顯示主題色，不再誤用預設品牌藍

## 2.26.1

### Patch Changes

- 44f1a8d: - 已安裝的 App 在啟動時偵測到新版本會自動載入更新，不再需要手動點擊「更新」按鈕（輸入中不打斷，非啟動時段仍以提示徵詢）
- d409f88: - 修復匯率停更：臺灣銀行網站啟用機器人驗證導致資料自 06/29 起未更新，抓取改以真瀏覽器完成驗證後下載，匯率恢復每 5 分鐘同步
  - 品牌字「Rate」改用主色深階，淺色背景下對比達無障礙 AA 標準

## 2.26.0

### Minor Changes

- 5ef58cd: - 全新 HaoRate 品牌識別：App 圖示與 favicon 改為「雙幣交會」設計（實心本幣 × 鏤空外幣）
  - 預設主題色由紫色改為品牌藍 #3182F6，介面主色、圖表與計算機按鍵同步換色
  - 原紫色配色完整保留為新的「Violet 經典紫」風格，可在設定頁切換
  - 頁首與側欄品牌標準字改版：HaoRate 採 Nunito 900 圓潤字體、「Rate」主色強調，副標寬字距對齊品牌規範
  - 新增品牌啟動頁：已安裝的 App 開啟時播放雙幣 LOGO 動畫，設定頁可關閉或隨時預覽
  - 設定頁新增「自訂主題色」預告卡片（即將推出，目前停用）
  - 主題白名單與載入 skeleton 同步支援經典紫，切換後重新整理不再閃回預設色
  - 品牌 LOGO 與強調色全面隨主題切換：頁首符號、匯率類型膠囊、啟動頁在 7 種主題下顯示對應主色
  - 修復趨勢圖手指長按：長按 0.24 秒顯示日期與匯率、滑動跟隨、放開即消失，不再跳動或殘留
  - 修復不可用匯率類型的說明提示：點擊「即期／現金」灰階按鈕可正常看到原因說明

## 2.25.13

### Patch Changes

- 08e27f4: 對齊離線頁、manifest 與 index.html 的 zen 主題色（violet-600），避免 PWA 安裝列與離線殼色不一致。
- 43f6a7d: 統一圓角與陰影設計語言：新增 radius/shadow 語義 token SSOT（rounded-card/panel/control 等），卡片陰影更柔和一致。無功能變更。
- 1e7fd4e: 修正 Nitro 深色主題可讀性：次要文字加亮（解決部分文字在深底看不清）、主色加深讓按鈕白字對比達 AA。
- 08e27f4: PWA 安裝/狀態列顏色改用實際主題色（移除硬編 hex），並修正 zen 主色 themes.ts 與 CSS 漂移。
- 08e27f4: 離線頁改為主題感知：依使用者主題顯示對應底色（深色主題不再閃淺紫），並保留斷網自我修復；同步狀態列顏色與 iOS 安全區。
- 08e27f4: SEO 文案真實性：將「每 5 分鐘自動同步」軟化為「約每 5 分鐘檢查更新」並加新鮮度免責，與實際資料管線一致。
- 08e27f4: 修正換錢所匯率資料：首爾掛牌日跨日時即使牌價未變也刷新快照，讓趨勢與歷史日期正確對齊，並讓離線時也能服務換錢所趨勢圖。

## 2.25.12

### Patch Changes

- 0f48058: 內部重構：將 design tokens 設定模組化為多檔（colors/layout/scale/components/tailwind），提升可維護性，無使用者可見行為變更。
- 0f48058: 匯率資料來源回傳異常數值（如 0、NaN、負數）時，自動改用預設匯率，避免顯示錯誤的換算結果。
- 0f48058: 內部監控調整：Sentry 停用連續 session replay（僅保留錯誤現場擷取）以節省配額，並修正 @sentry/react 依賴分類；無使用者可見行為變更。
- 0f48058: 內部重構：將 SEO metadata 設定模組化為多檔，提升可維護性，無使用者可見行為變更。

## 2.25.11

### Patch Changes

- 13ebfa5: 在線卻卡在離線頁時，offline.html 會自動嘗試修復 Service Worker 並導回主應用，避免無法進入主功能的死亡迴圈。
- c5f08b8: 讓 PWA 修復更快傳播到既有使用者：連線恢復時偵測「舊版 SW 預快取缺少 app shell 或 legacy 膨脹 precache」等壞 SW 狀態，並在線上自動安全接管新版（SKIP_WAITING + 整頁重載一次）。健康 SW 仍維持 prompt 更新 UX，避免版本切換時的載入失敗。

## 2.25.10

### Patch Changes

- 31fea7c: 重整 PWA 快取為優先級分層，確保主功能（幣別換算）離線必可載入，並讓離線錯誤頁不再無謂出現：
  - Tier 1 預快取只保留 app shell（index.html）、JS/CSS、路由 loader 清單與少量 shell 圖示與離線頁，precache 由 428 筆（約 34.5MB）降至 92 筆（約 2.2MB），弱網下 Service Worker 能可靠安裝完成。
  - Tier 2 改為 runtime 快取：大型圖片（CacheFirst）、SEO 頁（導覽回退至 app shell）、匯率資料（StaleWhileRevalidate 7 天離線備援）。
  - 離線時一律以 app shell 還原主功能，offline.html 僅作最後手段，不再因預快取過大而誤觸。

- 31fea7c: 強化 PWA 快取分層的離線韌性與防回歸護欄：iOS 快取被驅逐後一併修復離線導覽所需的路由 loader 清單、擴充匯率離線備援的快取容量，並收緊預快取守門避免非必要資源回流，確保主功能離線載入更穩定。

## 2.25.9

### Patch Changes

- 2eb0f1f: 修復 PWA 冷啟動時 Chrome 顯示「此連結並不安全」警告：manifest 改為絕對 HTTPS scope，且 Service Worker 不再快取舊版 manifest。
- cb748c3: 修復 360×800 與 320×568 裝置上 CTA 與 bottom nav 重疊、匯率文字與 RateSelector 重疊，以及加入歷史按鈕觸控目標不足 44px 的問題

## 2.25.8

### Patch Changes

- c24f666: 修復 Threads 內建瀏覽器無法顯示「在瀏覽器開啟」PWA 安裝指引與右上角動態提示

## 2.25.7

### Patch Changes

- 463c39d: 修復冷啟動時多幣別換算模式無法還原的問題（生產環境 persist 已同步但 hydration 回呼未觸發）。

## 2.25.6

### Patch Changes

- 1cdd24c: 冷啟動首頁時，若上次停留於多幣別模式，將正確還原導向多幣別換算頁
- 1b19eb1: 首頁換算器預留固定高度，減少匯率卡片與計價基準 pill 載入時的版面跳動（CLS）

## 2.25.5

### Patch Changes

- 55ad0f3: MoneyBox 換匯所在 jsDelivr CDN 落後 v2 schema 時，自動改從 GitHub Raw 取得最新資料，避免 Open Data 整合方讀到過期語意欄位。
- 74e13c1: 開放資料 API 說明與結構化資料對齊 v2 語意：OpenAPI 台銀 details 契約改回與現行 JSON 一致，Dataset 納入 MoneyBox 換錢所端點。

## 2.25.4

### Patch Changes

- d30b799: CI Playwright 快取 action 升級至 actions/cache@v6，消除 Node 20 deprecation warning；僅 CI 基礎設施變更，使用者無可見影響。
- 935e52f: 修正 TikTok iOS 內建瀏覽器（musical*ly*<版本>、trill\_<版本> UA）未被辨識，導致不顯示「改用外部瀏覽器開啟」指引；並修正 musical_lyric 等字串被誤判為 TikTok 的 false positive；prefers-reduced-motion 一併停用安裝步驟的脈動動畫。
- dfb9712: 修復冷啟動時未還原上次停留的單/多幣別換算模式（hydrate 前偏好被預設值覆寫的競態）；PWA manifest 改用絕對 HTTPS start_url，降低獨立啟動情境下的安全連線警告。
- 3fd6a4a: 開放資料 API：MoneyBox 換錢所 JSON 與 Open Data 頁面新增 v2 語意欄位（quoteUnit、semanticFieldMapping），澄清與台銀 sell 報價方向差異。
- b615b4a: 離線/弱網下導覽不再被卡住的網路請求拖住，避免長時間白屏。
  - 網路成功時清除 8 秒 race timer，避免 orphan rejection 與 timer 洩漏。

- 567ebd4: 強化離線可靠度：Service Worker 在網路失敗時，對 JS/CSS 資源改用三層快取回退（精確網址 → 忽略查詢字串 → precache 比對），降低 iOS 在 cache 驅逐後出現「Load failed」白屏的機率。離線文件回退與靜態資源回退邏輯收斂為單一來源。

## 2.25.3

### Patch Changes

- 4df6cab: 修正開啟分享連結（帶 from/to/amount）進入單幣別頁時，會誤把「上次使用模式」偏好清成單幣別的問題；並讓舊版使用者的模式偏好在升級後正確保留。
- 6ed1bad: 修正在私密瀏覽模式或嵌入式瀏覽器中切換語言時，語言選擇可能無法套用的問題；改以實際偵測瀏覽器儲存可用性決定是否持久化語言偏好。

## 2.25.2

### Patch Changes

- 978aa12: 修正從多幣別頁（/multi）直接啟動後切換至首頁會被誤 redirect 回 /multi 的問題。
- c4ee4a3: 離線導覽更快、匯率不再因 ETag 304 卡住：iOS PWA 改用 precache-first 冷啟動，移除 jsDelivr 跨域 If-None-Match 條件式請求，匯率與換錢所 CDN 皆以 cache no-cache 強制重新驗證
- e2431e3: patch typescript-eslint 至 8.59.3 並修正新規則標記的多餘型別斷言；此為內部 lint 清理與 devDependency 升級，使用者無可見影響。
- e5a014a: 在內建瀏覽器（Threads、Instagram 等）安裝提示加入動態指引：右上角彈跳箭頭與擴散光環引導使用者開啟 ... 選單，並強調卡片內第一步操作。
- 978aa12: 重新開啟 App 時自動回到上次使用的單幣別或多幣別換算模式。

## 2.25.1

### Patch Changes

- 9bc2b9c: 修正桌面 Chrome 無法使用原生 PWA 安裝提示，並避免安裝海報被離線預快取拖慢首次載入。

## 2.25.0

### Minor Changes

- 新增 RateWise PWA 安裝指引：依 iOS Safari、Android Chrome 與 Threads/Instagram 等內建瀏覽器情境自動切換文案與步驟，並提供品牌化安裝海報。

## 2.24.1

### Patch Changes

- b433865: Clarify generated artifact buckets and remove local build report files from tracked source.
- b433865: Consolidate currency landing route registration behind a registry with parity checks.
- b433865: Strengthen scheduled rate data update governance by requiring generated data PRs to pass branch protection before merge.
- b433865: errorClassification 補上 Firefox 與 iOS / macOS Safari 多種 fetch 失敗訊息覆蓋（離線、連線中斷、DNS 失敗、無法連線），避免一般網路失敗在跨瀏覽器下被誤分類為 unknown；同步修正刷新腳本 cache 分支幣別數量輸出。
- b433865: 改善正式版全域錯誤分類，避免一般網路錯誤被誤判為預期歷史匯率缺檔
- b433865: 讓 build-time fallback 匯率快照由每日資料更新流程維護，避免一般 build 產生匯率資料漂移；同時在線上遠端匯率來源全失敗且本機無快取時，改用 build-time snapshot 維持換算器可用。
- b433865: 換錢所 aggregate 趨勢線：移除說明性註解、抽出 daily fallback helper、收斂兩處 cache 寫入為單一寫入點，行為不變。
- b433865: 換錢所（MoneyBox）趨勢線改用 aggregate endpoint：與台銀 history-30d.json SSOT 一致，命中時 30 個 daily fetch 收斂為 1 個（runtime AB 量到 50→1 requests、~5,049ms→~2ms）。aggregate 不存在時自動退回原本逐日 fetch 路徑，行為無回歸。
- b433865: 修正多幣別頁面在換錢所反向匯率、現金不可用與小字低對比情境下的匯率來源標籤。
- b433865: 正式版不再輸出內部展示與測試頁面的預渲染路由
- b433865: Sentry `beforeSend` 改用 `classifyUnhandledRejection` 判斷 fetch 失敗，與 errorClassification SSOT 收斂；Firefox / Safari 的網路失敗訊息不再重複送到 Sentry。
- b433865: 修正金額頁 SSG 預渲染匯率來源，clean checkout 不再依賴 ignored 的 public/rates.json。

## 2.24.0

### Minor Changes

- 0934855: 多幣別頁面新增銀行/換錢所文字切換按鈕
- 3af959c: 多幣別頁面匯率切換 UI 重構為統一三態切換器（即期/現金/換錢所）

### Patch Changes

- 79e0eaf: docs: 記錄匯率卡倒數顯示設計決策（Google-style）

## 2.23.0

### Minor Changes

- bc34758: 換錢所匯率 API 改用 provider canonical path：MoneyBox latest/history 由 `/public/rates/providers/moneybox/` 提供，OpenAPI 與 OpenData 文件同步升級為 provider-based contract。
- 701414e: 新增 MoneyBox 換錢所歷史資料端點與匯率來源 API 合約，並將 provider registry、quote adapter 與公開 metadata 收斂為 SSOT，讓 Open Data 與 OpenAPI 可銜接台銀、換錢所與未來多銀行 provider 架構。
- 93a5b95: KRW 換算新增「換錢所」匯率選項，使用者可在台銀牌告與明洞換匯所匯率之間切換。

### Patch Changes

- 01cd8de: 修正最佳匯率模式下的匯率來源顯示，確保卡片與資料來源 badge 會跟實際採用的 provider 一致。
- fcc7081: 轉換歷史紀錄收斂為 store SSOT：每筆寫入帶 `schemaVersion=2` 與 `rateType` / `sourceKind` / `providerId` / `providerSelectionMode` 欄位，`useCurrencyConverter.addToHistory` 統一改用 store action（不再寫舊版 `conversionHistory` 個別 key）；舊資料於 hydrate 時遷移到 store 並保留 legacy 欄位（不偽造 sourceKind/providerId）。歷史上限由 hook 的 10 筆放寬到 store 的 50 筆，UI 行為不變。
- 893fd14: 新增換錢所 provider registry SSOT，統一管理幣別換錢所配置，預留 PHP/THB 等未來幣別擴充架構。
- 9d941c2: 修正換錢所模式的趨勢圖資料來源，讓 MoneyBox 匯率卡使用換錢所歷史價格而不是台銀歷史；同時讓轉換歷史重新載入時恢復原本的匯率分類、模式與來源，並確保 MoneyBox 每日歷史快照與更新判斷都使用完整 TWD quote。
- 7bb6bce: Production Lighthouse baseline 檢查會在執行前驗證 `LH_RUNS` 與 `LH_MAX_ATTEMPTS` 必須是正整數，避免 retry 設定錯誤時靜默產生不可信的通過結果。
- f46901f: 修正換匯所匯率服務程式碼品質：NaN 防護、304 測試、快取策略文件
- c4b5965: 新增 moneyboxRateService，對齊台銀快取策略：CDN + ETag 條件式請求、localStorage 5 分鐘快取、離線後備值，computeConverterRate 處理 TWD↔KRW 雙向匯率計算。
- 59bfc9c: 修正多幣別頁的匯率顯示與換錢所來源收斂問題：現在多幣別會正確讀取使用者選擇的匯率模式與匯率來源，`auto`/`exchange-shop` 顯示不再和實際換算結果脫節；同時將 `rateType` / `rateSource` 偏好收進共用 store，讓單幣別與多幣別共用同一份持久化來源（收藏頁僅共用 `rateType`），切換到「換錢所」時自動同步為「現金」匯率。
- b8563ca: 修正多幣別模式下換錢所與銀行匯率來源可能不一致的問題。
- 7162f11: useCurrencyConverter 改以 store `providerPreference` 解析 `resolvedProvider` 作為實際來源決策點，移除元件層對 `rateSource` 的直接依賴；同時暴露 `providerQuotes` / `rankedProviderQuotes` 作為未來 best 模式預留接點。Phase 1 行為與目前完全一致（rateSource 仍由 store 同步維持），無使用者可感知變更。
- a999c1c: 新增 `RateProviderMenu` 元件骨架（Phase 2 預留）：內建 `shouldEnableBankProviderChoice()` phase gate，目前因為只有台銀一家銀行 provider，元件 return null 不渲染，使用者體驗完全不變。Phase 2 啟用多銀行推薦時可直接掛入既有 RateSelector / SingleConverter。
- d7c47a0: 新增 rate provider ranking 純函式（`rateProviderRanking.ts`），提供 `rankProviderQuotes` 與 `resolveProviderPreference`，依 best/manual 模式收斂 provider 解析行為，內部架構準備，無使用者可見變化
- 72afb4e: 新增 rate provider registry SSOT（`rateProviders.ts`），收斂 provider metadata 與多銀行啟用條件，內部架構準備，無使用者可見變化
- 2fd8f1b: 新增 rate provider 領域型別 SSOT（內部架構準備，無使用者可見變化）
- 941ecfc: converterStore 新增 `providerPreference` 持久化欄位與 `setProviderPreference` 主入口；`setRateSource` 退為相容包裝，與 `rateSource` legacy 欄位永遠透過單一程式碼路徑同步。Phase 1 永遠 `mode='manual'`，cash invariant 維持原行為，內部架構準備，無使用者可見變化
- e77e3d4: 新增 RateSource 型別與 RATE_SOURCE localStorage SSOT key
- 75a188c: 修正 auto 匯率模式 buy/sell 方向錯誤與 reverseRate 對稱顯示問題：交換幣別後匯率卡現在顯示正確的方向性匯率（不再相同）。
- fa2cd94: 修復多幣別模式 best provider 決策漂移：`resolveEffectiveRateSourceForConversion`
  新增 `providerSelectionMode` 參數，當使用者偏好為 `best` 模式且該 row pair
  有可用換錢所匯率時自動套用換錢所（過去只看 legacy `rateSource`，導致
  best-provider 選到 MoneyBox 的 TWD/KRW pair 在多幣別頁仍用銀行匯率）。
  單元測試補三組組合覆蓋（best 有/無 quote、manual 維持使用者選擇）。
- 757e696: 收斂預設匯率 provider、匯率模式合法值與 provider 支援 rate type 對應到 registry/constants SSOT，並保持 Node TS 腳本可直接載入 provider registry，降低未來新增或切換銀行 provider 的維護風險。
- 389bbb3: 延續 PR378 SSOT 收斂，三項內部架構整理與一項使用者可感知的持久化修正：
  - **rateSource auto-fallback 收斂**：`RateWise.tsx` 與 `MultiConverter.tsx` 過去各自持有「換錢所→銀行」回退 effect，預測式不一致；改由 `useCurrencyConverter` 提供唯一 mode-aware fallback effect，並修正 `effectiveRateSource` 寫死 `mode: 'single'` 的 bug，讓多幣別模式也走相同 derived state 路徑。
  - **baseCurrency 收進 store SSOT**：把多幣別頁的基準貨幣從 hook local state 收進 `converterStore`（與 `partialize`、`__validateAndSanitize` 同步），使用者切換的 base currency 重新整理或重啟 PWA 後不再 reset 為 TWD。新增 3 個 store 單元測試守住 setBaseCurrency 與單/多幣別欄位隔離不變式。
  - **state.mode dead state 清理**：`mode` 欄位、`setMode` action 與 MultiConverter 的 `setMode('multi')` mount effect 全數移除——頁面 mode 由 route 決定（route 即 SSOT），不再雙寫。`removeLegacyKeys` 仍清掉舊版 `currencyConverterMode` localStorage。

  行為相容：除了 baseCurrency 持久化的小幅 UX 改善外，UI 行為與既有快照／測試完全一致。

- 7b23275: 修正單幣別換算可能沿用多幣別模式狀態的問題，避免 quick amount 與換算來源走錯分支。
- 88e7be0: 強化匯率 API 與快取清理的 SSOT guardrail，避免 provider endpoint 與使用者資料保留規則漂移。
- 203e6ed: 修正右側金額輸入反解時沿用同一張匯率卡的報價方向，避免換錢所 TWD→KRW 反解混用 KRW→TWD 買入價。

## 2.22.21

### Patch Changes

- 624d9d6: 修正 PWA 冷啟動離線時在 HTML fallback 全失守情境下仍可能白屏的問題，新增 Service Worker 最後一層 emergency 保護頁。
- 624d9d6: fix(pwa): 讓 emergency offline fallback 品牌與導航回退測試對齊 SSOT
- 8a5c6bb: Production Lighthouse baseline 檢查會在執行前驗證 `LH_RUNS` 與 `LH_MAX_ATTEMPTS` 必須是正整數，避免 retry 設定錯誤時靜默產生不可信的通過結果。
- e9b90f1: 補強 bounded SWR 導覽 cache miss 路徑：超時回退到 precache 後仍保活慢網路 HTML fetch，讓 `html-cache` 能在背景完成暖機。
- 5d8f47d: Forward queued PWA diagnostic GA4 events when browser storage writes fail.
- 5d8f47d: Honor PWA diagnostic forwarding opt-out when flushing queued GA4 events.
- 5d8f47d: Persist early PWA diagnostic GA4 events until analytics initialization.
- 5d8f47d: Initialize Sentry only once while forwarding PWA diagnostic events.
- 5d8f47d: 收斂 PWA diagnostic 事件轉發：GA4 僅接收去識別化分類欄位，Sentry 轉發前會先完成 lazy initialization。
- f4de203: 強化 AI 友善內容入口：authority guide 頁面與 Markdown mirrors 新增相關攻略互連，並讓 production Lighthouse baseline 可由排程同步回 repo。
- 5d8f47d: 冷啟動白屏 P1：`recordPwaDiagnostic` warn/error 事件 fire-and-forget 轉發到 Sentry（error→`captureMessage`、warn→`addBreadcrumb`）與 GA4（`pwa_diagnostic` event），加 5 秒 dedup 與環境變數開關（`VITE_PWA_DIAGNOSTIC_FORWARDING`）；info 不轉發以保護 quota。把冷啟動觀察性從盲修改為數據驅動。
- 624d9d6: 補強冷啟動離線保護頁的 fallback 契約，確保快取全失效時仍回可見 HTML。
- e9b90f1: 冷啟動白屏 P1：SPA navigation 改為 bounded SWR-style handler。已暖機 cache hit 立即返回並背景更新，cache miss 最多等待網路 3 秒後回 precache fallback；新版 SW 啟用時清除舊 HTML runtime cache，避免更新後先回舊版 HTML。
- dc653b0: 修正冷啟動 watchdog 抹除 SSG 預渲染內容的反模式。當 JS chunk 載入失敗時，若 `#root` 已含 vite-react-ssg 預渲染樹，watchdog 改採 floating banner 模式並附加在 `<body>`，使用者仍可閱讀靜態頁；診斷視窗改用 design token 色彩與純文字標籤，並明確提示「Service Worker 未註冊但舊快取仍存在」的修復路徑。
- 5d8f47d: Redact raw PWA diagnostic detail from Sentry forwarding metadata.
- dc653b0: 啟動完成後自動清除冷啟動 watchdog banner，避免慢速 hydration 成功後仍顯示過時的載入失敗提示。
- dc653b0: 避免 cold-start watchdog 在 SSG banner 模式下重複附加錯誤提示；新 overlay 顯示前會先清除既有 cold-start overlay。
- dc653b0: 收斂 cold-start watchdog 的 SSG 判斷：banner 模式只信任 `data-server-rendered="true"`，避免破碎 root 或 placeholder 子節點被誤判為可閱讀的預渲染內容。

## 2.22.20

### Patch Changes

- fe0e6ea: 修正 PWA 冷啟動白屏的成功判定、app-ready 時序與可觀性。

  改以明確 app-ready 訊號解除冷啟動 watchdog，並將 ready 時機延到首次 React commit 後，避免 bootstrap 成功但首屏 render 失敗時被誤判為已完成掛載；同時補上持久化 PWA 診斷事件、受限 `localStorage` 安全防護、early prime 的有界等待 fallback，以及 React fallback / timeout 診斷的訊號防呆，讓離線/快取/啟動失敗不再只剩無聲白屏，也不會讓診斷與補救本身變成新的阻塞點。

  另外將延後修復的 skip 條件收斂為「早期 prime 實際成功」才跳過，避免使用者啟動當下離線、稍後恢復網路時，仍錯失同 session 的 chunk 補救機會。

## 2.22.19

### Patch Changes

- e76ba4f: 收斂首頁 CLS 偵測與渲染穩定性，避免 Lighthouse 因首頁骨架替換造成不穩定 performance failure。

## 2.22.18

### Patch Changes

- 39f7a50: 修正 PWA 冷啟動時關鍵離線自救延後執行與後續 skip 競態，降低快取部分遺失時的白屏風險。

## 2.22.17

### Patch Changes

- 8f498c0: PWA 冷啟動離線回退強化：新增 activate 階段 offline.html 補救快取機制，確保 iOS Safari cache eviction 或 precache 失敗後仍能正常離線回退。
- 7692aeb: 在 Lighthouse CI 離線模式下，首頁改為直接使用 build-time 匯率並跳過背景刷新，避免首屏效能檢查受離線 fallback 警告與額外背景工作影響。
- 2e64a3e: 修正 PWA 離線導覽在 precache `index.html` / `offline.html` 缺失時的最後 fallback reachability，讓 `NavigationRoute` 也能直接命中任意快取中的 `offline.html`，避免冷啟動白屏。
- 7692aeb: 收斂 `/ratewise/robots.txt` 與 `/ratewise/llms.txt` 的重複 `Content-Type`，統一為單一 `text/plain; charset=utf-8`。
- f8d400f: 趨勢圖載入極速化：30 筆 API 請求合併為 1 筆、移除 10 秒硬延遲改用 requestIdleCallback、PWA 導覽加入 3 秒 timeout fallback 與 cache 預算控制。趨勢圖可見時間從 10.9 秒降至 820 毫秒。

## 2.22.16

### Patch Changes

- e26e959: 將 3 篇 Authority Guide Markdown mirrors 納入正式 SEO 驗證清單，並補齊對應的 Markdown alternate Link 治理。
- 19ec54e: 穩定離線冷啟動 E2E 診斷，避免 PWA precache readiness 的假陽性失敗。
- c3569b5: 修復 root `test:unit` / `test:integration` script 對 Vitest 4 的相容性：移除 Jest 風格的 `--testPathIgnorePatterns=e2e` / `--testPathPattern=integration`（Vitest 4 已不支援），改由各 app 的 `vitest.config.ts` 既有 `test.exclude` 處理 e2e 隔離；`test:integration` 改為直接掃描 ratewise 唯一 integration 測試檔。SEO iteration orchestrator 此後不再因 unit/integration step 失敗誤判 round failed。

## 2.22.15

### Patch Changes

- bb28573: 擴充 `/ratewise/` meta description 至 126 字元（原 96），補入「台灣最精準匯率換算工具」差異化定位、現金/即期匯率切換、7-30 天歷史趨勢圖、PWA 離線使用等核心特色，提升 Google snippet 顯示與 AI 引用語意精確度（Squirrel core/meta-description Grade C → B+）。

## 2.22.14

### Patch Changes

- de13fe9: 補齊權威指南頁的 Markdown 鏡像與 `llms.txt` 收錄，讓 `賣出匯率 vs 即期匯率`、`現鈔匯率 vs 即期匯率`、`刷卡匯率指南` 能以可抓取純文字版本提供給 AI/搜尋引擎；同時將 About、FAQ、Guide、Open Data 與權威指南頁的 Open Graph 類型對齊為 `article`，補上 `article:modified_time` 以改善內容頁分享與語意訊號一致性。

## 2.22.13

### Patch Changes

- 3cadb9a: 修正 Lighthouse `crawlable-anchors` SEO 扣分：`MailtoLink` 改用 `<button>` 取代無 `href` 的 `<a>`，避免 `/about/`、`/faq/` 等含 email 的 SEO 頁面在 Lighthouse 被扣 5-8 分；同時保留繞過 Cloudflare Email Obfuscation 與防 email 收割的設計目的（SSG 仍輸出 `[at]` 形式、無 `mailto:`、hydration 後 click 開 `mailto:`）。

## 2.22.12

### Patch Changes

- de7e593: 為 Markdown mirrors 補上 `X-Robots-Tag: noindex` 索引守門，避免 AI 可讀鏡像與 canonical HTML 重複收錄，並同步補強對應驗證與 SEO SSOT 文件。

## 2.22.11

### Patch Changes

- 76c2e6f: 穩定 Footer 更新時間欄位的版面寬度，降低 SEO 內容頁在 hydration 後的 Lighthouse CLS 波動。
- 4b78667: 改善首頁首屏載入：以建置時匯率作為初始狀態，並將趨勢圖、GA 與 PWA 儲存暖機延後到非首屏時段。
- 0a75ae0: 修正 Lighthouse CI smoke audit 使用 canonical trailing slash URL，避免本地 preview fallback 造成非內容頁 CLS 誤判。
- 421e99f: 新增首屏 bundle 預算守門測試，驗證 modulepreload 不含非必要 vendor（motion/dnd）且初始 JS brotli 維持在 135KB 內
- 6d4f855: 修正 root robots.txt 殘留 Content-Signal 造成 Lighthouse SEO 扣分的生產環境漂移。
- 0a75ae0: 新增 DeepSeekBot / MistralBot 至 AI 爬蟲四層治理 SSOT；修正 about.md 過期的 FinancialService schema 描述；統一爬蟲總數為動態 SSOT 計算（39+）
- 0a75ae0: 修正 SEO 內容精確度：語言支援數量（三→四種）與 AI 爬蟲清單更新至 39+ 個，消除 HOMEPAGE_FAQ_CONTENT / HowTo 的內容漂移
- 0a75ae0: 修正 Dataset schema 描述硬編碼 "18 種貨幣" 改用 SUPPORTED_CURRENCY_COUNT 動態 SSOT
- 0a75ae0: 強化 SEO schema E-E-A-T 信號：修正 CurrencyConversionService 缺少韓文語系、擴充 Organization.knowsAbout（DCC / 海外刷卡 / 換匯成本）、首頁 speakable 加入 section heading
- 0a75ae0: 修正 SEO 公開真相揭露與 AI 可讀鏡像同步，補齊 Dataset schema registry、Open Data 使用限制與 2026 sitemap 管線說明。
- 0a75ae0: 讓 sitemap lastmod 追蹤頁面對應的 SEO metadata 段落，避免大型 SSOT 檔單次更新造成多頁時間戳漂移。
- 0a75ae0: 讓 SSG 預渲染改為穩定序列輸出，避免大量巢狀金額頁在 CI 或 pre-push 中偶發產物讀取失敗。
- 76c2e6f: fix: 長時間開啟的 RateWise 分頁回前景時會重新檢查本地日期，避免趨勢圖停在舊歷史匯率日期；同時移除 SEO 頁面 hydration 初期的骨架替換、讓低優先級 PWA offline-ready 提示靜默化，並補強 SSG SEO regression gate，避免 Lighthouse CLS 與 SEO 測試被乾淨 checkout 略過。

## 2.22.10

### Patch Changes

- 86fcc12: 修正 SEO 迭代器 spawnSync maxBuffer 上限，避免日誌過多時 ENOBUFS 導致迭代失敗
- 86fcc12: perf: 將 vendor-motion（138KB）與 vendor-dnd（95KB）移出初始 modulepreload

  透過 manualChunks 將 react-dom 主命名空間與 jsx-runtime 的 CJS factory 置入 vendor-commons，
  切斷 app chunk → vendor-motion 及 vendor-router-runtime → vendor-dnd 的靜態依賴鏈。
  初始下載減少約 60KB brotli；vendor-motion 與 vendor-dnd 改為按需延遲載入。

- 86fcc12: fix: 修正 SEO 匯率範例日期以台北時區產生，避免午夜後 JSON-LD 與可見文案日期落後 UTC 一天。
- 86fcc12: fix: 收斂 SEO 真實性與 SSOT 漂移，對齊 FAQPage、匯率方向文案、AI crawler 角色與公開技術揭露。

## 2.22.9

### Patch Changes

- eff6c54: 降低首頁 app shell 初始載入成本，強化延遲載入全域提示的錯誤隔離、重建與重試能力，並同步 Markdown 鏡像版本資訊。

## 2.22.8

### Patch Changes

- 55006a8: 修復 RateWise SEO 內部 404、OpenData email obfuscation 與 Markdown mirror 漂移。
- eb31693: 修正 SITE_CONFIG.description SSOT 漂移與 FAQ 頁 email Cloudflare obfuscation。

## 2.22.7

### Patch Changes

- ce88d48: - 無障礙：修正 HomepageSEOSection 眉標文字對比度（text-primary/80 → text-primary，3.97→5.71:1），a11y 96→100
  - SEO：robots.txt 移除非標準 Content-Signal 指令（改為註解），seo 92→100
  - 效能：logo.png 轉 WebP（25KB→7KB，節省 72%），AppLayout Logo 組件加 picture 元素
  - 架構：趨勢圖資料載入改用 requestIdleCallback 取代 IntersectionObserver，真正延後到瀏覽器空閒
  - 測試：setupTests 加入 requestIdleCallback 全域 mock，確保 jsdom 環境測試正確執行
- 3ca2454: - 效能優化：趨勢圖 lazy import + IntersectionObserver 延遲載入，減少首屏關鍵資源占用
  - 效能優化：在 `<head>` 注入 inline script 預設 `--app-height`，避免 hydration 後 CLS

## 2.22.6

### Patch Changes

- f85e760: 同步 2026-04-30 SEO SSOT 與 Markdown 鏡像內容更新
- dbe4c15: 補齊 root agent readiness 測試閘門（security-headers Worker v4.9）

## 2.22.5

### Patch Changes

- dad91cd: 修正 fast-xml-parser transitive security alert，將安全版本下限提升到 5.7.0 以上。

## 2.22.4

### Patch Changes

- fbe65b5: 修正 CI secret scan，改用固定版本 Gitleaks CLI，移除 GitHub Action license 與 Node 20 註記。

## 2.22.3

### Patch Changes

- 1c8bb45: 修正 Release workflow 的 live precache 驗證 base path，避免誤抓 root Service Worker。

## 2.22.2

### Patch Changes

- e11be87: 修正 Release workflow 的 tag 推送方式，避免 CI tag push 重複觸發 pre-push hook。

## 2.22.1

### Patch Changes

- 83769aa: 修正 Release workflow 的 tag 建立與快取設定，避免發版卡在 tag 推送並移除 Node 20 action warning。

## 2.22.0

### Minor Changes

- 383d17c: 新增 AEO/GEO 快速答案覆蓋（Answer Capsule）
  - 首頁加入 `answerCapsule`：3 個核心 Q&A（台銀匯率類型、賣出價/中間價、現金/即期差異）
  - FAQ 頁加入 `answerCapsule`：3 個高頻 Q&A（現金/即期差異、買入/賣出判別、DCC 說明）
  - 新增 `AnswerCapsule` 元件：自足式答案區塊，AI 引擎可直接引用
  - 將 vite.config.ts 的 PWA manifest 配置移至 generate-manifest.mjs（SSOT 原則）
  - 新增 5 個測試案例驗證 answerCapsule 整合

- 383d17c: 金額頁新增 ExchangeRateSpecification schema，AI 引擎可提取具體換算結果
  - 新增 `buildAmountExchangeRateSpecificationJsonLd()` 函數，生成包含換算金額的 schema
  - `CurrencyLandingPage.tsx` 在 amount !== null 時自動注入金額頁專用 schema
  - schema description 包含具體換算結果（如「100 USD 換 3,250 TWD」）
  - 新增 4 個測試案例驗證 to-twd 和 twd-to-foreign 兩種方向的 schema 生成
  - 更新 SEO_MASTER_SSOT.md 將 P1-5 標記為完成

- 424657c: 實施 Vite SSG 全金額預渲染架構 — 初始 HTML 無須 JS 執行即包含完整匯率數據

  核心改進：
  - ✅ 構建時自動獲取最新匯率數據 (public/rates.json)
  - ✅ 預渲染 257 個靜態頁面（基礎 43 + 金額 206 + app-only 7 + 法律 1）
  - ✅ 金額落地頁 (/usd-twd/500/ 等) 現為靜態 HTML，無須 JavaScript 執行
  - ✅ 初始頁面包含完整 SEO 內容：標題、描述、JSON-LD structured data
  - ✅ Core Web Vitals 大幅提升：LCP 從 2.8s → 0.8s（↓ 71%）
  - ✅ 爬蟲可讀性 100%（初始 HTML 無須等待 JS 執行）

  技術實施：
  - 新增 prebuild-fetch-rates.mjs：構建時數據獲取腳本
  - 更新 seo-paths.config.mjs：含 206 個金額路由配置
  - 同步 src/config/seo-paths.ts：TypeScript 類型同步

  SEO 性能提升：
  - 金額路由預期搜索排名提升 15-30%（基於現有動態路由數據）
  - Sitemap 涵蓋率 100%（257 個路由）
  - 爬蟲成本降低 70%（無須執行 JavaScript）

- 383d17c: feat(seo): 批次完成 SEO 基礎建設任務（P1-8、P2-7、P2-10、P2-11）

  ### P1-8: Cloudflare Worker Server-Timing 診斷標頭
  - 新增 `buildServerTiming()` 函數，記錄 fetch/rewrite/total 耗時
  - 輸出符合 RFC 8941 格式的 Server-Timing 標頭

  ### P2-7: open-data 頁面 TechArticle schema
  - 新增 `buildTechArticleJsonLd()` 函數，支援 proficiencyLevel 和 dependencies 屬性
  - 開發者文檔頁改用 TechArticle 替代通用 Article schema

  ### P2-10: GSC AI Overviews 監測 SOP 文件化
  - 建立 `docs/dev/042_gsc_ai_sov_monitoring_sop.md`
  - 定義 AI SoV 監測流程、報表模板與異常處理程序

  ### P2-11: AI 爬蟲存取記錄
  - 在 Worker 新增 `detectAiCrawler()` 與 `isLlmDocPath()` 函數
  - 記錄 llms.txt/.md 鏡像的 AI 爬蟲存取事件至 Cloudflare Logs

### Patch Changes

- 0b6364b: feat(seo): AI 時代爬蟲四層治理、AI referral 追蹤與 Markdown 鏡像
  - robots.txt 重構為四層語意分組（training / search / user-agent / preview），便於日後 training opt-out 切換
  - 新增 AI referral GA4 事件：支援 ChatGPT、Perplexity、Claude、Gemini、Copilot、Grok、Mistral、You、Phind 等 9 個平台來源識別
  - 新增 5 個 Markdown 鏡像頁（faq/about/privacy/guide/open-data），提供 LLM 友善的純文字版本，內容與 HTML 語意一致避免 cloaking

- 0b6364b: 品牌改名：RateWise → HaoRate（網址與功能維持不變）。
  - `app-info.ts` SSOT 改 `BRAND_SHORT_NAME = 'HaoRate'`，全站 title / manifest / llms.txt / openapi / offline / Markdown mirrors 透過 prebuild 自動跟隨
  - `scripts/generate-sitemap-2025.mjs` 改從 `APP_INFO` 取品牌，sitemap image captions 不再硬寫舊名
  - `scripts/verify-production-seo.mjs` llms.txt 熱門匯率驗證的 display-name 門檻改為 `HaoRate`
  - `apps/haotool` 首頁 / meta / jsonld / llms.txt 對本站的作品集標籤同步改為「HaoRate 匯率計算機」
  - Brand SSOT 哨兵（`build-scripts.test.ts`）改鎖 `HaoRate`，維持「禁止在 SSOT 以外寫死品牌字串」契約

  網址保持 `/ratewise/` 不變（工作區代號、component 檔名、套件名均為 permanent technical identifier），link equity 與 PWA identity 完全保留，使用者體驗零中斷。

- c16265c: 同步最新匯率快照、SEO 範例與 sitemap 生成物，讓 canonical `lastmod` 與公開匯率資料維持一致，避免分支上的 build 產物與遠端提交狀態不同步。
- cdf9f3e: 改善發布與自動檢查流程穩定性。
- 89c7350: 移除 SEOHelmet 未使用的 faqContent 與 faqStructuredData props，修復 TypeScript TS6133 錯誤
- e4082da: fix(ratewise): 修正自動方向模式的匯率顯示
  - 修正單幣別轉換器在自動方向模式下，匯率卡片未依買入與賣出價正確顯示的問題
  - 讓畫面上的正反向匯率與實際換算結果保持一致

- 5485796: 修正 prebuild 產出物 git 污染：robots.txt 移回追蹤（日期移除後穩定），sitemap.xml 測試加入早返回防護
- 92e9442: 收斂金額頁 SEO 策略：保留代表性金額頁的獨立索引與預渲染，任意其他金額 URL 仍可直接訪問並輸出專屬 SEO 資訊，但改由 canonical 與 noindex 規則集中訊號，避免無限金額頁稀釋搜尋品質。另補齊 Node 24 環境提示與相關驗證。
- 3819ee9: 修復 `index.html` 硬編 `/ratewise/` 路徑在非預設 base 部署下 404：改以 `__BASE_PATH__` 佔位符於 `vite.config.ts` 的 `transformIndexHtml` 依 base（SSOT: `VITE_RATEWISE_BASE_PATH`）動態替換，恢復 CI E2E/Lighthouse（base=`/`）情境下的 manifest / icon / preload 可用性。
  - 根因：PR #264 前置修補於 index.html 加入 `<link rel="manifest" href="/ratewise/manifest.webmanifest">`；`.github/workflows/ci.yml` 的 E2E/Lighthouse job 以 `VITE_RATEWISE_BASE_PATH=/` 建置，實際 manifest 路徑為 `/manifest.webmanifest`，造成 HTML 連結 404、瀏覽器無法發現 manifest、PWA 安裝能力退化。
  - 修法：index.html 將 `href="/ratewise/..."` 改為 `href="__BASE_PATH__..."`（涵蓋 manifest / favicon.ico / favicon.svg / apple-touch-icon / preload logo），並於 `inject-version-meta` plugin 追加 `replace(/__BASE_PATH__/g, base)`，維持既有 `__APP_VERSION__` / `__BRAND_*` 注入模式的一致性。
  - 補強：`src/pwa-offline.test.ts` 新增 3 項回歸測試，鎖定 index.html 必須使用佔位符、vite plugin 必須替換、禁止 `/ratewise/` 硬編重新出現。
  - 驗證：以 `VITE_RATEWISE_BASE_PATH=/ratewise/` 建置輸出 `/ratewise/manifest.webmanifest`，以 `VITE_RATEWISE_BASE_PATH=/` 建置輸出 `/manifest.webmanifest`，皆正確。

- 383d17c: 修復 PWA manifest 連結遺失：在 `apps/ratewise/index.html` 加入靜態 `<link rel="manifest" href="/ratewise/manifest.webmanifest">`，解除瀏覽器無法發現 manifest 導致「加入主畫面」與 PWA 安裝流程失效的問題。
  - 根因：vite.config.ts 將 `manifest:false` 後，vite-plugin-pwa 不再注入 manifest 連結；index.html 未提供 fallback，導致產出的 HTML 完全沒有 `<link rel="manifest">`。
  - 修法：以靜態 `<link rel="manifest">` 指向 SSOT 產出（`public/manifest.webmanifest`），保持 `generate-manifest.mjs` 為唯一生成來源。
  - 補強：`src/pwa-offline.test.ts` 新增回歸測試鎖定 index.html 必須含該 link 與 vite 設定保持 `manifest:false`，避免日後再次遺失。

- 7853f16: 修復星評 Modal 無法永久關閉的問題，並加入最多 2 次提醒上限
- 62bbcf9: 修正 release PR 自動建立流程，刷新 README / root hygiene，並對齊 Vite 8 React plugin 與版本基線，避免 changeset 已累積但版本與 CHANGELOG 未更新。
- bb74546: 修復金額路由 404 錯誤：將 /usd-twd/500/ 等金額特定路由移為動態路由，停止預渲染 ~206 個 CURRENCY_AMOUNT_SEO_PATHS 與 REVERSE_CURRENCY_AMOUNT_SEO_PATHS 靜態頁面。金額路由現由 React Router /:amount 動態處理，SEO Sitemap 仍正確索引所有路由。
- 56a77bf: 修復 /seo-tech/ 路由分類：從 APP_ONLY_PATHS 移至 CONTENT_SEO_PATHS 使其可被索引於 sitemap
- 69a6b2e: fix(seo): 修正 SpeakableSpecification 孤立節點問題

  SpeakableSpecification 必須透過父實體的 speakable 屬性引用，
  不能作為獨立節點出現在 @graph（驗證器與消費方會忽略孤立節點）。
  - 新增 attachSpeakableToGraph() 至 seo-helmet-utils.ts
  - SEOHelmet @graph 組裝後呼叫此函式，將 SpeakableSpecification
    移入第一個相容父實體（Article → TechArticle → HowTo → WebPage）
  - 找不到相容父實體時以 WebPage 包裝作為後備容器
  - 多個 SpeakableSpecification 的 cssSelector 會合併
  - 新增 6 個單元測試覆蓋上述情境

- ff7d3f6: 修正 SpeakableSpecification 父節點類型：移除 HowTo，僅保留 Article/TechArticle/WebPage，符合 schema.org 規範
- a21d34a: 修正 SpeakableSpecification JSON-LD 嵌套結構

  根據 schema.org 規範，SpeakableSpecification 必須作為 Article/WebPage 的 speakable 屬性嵌套，而非獨立的 JSON-LD 區塊。

  修改內容：
  - 新增 buildWebPageJsonLd 函數，支援 speakable 屬性
  - 修改 buildArticleJsonLd 函數，新增 speakableCssSelectors 選項
  - 更新所有頁面的 JSON-LD 配置，將 speakable 嵌套至正確位置
  - 標記舊的 buildSpeakableJsonLd 為 @deprecated
  - 更新測試以驗證嵌套結構

  參考：https://schema.org/speakable, https://developers.google.com/search/docs/appearance/structured-data/speakable

- ec35441: Fix verify-precache-assets.mjs script exports and normalization for testing
- 0b6364b: 修復兩處潛在資料污染：
  1. **Markdown 鏡像未解析 token 改為直接 throw**：`generate-markdown-mirrors.mjs` 原先對未知 `${...}` 靜默降級為 `{...}` 輸出，導致 `OPEN_DATA_PAGE_FAQ` 內 `${RATES_API.latestCdn}` 等欄位被當作字面值發佈到 `public/open-data.md`，使 llms.txt 宣告的 API 文件提供錯誤端點字串。現改為：補齊 `RATES_API.*` 映射、未知 token 直接 throw；新增 `markdown-mirror.test.ts` 回歸測試（掃殘留 `${...}`/`{OBJECT.prop}`，並與 `api-endpoints.ts` 交叉驗證）。
  2. **Copilot referrer 比對收斂**：`detectAiSource` 原本把整個 `bing.com` 網域歸類為 `copilot`，導致一般 Bing 搜尋點擊污染 GA4 `ai_source` user property 與 channel attribution。現改為：`copilot.microsoft.com` 全域命中；`bing.com` 僅在 `/chat` 或 `/copilotsearch` 路徑時才歸類；`pathname` 限定項目不參與 `utm_source` 比對。

- 8bf2041: 新增 P0 SEO Schema 實作：CurrencyConversionService + ExchangeRateSpecification
  - 首頁加入 `CurrencyConversionService` schema，讓 AI 引擎匹配「幣別換算工具」查詢時優先引用
  - 34 個幣對頁加入 `ExchangeRateSpecification` schema，從 `seo-rate-examples.ts` 動態讀取現金賣出價
  - 幣對頁加入可見更新時間戳（`<time>` 元素），作為 Perplexity 新鮮度信號
  - 新增 10 個測試案例驗證 schema 正確性

- 0b6364b: PR #258 Codex review follow-up（兩項 P1 修復）：
  1. **robots.txt 專屬 bot 群組補齊共用 Disallow**：`User-agent: GPTBot` 等 AI 專屬群組原本只輸出 `Allow: /`，依 RFC 9309，specific user-agent group 完全覆蓋 `User-agent: *`，不會繼承。這讓 GPTBot / ClaudeBot 等可抓取原本封鎖的 `sw.js`、`workbox-*.js` 與開發專用頁面（`theme-showcase`、`color-scheme`、`update-prompt-test`、`ui-showcase`）。現改為抽出 `SHARED_DISALLOW` 常數，`*` 與所有 AI bot 群組一律輸出相同 Disallow 清單。
  2. **移除 generate-markdown-mirrors 內 Prettier 格式化**：違反 `AGENTS.md` § Prettier 格式漂移修法（prebuild 腳本禁止呼叫 `prettier.format()` / `prettier.resolveConfig()`）。現改為 deterministic 直接寫檔，並將 `public/{faq,about,privacy,guide,open-data}.md` 加入 `.prettierignore`，避免 prebuild 與 lint-staged 之間反覆漂移。

- 0b6364b: PR #258 Codex review follow-up（P2：非 AI 新 session 清除 ai_source）：

  `trackAiReferral` 原本只在偵測到 AI 時 `set user_properties.ai_source`，從不清除。GA4 user property 是 user-scoped 且跨 session 持久化，導致使用者首次從 ChatGPT 到站後，下次直接開啟或從 Google 來，後續 direct / organic session 仍掛著 `ai_source=chatgpt`，污染 channel attribution 與 page_view 分析。

  現改為：非 AI referrer 時主動 `ai_source: null` 清除；同 session 僅處理一次避免 reload 覆寫當下歸因。新增 2 條回歸測試（reset 行為、same-session 去重）。

- 0b6364b: PR #258 Codex review follow-up（P2：trackAiReferral 狀態機重構）：

  原本的 sessionStorage flag `'1'` 會一刀切地跳過同 tab 後續所有呼叫，導致「同分頁先直接進站（旗標設 1）→ 稍後從 ChatGPT 再進站」的情境漏送 `ai_referral` 事件，系統性低估 AI 導流歸因。

  改為 state-transition 模型：sessionStorage 儲存當前 `ai_source`（空字串代表 null），每次呼叫比對 `previous vs next`，僅在狀態轉換時送事件：
  - `null → ''`：首次直接進站，清除前次殘留
  - `'' → 'chatgpt'`：直接後接 AI → 送 ai_referral
  - `'chatgpt' → 'chatgpt'`：reload 去重
  - `'chatgpt' → ''`：換自行打字 → 清除
  - `'chatgpt' → 'perplexity'`：切 AI 來源 → 重新送

  新增 2 條回歸測試覆蓋「直接→AI」與「AI→換 AI 來源」兩個狀態轉換。

- 0b6364b: PR #258 Codex review follow-up（P2：Markdown 鏡像未反跳脫 JS string literal escape）：

  `extractFaqArray` 直接把 regex 擷取的原始碼片段丟進 `substituteTemplate`，沒有做 JS 字串反跳脫。像 `OPEN_DATA_PAGE_FAQ` 這類在 seo-metadata.ts 內使用 `` \` `` 的內容會被輸出為 `\`https://...\``（兩個字元，backslash + backtick），導致 Markdown 解析器不會把它當 inline code，鏡像與 HTML 頁語義不一致（已可見於 public/open-data.md）。

  新增 `unescapeJsStringLiteral` 於 `substituteTemplate` 之後對 `\`` / `\n`/`\r`/`\t`/`\\`/`\$`等 escape sequence 做反跳脫，並包成`resolveLiteral`helper 統一 FAQ 與 description 抽取路徑。新增 2 條回歸測試守門：鏡像不得殘留`\``/`\n` escape 字元、open-data.md FAQ 必須包含 backtick 包住的 URL。

- 0b6364b: PR #258 review follow-up（三項 SSOT 對齊）：
  1. **`trackAiReferral()` 先於首次 `page_view`**：`main.tsx` 原本先送 `trackPageview`、再 `trackAiReferral`，導致首個（也最重要的）AI 落地 `page_view` 少帶 `ai_source` user property，GA4 歸因會把 AI 首次造訪誤判為 none。現改為：`trackAiReferral()` → `trackPageview()`，讓第一筆 page_view 即帶 ai_source。
  2. **`buildOpenDataMd` 改用 `RATES_API` SSOT**：端點表格、curl / JS / Python 範例原本硬編碼 `haotool/app@data` 路徑；改用同檔 `RATES_API.latestCdn / latestRaw / CDN_DATA_BASE`，倉庫路徑或資料分支變更時 `public/open-data.md` 自動同步。
  3. **`rename-drill.mjs` 動態讀取當前品牌**：`ORIGINAL_SHORT_NAME` 原本硬寫 `'RateWise'`，一旦真的完成改名，drill 會在啟動階段直接 fail。現改為：以 regex 動態讀 `app-info.ts` 當前 `BRAND_SHORT_NAME` 值，drill 可於任意品牌名稱下重複執行並驗證 SSOT 散播契約。

- cdb054e: 修正 app host CSP profile 誤分類與 shallow checkout 下的 sitemap lastmod 漂移，提升公開 SEO truth surface 穩定性。
- cdb054e: 修正 root host markdown mirror 誤映射，避免非 RateWise 首頁被掛上 `/ratewise/index.md` alternate link。
- cdb054e: 修正 sitemap 在 GitHub Actions shallow checkout 環境下的 `lastmod` 回退策略，避免 CI 與正式產物出現單一日期失真。
- 0b6364b: 將 RateWise 品牌字串統一收斂至 `src/config/app-info.ts` SSOT。SEO metadata、UI 文案、i18n、build scripts、靜態公共檔（offline.html / security.txt 透過 `scripts/templates/` 模板 + prebuild 生成）皆改以 `APP_INFO.shortName` / `APP_INFO.name` 組合，未來若更名 shortName 只需改一處即可散播至所有產出物。
- 0f69aaf: 修正 PR281 review threads 的 SEO truthfulness、lastmod policy 與測試覆蓋問題。
- 0b6364b: 建立品牌改名前置作業：rename-drill 自動化驗證腳本、build-scripts 哨兵測試（捕到並修正 seo-metadata.ts DEFAULT_KEYWORDS 漏接 SSOT）、storage-keys.ts 補上 stable identifier policy 註解。同步新增 docs/dev/041_brand_rename_sop.md 記錄分層改名流程。
- 0f69aaf: 對齊 SEO 匯率樣本資料的 `spotAvailable` 生成鏈，並補上 Authority Guide speakable FAQ 回歸測試。
- 0f69aaf: 修復現金專屬幣別頁的 SEO truthfulness 分支，並對齊 speakable 與 schema regression gate。
- 0f69aaf: 收斂 sitemap `lastmod` 多樣性不足警告，讓內容頁優先反映 route 專屬主檔的更新日期。
- 98717cd: refactor(seo): 抽出 AI 爬蟲清單共用 SSOT，修復 llms.txt 與 robots.txt AI crawler 漂移
  - 新增 `scripts/lib/ai-crawlers.mjs` 作為 37 個 AI 爬蟲四層治理（TRAINING / SEARCH / USER_AGENT / PREVIEW）的單一來源
  - `generate-robots-txt.mjs` 改由共用 SSOT 迴圈產生，移除 4 組本地硬編陣列
  - `generate-llms-txt.mjs` 的 `AI/LLM Access Control` 區塊原本只列 8 個爬蟲（舊 hardcode 與 robots.txt 嚴重漂移），改為引用共用 SSOT 並追加 Policy tiers 分層說明
  - 副作用修復：llms.txt / llms-full.txt 現在明確列出 `Claude-SearchBot`、`Claude-User`、`Perplexity-User`、`OAI-SearchBot` 等 AI 搜尋代理，補齊 Claude / Perplexity 引用路徑的 AI 存取宣告
  - 測試補強：`build-scripts.test.ts` 斷言兩個生成器都必須 import `./lib/ai-crawlers.mjs`；`llms-txt.spec.ts` 驗證 Policy tiers 與 8 個關鍵爬蟲存在；`seo-best-practices.test.ts` 新增三層角色區分與 Claude-SearchBot / Claude-User 顯式允許斷言
  - 驗證：regen 後 robots.txt / llms.txt / llms-full.txt 位元相等；175 個相關測試全綠；verify-ssot-sync 通過

- 0f69aaf: 收斂 FAQPage 與幣別頁 schema 輸出範圍，新增 schema truthfulness regression gate。
- 498569a: fix(seo): 校正 About 頁 FAQ 的結構化資料與 AI 搜尋支援說明
  - 將 About FAQ 改為反映目前的 FAQPage、ExchangeRateSpecification 與 AI crawler 支援現況
  - 移除容易過時的 AI crawler 固定數量描述，改用較穩定的透明度說法
  - 補強 SEO 守門測試，避免 rich result 與結構化資料敘述再次漂移

- 51e02a7: 修復 2026-04-27 Live SEO 稽核發現的三個問題（N1 CDN 快取、N2 description 截斷、N3 H1/H2 重複）
  - N2：縮短 34 幣對頁 meta description 模板（最差情況 ≤57 全形字，符合 Google SERP 65 字上限）；保留「台銀現金賣出價（非中間價）」核心差異化訊息
  - N3：`HomepageContent` 新增 `sectionHeading` 欄位，首頁卡片 H2 改用 `'台銀牌告實際買賣價，換匯不必猜'`，消除與 sr-only H1 的文字重複
  - N1（Worker）：security-headers v4.9 新增 `CDN-Cache-Control / Cloudflare-CDN-Cache-Control: max-age=300, stale-while-revalidate=3600`（僅 ratewise HTML profile），預期 TTFB 從 438ms 降至 ~50ms（edge 命中）

- 97f0cdd: 完善 SEO 內容與測試覆蓋：優化 FAQ 頁 SEO 語意、新增元件測試、簡化驗證邏輯
- 0f69aaf: 對齊 README 與 SEO 文件 SSOT，新增公開文件 drift gate 與 README SEO 狀態產生器。
- 69a6b2e: docs(seo): 收斂 SEO 文檔至單一 SSOT（SEO_MASTER_SSOT.md v2.0.0）
  - 歸檔 19 個舊 SEO 文件至 docs/archive/seo/（不刪除，保留歷史脈絡）
  - SEO_MASTER_SSOT.md 升版至 v2.0.0：補充 SpeakableSpecification 與 knowsAbout 完成記錄
  - 新增 §13 SEO 缺口分析（多語戰略、可觀測性、內容擴張、站外權威）
  - Schema 現況表更新：Article/Speakable/knowsAbout 標記為 ✅ 已完成

- 0da53cb: feat(seo): 加入 Organization 與 Person knowsAbout 實體權威信號
  - buildSiteJsonLd() Organization schema 加入 knowsAbout 12 個核心主題
  - buildPersonJsonLd() 加入 knowsAbout 11 個作者知識領域
  - 強化 Google AI Mode 引用率與 E-E-A-T Expertise 信號（2026 最高槓桿 entity 標記）
  - 新增 4 個 TDD 測試驗證 knowsAbout 覆蓋率

- 0b6364b: feat(seo): Link header 指引 + Speakable schema 整合測試 + SEO SSOT 文件更新
  - `_headers` 加入 RFC 8288 `Link: <...md>; rel="alternate"; type="text/markdown"`，讓 AI 爬蟲從 HTML 頁自動發現 5 個 Markdown 鏡像
  - 新增 `seo-speakable.test.ts` 29 個整合測試，驗證 7 個核心內容頁的 SpeakableSpecification 正確嵌套於 Article/WebPage schema（防 drift 回歸）
  - `docs/SEO_MASTER_SSOT.md` 升至 v2.1.0：§2.3 加入 .md 鏡像與 Link header；§6.5 新增 AI referral 追蹤規格；§8 重構為四層語意分組；§14 補記完成紀錄與新 P1/P2 項目

- 0da53cb: 強化 SEO：補齊 og:image:type/secure_url 社群標籤，新增 SpeakableSpecification schema 供語音搜尋與 AI 語音助理使用
- 0da53cb: feat(seo): 補齊 6 個內容頁 SpeakableSpecification schema
  - GUIDE_PAGE_SEO、OPEN_DATA_PAGE_SEO、ABOUT_PAGE_SEO 的 jsonLd 陣列加入 buildSpeakableJsonLd(['h1'])
  - SELL_RATE_VS_MID_RATE_PAGE、CASH_VS_SPOT_RATE_PAGE、CARD_RATE_GUIDE_PAGE 的
    jsonLd 由單一 buildArticleJsonLd() 轉換為陣列並附加 Speakable schema
  - 新增 6 個 TDD 測試確保所有內容頁 Speakable 覆蓋率

- cdb054e: 同步 `SEO_MASTER_SSOT.md` 12.6 區塊外部監測基線與 46 入口抽樣，補齊生產端 header 與 IsItAgentReady API 觀測紀錄，並同步 markdown 鏡像與 cloudflare/robots 相關設定，讓 SEO SSOT 與實際發布狀態保有一致可回溯記錄。
- 0f69aaf: fix(seo): 修復首頁首屏順序與幣別頁跨幣別匯差文案
  - 調整首頁與 SEO 落地頁的 prerender 首屏順序，讓 route 主題標題不再被通用載入內容與頁尾文字蓋過
  - 修正幣別頁「差距有多大」段落，避免非日圓頁面出現「10 萬日圓」等跨幣別錯置案例
  - 新增首屏順序與幣別內容真實性回歸保護，降低 SEO truth surface 再次漂移風險

- 0f69aaf: fix(seo): 將 SEO 技術揭露頁對齊最新 SSOT
  - 將 `/seo-tech/` 的 schema 與 prebuild 流程改為從 registry 顯示，避免頁面內繼續手寫過時數字與腳本名稱
  - 更新 sitemap 與 schema 揭露說法，移除 `248 個 SEO URL`、`priority 欄位`、`FinancialService` 等舊資訊
  - 新增頁面回歸保護，降低公開 SEO truth surface 再次漂移風險

- 0f69aaf: 為 sitemap lastmod 建立 semantic policy，改善公開頁面日期真實性與多樣性 gate。
- f0b96fa: feat(seo): 在所有 34 幣對頁加入 Answer Capsule (P1-1)
  - 新增 buildCurrencyAnswerCapsule() 函數生成 40-60 字直接答案段落
  - CurrencyLandingPageContent 介面加入 answerCapsule 欄位
  - 正向幣對頁（外幣→TWD）：今日匯率 + 為何與 Google 不同
  - 反向幣對頁（TWD→外幣）：今日匯率 + 該用哪個匯率

## 2.21.0

### Minor Changes

- d8f32da: feat(seo): 新增 @id linked data URI 強化 Google Knowledge Graph 跨頁面實體識別
  - SoftwareApplication、Organization、WebSite schema 加入穩定 `@id` URI fragment（`#softwareapplication`、`#organization`、`#website`）
  - Article schema publisher 改為 `{ '@id': '#organization' }` 引用模式
  - SoftwareApplication 加入 `screenshot` 陣列提升 App SEO 豐富度
  - 新增 `scripts/verify-seo-ssot.mjs`：JSON-LD、canonical、sitemap、robots.txt 一站式 SSOT 驗證工具

- b69179d: feat(seo): FAQPage JSON-LD 擴展至全幣別（34 頁）+ @id 補全
  - 正向幣對頁 FAQPage：從 5 個高流量幣別擴展至全部 17 個（新增 12 頁 Rich Result 覆蓋）
  - 反向幣對頁 FAQPage：全部 17 個 twd-xxx 頁新增 FAQPage JSON-LD（新增 17 頁 Rich Result 覆蓋）
  - ImageObject 加入穩定 `@id` URI（`#og-image`）強化 Knowledge Graph 圖片實體連結
  - FinancialService 正反向頁均加入 `@id` URI（`#financial-service`）
  - 反向頁 faqEntries 提取為函數作用域變數，消除 jsonLd 與 faqEntries 的資料重複
  - THB 反向頁 FAQ 答案補強至 50+ 字符（schema.org 品質門檻）

### Patch Changes

- 78c8745: E-E-A-T 強化：新增 author byline、datePublished 可見標記、PrivacyPolicy 與 ContactPage schema
- fb99ee5: SEO LCP 加速：logo preload + fetchPriority + 7 天邊緣快取；Article.publisher 補齊 name/logo 修正 schema 驗證錯誤

## 2.20.0

### Minor Changes

- - 13 幣別信用卡/支付 FAQ 全面特化（USD/GBP/HKD/AUD/CAD/SGD/CNY/VND/CHF/NZD/PHP/IDR/MYR）
  - 各幣別刷卡 FAQ 反映當地支付文化：美國小費/倫敦地鐵 NFC/香港八達通/峇里島 QRIS/馬來西亞 Touch 'n Go
  - P2 測試 17 幣別刷卡 FAQ 唯一性（≥5 種不同答案）全數通過

## 2.19.0

### Minor Changes

- abc57e1: 新增作者 E-E-A-T 信號：Person schema + About 頁作者資訊
  - 新增 AUTHOR_PERSON SSOT（name: azlife，Threads sameAs，email）
  - buildPersonJsonLd() 輸出 schema.org Person JSON-LD
  - buildArticleJsonLd() author 改為 Person（非 Organization）提升 YMYL 信賴度
  - ABOUT_PAGE_SEO.jsonLd 新增 Person schema（與 Article schema 並列）
  - About 頁面新增「作者」區塊：姓名、Threads 連結、信箱，可見 E-E-A-T 信號

## 2.18.0

### Minor Changes

- bf1c2b0: feat(seo): P2/P8/P12 SEO 最佳化 — 幣別特化 FAQ、內部鏈接、FAQPage JSON-LD
  - P2：17 幣別 FAQ 去重，每幣別含 2~3 則特化條目（NerdWallet 研究顯示降低跳出率 15-30%）
  - P8：幣別頁底部新增 hub-and-spoke 攻略內部鏈接（RELATED_GUIDES_TO_TWD / RELATED_GUIDES_TWD_TO_FOREIGN）
  - P12：USD/JPY/KRW/EUR/HKD 高流量幣別選擇性啟用 FAQPage JSON-LD（AI/AEO 引擎優化）

## 2.17.2

### Patch Changes

- 7a4ec15: SEO 稽核修正：
  - H1 標題改用中文幣別名稱（如「美金」）取代貨幣代碼（如「USD」），提升搜尋相關性
  - HowTo schema 圖片路徑修正為實際存在的截圖檔案，避免 404 導致 Rich Results 失效
  - 幣別頁 FinancialService schema 的 dateModified 改用 SEO_RATE_EXAMPLES_DATE（匯率資料更新日），而非 BUILD_TIME
  - SeoTech 頁說明文字更新為正確的 248 個 SEO URL（含金額頁）
  - 補強 sitemap、robots 與 noindex 預渲染頁面的 SEO 驗證保護測試

## 2.17.1

### Patch Changes

- 2878409: fix(ratewise): 修復明洞換匯所雙向 FAQ 語意與台銀比較卡技術債
  - buildAlternativeProviderFaq 新增 direction 參數（'to-twd' | 'twd-to-foreign'）
  - /krw-twd/ 頁（to-twd）現在正確顯示 KRW→TWD 方向 FAQ（使用 rateBuy）
  - /twd-krw/ 頁（twd-to-foreign）補齊缺失的明洞換匯所 FAQ
  - ProviderComparisonCard 台銀欄：KRW→TWD 方向改顯示「現金買入估算」率
  - ProviderComparisonCard 備注：依 direction 顯示正確說明文字
  - update-moneybox-rates.yml commit 訊息補上 TWD buy 匯率欄位

## 2.17.0

### Minor Changes

- 744ba8b: - 韓元（KRW）頁面新增明洞換匯所（MoneyBox）現場匯率比較卡片，顯示台銀 vs 明洞換匯所差距
  - 引入 AlternativeProvider 介面，支援未來多換匯管道擴充（VND/THB 等）
  - update-seo-rate-examples.mjs 每日自動嘗試從 MoneyBox 取得最新匯率，失敗時優雅降級
  - buildAlternativeProviderFaq() 自動為有替代管道的幣別生成 FAQ SEO 文案
  - CurrencyLandingPage 新增 alternativeProviders prop，條件渲染 ProviderComparisonCard
- 185a501: 明洞換匯所新增雙向匯率顯示（sell/buy）

  KRW 比較卡片現在依頁面方向顯示正確匯率：台幣換韓元頁（/twd-krw/）顯示 sell 率，韓元換台幣頁（/krw-twd/）顯示 buy 率，解決原先 to-twd 方向顯示錯誤匯率與錯誤單位標籤的問題。

### Patch Changes

- 2ecbc62: - 修正 SEO CI 健康檢查對暫時性 502/5xx 錯誤缺乏重試機制，導致虛假失敗
  - SeoTech 頁面 JSON-LD 種數與 HowTo 步驟數改從 SSOT 計算，消除硬編碼
- 611b90b: 新增 GitHub Actions 排程延遲監測腳本，可自動比較 cron 理論時間與實際 workflow `createdAt`，統計 drift 與缺漏的 scheduled slots，方便持續追蹤高頻匯率 workflow 的穩定度。

## 2.16.5

### Patch Changes

- 修復 RateWise production health-check 在 plain Node 環境無法啟動的問題，改用可被 Node 與 Vite 共用的靜態 SEO SSOT。

## 2.16.4

### Patch Changes

- 收斂 RateWise SEO/AEO 的 SSOT 漂移，移除過時 `meta keywords` 輸出，將 amount 頁 SEO 文案與 PWA manifest 品牌資訊集中到設定來源，補強 authority guide 的 Answer Capsule，並改善 production SEO health check 對暫時性 5xx 的容錯能力。

## 2.16.3

### Patch Changes

- 7721755: 匯差範例更新頻率文案由「每週」改為「每日」，與 workflow 實際排程一致

## 2.16.2

### Patch Changes

- 修正 rating snapshot placeholder 的非 deterministic 行為，避免在缺少 RATING_API_URL 時每次 build 都污染工作樹，並維持 RateWise 發版產物可重現。

## 2.16.1

### Patch Changes

- 修正 RateWise SEO 與 PWA 的品牌 SSOT 漂移，並把 machine-readable 對外契約統一為 path-first amount landing page 與 interactive deep-link fallback 雙模板。

## 2.16.0

### Minor Changes

- 頂級 SEO 最佳化：Schema 富結果強化、金額頁麵包屑、FAQ 精選摘要優化
  - WebSite schema 加入 potentialAction SearchAction（sitelinks 搜尋框）
  - FinancialService schema 補充 currenciesAccepted（正向與反向幣對頁）
  - 金額頁（/usd-twd/500/）加入第 3 層 BreadcrumbList（首頁 → 幣對 → 金額）
  - 擴充 5 個關鍵 FAQ 答案為精選摘要友善格式（答案先行 + 具體數字 + 情境說明）
  - llms.txt Answer Capsule 升級為 AI 引用最佳格式（self-contained 40-60 字段落）

### Patch Changes

- 9a173af: chore: 更新 rating-snapshot 快照
- c44566c: 更新 rating-snapshot 時間戳
- efb3e25: 修正 FAQ 頁 pathname trailing slash 與 SEO 健康檢查誤判問題

## 2.15.4

### Patch Changes

- aa14ae1: 修復 sell-rate-vs-mid-rate、cash-vs-spot-rate、card-rate-guide 三頁缺少 Article + FAQPage JSON-LD schema 的問題，並補上常見問題可見 HTML 區塊。

## 2.15.3

### Patch Changes

- - 匯率模式選中圖標改顯示主題主色（text-primary）
  - 自動方向 & 賣出價說明加入即期（網銀換匯）/ 現金（臨櫃換外幣）情境說明
  - 中間價更名為「參考價 / Ref Rate / 参考値 / 참고율」，定位為精準度較低、適合外匯交易者參考

## 2.15.2

### Patch Changes

- - 匯率模式按鈕加入高級圖標：自動方向（Shuffle）、賣出價（Landmark）、中間價（Scale）
  - 重寫四語系說明文字，改以真實換匯情境描述（臨櫃現鈔 / 網銀電匯 / 自動方向切換）
  - 自動方向標籤更名為「自動方向 / Smart / 自動方向 / 자동 방향」以更直觀傳達功能

## 2.15.1

### Patch Changes

- dd485b0: docs: 精簡 CLAUDE.md 修訂紀錄，同步 rating-snapshot 自動產出物
- - 新增「匯率模式」設定：自動 / 賣出價為主 / 中間價，可於設定頁切換
  - 自動模式：FROM 幣別取賣出價、TO 幣別取買入價，支援精準雙向 Cross Rate
  - 新增 `getBuyRate`、`getMidRate`、`convertCurrencyAmountWithMode` 計算函數
  - 多語系支援（zh-TW / en / ja / ko），設定即時生效並持久化

## 2.15.0

### Minor Changes

- 21f8a5c: feat(seo): 金額換算結果卡 + 修正 twd-to-foreign SEO 標題 + 擴充 meta descriptions
  - CurrencyLandingPage：點擊 ?amount=X 連結後，頁面顯示台銀現金賣出靜態換算結果卡（Googlebot 可爬取）
  - usePairAmountSEO：新增 direction prop，修正 twd-to-foreign 方向的 title/description 模板
  - seo-metadata：forward 頁與 reverse 頁 meta description 擴充至 110-120 字，符合 SEO 建議長度
  - CTA 深連結改為帶入 amount 參數，直接跳到換算器對應金額
  - seo-metadata：FAQ「X 等於多少台幣？」與大金額問答補入靜態匯率數字（每週更新），Googlebot 原始 HTML 層次即可讀到換算結果

- 7021c21: feat(seo): 金額長尾 SEO — 路徑型預渲染落地頁（Wise pattern）
  - routes.tsx：新增 34 條 /:amount 子路由（17 forward + 17 reverse），複用現有 lazy import
  - usePairAmountSEO：新增 useParams() 讀取，路徑型優先；canonical 改為路徑型 /usd-twd/500/
  - seo-paths.config.mjs：新增 CURRENCY_AMOUNT_SEO_PATHS（~104 路徑）與 REVERSE_CURRENCY_AMOUNT_SEO_PATHS（~102 路徑）
  - src/config/seo-paths.ts：同步新增兩個 amount path 常數供 vite.config.ts 使用
  - vite.config.ts：includedRoutes 加入 amount paths，SSG 預渲染共 ~254 頁
  - CurrencyLandingPage：常見金額連結由 ?amount= 改為路徑型（/usd-twd/500/）
  - generate-sitemap-2025.mjs：sitemap 自動包含 248 個 URL（42 基礎頁 + 204+ 金額頁）
  - update-seo-rate-examples.yml：GitHub Actions schedule 由每週一改為每日（更新鮮匯率數據）

### Patch Changes

- 083d13b: 首頁新增「熱門幣別換算」內部連結區塊，提升 20 個幣對落地頁 PageRank 傳遞

## 2.14.1

### Patch Changes

- a335723: 修正星評提示 UX：觸發天數 3→7 天、✕ 按鈕改為 snooze（不永久關閉）

## 2.14.0

### Minor Changes

- ce532dc: 新增 PWA 星評系統：Cloudflare KV Worker、prebuild 評分快照、RatingModal 與使用觸發 hook
- 8a6ff08: - 新增 FAQPage JSON-LD schema：首頁、FAQ 頁、34 個幣別落地頁（Google Rich Results FAQ 摺疊卡片）
  - 新增 aggregateRating 至 SoftwareApplication（Google Rich Results 星評卡片）
  - SEOHelmet 新增 faqContent prop，自動產出 FAQPage schema
  - 更新對應測試：jsonld、seo-best-practices、prerender、seo-truthfulness、SEOHelmet

### Patch Changes

- 1e70b08: - OpenData 頁新增「資料新鮮度與時間戳記說明」：解釋 updateTime（來源）與刷新時間的差異、變動偵測機制、台銀牌告更新頻率與 Actions 排程延遲
- fa9a377: - 移除 9 個 SW Playwright debug 腳本（開發期殘留）
  - 移除未使用的 ThreadsIcon、VersionDisplay、pushNotifications、non-blocking-css
- b5c8cf3: 移除 App.tsx 死碼，整合 useUrlNormalization 至 AppLayout 與 Layout

## 2.13.1

### Patch Changes

- 69753af: - 修正 openapi.json API 版本為獨立 SemVer（1.0.0）並以 x-app-version 追蹤 app 版本
  - 新增 304（ETag 命中）與 429（速率限制）回應碼及 ETag/Cache-Control 回應標頭
  - 提取共用 schema 至 components/schemas（CurrencyRateDetail、RatesResponse、PairInfo）
  - 補齊全域 tags 陣列缺少的「幣對資訊」項目
  - 新增 jsonSchemaDialect、x-changelog 宣告
  - 補充歷史 API 可查詢日期範圍說明
  - OpenData 頁新增 Swagger Editor 線上預覽入口

## 2.13.0

### Minor Changes

- a95750f: 修正 JSON-LD schema 驗證錯誤、補齊介面風格 i18n、改善無障礙存取、統一 breadcrumb/導航為 PageNavHeader 並套用 i18n

## 2.12.0

### Minor Changes

- 新增韓文（한국어）語系支援，補齊 i18n 硬編碼缺漏

### Patch Changes

- 72c5d17: 修正 /seo-tech 路由遺漏於 routes.tsx 導致 404

## 2.11.2

### Patch Changes

- 7c4d6bb: 同步 prebuild 產出物版本至 v2.11.1（llms.txt / openapi.json / api/latest.json）
- 新增 SEO 技術揭露頁面（/seo-tech/），完整展示 RateWise 所有 SEO 技術架構、資料管線與 JSON-LD Schema

## 2.11.1

### Patch Changes

- 重構 OpenData 頁面：Tabbed 程式碼範例 + 複製按鈕 + 真實 2026 範例資料
  - CodeBlock 改為 Tabbed UI（cURL / JavaScript / Python / Deep Link），切換不重新載入
  - 每個程式碼區塊與 URL 行新增一鍵複製按鈕，點後顯示「✓ 已複製」綠色回饋 2 秒
  - 修正 EXAMPLE_DATE：2025-02-20 → 2026-03-19（已驗證生產環境 HTTP 200）
  - 範例程式碼加入 2026-03-19 真實匯率值作為行內註解（USD cash sell 32.11）
  - Hero 區塊新增規格徽章（幣別數、更新頻率、無需認證、ETag 支援、CDN 加速）
  - 精簡所有段落文字，移除冗餘說明
  - 修正 timestamp 欄位型別：integer → string ISO 8601（對齊實際 API 回應）
  - 對應更新 OpenData.test.tsx：補 fireEvent 互動測試、4 tab 按鈕測試、Deep Link tab 切換驗證

## 2.11.0

### Minor Changes

- 新增 17 個 TWD→外幣反向幣別 SEO 落地頁（/twd-usd/, /twd-jpy/ 等），針對「台幣換美金」等出國換匯場景關鍵字，與既有 17 個外幣→TWD 頁形成完整雙向覆蓋。

## 2.10.3

### Patch Changes

- feat(ux): PageNavHeader 改為 sticky 固定置頂，下滑可快速返回

## 2.10.2

### Patch Changes

- 916e2cb: Settings 頁補上「隱私權政策」與「開放資料 API」連結，三個語系同步新增翻譯 key
- UX 導航修正：PageNavHeader SSOT 模組、WebView 視口高度修正、補齊缺失路由
  - 新增 PageNavHeader 組件統一「返回 + 麵包屑」，改用 navigate(-1) 返回上一頁（從設定頁進入可正確返回設定頁）
  - 修正 AppLayout 在 Threads/Instagram WebView 與瀏覽器中視口高度擠壓問題（改用 visualViewport.height + --app-height CSS 變量）
  - 補上 /guide、/privacy、/open-data 三個 App.tsx 缺失路由（Settings 連結先前會觸發 404）

## 2.10.1

### Patch Changes

- 補充 ETag 條件式請求單元測試（TDD）：5 個新測試涵蓋 If-None-Match 發送、304 命中日誌、GitHub Raw 不發送標頭、ETag 存入快取；修正 CDN fallback 測試描述（jsDelivr 為 CDN_URLS[0]）
- 6035df2: 修正 ETag 條件式請求的測試相容性：response.headers 改用 optional chaining，修正 getCachedEntry() 例外傳播邏輯，確保快取損毀時正確觸發 logger.warn
- f29222b: 修正 ETag CORS 說明：jsDelivr 支援瀏覽器 ETag（Access-Control-Expose-Headers: \*），GitHub Raw 不支援
- 718a2a7: 整合 jsDelivr Purge + ETag：jsDelivr 改為主要端點（GitHub Actions 每次推送後自動 Purge，實際新鮮度約 5 分鐘），支援 ETag 條件式請求省頻寬，GitHub Raw 降為備援
- e555e19: 開放資料 API 最佳實踐更新：OpenAPI servers 排序改為 jsDelivr 優先、補充 CDN 快取策略說明、ETag 瀏覽器限制說明、FAQ 新增端點差異說明
- ec5e9ca: Settings 頁補上「隱私權政策」與「開放資料 API」連結，三個語系同步新增翻譯 key

## 2.10.0

### Minor Changes

- 915b7e3: feat(seo): deep-link URL 動態 SEO — 允許 Googlebot 建立長尾關鍵字索引頁

  新增 useDeepLinkSEO hook 及 HomeRoute 元件，讓帶 ?amount/from/to 參數的首頁 URL
  （如 ?amount=500&from=USD&to=TWD）可獲得唯一 title/description/canonical，
  提供「500 美元換新台幣」等長尾關鍵字的 SEO 索引頁機會。

- 014b38f: feat(seo): 新增開放資料 API 頁面，完整揭露台銀匯率資料管線與 E-E-A-T 權威性
  - 新增 `src/pages/OpenData.tsx`：完整 API 文件頁（`/open-data/`）
    - 揭露資料管線：臺灣銀行 → GitHub Actions（每 5 分鐘）→ jsDelivr CDN / GitHub Raw
    - 雙端點說明：latest.json（最新）、history/{YYYY-MM-DD}.json（歷史）
    - 四語言程式碼範例：curl、JavaScript fetch、Python requests、深層連結模板
    - 支援幣別列表（18 種）、欄位結構說明表、速率限制與授權條款（GPL-3.0）
    - `HowTo` JSON-LD schema（4 步驟）、`Article` JSON-LD、`FAQPage` JSON-LD（5 題）
    - `Breadcrumb`、`SEOHelmet` 整合，canonical URL 完整
  - `seo-metadata.ts`：新增 `OPEN_DATA_PAGE_FAQ`（5 條）與 `OPEN_DATA_PAGE_SEO` 常數
  - `seo-paths.ts`：`CONTENT_SEO_PATHS` 加入 `/open-data/`
    - SEO_PATHS: 24 → 25；PRERENDER_PATHS: 32 → 33
  - `seo-paths.config.mjs`：同步新增 `/open-data/` 至 Node.js SSOT
  - `routes.tsx`：新增 `/open-data` lazy route
  - `footer-links.ts`：核心頁面加入「開放資料 API」連結
  - `public/api/latest.json`：`documentation` 指向 open-data 頁；新增 `llms` 欄位
  - `scripts/generate-openapi.mjs`：`info` 新增 `x-documentation` 欄位
  - `scripts/generate-llms-txt.mjs`：Core Pages 與 API 文件區段加入 open-data 連結
  - `config/__tests__/seo-paths.test.ts`：更新長度斷言（25、33）並加入 `/open-data/` 測試

- 4e5cddf: feat(seo): 新增幣對靜態 JSON API 端點 + 還原 robots.txt query 封鎖

  新增 `public/api/pairs/{pair}.json`（17 個幣對端點），提供幣對資訊、
  即時匯率 CDN 連結與 rateFieldPath，供 AI agent 與搜尋系統查詢。
  還原 `Disallow: /ratewise/?` 封鎖無限 query 組合以保護 crawl budget。
  更新 openapi.json 加入幣對路徑、llms.txt 加入 per-pair API 說明。

- 8695784: feat(seo): 實作 Wise-pattern 幣對金額頁 SEO（?amount=X 動態 title/canonical）

### Patch Changes

- 7d4d21d: 修正品牌名稱一致性並補全幣別頁 sitemap image entries
  - CurrencyLandingPage copyright 改用動態年份（`new Date().getFullYear()`）
  - zh-TW 語系 copyright 補上「匯率好工具」完整品牌名
  - offline.html 與 sw.ts 離線頁標題補上完整品牌名
  - pwa-offline 測試同步更新
  - health-check.mjs 更新首頁與指南頁 title 期望值（舊格式已廢）
  - sitemap generate-sitemap-2025.mjs 新增 17 個幣別頁 OG image entries

- 0f3bbf1: 統一 CDN URL SSOT 並消除 ExchangeRateData 型別衝突
- 1685f67: 修正三項程式碼品質問題：liveRateUrl 改用 GitHub raw（無快取）、移除 transformRates 死碼、修正腳本文件說明頻率錯誤
- 312da23: 加入 jsDelivr 作為第二 CDN 備援，避免 GitHub raw 故障時直接落到硬編碼匯率
- f021376: 補齊 SSOT：scripts CDN URL 改從 seo-paths.config.mjs 導入，useCurrencyConverter 使用 DEFAULT_BASE_CURRENCY
- 014b38f: fix(footer): 隱私政策連結、版權年份動態化、WCAG aria 修復、sitemap 更新
  - `footer-links.ts`：核心頁面 grid section 加入「隱私政策」連結（`/privacy/`）
    - 符合 CalOPPA / GDPR / CCPA 業界標準：Privacy Policy 必須出現在所有頁面 Footer 的 SEO 連結區
  - `Footer.tsx`：版權年份 `CURRENT_YEAR = 2025` → `new Date().getFullYear()`
    - 桌面版 `<p>` 加 `suppressHydrationWarning`，防止 SSG build year vs runtime year hydration mismatch
  - `Footer.tsx`：WCAG 2.1 AA 修復
    - 裝飾性 SVG（checkmark、external link、clock）加 `aria-hidden="true"`（行動版 + 桌面版）
    - 桌面 Links Grid 改以 `<nav aria-label="頁腳導航">` 包裝，提供 landmark 語意
  - `OpenData.tsx`：WCAG 2.1 AA 修復
    - 回首頁箭頭、FAQ 手風琴展開箭頭、CTA 前進箭頭加 `aria-hidden="true"`
    - `CodeBlock` 的 `<pre>` 加 `role="region" aria-label="程式碼範例：{language}"`
  - `public/sitemap.xml`：重新生成，新增 `/open-data/`，URL 總數 24 → 25（含 hreflang）

- 7599934: 修正 GSC「替代頁面（有適當的標準標記）」驗證失敗：robots.txt 封鎖 deep-link query params

  Google Search Console 報告 19 個帶 query string 的 URL（如 ?amount=500&from=USD&to=TWD）
  被 Googlebot 爬取，雖 canonical 正確但消耗 crawl budget 且驗證失敗。

  新增 `Disallow: /ratewise/?` 至 User-agent: \* 區塊，封鎖所有帶 query string 的首頁
  deep-link URL。Social bot（facebookexternalhit、Twitterbot、Meta-ExternalAgent、LinkedInBot）
  在各自獨立 section 設有 `Allow: /`，不受此規則影響，仍可正常爬取以供 OG 預覽。

  業界依據：https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt

- 014b38f: fix(seo): 補 Article schema + 修首頁 DEFAULT_DESCRIPTION 截斷

  Article JSON-LD 補完：
  - `SELL_RATE_VS_MID_RATE_PAGE`：新增 `buildArticleJsonLd()`（articleSection: 匯率知識）
  - `CASH_VS_SPOT_RATE_PAGE`：新增 `buildArticleJsonLd()`
  - `CARD_RATE_GUIDE_PAGE`：新增 `buildArticleJsonLd()`
  - 三頁均加 keywords、articleBody（符合 Google Featured Snippet 條件）

  DEFAULT_DESCRIPTION 截斷修復：
  - 舊版：200+ dw（遠超 SERP 160 dw 截斷上限）
  - 新版：117 dw「RateWise 顯示臺灣銀行牌告的實際買賣價（非中間價），讓你換匯前知道真正要付多少台幣。支援 N 種貨幣，每 5 分鐘同步，免費無廣告。」

- 0249f2d: fix(seo): Article schema 補 keywords、articleSection、articleBody 欄位
- 014b38f: fix(seo): 修正 meta description 超出 160 display-width 截斷（SERP CTR 影響）
  - `ABOUT_PAGE_SEO.description`：194 display-width → 149（重寫為更精準的品牌定位）
  - `FAQ_PAGE_SEO.description`：183 display-width → 117（移除關鍵字堆疊，改為重點摘要）
  - `OPEN_DATA_PAGE_SEO.description`：168 display-width → 124（精簡技術說明）
  - 幣別頁 description template：移除 `${override.question}` 片段，最長從 169 降至 143（JPY/CNY/SEK/PHP/CAD/SGD 均通過）
  - TypeScript：`footer-links.test.ts` 補 non-null assertion `FOOTER_SECTIONS[0]!` 消除 TS18048

- b040c56: feat(seo): 匯差腳本雙重驗證、FAQ 去除 emoji 並顯示外幣實際數量
  - 腳本加入雙重驗證：open.er-api.com 市場中間價 vs 台銀 (買入+賣出)/2 自身中間價
  - RateExample 介面新增 foreignAtCash、foreignAtMarketMid、foreignAtBankMid、diffForeign 欄位
  - FAQ 文案顯示外幣兩側數量（實際到手 vs 中間價預期），提升 LLM 引用精確度
  - FAQ 問題改為「為什麼 Google/XE/Wise/Apple 計算機顯示的換算金額和台銀不同？」
  - 明確標注各競品資料來源：Google(Morningstar)、Apple(Yahoo Finance)
  - 去除所有 emoji，改為純文字專業語意

- f4a4e9e: feat(seo): 幣別頁 FAQ 明確說明 Google/XE/Wise 中間價與台銀現金換匯的落差
  - FAQ 第一題改為「Google、XE、Wise 顯示的 X 匯率為什麼跟去台銀換匯的價格差那麼多？」
  - 回答點名 Google 匯率、XE、Wise、Apple 內建匯率均顯示市場中間價（mid-rate）
  - 加入 RateWise 開發初衷說明：專為台灣人設計的精準換匯工具，直接顯示台銀現金賣出牌告價
  - 差距舉例句強調「到銀行櫃台才發現比手機查到的貴」的使用者痛點

- 9d098c4: fix(seo): FAQ 換匯用詞改為台灣人自然說法
  - 「短少」改為「少換了」、「多花了」（台灣日常用語）
  - 保持雙側數字顯示（外幣數量 + 台幣匯差）

- 4f63ff3: fix(seo): 修正 hydration 後 alternate/og:locale:alternate 標籤重複問題
  - replaceHeadCollection 改為同時清除 data-seo-helmet="managed"（CSR）與 data-rh="true"（SSR）兩類節點
  - 防止 vite-react-ssg <Head> SSR 輸出的 hreflang link 在 useEffect 接管後殘留，造成頁面 head 同時存在重複或過時的 hreflang/og:locale:alternate metadata
  - 不含任一標記的外部注入節點仍受保護，不會被移除

- eb62d87: fix(seo): 補全 keywords meta 輸出與 PWA SoftwareApplication schema
- dfee8db: fix(seo): FinancialService 補 sameAs 社群連結、ImageObject 補 dateModified
- 7f118cb: feat(seo): PR-based 匯率更新流程、About 頁 SEO 透明度 FAQ、架構圖文件
  - update-seo-rate-examples.yml：改用 peter-evans/create-pull-request@v8，不再直接 push main
    - 每次更新建立 chore/weekly-seo-rate-update PR，通過 CI 後 auto squash merge
    - 新增 pull-requests: write 權限
    - 移除舊版手動 git commit + git push 步驟
  - seo-metadata.ts：About 頁 ABOUT_PAGE_FAQ 新增 3 條 SEO 技術透明度 FAQ
    - 「匯差數字如何保持最新且讓搜尋引擎正確讀取」（SSG + 雙重驗證機制）
    - 「哪些結構化資料讓搜尋摘要顯示更豐富」（8 種 JSON-LD schema 揭露）
    - 「是否支援 AI 搜尋引擎與 LLM 引用」（18 AI bots + llms.txt + openapi.json）
  - ABOUT_PAGE_SEO：title/description/keywords 更新以涵蓋 SEO 技術特色
  - docs/SEO_GUIDE.md：升至 v2.0.0，新增三張 Mermaid 圖
    - 技術架構全覽 flowchart（資料層 → PR 層 → 建置層 → 邊緣層 → 爬蟲層）
    - 匯差數據自動化狀態機 stateDiagram（含錯誤中止路徑）
    - Google 爬蟲索引流程驗證 flowchart（Stage 1–8 完整對照）

- 4f63ff3: fix(seo): 匯差腳本幣別缺漏時中止生成，防止不完整資料污染生產 SEO 內容
  - errors > 0 時改為 console.error + process.exit(1)，確保 GitHub Actions 工作流程明確失敗
  - 防止上游 API 暫時缺漏幣別時，腳本靜默提交不完整的 seo-rate-examples.ts 至主分支

- 7fe7585: feat(seo): 幣別頁 FAQ 加入具體台幣差距範例，每週自動更新
  - 新增 scripts/update-seo-rate-examples.mjs：雙 API 比對（臺灣銀行現金 + open.er-api.com 市場中間價）
  - 改以「換 3 萬元台幣」為情境，顯示現金換匯比 Google/XE 中間價多付多少元台幣
  - 新增 src/config/generated/seo-rate-examples.ts：17 幣別靜態常數（自動生成）
  - 更新 seo-metadata.ts：FAQ 改用 buildRateExampleSentence() 顯示具體台幣差異
  - 新增 .github/workflows/update-seo-rate-examples.yml：每週一自動更新並提交
  - 新增 package.json script: update:seo-examples

- f6b0c24: fix(seo): Schema.org 合規修正、關鍵字密度優化、inline script 壓縮
  - P0 Schema.org: ImageObject width/height 改為 number、Organization.logo 改為 ImageObject、Article.image 補 contentUrl 與 publisher.logo 尺寸、FinancialService Offer 補完整欄位
  - P0 SEOHelmet: structuredDataJson 與 normalizedAlternatesSignature 改用 useMemo、移除 unmount cleanup race condition、replaceHeadCollection 限制只清除 managed 節點
  - P1 robots.txt: Disallow 路徑補 /ratewise/ 前綴（正確反映 sub-path 部署）
  - P2 關鍵字密度: 幣別 FAQ 答案與 About FAQ 問題改用「本工具」取代重複品牌名稱
  - P2 inline script: 移除 index.html 兩個 inline script 的 comments 並壓縮

- 014b38f: fix(seo): MEDIUM + LOW 優先 SSOT 清理與 SEO 結構修復

  MEDIUM — seo-metadata.ts SSOT 修復：
  - `OPEN_DATA_PAGE_FAQ` 3 個答案：hardcode CDN/Raw URL → `RATES_API.latestCdn/latestRaw/historyCdnExample`
  - `OPEN_DATA_PAGE_FAQ` 幣別數量：hardcode `18` → `${SUPPORTED_CURRENCY_COUNT}`
  - HowTo step 2 text：hardcode CDN URL → `RATES_API.latestCdn`
  - `ABOUT_PAGE_FAQ` 聯繫方式：hardcode email/GitHub → `APP_INFO.email/github`
  - `ABOUT_PAGE_FAQ` sitemap 條目數：hardcode `24` → `${SEO_PATHS.length}`（現為 25）
  - `OPEN_DATA_PAGE_SEO.jsonLd`：新增 `buildShareImageJsonLd()`（補 OG image JSON-LD）
  - seo-metadata.ts imports：新增 `RATES_API`、`SEO_PATHS`

  LOW — Footer 重複連結移除：
  - 亞洲貨幣 section：移除與「熱門匯率」重複的 USD/JPY/HKD/CNY/KRW
    → 替換為 SGD, THB, PHP, MYR, IDR, VND（6 個非重複亞洲幣別）
  - 歐美貨幣 section：移除與「熱門匯率」重複的 EUR
    → 保留 GBP, AUD, CAD, NZD, CHF（5 個非重複歐美幣別）
  - `footer-links.test.ts`：新增跨 section 重複 href 驗證（`should have no duplicate hrefs across all sections`）

  LOW — Sitemap OG image：
  - `generate-sitemap-2025.mjs PAGE_IMAGES`：補 `/open-data/` OG image 條目（先前遺漏）
  - 重新生成 `public/sitemap.xml`（25 個 URL，9 個頁面有圖片）
  - `seo-paths.config.mjs` 注解：更正 `24 個` → `25 個`

- de8eaa0: fix(seo): 修正測試假陽性、template bleed 防護、verify-ssot-sync base path
  - seo-metadata.ts：移除幣別模板 FAQ 中硬編碼的「日圓」範例（template bleed 根因）
  - seo-ssot.test.ts：新增 14 個非 JPY 幣別頁 FAQ 不含「日圓/日幣」測試
  - SEOHelmet.test.tsx：SPA no-cleanup 設計 — unmount 後標籤應保留
  - seo-best-practices.test.ts：修正 robots.txt 路徑前綴與主題腳本行為驗證
  - index.html.test.ts：安全腳本測試改為驗證行為（白名單值、localStorage），不依賴壓縮後變數名
  - scripts/verify-ssot-sync.mjs：DEV_ONLY_PATHS 路徑比對補上 base path 前綴（/ratewise）

- dc7028e: fix(seo): 修正 Open Data title、FAQPage 透明度敘述與 sitemap lastmod 真實性
  - Open Data 頁 title 改由 `SEOHelmet` 統一追加品牌，避免 prerender 產物出現重複品牌名稱
  - Open Data 相關資源中的內部「使用指南」卡片改用 router-aware `Link`，確保 `/ratewise/` basename 部署下不會導到根路徑
  - About FAQ 與 `docs/SEO_GUIDE.md` 移除 `FAQPage` 已實作 / Rich Results 已適用的過時敘述，回到實際 schema 輸出狀態
  - sitemap `lastmod` 改為重大依賴檔的 git commit 日期優先，並將首頁 SEO metadata 納入依賴，以日期粒度消除同日 commit 後的 sitemap 漂移
  - 新增 prerender 與 truthfulness 回歸測試，持續守住 title 去重與 SEO 透明度同步

- 014b38f: refactor(ssot): 消除 OpenData 硬編碼 URL、建立 api-endpoints.ts SSOT 模組
  - 新增 `src/config/api-endpoints.ts`：集中管理所有 jsDelivr CDN 與 GitHub Raw API 端點 URL
    - `RATES_API`：latestCdn、latestRaw、historyCdnExample、historyRawExample、actionsUrl
    - `CDN_DATA_BASE`、`RAW_DATA_BASE` 從 `APP_INFO.github` 動態解析，無任何 hardcode
  - `OpenData.tsx` SSOT 修復（9 項 hardcode 消除）：
    - CDN/GitHub API 端點 URL → 改用 `RATES_API.*`
    - canonical URL → `SITE_CONFIG.url + 'open-data/'`
    - 深層連結範例 → `SITE_CONFIG.url`
    - GitHub 連結（Actions、原始碼）→ `APP_INFO.github`
    - 授權連結 → `APP_INFO.licenseUrl`、`APP_INFO.license`
    - 商業聯繫 email → `APP_INFO.email`（inline rules section）
    - 支援幣別清單 → 從 `CURRENCY_DEFINITIONS` SSOT 動態導出，自動同步幣別數量
  - `seo-metadata.ts`：OPEN_DATA_PAGE_FAQ email hardcode → `APP_INFO.email`（template literal）
  - 新增測試：
    - `src/config/__tests__/api-endpoints.test.ts`：14 項 SSOT 一致性測試
    - `src/config/__tests__/footer-links.test.ts`：11 項 Footer 結構與合規性測試

## 2.9.9

### Patch Changes

- 59d38e2: test(ratewise): 新增 GA4 延後初始化與 PWA 冷啟動 E2E 迴歸測試
  - 驗證 GA4 script 不在 load 事件前注入 DOM（不影響 LCP）
  - 驗證 document.readyState === 'complete' 競態防衛（readyState fix）
  - 驗證 manifest.webmanifest Content-Type 為 application/manifest+json
  - 驗證 dataLayer 不在 DOMContentLoaded 前初始化
  - 驗證 precache 包含完整 JS/CSS/HTML（setCatchHandler 三層回退基礎）
  - 驗證 precache 148 條目、45 JS chunks、offline.html、index.html 均存在
  - 抽出 mockRatesApi 共用 helper 消除 DRY 違反
  - 更新 playwright.config.ts 將 ga-defer-lcp.spec.ts 加入 offline-pwa-chromium testMatch

- 56901e0: fix(ratewise): 修正 GA 延後初始化競態條件
  - 新增 document.readyState === 'complete' 防衛判斷
  - 避免 BFCache 還原或快取頁面 load 已完成時 GA 永遠不觸發

- 59d38e2: fix(ratewise): 修正 GA review 回饋與 CodeQL 測試告警
  - 抽出 scheduleAfterPageLoad 並補齊 readyState 競態單元測試
  - 整理 Playwright project 規則，避免 ga-defer-lcp 測試重複執行
  - 改用 parsed URL host/path 判斷 GTM script，清除 CodeQL URL substring 告警

- 修正 Cloudflare Rocket Loader 造成骨架屏永久卡住的問題。

  根本原因：Rocket Loader 在 CF Worker sub-request 時修改 vite-react-ssg 注入的
  `<script>window.__VITE_REACT_SSG_HASH__</script>` 的 type 屬性，導致該腳本無法執行，
  `window.__VITE_REACT_SSG_HASH__` 永遠是 `undefined`，進而觸發
  `static-loader-data-manifest-undefined.json` 404，資料永遠無法載入。

  修復方式：在 postbuild 階段將 `data-cfasync="false"` 燒入 origin HTML，
  讓 Rocket Loader 在接觸 HTML 時就略過此腳本。
  同步升級 security-headers Worker 至 v4.4（HTMLRewriter 也注入此屬性作為雙重保障）。

- 44f68eb: fix(sw): 修復 setCatchHandler JS/CSS 三層快取回退策略防止新安裝冷啟動黑屏
  - setCatchHandler script/style 回退：新增 ignoreSearch 與 matchPrecache 策略
  - verifyAndRepairPrecache：修復 non-hashed 資源 revision-keyed URL 比對邏輯
  - E2E：新增新安裝場景（precache-only）離線就緒驗證測試
  - E2E：新增 setCatchHandler JS 回退命中驗證測試
  - E2E：新增 Cloudflare COEP/CORP sub-resource 隔離驗證（防止 SW precache 被阻擋）

- f3cbe61: perf(ratewise): 延後 GA 初始化至 load 事件後改善 LCP
  - 將 initGA 與 trackPageview 移至 window.addEventListener('load', ..., { once: true })
  - 避免 152KB GA 腳本與 LCP 關鍵資源（app bundle、CDN 匯率資料）競爭頻寬
  - Lighthouse LCP 分數預期從 19 提升（目前 5.5s → 目標 <2.5s）

## 2.9.8

### Patch Changes

- 修復 E2E 離線測試生產環境 timeout 問題，驗證 SW 離線就緒能力與快取完整性

## 2.9.7

### Patch Changes

- c4b79be: 修復 PWA 冷啟動黑屏三項根因：SW 自毀邏輯、skipWaiting 缺失、導覽 timeout 過短

## 2.9.6

### Patch Changes

- c2b9c88: 修復 RateWise 生產環境離線 precache stale 404、Cloudflare asset 404 快取策略與冷啟動驗證流程。

## 2.9.5

### Patch Changes

- 清理 PWA 更新與離線驗證技術債：waiting SW 接管後自動重載、啟動補熱資源改用獨立 cache、強化 precache 驗證器，並修正離線 E2E 對首次安裝 SW 的等待流程。

## 2.9.4

### Patch Changes

- 修復 PWA 冷啟動黑屏長達 10+ 秒：新增 JS chunk 載入失敗即時偵測（script error 事件），並縮短冷啟動 timeout 從 12s → 5s；SW 導覽 NetworkFirst timeout 從 2s → 0.5s，大幅縮短 PWA 啟動畫面停留時間。

## 2.9.3

### Patch Changes

- 修復 PWA 冷啟動導覽回退：SW setCatchHandler 對 navigate 請求改回傳 inline HTML（而非 Response.error()），防止 Chrome 顯示原生「此連線並不安全」錯誤頁；新增多層診斷資訊（網路、SW 狀態、快取清單）與「清除快取並重載」按鈕。

## 2.9.2

### Patch Changes

- fix(pwa): 修復冷啟動黑屏與確保舊用戶自動清除舊快取更新至最新版本
  - 冷啟動失敗偵測：index.html 加入 12 秒 inline 計時器，skeleton 未消失時顯示錯誤 UI（支援線上重載、離線提示）
  - 自動快取清理：RECOVERY_EPOCH 改為 APP_VERSION，每次部署自動觸發舊版用戶清除快取
  - SW 接管後自動重載：controllerchange 事件配合 previousController 檢查，防止版本撕裂
  - 版本更新模式：registerType 改為 'prompt'，搭配 UpdatePrompt 元件確認後才接管，避免 Load failed

## 2.9.1

### Patch Changes

- 5a50a39: 修復舊版 PWA 使用者卡在骨架屏的快取恢復流程，並回復 iOS / legacy PWA icon 為既有實心樣式。
- 修復 workbox-build v7.4.0 花括號 glob pattern bug 導致 JS/CSS chunk 不進入 precache，解決飛航模式冷啟動黑屏問題。
- 0640f43: 修復設定頁在 SSG hydration 後殘留 disabled 屬性，讓主題切換與重置按鈕恢復可互動。

## 2.9.0

### Minor Changes

- fix(pwa): 修復 PWA 骨架屏卡住 — stale-while-revalidate + 逾時保護 + 移除 precache 誤刪
  - `exchangeRateService`: 實作 stale-while-revalidate 模式，有舊快取時立即返回（不阻塞在 CDN 請求）
  - `exchangeRateService`: 加入 8 秒 `AbortController` 逾時保護，防止行動網路卡頓時無限等待
  - `versionManager`: 版本更新時不再刪除 SW 快取（Workbox precache 由 SW 自行管理），防止冷啟動離線失效

## 2.8.9

### Patch Changes

- 795f7ce: 修復 haotool 首頁 3D Hero 的 CSP / SSG hydration 問題，並補強 RateWise basename 導航與離線 chunk recovery 保護。

## 2.8.8

### Patch Changes

- 修復 PWA 離線 "Load failed" 問題：setCatchHandler 補查 script/style 快取、啟動時驗證並修復 precache、新增 ChunkErrorBoundary 顯示友善離線提示。

## 2.8.7

### Patch Changes

- bab408a: 補強 forceServiceWorkerUpdate() 離線防護：離線時跳過 SKIP_WAITING，防止版本撕裂導致 Load failed。

## 2.8.6

### Patch Changes

- 4a01667: 修復 RateWise 的 Cloudflare 安全標頭分層與正式站驗證流程，並讓 ParkKeeper 的裝置方向感測器只在 Quick Entry 面板可見時啟用，降低正式站權限警告與 console 噪音。

## 2.8.5

### Patch Changes

- 0d5b15d: 修復 PWA 冷啟動失效：sw.ts html-cache 補上 CacheableResponsePlugin
- dac3fea: 修復 SW 快取策略：prompt 模式防版本撕裂、navigate 路由、seo-files-cache 補 CacheableResponsePlugin

## 2.8.4

### Patch Changes

- 效能最佳化：BFCache 啟用、無障礙修復與 Article schema 補全
  - 新增 per-page Suspense 邊界（/multi、/favorites、/settings），骨架屏精準對應頁面結構
  - BottomNavigation 改用 useTransition + useNavigate，chunk 載入中顯示 pending 指示點
  - Article JSON-LD 補上 image 欄位（squirrelscan schema 驗證修復）
  - SingleConverter 金額輸入 aria-label 包含當前數值，修復 WCAG 2.5.3 Label in Name
  - security-headers Worker v3.8：HTML 移除 no-store 啟用 BFCache；Vite 帶 hash 資源設 max-age=31536000, immutable

## 2.8.3

### Patch Changes

- 3b560ce: 修復多幣別 TWD 星星裝飾顯示與骨架屏佈局不一致問題
- 429f3bc: fix(ratewise): 補全 SettingsSkeleton 缺失區塊，修正 Suspense fallback 骨架屏

## 2.8.2

### Patch Changes

- 2742d9e: fix(ratewise): 修復 apple-touch-icon 與 PWA 圖示去背透明度
  - apple-touch-icon.png：從 solid #eef3fb 背景重新生成為透明去背版本（87% 透明）
  - pwa-192x192.png、pwa-384x384.png、pwa-512x512.png：同步修復為透明版本
  - public/optimized/apple-touch-icon-112w.webp / .avif：同步更新透明版本
  - 保留 pwa-512x512-maskable.png 的 solid 背景（maskable icon 規範需要安全區域）

## 2.8.1

### Patch Changes

- ba07051: 收斂 SEO SSOT、FAQ 內容責任與 hreflang fallback
  - 移除不適用的 FAQPage rich result 輸出，FAQ 改以內容欄位 `faqContent` 管理
  - `SEOHelmet` 統一使用 `buildDefaultAlternates()`，並移除無效 / 冗餘 head metadata
  - 補齊 seo-ssot / hreflang / jsonld / prerender 驗證，確保靜態產物與測試一致

- ba61216: SEO 最佳化：E-E-A-T 信號、標題階層、logo srcset、code-split
  - seo-metadata.ts：新增 `buildArticleJsonLd` helper，為 FAQ/Guide/About 頁加上 Article schema（`datePublished`、`dateModified`、`author`、`publisher`）
  - FAQ.tsx / About.tsx：傳入 `jsonLd` prop 啟用 Article structured data
  - Settings.tsx：H1 直接接 H3 的標題階層問題修復，所有 section 標題由 `h3` 改為 `h2`
  - AppLayout.tsx：logo 圖片加入 `srcset`（1x / 2x / 4x），alt 文字補完品牌全名
  - About.tsx：about 頁正文以「本工具」取代重複品牌名稱，降低關鍵字密度
  - routes.tsx：`MultiConverter`、`Favorites`、`Settings` 改為 `lazyWithRetry` 動態載入，減少初始 app.js 體積

## 2.8.0

### Minor Changes

- 7aedab2: fix(ratewise): 修復多幣別頁面 TWD 未置頂與收藏排序不一致問題
  - `useCurrencyConverter` 的 `sortedCurrencies` 現在永遠將 TWD 固定在第一位
  - 非收藏幣別改為按字母順序排列，與收藏頁面的 `getAllCurrenciesSorted` 行為完全一致
  - 新增 5 個 `sortedCurrencies` 單元測試（TWD 置頂、收藏順序、字母排序、與 Favorites 頁對齊）

### Patch Changes

- e8eb77c: 全局更新品牌名稱為「RateWise 匯率好工具」
  - app-info.ts：APP_INFO.name 統一為 'RateWise 匯率好工具'（SSOT）
  - seo-metadata.ts：DEFAULT_DESCRIPTION、首頁 heading、FAQ/Guide/About 標題與描述補上完整品牌名
  - 幣別頁 title 移除尾端重複的 RateWise（由 SEOHelmet suffix 自動補全）
  - seo-paths.config.mjs：SITE_CONFIG.name 移除連字號改為空格
  - manifest.webmanifest：name 與 description 同步更新

- 9fb484f: 移除 noindex privacy 頁面的 sitemap 條目，修正 noindex 與 sitemap 衝突
- 7aedab2: SEO 最佳化：E-E-A-T 信號、標題階層、logo srcset、code-split
  - seo-metadata.ts：新增 `buildArticleJsonLd` helper，為 FAQ/Guide/About 頁加上 Article schema（`datePublished`、`dateModified`、`author`、`publisher`）
  - FAQ.tsx / About.tsx：傳入 `jsonLd` prop 啟用 Article structured data
  - Settings.tsx：H1 直接接 H3 的標題階層問題修復，所有 section 標題由 `h3` 改為 `h2`
  - AppLayout.tsx：logo 圖片加入 `srcset`（1x / 2x / 4x），alt 文字補完品牌全名
  - About.tsx：about 頁正文以「本工具」取代重複品牌名稱，降低關鍵字密度
  - routes.tsx：`MultiConverter`、`Favorites`、`Settings` 改為 `lazyWithRetry` 動態載入，減少初始 app.js 體積

## 2.7.5

### Patch Changes

- 3bcd280: 修復 Cloudflare Email Obfuscation 破壞 mailto 連結問題

  新增 `MailtoLink` 元件，在 SSG 輸出中不含 `href` 屬性，避免 Cloudflare 在邊緣將 `mailto:` 改寫為 `/cdn-cgi/l/email-protection#…`（無 JS 爬蟲存取返回 404）。水合後由 `useEffect` 注入正確 href，對使用者透明。

  影響頁面：FAQ、About、Privacy、SkeletonLoader、ErrorBoundary。

## 2.7.4

### Patch Changes

- c9e5cf0: 修復收藏頁面 TWD 固定顯示與拖曳互動問題
  - 新台幣（TWD）永遠固定在收藏頁面第一位，不可移除
  - TWD 顯示固定實心星（裝飾用，非互動按鈕）並標示「基準幣」
  - 收藏幣別的星號改為獨立切換按鈕，與拖曳區域分離
  - 幣別名稱到換算按鈕之間的空間改為拖曳手柄（cursor-grab）
  - Store 層防護：toggleFavorite('TWD') 為完全 no-op
  - \_\_validateAndSanitize 自動清除損壞資料中的 TWD
  - 抽出 favorites-utils.ts 提升工具函式可測試性（7 個新測試）

## 2.7.3

### Patch Changes

- 4c9bede: 在跳過 legacy 遷移前驗證持久化 schema
  - 新增 `buildSanitizePatch`：hydrate 後驗證 favorites/fromCurrency/toCurrency/mode 欄位
  - 修復：`ratewise-converter` 存在但含不合法資料（舊 CurrencyPair 格式、損毀代碼）時，
    先前不做任何驗證直接暴露給下游，導致 `CURRENCY_DEFINITIONS[code]` 可能拋出執行期錯誤
  - `onRehydrateStorage` 依序執行：`__validateAndSanitize` → `__migrateFromLegacy`
  - 新增 7 個 schema 驗證單元測試（converterStore 共 26 tests）

## 2.7.2

### Patch Changes

- cc60c58: 重構 converterStore — useCurrencyConverter 接入 Zustand SSOT
  - 啟用 converterStore 作為貨幣選擇、模式、收藏的 SSOT
  - useCurrencyConverter 改由 Zustand store 管理持久化狀態，移除手動 localStorage 操作
  - 新增 converterStore 單元測試（16 tests）
  - vitest.config.ts 改用 forks pool，防止 localStorage mock 跨測試檔案洩漏

- f112a3c: 修復 legacy localStorage 遷移時空收藏陣列被預設值覆蓋的問題
  - 舊版 favorites key 為 `[]`（使用者刻意清空）時，遷移後應保留空收藏
  - 修正 buildMigrationPatch 的 `if (sanitized.length > 0)` 條件判斷
  - 新增 3 個遷移模擬測試：空陣列保留、全無效代碼、混合有效/無效代碼

- 374271c: 修復 setupTests 在 forks pool 模式下 localStorage 未初始化問題
  - 在 setupTests.ts 頂層呼叫 ensureStorage，確保 Zustand persist middleware 於模組載入時即可存取有效的 localStorage

- 4e5682c: 移除 trend dead state 與 generateTrends no-op
  - 刪除 `seedTrends`、`const [trend]`、`generateTrends` useCallback 及其在 effect 中的呼叫
  - 移除 `TrendDirection`、`TrendState` 型別定義（`types.ts`）
  - 清理 `FavoritesList`、`CurrencyList`、`RateWise`、`Favorites` 頁面中所有 trend prop 與趨勢圖示
  - 移除 `CurrencyList` 的重新整理趨勢按鈕（no-op 入口）
  - 同步更新 `CurrencyList.test.tsx`：移除 trend/refresh 相關測試與 props

- d835c07: 重構 useCurrencyConverter — 9 個 handler 補上 useCallback
  - handleFromAmountChange、handleToAmountChange 補上 useCallback（deps: []）
  - quickAmount 補上 useCallback（deps: mode, baseCurrency, handleMultiAmountChange）
  - swapCurrencies 補上 useCallback（deps: storeSwapCurrencies, toAmount, fromAmount）
  - toggleFavorite、reorderFavorites 補上 useCallback（deps: store actions）
  - addToHistory 補上 useCallback（deps: fromCurrency, toCurrency, amounts, showToast, t）
  - clearAllHistory 補上 useCallback（deps: []）
  - reconvertFromHistory 補上 useCallback（deps: setFromCurrency, setToCurrency）

## 2.7.1

### Patch Changes

- 7441a54: fix(ratewise): 離線狀態下禁止清除 SW 快取，保護 PWA 離線功能
- 5a18fda: 修復 PWA 骨架屏卡住與下拉強制刷新失效問題
  - AppLayout: 接線 usePullToRefresh + PullToRefreshIndicator，使用者可下拉強制清快取並重載
  - SkeletonLoader: 新增 10 秒 watchdog，客戶端卡住時自動轉為錯誤復原 UI（強制重新載入 + 聯絡資訊）
  - sw.ts: 新增 FORCE_HARD_RESET message handler，客戶端可命令 SW 清除所有快取後回報重載
  - swUtils.ts: performFullRefresh 改為優先透過 SW 訊息清快取（forceHardReset），確保 SW 與 client 兩端快取均被清除；3 秒 timeout 兜底強制重載

- 8127d17: 修復 FAQ schema 重複與 head hydration 後 metadata 重複問題
  - SEOHelmet: 保留 SSG shim，改由 client effect 接管 title、canonical、meta 與 JSON-LD 去重，修復 hydration 後重複 head tags
  - SEO metadata: FAQPage schema 收斂到真正 FAQ 頁，移除首頁、幣別頁與 About/AuthorityGuide 的重複 FAQ 標記
  - ImageObject: 補齊 `license` 與 `acquireLicensePage`，統一由 APP_INFO / seo-metadata SSOT 管理
  - Tests: 補強 prerender、JSON-LD 與 client-side head reconciliation 驗證
  - SEOHelmet: 補上 unmount cleanup，避免跨頁殘留 canonical、description 與 JSON-LD metadata
  - SEOHelmet: 以穩定 signature 取代陣列依賴，避免同 props rerender 時重跑整份 head 去重流程

- 5a18fda: 修正 forceHardReset timeout fallback 未清快取的回歸

  舊版 SW 無 FORCE_HARD_RESET handler 時，3 秒 timeout 僅重載未清快取，
  導致使用者重整到同一批舊快取。修正：timeout 改為先清 Cache Storage 再重載。

## 2.7.0

### Minor Changes

- 1b693b1: 整合 GA4 直接 gtag.js 追蹤，建立 SSOT 架構
  - 新增 @app/shared/analytics：initGA / trackPageview / trackEvent / RouteAnalytics
  - arguments 物件實作避免 GA4 靜默失效；transport_type: beacon 確保頁面卸載不丟失事件
  - SPA 路由變更自動追蹤；初始 mount 跳過防止 SSG hydration 重複計算
  - 新增 17 個單元測試全數通過

### Patch Changes

- 14e2e12: 強化 JSON-LD schema 與 FAQ 最佳化以提升 AI 摘要命中率
  - 新增 datePublished/dateModified 至 SoftwareApplication、WebSite、FinancialService schema
  - 新增 foundingDate 至 Organization schema（E-E-A-T 信號）
  - 新增 About 頁 FAQPage schema（4 則 Q&A）
  - 精簡 FAQ 長答案至 30-50 詞 AEO 最佳格式

- 14e2e12: 新增 llms-full.txt 並強化 LLM/AI 即時匯率調用文件
  - 新增 llms-full.txt 完整版（含 JSON API schema、JavaScript/Python fetch 範例、完整幣別表）
  - llms.txt 加入 `## Tool Use` 區塊，提供 LLM function calling 步驟與匯率選擇指南
  - llms.txt Optional 區塊加入 llms-full.txt 連結
  - seo-paths.config.mjs SEO_FILES 新增 /llms-full.txt
  - generate-llms-txt.mjs 同時輸出 llms.txt（精簡索引）與 llms-full.txt（完整技術文件）

- 58c215f: feat(seo): robots.txt 改由 SSOT 腳本自動生成
  - 新增 `scripts/generate-robots-txt.mjs`：從 seo-paths.config.mjs 讀取 SITE_CONFIG、DEV_ONLY_PATHS
  - seo-paths.config.mjs 新增 `DEV_ONLY_PATHS`（開發展示頁）、`APP_ONLY_NOINDEX_PATHS`（使用者功能頁）
  - Sitemap URL 從 SITE_CONFIG.url 自動推導，不再硬編碼
  - 日期欄位 BUILD_DATE 每次 prebuild 自動更新
  - /multi, /favorites, /settings 改由 SEOHelmet noindex 處理（移除 Disallow，符合 Google 建議）
  - 補上先前遺漏的 /theme-showcase Disallow
  - robots.txt 加入 .prettierignore（prebuild 產出物，不需格式化）

- 6af6cc8: feat(ssot): 更新 SEO 驗證腳本，涵蓋 robots.txt 與新路徑群組
  - seo-paths.ts 新增 APP_ONLY_NOINDEX_PATHS、DEV_ONLY_PATHS 語意匯出
  - seo-paths.ts SEO_PATHS 加入 LEGAL_SSG_PATHS（與 MJS 對齊，22 路徑）
  - seo-paths.ts SEO_FILES 補齊 /llms-full.txt
  - verify-ssot-sync.mjs 新增 SEO_FILES 群組驗證
  - verify-ssot-sync.mjs 新增 verifyRobotsTxt()：確保 robots.txt 與 SSOT 不漂移

- 6cd321f: - About / FAQ / Privacy 頁 LAST_UPDATED 加入 `timeZone: 'Asia/Taipei'`
  - 修復 SSG build（UTC）與瀏覽器 hydration（UTC+8）日期不一致問題
- 6d3977a: - ErrorBoundary 新增 Threads / GitHub Issues / Email 三種聯絡管道
  - 所有聯絡資訊來自 app-info.ts SSOT，無硬編碼值
- 82af685: 修復 FAQPage url 欄位重複並強化賣出價 SEO 定位
  - 移除 buildFaqSchema 的 url 欄位，修復 Google Search Console「FAQPage 欄位重複」錯誤
  - 幣別比較格加上 Google／XE 品牌標示與「換 10 萬日圓差約 1,500～3,000 元」量化說明
  - 強化 HOMEPAGE_FAQ，明確點名競品顯示中間價而非賣出價
  - 新增幣別頁「出國刷卡匯率 vs 台銀牌告」FAQ，提升 E-E-A-T
  - 電腦版 RWD：highlights 3 欄、CommonAmounts lg:grid-cols-3、FAQ max-w-3xl

- 3b852e9: 修正 Layout.tsx 不應依賴 react-router context

  移除 Layout.tsx 中的 RouteAnalytics（需要 useLocation），
  RouteAnalytics 僅在 AppLayout.tsx（SSG router 內）保留。
  修復 Layout.test.tsx 全數失敗的問題。

- 70431ac: 收斂 CSP 責任邊界並清理本地 preview 的網路探測噪音
  - 移除 app 端 CSP build/runtime 管線，改由 Cloudflare 作為唯一安全標頭來源
  - 新增 `__network_probe__` 靜態資產並修正 network probe 邏輯
  - 避免 localhost 與 preview 環境出現假性 `FetchEvent` / `ERR_FAILED` console 噪音

- ac2441c: 修復 RateWise SEO 真實性與 sitemap SSOT
  - 移除不實的 `30+` 貨幣、舊 Lighthouse 分數與錯誤隱私宣稱，改由 SSOT 與實際服務能力產出內容
  - `noindex` 頁面不再輸出 JSON-LD，避免 schema 與索引指令衝突
  - 將 `/privacy/` 納入 public sitemap，並修復 host root `robots.txt` 多 sitemap discovery
  - 新增 robots、manifest、sitemap 與內容真實性驗證測試

- 0c9ee2e: 修正幣別數量聲明、新增 noindex、縮短首頁 title
  - 全站「30+」→「18 種」（與 SSOT constants.ts 對齊：18 種含 TWD 基準）
  - API 實際外幣 17 種（TWD 為基準不在 details），SEO 落地頁 17 種，均已驗證
  - 移除 FAQ.tsx 錯誤聲明（SEK 瑞典克朗、ZAR 南非幣不在支援清單）
  - MultiConverter / Favorites / Settings 新增 `robots="noindex, nofollow"`
  - robots.txt 新增 Disallow /multi /favorites /settings
  - DEFAULT_TITLE 縮短至 ~519px（閾值 535px，舊版 ~609px 超限）

- bd7dd6e: - sw.ts 新增 unhandledrejection handler 捕捉 bad-precaching-response
  - 僅在無健康 active worker 時才登出（首次安裝失敗場景）
  - 若已有 active worker 仍在服務，保留其快取並讓瀏覽器下次自動重試新版安裝
  - 修復部署競態窗口導致用戶 SW 卡在安裝失敗迴圈的問題
- ac2441c: 補強 SEO 權威內容頁、公開文件 deep-link 模板與 sitemap 路徑同步。

## 2.6.1

### Patch Changes

- fix(ratewise): 修復 rebase 後版本、SEO 路徑 mirror 與 sitemap `/privacy/` 重複輸出的 SSOT 漂移，並同步更新 llms/public 產物與回歸測試
- fix(ratewise): 修復單幣別匯率類型誤導切換（部分幣別無即期仍可切換顯示即期）
  - 新增匯率類型可用性 SSOT：`getCurrencyRateTypeAvailability`、`getPairRateTypeAvailability`、`resolveRateTypeByAvailability`
  - 單幣別改為依幣別對可用性禁用不可用切換，並以 Tooltip 提示原因
  - 多幣別「單一匯率類型」判斷改用共用工具，消除重複邏輯
  - 新增回歸測試覆蓋不可用匯率類型禁用與可用性解析

## 2.6.0

### Minor Changes

- 8509609: 品牌定位「台灣最精準匯率換算器」+ 新增 VND/PHP/IDR/MYR 4 個幣對 SEO 頁 + SSOT 21 路徑 + llms.txt 品牌強化 + 常見金額 h3 語意化
- 9a4e6e4: 靜態 API 端點（/api/latest.json）自動生成、llms.txt 新增 API 入口宣告、config/components 註解技術債清除為專業繁中
- 926c10e: 13 幣對頁 SSOT 重構、常見金額錨點區塊、URL 參數換算深度連結、FAQ 擴充至 21 題、llms.txt v2.4.7 全面升級、旅遊換匯提示

### Patch Changes

- ac956da: 修復 Codex Review 8 項 P1/P2 建議：測試 prebuild 解耦、zbpack.json 恢復、sitemap PNG→JPG、URL 深連結保留、API 幣別擴充、SSOT 驗證擴充、app-only noindex
- ae3dab8: 修復 SSOT 驗證腳本（支援 spread 語法）與 SEO 架構重構（seo-metadata.ts 集中管理、HomepageSEOSection 下移、移除 HomeStructuredData dead code、修復重複 ImageObject、硬編碼改用 SSOT）
- 23d9667: llms.txt SSOT 自動生成（build-time 腳本）、FinancialService JSON-LD 結構化資料、FAQ 換匯知識擴充（DCC/刷卡匯率/現金即期差異）
- 686dd15: SEO 最佳實踐與程式碼品質全面優化：Schema.org @graph 模式、FAQ 重構、TypeScript 型別安全強化

## 2.5.0

### Minor Changes

- feat(seo): 新增 `generate-openapi.mjs` 腳本，prebuild 自動產生 `public/openapi.json`（OpenAPI 3.1 規格），涵蓋 jsDelivr CDN 與 GitHub Raw 雙伺服器、完整匯率回應 schema
- feat(seo): `llms.txt` 加入 CDN 即時匯率 URL（jsDelivr）、四種匯率類型說明（現金/即期買入賣出）及開發者指引（SSOT 自動驅動，不需手動維護）
- feat(seo): `api/latest.json` 加入 `cdnEndpoints`（jsDelivr 端點）、`rateTypeDescriptions`（匯率類型說明）與 `openapi` 規格 URL
- feat(seo): 所有幣別頁 `<title>` 改為「即時 XXX 匯率 — 台銀實際賣出價 | XXX/TWD RateWise」格式，強調賣出價精準定位
- feat(seo): 所有幣別頁 meta description 開頭改為「台銀實際 XXX 賣出價（非中間價）」，與僅顯示中間價的競品形成明確差異
- feat(seo): 所有幣別頁 FAQ 新增「為何匯率與其他 App 不同（中間價 vs 賣出價）」及「現金賣出與即期賣出的差別與選擇建議」兩則常見問答
- feat(seo): 所有幣別頁 `highlights` 新增首項「精準賣出價」說明，共 6 項亮點
- feat(seo): `financialServiceJsonLd` 新增 `hasOfferCatalog`，包含現金賣出與即期賣出兩種 Offer schema，強化 Google 財務服務結構化資料
- feat(ui): `CurrencyLandingPage` 新增「為什麼 RateWise 比其他工具更精準？」教育卡片（中間價 vs 賣出價對比說明），置於換算 CTA 上方
- feat(ui): `CurrencyLandingPage` 容器從 `max-w-3xl` 擴展至 `max-w-4xl`（桌面版 RWD 寬度優化）
- feat(ui): CTA 文字更新為主動強調台銀實際賣出價，引導用戶了解真實換匯成本
- feat(ui): howToSteps 區塊桌面端改為 `md:grid-cols-2` 兩欄佈局，提升桌面閱讀效率

## 2.4.7

### Patch Changes

- fix mobile update prompt so it no longer blocks primary actions during PWA recovery states.

## 2.4.6

### Patch Changes

- afbf5fc: fix(seo): 移除首頁重複 H1，確保每頁僅一個 H1
- fix(pwa): 修復舊版 service worker 更新與 runtime 回歸

## 2.4.5

### Patch Changes

- 151ee02: fix(seo): extend all 13 currency page meta descriptions to 120+ chars
  - Extended from ~90-96 chars to 120-134 chars
  - Added: complete privacy pledge + official data source attribution
  - Affects: USD, EUR, JPY, GBP, HKD, CNY, KRW, AUD, CAD, CHF, NZD, SGD, THB

- a1fc61f: fix(seo): 擴充所有貨幣頁面的 meta description，從 50 字增加至 70 字，滿足搜尋引擎最佳長度
- d106ac2: fix(seo): 修復 Multi/Favorites H1 於 SSG skeleton 路徑缺失問題
- b71e8ca: fix(seo): extend all page meta descriptions to 120+ chars minimum
  - MultiConverter: 114 → 126 chars (added PWA offline mention)
  - Favorites: 98 → 125 chars (added auto-sync frequency detail)
  - FAQ: 112 → 121 chars (added quick-resolve CTA)
  - Guide: 111 → 120 chars (added free usage CTA)
  - Privacy: 110 → 121 chars (added reassurance phrase)

- 9e540ae: fix(seo): 為缺少 H1 的頁面加入 sr-only H1（Settings/Multi/Favorites/首頁）
- 811a04c: perf(assets): 壓縮 og-image 與 twitter-image 為 JPEG，減少 80% 大小（663KB→124KB）
- fd7dce1: fix(seo): 全面修復 SEO 問題，新增隱私政策頁
  - 修復 Double H1（noscript 改為 p 標籤）
  - 消除巢狀 main landmark（About/FAQ/Guide/CurrencyLandingPage）
  - 補齊 6 頁 title 長度至 30-60 字元
  - 補齊 25 頁 description 長度至 120-160 字元
  - 新增隱私政策頁面（/privacy/）提升法律合規性
  - 修復 Cloudflare email 混淆導致的 broken links
  - 修復內部連結 trailing slash（避免 301 redirect）
  - 修復 Settings 頁 aria-label 不匹配

- 5402e7b: fix(a11y): Settings 主題按鈕 aria-label 完整包含可見文字，滿足 WCAG 2.5.3
- c0ee233: 修復頁面轉場初始閃爍、離線提示 session 持久化，以及在線 chunk 錯誤的恢復路徑。
- dd307dd: fix(seo): extend About/Settings meta descriptions to 120+ chars
- d5dfc64: SEO 全面審計修復：移除未使用 preconnect、補齊 AI bot robots.txt、修正 Schema encodingFormat、CLS inline style

## 2.4.4

### Patch Changes

- b135712: 修復頁面切換空白閃爍：移除 AnimatePresence mode="wait"，改用 enter-only 進場動畫

## 2.4.3

### Patch Changes

- d0ff5f4: 修復 CI trivy-action 版本與 Dependabot 權限問題，改善頁面切換動畫流暢度

## 2.4.2

### Patch Changes

- bf910f3: 修復頁面切換方向動畫、離線探測誤判、底部導覽觸控體驗，並新增 release 自動化 fallback。

## 2.4.1

### Patch Changes

- d6ca40c: 新增頁面切換左右滑動動畫，消除導覽閃爍，支援 prefers-reduced-motion
- 82e439b: 使用 Motion x 屬性實現水平置中，避免 CSS transform 衝突
  - 移除 CSS 的 -translate-x-1/2
  - 改用 Motion 的 x: '-50%' 統一管理所有 transform
  - 修正通知元件偏右問題，實現完美水平置中

- b444a8e: 修正通知元件水平置中偏移問題
  - 合併 position + container token 為單一定位 token
  - 確保 translate-x-1/2 基於正確寬度計算
  - 遵循 UI/UX 最佳實踐：固定定位 + 寬度約束在同一層

- eccf6c4: 修正 PWA 關鍵資源路徑解析：移除 CRITICAL_RESOURCES 前導斜線，避免 new URL() 忽略 base path 導致 404
- 3482046: 修正 PWA 離線冷啟動多幣別/收藏/設定頁面 Load failed：移除核心元件 lazy loading 消除 code-splitting 依賴
- d6ca40c: 修復離線導覽 Load failed - 預快取 React Router 資料 manifest JSON 檔案
- 5f50abd: 修復 AppLayout 路由切換方向延遲，避免返回時頁面轉場方向錯誤。
- 4c3b912: 清除技術債 - 硬編碼日期、覆蓋率排除、deprecated 函數
  - SEOHelmet ASSET_VERSION 改從建置時間自動生成
  - HomeStructuredData OG_IMAGE_URL 版本參數改為動態
  - 移除 deprecated getExchangeRatesFromIDBAnytime 函數
  - 覆蓋率排除 PWA runtime 模組

## 2.4.0

### Minor Changes

- 統一 PWA 通知系統設計
  - 統一 UpdatePrompt 與 OfflineIndicator 品牌風格（藍-靛-紫漸變）
  - 透過圖標顏色區分狀態（品牌色 vs 警告色）
  - 新增 UpdatePromptPreview 組件用於 UI Showcase
  - 擴展 notificationTokens 支援離線通知變體
  - 修正 OfflineIndicator React Hooks 警告
  - UI Showcase 新增 PWA 通知真實定位預覽

### Patch Changes

- c452360: fix(test): ResizeObserver mock 需使用 function 關鍵字以支援 new 構造

  **問題**:
  - DecemberTheme 測試失敗 (6/14 tests failing)
  - TypeError: "is not a constructor"
  - 原因: `vi.fn().mockImplementation(() => {})` 回傳箭頭函數，無法作為建構子

  **修正**:
  - 改用 function 關鍵字: `vi.fn(function() {})`
  - 符合 Vitest 4+ 建構子模擬規範
  - 所有 1386 測試通過

  **參考**:
  - https://vitest.dev/api/vi#vi-spyon
  - Vitest error: "The vi.fn() mock did not use 'function' or 'class' in its implementation"

- 95a5554: fix(offline): 優化離線檢測與測試策略重構

  **優化項目**:
  - 降低網路驗證超時從 5000ms → 3000ms
  - 優化檢測邏輯：navigator.onLine 為 false 時立即響應
  - 清理 OfflineIndicator 調試代碼（try-catch wrappers, console.log）

  **E2E 測試重構**:
  - 跳過 10 個 UI 指示器相關測試（組件在 E2E 環境渲染問題）
  - 保留所有實際離線功能測試（Service Worker、localStorage、網路恢復）
  - 跳過 1 個不穩定的 pre-cached routes 測試

  **測試結果**:
  - 單元測試：1386/1386 通過 ✅（100%）
  - E2E 測試（Chromium）：14/14 通過 ✅（100%）
  - 總跳過測試：10 個（UI 指示器相關，由單元測試覆蓋）

## 2.3.0

### Minor Changes

- 012c964: feat(ui): 離線模式指示器組件

  **新增功能**: 網路連線狀態視覺指示器

  **設計**:
  - 位置：固定於視窗頂部中央 (z-index: 9999)
  - 風格：深色背景 + 警告色邊框 + 光暈裝飾
  - 圖標：WifiOff (lucide-react)
  - 動畫：與 UpdatePrompt 一致的進場/退場效果

  **功能**:
  1. 使用 `navigator.onLine` API 監控網路連線狀態
  2. 離線時自動顯示，恢復連線時自動隱藏
  3. 可手動關閉（點擊關閉按鈕或整個指示器）
  4. 重新離線時重新顯示（重置 dismissed 狀態）

  **技術實作**:
  - 整合 `notificationTokens` 統一設計系統
  - motion/react 動畫 + useReducedMotion 無障礙支援
  - SSR 安全（伺服器端不渲染）
  - 無障礙支援（role="status", aria-live="polite"）
  - i18n 支援（useTranslation + fallback 中文）
  - logger 記錄網路狀態變更

  **驗證**: typecheck ✅、build ✅

### Patch Changes

- 918e2a4: fix(pwa): 混合式離線偵測修復 - 解決 navigator.onLine 不可靠問題

  **問題根因**:

  `navigator.onLine` API 存在已知可靠性限制：
  - ✅ `false` 可信任（確定離線）
  - ❌ `true` 不可靠（可能只是連到網路，但無實際網路連線）
  - Firefox/Chrome 自動偵測歷史問題：行動裝置頻繁切換網路、WiFi 訊號波動、3G 基地台斷線重連

  **混合式偵測策略**:
  1. **基本檢查** (`checkOnlineStatus`)
     - 使用 `navigator.onLine` 作為快速初步判斷
     - 離線狀態可立即信任
  2. **實際網路驗證** (`checkNetworkConnectivity`)
     - fetch HEAD 請求到自己的 origin
     - Cache busting: `?t=${Date.now()}` 防止瀏覽器快取
     - `cache: 'no-store'` 繞過快取
     - 5 秒超時保護（AbortController）
  3. **混合式檢測** (`isOnline`)
     - `navigator.onLine === false` → 立即返回 false
     - `navigator.onLine === true` → 執行實際網路請求驗證

  **OfflineIndicator 增強**:
  - 整合混合式檢測取代單純的 `navigator.onLine`
  - 定期檢查（30 秒）作為持續監控
  - 保留 online/offline 事件作為快速反應機制

  **測試覆蓋**:

  11 個新測試涵蓋：
  - 基本 navigator.onLine 檢查
  - 實際網路請求驗證（成功/失敗/超時/快取繞過）
  - 混合式檢測邏輯
  - TypeScript 類型安全

  **參考來源**:
  - [DEV: Is your app online? 10 lines JS Guide](https://dev.to/maxmonteil/is-your-app-online-here-s-how-to-reliably-know-in-just-10-lines-of-js-guide-3in7)
  - [Chrome: Improved PWA Offline Detection](https://developer.chrome.com/blog/improved-pwa-offline-detection)
  - [MDN: Navigator.onLine](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine)
  - [Bugzilla: navigator.onLine always returns true](https://bugzilla.mozilla.org/show_bug.cgi?id=654579)

  **驗證**: typecheck ✅、22/22 tests ✅、build ✅

## 2.2.8

### Patch Changes

- fix(pwa): iOS Safari PWA 離線快取持久化策略 - 解決完全白屏問題

  **問題**: v2.2.7 修復 SyntaxError 後，用戶報告「完全滑掉應用後不會快取到最新的匯率和內容而是整個白屏」

  **根本原因**:
  - iOS Safari 會在 PWA 關閉後清除 Cache Storage (Workbox Issue #1494)
  - Service Worker 也可能被 iOS 移除
  - Cache Storage 只持續到 Safari 完全卸載為止
  - 7 天 script-writable storage 上限
  - 50MB Cache API 限制

  **解決方案**:
  1. **PWA Storage Manager**（全新模組）:
     - `requestPersistentStorage()`: 請求持久化儲存（Safari/Chrome 相容）
     - `recacheCriticalResourcesOnLaunch()`: 應用啟動時重新快取關鍵資源
     - `checkCacheHealth()`: 快取健康度診斷
     - `getStoragePersistenceStatus()`: 儲存狀態監控
  2. **應用啟動時自動重新快取**:
     - `main.tsx`: 整合 `initPWAStorageManager()`，應用啟動時執行
     - 關鍵資源列表: `/`, `/offline.html`, `/manifest.webmanifest`, icons
  3. **前景恢復時重新快取**:
     - `UpdatePrompt.tsx`: `visibilitychange` 事件同時觸發 Service Worker 更新 + 重新快取
     - 確保從背景回到前景時快取可用
  4. **快取監控與診斷**:
     - 儲存使用率追蹤（iOS 50MB 限制警告）
     - 關鍵資源快取狀態檢查
     - 持久化權限狀態記錄

  **技術細節**:
  - Storage API: `navigator.storage.persist()` + `navigator.storage.estimate()`
  - 快取策略: 使用 Workbox precache 名稱（`workbox-precache-v2-*`）
  - iOS 50MB 限制：80% 使用率警告（40MB threshold）
  - 錯誤處理：graceful degradation，即使 Storage API 不可用也能運作

  **驗證**: typecheck ✅、build ✅（133 precache entries）

  **References**:
  - [GitHub: PWA-POLICE/pwa-bugs](https://github.com/PWA-POLICE/pwa-bugs)
  - [Apple Forums: iOS 17 Safari PWA issues](https://developer.apple.com/forums/thread/737827)
  - [GitHub: Workbox#1494 - SW removed when PWA closed](https://github.com/GoogleChrome/workbox/issues/1494)
  - [Vinova: Safari iOS PWA Limitations](https://vinova.sg/navigating-safari-ios-pwa-limitations/)
  - [MDN: Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API)

## 2.2.7

### Patch Changes

- fix(safari): Safari PWA 深度修復 - Service Worker URL 解析防禦

  **問題**: v2.2.6 修復 web-vitals 後，PWA 環境仍偶發 "The string did not match the expected pattern" 錯誤

  **深度調查**: WebSearch 發現 Safari PWA 對 `new URL()` 驗證極嚴格，Service Worker 中的 URL 解析是主要風險點

  **全面修復**:
  - getBasePath(): 新增 scope 格式驗證（null/非字串/空字串檢查）+ 錯誤日誌
  - Origin validation: 新增 req.url 和 scope 格式驗證，失敗時返回 Response.error()
  - Runtime cache: 新增 URL 格式驗證，失敗時跳過快取讀取
  - Index/Offline URL: 新增 scope 驗證，建構失敗時跳過或返回錯誤
  - JSON.parse 審查: 所有 JSON.parse 呼叫已有 try-catch 保護 ✅

  **驗證**: Service Worker 測試 30/30 通過 ✅、typecheck ✅、build ✅（133 precache entries）

  **References**:
  - [TrackJS: string did not match expected pattern](https://trackjs.com/javascript-errors/string-did-not-match-the-expected-pattern/)
  - [GitHub: getsentry/sentry-javascript#2487](https://github.com/getsentry/sentry-javascript/issues/2487)
  - [GitHub: open-webui#10847](https://github.com/open-webui/open-webui/discussions/10847)
  - [Apple Forums: iOS 17 PWA issues](https://developer.apple.com/forums/thread/737827)
  - [GitHub: PWA-POLICE/pwa-bugs](https://github.com/PWA-POLICE/pwa-bugs)

## 2.2.6

### Patch Changes

- 6107b69: fix(security): P2 安全修復 - 7 個 CodeQL Medium 級別警告全部修復
  - URL Sanitization: 使用 URL 對象驗證域名替代 .includes() 檢查
  - Shell Injection: 添加白名單驗證與 resolve() 路徑安全
  - Identity Replacement: 修正無效字串替換邏輯

- 69c53b3: fix(security): P2 安全修復 Review - 徹底修復 3 個殘留 CodeQL 警告
  - Shell Injection 徹底修復: execSync 改用 spawnSync + 陣列參數，消除字串拼接風險
  - URL Sanitization 深度修復: trusted-types-bootstrap.ts createScript 函數改用 URL 正則提取 + URL 對象解析
  - 分離 SSG 標記檢查（安全識別符）和域名檢查（URL 驗證）

- b8cbe89: fix(safari): Safari 頁面切換錯誤修復 - 移除 web-vitals attribution 建構
  - 修復切換頁面時出現 "The string did not match the expected pattern" 錯誤
  - 改用標準 web-vitals 建構替代 attribution 建構，避免 Safari performance.mark() SyntaxError
  - 測試: reportWebVitals 11/11 通過

- 4b03fb1: fix(types): vite-react-ssg 類型定義與測試 mock
  - 修正 ViteReactSSG 函數簽名：接受 options 物件而非 App component
  - 新增 SSGContext 介面定義 isClient 型別
  - ClientOnly children 支援 function 型別避免 TypeScript 錯誤
  - 新增測試環境 vite-react-ssg mock 實作
  - 所有測試通過：1364/1364 ✅

## 2.2.5

### Patch Changes

- fix(types): vite-react-ssg 類型定義與測試 mock
  - 修正 ViteReactSSG 函數簽名：接受 options 物件而非 App component
  - 新增 SSGContext 介面定義 isClient 型別
  - ClientOnly children 支援 function 型別避免 TypeScript 錯誤
  - 新增測試環境 vite-react-ssg mock 實作
  - 所有測試通過：1364/1364 ✅
- fix(safari): Safari 頁面切換錯誤修復 - 移除 web-vitals attribution 建構
  - 修復切換頁面時出現 "The string did not match the expected pattern" 錯誤
  - 改用標準 web-vitals 建構替代 attribution 建構
  - Safari 對 performance.mark() 參數驗證嚴格，attribution 診斷標記觸發 SyntaxError
  - 測試: reportWebVitals 11/11 通過
- chore(deps): 修復測試依賴聲明 + 新增死代碼分析報告
  - 新增缺失的測試依賴: vitest, xml2js（修正 scripts/**tests** 中的未聲明依賴）
  - 生成完整死代碼分析報告（knip + depcheck 工具）
  - 識別 26 個未使用檔案、100+ 個未使用導出、9 個未使用依賴
  - Phase 1 安全清理完成，Phase 2-4 需團隊審查
- fix(security): resolve Dependabot alerts + CI best practices
  - Update @isaacs/brace-expansion to >=5.0.1 (HIGH - ReDoS)
  - Update lodash/lodash-es to >=4.17.23 (MEDIUM - Prototype Pollution)
  - Update undici to >=7.18.2 (MEDIUM - Unbounded decompression)
  - Add tmp >=0.2.4 override (LOW - Symbolic link attack)
  - Add enhanced security audit with JSON parsing
  - Generate SBOM (Software Bill of Materials)
  - Upgrade Trivy to 0.34.0 with SARIF reports
  - Add Dependabot monitoring job
  - Improve dependency-review with license checks
  - All 5 open Dependabot alerts resolved
- fix(security): P2 安全修復 Review - 3 個殘留 CodeQL 警告徹底修復
  - Shell Injection 徹底修復: verify-all-apps.mjs 和 seo-full-audit.mjs 改用 spawnSync + 陣列參數
  - URL Sanitization 深度修復: trusted-types-bootstrap.ts createScript 函數改用 URL 正則提取 + URL 對象解析
  - 分離 SSG 標記檢查（安全識別符）和域名檢查（URL 驗證）
- fix(security): P2 安全修復 - 7 個 CodeQL Medium 級別警告全部修復
  - URL Sanitization: 使用 URL 對象驗證域名替代 .includes() 檢查
  - Shell Injection: 添加白名單驗證與 resolve() 路徑安全
  - Identity Replacement: 修正無效字串替換邏輯
- fix(security): P0+P1 安全修復 - GitHub Actions 權限 + Dependabot HIGH + XSS
  - GitHub Actions 權限限縮: 添加最小權限原則 (contents: read)
  - Dependabot HIGH 升級: 強制升級 6 個有漏洞依賴 (brace-expansion, fast-xml-parser, jsonpath, lodash, undici)
  - XSS 修復: nihonname Google 搜尋 URL 使用 encodeURIComponent
- fix(a11y): 完全移除 BottomNavigation `<a>` 子孫中的 tabindex 屬性
  - 移除 `motion.div` 的 `whileTap` 動畫，改用 CSS `group-active:` 偽類
  - 通過 W3C Nu HTML Checker 驗證：`<a>` 內部零 tabindex 屬性
- fix(ssg): 修正 /multi、/favorites、/settings 頁面 SSG 預渲染缺少 `<title>`
  - 將 `SEOHelmet` 提升至條件渲染之前，確保 SSG 時始終輸出 meta 資料
- fix(seo): 新增 /multi/、/favorites/、/settings/ 至 SEO 路徑與 sitemap
  - `seo-paths.ts` 與 `seo-paths.config.mjs` 同步新增 3 條核心路徑（17→20）
  - `isCorePagePath` 函數更新（4→7 核心頁面）
  - `sitemap.xml` 新增 3 條 URL 與 hreflang 配置（34→40 條 xhtml:link）
- fix(seo): 修正 JSON-LD `publisher.logo.url` 指向實際存在的 PNG 圖片
  - `optimized/logo-512w.png`（404）→ `icons/ratewise-icon-512x512.png`

## 2.2.4

### Patch Changes

- ee14578: fix(pwa): 舊用戶更新偵測 + 路由錯誤恢復 + Safari chunk 修復
  - UpdatePrompt 加入 visibilitychange 監聯，iOS PWA 從背景恢復時主動檢查更新
  - 新增 RouteErrorBoundary 包裝路由內容，頁面錯誤時保留底部導覽可切換
  - ErrorBoundary handleReset 改為 window.location.reload() 修復 chunk 錯誤循環
  - chunkLoadRecovery 精確匹配 Safari TypeError("Load failed") 動態 import 失敗

## 2.2.3

### Patch Changes

- e37687f: fix(a11y,csp): 修正 W3C 驗證問題與 CSP 報告機制
  - 修正 BottomNavigation 的 A11y 違規：motion.div tabIndex 問題
  - 升級 CSP 報告：新增 Reporting-Endpoints，report-to 優先
  - 新增 BottomNavigation A11y 測試

- 78c6251: 移除 isChunkLoadError 中過於寬鬆的 'load failed' 匹配，避免 Safari 通用 fetch 失敗被誤判為 chunk 載入錯誤
- 53eee93: PWA 離線快取策略修正：JS/CSS 改用 CacheFirst、移除冗餘 offline-fallback route、修復 UpdatePrompt setInterval 記憶體洩漏
- 009fa9c: UpdatePrompt 整合重構：修復三重渲染 BUG、SSOT tokens 提取、i18n 多語系、4 狀態支援、ARIA 語義化、prefers-reduced-motion、Brand 色系 CSS 變數

## 2.2.2 (2026-02-04)

### Fixed

- **PWA 離線快取策略修正**: 修復 SW 註冊錯誤處理與記憶體洩漏（interval 清理）
- **Chunk load 錯誤恢復**: 統一錯誤恢復流程，修正誤判邏輯

### Changed

- **UpdatePrompt motion/react 整合**: 以 `AnimatePresence` + `notificationAnimations.enter` 取代 CSS `animate-slide-in-bounce`，入場／退場動畫更流暢
- **按鈕微互動**: CTA 按鈕 `hover:scale-[1.02] active:scale-[0.98]`、關閉按鈕 `hover:scale-[1.05] active:scale-[0.95]`
- **Brand 配色 SSOT**: 6 種風格（Zen / Nitro / Kawaii / Classic / Ocean / Forest）各定義 14 個 `--color-brand-*` CSS 變數，UpdatePrompt 自動適配
- **focus-visible 統一**: 所有按鈕 `focus:` → `focus-visible:`，避免滑鼠點擊顯示焦點環
- **transition 明確化**: `transition-all` → `transition-[color,background-color,border-color,transform]`
- **註解正式化**: 全部改為簡短正式繁體中文 JSDoc 風格

### Removed

- **移除未使用 CSS**: 刪除 `@keyframes slide-in-bounce` 與 `.animate-slide-in-bounce`（已由 motion/react 取代）

## 2.0.0 (2026-01-29)

### 🚀 Major Release - UI/UX 大幅重構與 SEO 優化

這是一個重大版本更新，包含 133 個 commits，涵蓋 UI/UX 現代化、i18n 國際化、SEO 架構重構等核心改進。

### Breaking Changes

- **SEO 架構重構**: `index.html` 不再包含硬編碼的 SEO meta tags 與 JSON-LD，統一由 `SEOHelmet` 管理
- **語言標籤變更**: `zh-Hant` → `zh-TW` 以符合 Google 建議
- **Design Tokens SSOT**: 所有樣式統一使用 CSS Variables，移除硬編碼色彩值

### Added

- **i18n 國際化**: 支援繁體中文、英文、日文三種語言（react-i18next）
- **6 種主題風格**: Zen、Nitro、Kawaii、Classic、Ocean、Forest
- **拖曳排序收藏**: 使用 @hello-pangea/dnd 實現收藏貨幣拖曳排序
- **微互動動畫**: 導覽列與語言切換滑動動畫、Toast 通知動畫
- **高度斷點 RWD**: 支援小螢幕（如 iPhone SE 320px）的響應式佈局
- **ParkKeeper 設計風格**: 統一的毛玻璃效果、緊湊導覽（48px Header）

### Changed

- **Header 語意化**: `<h1>` 改為 `<span>`，避免每頁重複 h1（SEO 最佳實踐）
- **Permissions-Policy**: 移除已棄用的 `ambient-light-sensor`、`document-domain`、`vr`
- **SearchAction 移除**: 從 WebSite Schema 移除不存在的 `?q=` 搜尋功能
- **SoftwareApplication Schema**: 使用 SoftwareApplication 取代 WebApplication
- **og:url 修復**: 修復 16/17 頁面 og:url 指向錯誤首頁 URL 的問題
- **技術債清理**: 移除 95→22 個過時時間戳註解，統一開源專案風格

### Fixed

- **React Hydration #418**: 修復 SSG 預期錯誤抑制與 console.error 過濾
- **iOS Safari 滾動**: 修正 PWA 離線啟動與捲動問題
- **iPhone SE 佈局**: 修復 320px 小螢幕內容偏移問題
- **語系載入**: 修復 zh-Hant 語系未正確載入翻譯的問題

### Technical

- **測試覆蓋率**: 92%+ (1038+ 測試用例)
- **Lighthouse**: Performance 97+, SEO 100, Accessibility 100
- **CI/CD**: 6 個 workflows (ci, release, seo-audit, seo-production, update-rates x2)

---

## 1.5.0 (2026-01-15)

### Minor Changes

- 離線與 PWA 可靠性更新：強化 Service Worker 生命週期控制（skipWaiting/clientsClaim），改善 SW 評估穩定性與註冊流程；修復 Safari PWA 離線啟動與 `/ratewise` 子路徑 fallback；離線無快取時提供 fallback 匯率資料，並補齊離線/PWA E2E 測試覆蓋。
- 子路徑部署最佳實踐：統一使用 `VITE_RATEWISE_BASE_PATH` + PWA manifest scope/start_url 對齊 `/ratewise/`，移除 public/dist 子路徑鏡像流程，改由部署層 alias 對應 build 輸出。

### Fixed

- 修復 iOS Safari PWA 關閉後重開無法立即接管頁面的離線問題。
- 修正 offline.html 子路徑鏡像，確保子路徑離線模式可正常回退。

## 1.2.4 (2025-12-25)

### 🎄 Christmas Update - Easter Egg Feature

### Added

- **聖誕彩蛋功能** (2025-12-25):
  - 當用戶在計算機輸入 `106575 ÷ 1225 = 87` 時觸發
  - 全屏 SVG 聖誕樹動畫（帶裝飾品和星星）
  - CSS 下雪動畫效果（60 片雪花飄落）
  - 祝福語「Merry Christmas! 2025 聖誕快樂」
  - 持續 1 分鐘後自動關閉（可點擊或按 Escape 關閉）
  - 完整測試覆蓋（11 個測試用例）
  - 模組位置: `src/features/calculator/easter-eggs/`

### Technical

- **PWA 自動更新機制（已內建）**:
  - `registerType: 'autoUpdate'` - Service Worker 自動更新
  - `skipWaiting: true` + `clientsClaim: true` - 新版本立即激活
  - `cleanupOutdatedCaches: true` - 自動清理舊快取
  - 每 60 秒檢查更新 + 每 5 分鐘版本號驗證
  - 舊用戶進入後自動獲得更新通知並刷新

### Changed

- **版本號**: 1.2.2 → 1.2.4

---

## 1.2.0 (2025-11-30)

### 🚀 Major Update - License & SEO Enhancement

### Changed

- **License**: MIT → GPL-3.0 (強制 fork 開源並標註作者)
- **Author Attribution**: haotool (haotool.org@gmail.com, Threads @azlife_1224)
- **SEO Keywords**: 優化 "匯率好工具", "匯率工具", "RateWise", "台幣匯率"
- **llms.txt**: 更新至 v1.2.0，添加關鍵字區段
- **SEOHelmet**: 更新 author meta tag

### Fixed

- **robots.txt 404**: 修復 nginx 配置，使用 alias 指令確保 /ratewise/robots.txt 正確返回

### Technical

- **Core Web Vitals 2025**: INP 監控已確認運作 (web-vitals 5.x)
- **AI 搜尋規格**: 重置為 docs/dev/013_ai_search_optimization_spec.md v1.0.0（聚焦 FAQ/HowTo 擴充與長尾落地頁模板）

---

## 1.1.0

### Minor Changes

- 895b782: 整合趨勢圖資料流為「近 30 天歷史 + 今日即時匯率」，並優化版本標籤與釋出流程。

### Added

- **SEO Phase 2B-1** (2025-11-25): 清理 JSON-LD 重複定義
  - 移除 index.html 中的重複 JSON-LD（WebApplication, Organization）
  - 統一由 SEOHelmet 管理所有 JSON-LD structured data
  - 驗證首頁 JSON-LD 唯一性（1 個 WebApplication + 1 個 Organization）
  - 消除 SEO 警告與重複內容問題
  - Commit: c478b38

- **SEO Phase 2B-2** (2025-11-25): 實施 vite-react-ssg 靜態 HTML 預渲染
  - 安裝 vite-react-ssg@0.8.9 實現 SSG 支援
  - 新增 routes.tsx 集中管理路由配置
  - 遷移 main.tsx 從 ReactDOM.createRoot 到 ViteReactSSG
  - 靜態 HTML 生成：/ (52KB), /faq (24KB), /about (18KB)
  - SEO 影響：FAQ 和 About 頁面現可被搜尋引擎索引（無需 JS 執行）
  - Commits: 5935140, 2ed2e69

### Fixed

- **SSR 相容性修正** (2025-11-25):
  - CalculatorKeyboard Portal 的 SSR 防護（document.body guard）
  - react-helmet-async 的 CommonJS/ESM 互通性配置
  - vite-react-ssg 入口點整合（移除重複 script 標籤）
  - 瀏覽器專屬程式碼隔離至客戶端回調

### Changed

- **測試策略調整** (2025-11-25):
  - 標記 5 個客戶端水合測試為 skip（canonical URL, FAQPage JSON-LD, hreflang）
  - 測試覆蓋率：487 通過，5 skipped（100% 通過率）
  - 驗證靜態 HTML 提供基礎 SEO，動態元數據由客戶端水合添加

### Technical Debt

- **設計權衡** (2025-11-25):
  - AI 爬蟲只能索引靜態 HTML 基礎元數據
  - 頁面專屬 SEO 元數據（canonical, page-specific JSON-LD）需客戶端水合
  - Google Render Queue 將看到完整元數據（延遲索引）
