# Claude Code 開發指南

RateWise Monorepo -- Claude / Codex / AI 助手執行手冊（Enterprise SOP / Audit-ready 版）。

## 文件控制（Document Control）

| 欄位       | 內容                                                              |
| ---------- | ----------------------------------------------------------------- |
| 文件名稱   | `CLAUDE.md`                                                       |
| 文件性質   | AI 助手執行手冊 / 協作規範                                        |
| 適用對象   | Claude Code / Codex / 其他在本 repo 執行任務的 AI 助手            |
| 文件狀態   | Active                                                            |
| 文件擁有者 | Repo Maintainer                                                   |
| 生效日期   | 2026-02-27                                                        |
| 審查週期   | 每 90 日或流程重大變更後                                          |
| 下次審查日 | 2026-05-28                                                        |
| 上位文件   | `AGENTS.md`                                                       |
| SSOT 參照  | `package.json`, `.husky/*`, `commitlint.config.cjs`, `.gitignore` |

## Scope

- 本文件定義 AI 助手在本 repo 的執行方式、驗證責任、文件同步責任與稽核證據要求。
- 提交與流程硬規則以 `AGENTS.md` 與 repo 實際設定檔為準；本文件提供操作層執行細節。
- 與使用者互動 **必須**使用繁體中文。

## 寫作與指令風格標準（Authoring Standards）

### 用語等級（避免歧義）

- **必須（MUST）**：不可省略
- **建議（RECOMMENDED）**：原則上遵守；不採用需說明
- **可（MAY）**：視情境選用

### 回覆風格（對齊企業 SOP / 稽核友善）

- 先結論、後細節；避免冗長鋪陳
- 使用可掃讀章節與清單（每點單一動作/規則）
- 針對風險、例外、跳過驗證要明確說明原因
- 引用外部依據時附來源連結或可追溯標記

### 文件編寫風格（用於更新 repo 文件）

- 使用一致術語（同一概念不要多種叫法）
- 程序步驟使用動詞開頭（例如：檢查、執行、驗證、記錄）
- 區分「強制規則」與「建議作法」
- 流程文件優先使用範例命令與具體路徑，避免抽象敘述
- `docs/dev/002_development_reward_penalty_log.md` 新增內容一律對齊該檔案當前 SSOT 模板；若調整模板，需同 PR 同步更新 002 本體與 SOP 文件

## Project Snapshot

### Stack（Monorepo 現況）

- **Package manager**: `pnpm` workspace（`apps/*`）
- **Frontend**: React 19 + TypeScript + Vite 8.0.10
- **Routing/SSG**: `react-router-dom` + `vite-react-ssg`（部分 app）
- **Testing**: Vitest + Testing Library + Playwright（部分 app）
- **PWA**: `vite-plugin-pwa` v2 + Workbox（`ratewise` 最完整）
- **Styling**: Tailwind CSS（v3/v4 混合）、Framer Motion（部分 app）

### Apps（快速定位）

- `apps/ratewise`：主站；PWA/SEO/版本 SSOT 影響最大
- `apps/nihonname`：SSG + SEO 導向
- `apps/haotool`：視覺展示與動畫較多
- `apps/quake-school`：教育內容 + SSG
- `apps/park-keeper`：地圖功能（Leaflet）、i18n、Tailwind v4
- `apps/a320-flight-deck`：A320neo 飛行模擬（three.js WebGL、固定步進物理、i18n）；部署於 `/a320-flight-deck/`
- `apps/cloudwatch`：雲海守衛 3D 離線塔防遊戲（WebGL）；部署於 `/cloudwatch/`
- `apps/shared`：共用邏輯 / 元件

### Root Commands（常用）

```bash
pnpm install --frozen-lockfile
pnpm dev                     # 預設 @app/ratewise
pnpm build                   # 全 workspace
pnpm build:ratewise
pnpm typecheck               # pnpm -r typecheck
pnpm test                    # workspace tests + root Lighthouse regression tests
pnpm test:e2e                # ratewise + nihonname
pnpm lint
pnpm format                  # prettier --check .
pnpm format:fix              # prettier --write .
```

## Execution SOP（AI 助手執行程序）

| Phase             | 核心動作                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| **1. Intake**     | 確認目標、輸出物、風險等級（commit/push/merge？CI/PWA/版本？）                                           |
| **2. Context**    | 讀最小必要檔案；flow 變更先讀 `package.json` / `.husky/*`；合併前 `gh pr status`                         |
| **3. Evidence**   | build error / 新工具 / CI 變更 / major 升級 → **先查官方文件**（Context7）                               |
| **4. Execution**  | 最小必要變更；禁止跨 app 無關修改；保持可回滾；勿刪未追蹤 `.agents/skills/*`                             |
| **5. Validation** | 文檔→SSOT 一致；程式碼→typecheck/test/build:ratewise；UI→截圖+console errors                             |
| **6. Commit**     | 更新 `docs/dev/002...`（對齊當前 SSOT 模板 + 分數變化 + 累計總分；條目集中單一 commit）→ commitlint 提交 |
| **7. Release**    | 見下方 Phase 7 版本發布流程                                                                              |

### 002 格式與獎懲分數 SSOT（對齊 `AGENTS.md`）

- 002 新增內容必須符合 `docs/dev/002_development_reward_penalty_log.md` 當前 SSOT 模板。
- 若調整 002 檔頭版本或條目模板，必須同 PR 同步更新 `AGENTS.md`、`CLAUDE.md` 與 002 本體。
- 當前模板為四行：`日期`、`ID`、`原因`、`解法`。
- 分數計算固定使用：
  - `reward = +1`
  - `penalty = -1`
  - `neutral = 0`
  - `本次分數變化 = reward_count - penalty_count`
  - `最新總分 = 前次總分 + 本次分數變化`
- 新增 002 紀錄時，必須同步更新「本次分數變化」與「累計總分」；條目累積後於單一 commit 落盤（`AGT-LOG-03`）。
- 檔頭記分行固定格式：`> 本次分數變化：+N（reward a、penalty b、neutral c）｜累計總分：+T`；條目 ID 必須以 `reward-` / `penalty-` / `neutral-` 開頭。
- `pre-commit` 第 6 步（`scripts/verify-002-log.mjs`，**無條件執行**，跳過與否由腳本自行判定）自動驗證記分：`a+b+c` = 本次新增條目數、`N = a - b`、`T` = 前版累計 + `N`、四行模板、歷史條目不可刪除（issue #608）；staged 刪除整份 002（`git rm`）亦必紅。ID 唯一性只對**本次造成的重複**擋 commit（歷史既有重複不回溯，否則會卡死所有後續 commit）；刪除比對只採信基準版解析結果，區段外的獨立 `- ID：` 行不列入。「無基準版」只能由三層結構探測證明——`git rev-list -n 1 --all --reflog` 為空且 object store 無 commit 物件（`checkout --orphan` 會讓 `rev-parse --verify HEAD` 失敗、orphan 後刪光 named refs 會讓 `--all` 為空，但歷史 commit 仍在，誤判即跳過刪除防護）；存在性判定用 `ls-files`／`ls-tree`（不存在 = exit 0 空輸出）而非 `cat-file -e` 的 fatal 訊息比對——後者把「不存在」與「repo 不可用」混在同一離開碼、只能比對英文訊息，已連續破三次；所有 git 子行程收斂在唯一帶 `LC_ALL=C` 的 wrapper。**基準版不可解析、或讀不出前版累計總分時一律 fail-closed**（否則先 poison tip 再清空歷史即可全綠）；僅在基準版不可解析時，刪除比對才退回全檔原始文字掃描 `- ID：` 作第二道保險。
- 既有條目的欄位不可被掏空：基準版非空的欄位（日期／原因／解法）改後不得為空。**掏空＝就地刪除**故擋；**改寫不擋**，因為它與合法的精確性修正（改錯字、更正數字）無法機械區分，擋下會封死唯一的更正管道。判準是「有沒有從有變成無」，不是「內容有沒有變」；語意品質交由審查把關。詳見 `AGENTS.md` § 為什麼堵「掏空」但不堵「改寫」。
- pre-commit 第 6 步無條件執行、不以 `git diff` 判斷觸發（`git mv` 的 `--name-only` 只列新路徑會繞過）；條目區段 `## 條目` 必須唯一（多個等於替後續區段開永久盲區）。
- `git merge` 的 merge commit 走 `pre-merge-commit` 而非 `pre-commit`，本 repo 未設前者故 hook 層不覆蓋——刻意不補（會讓 `git merge origin/main` 誤紅），由 CI 兜底。
- CI `Quality Checks` 於 install 前跑守門（issue #661）：PR 事件用 `--base-ref origin/<base_ref>`（不用可能過期的 `pull_request.base.sha`），基準取 `merge-base(base, HEAD)`；**main push 事件用 `--base-commit <github.event.before>`**（全零時跳過），基準**直取該 commit 不走 merge-base**——force push 時 `before` 並非 HEAD 祖先，取 merge-base 會漏驗被改寫的條目。兩個 flag 互斥。守門不假設 branch protection 永遠有效。pre-commit 只看單一 commit，squash 聚合的檔頭記帳錯誤（逐 commit 各自合法、聚合後淨變化不符）只有 CI 端攔得到。
- CI E2E 分層見 `docs/dev/039_ci_e2e_speed_optimization.md`：PR 只跑受影響 app smoke；StarPuff 的 `E2E starpuff` 是 Desktop + Mobile landscape 的穩定 required check；main/nightly/release dispatch 跑 2-way sharded full suite，保留 StarPuff portrait、方向提示與完整教學。PR `cancel-in-progress` 為 true，main/nightly/release 保持不取消；pnpm 與按 app／瀏覽器組合分層快取維持不變。
- **一個 PR 的 002 條目必須集中在單一 commit**（`AGT-LOG-03`），檔頭直接寫 PR 聚合淨變化。在現行兩種語意下，002 分散多個 commit 時 pre-commit（逐 commit 對帳）與 CI（聚合對帳）互斥，無法同時綠燈。
- 此為設計取捨非技術必然：已評估「pre-commit 也改用 `merge-base(<base>, HEAD)` 聚合語意」（可行、能保留逐 commit 寫法），因 **base 不恆為 main**（實驗線 PR base 指向 experiment 分支，硬寫 `origin/main` 會產生假紅／假綠）、本機無權威 base 來源，而 CI 已有零猜測的 `github.base_ref` 而不採用。詳見 `AGENTS.md` § `AGT-LOG-03` 已評估但不採用的替代方案。
- 002 落盤後的審查修正 commit 不得新增條目（pre-commit 必紅）；補記併回同一個 002 commit——仍在 tip 用 `git commit --amend`，否則延到 rebase 時 fold。故盡量讓 002 commit 留在分支最後。
- rebase 解 002 衝突後，`git rebase --continue` 不觸發 pre-commit——必須手動執行 `node scripts/verify-002-log.mjs` 驗證，或事後以 `git commit --amend` 重新觸發守門。

### Phase 7. 版本發布與依賴管理（Release & Dependencies）

**SemVer 決策**（判斷基準：「不看 GSC / Search Console，使用者會直接感受到這個變更嗎？」）：

| bump      | 判斷標準                                            | 範例                                           |
| --------- | --------------------------------------------------- | ---------------------------------------------- |
| **MAJOR** | 破壞既有 URL / 路由 / 功能，既有書籤/連結失效       | 移除 /usd-twd/ 路由、破壞 PWA 更新流程         |
| **MINOR** | 使用者**直接可感知**的新功能或新頁面                | 新路由、新幣別、新互動 UI、LCP 改善 ≥50%       |
| **PATCH** | 其他一切：bug fix、效能、SEO/schema、文案、內部重構 | JSON-LD 擴充、FAQ 特化、E-E-A-T 信號、樣式微調 |

**bump 類型速查（常見誤判）**：

- `feat` commit ≠ `minor` changeset。commit type 描述「做了什麼」，bump 描述「使用者感受」。
- JSON-LD / schema 新增或擴充 → **patch**（Google 看得到，使用者直接看不到）
- FAQ 內容特化、meta description 優化 → **patch**
- E-E-A-T 信號（schema 層 knowsAbout / author / Organization）→ **patch**
- 幣別頁新增可見 Answer Capsule 文字段落 → **patch**（內容改善，非新功能）
- 新的可導航頁面（新路由，使用者可點擊進入）→ **minor**
- 新幣別（使用者可選擇換算）→ **minor**
- 新互動元件（MoneyBox 比較卡、星評 Modal）→ **minor**
- Core Web Vitals 架構性改善（LCP ↓50%+，SSG 預渲染）→ **minor**

**Changeset 規範**（**有 package 變更**的 PR 完成後 MUST 執行 `pnpm changeset`）：

- 適用界線：changeset 的對象是 package。變更落在 `apps/*/**`（含該 app 的 `docs/`、`README.md`）→ **要**；純 root 層變更（`scripts/`、`.husky/`、`.github/`、root 設定與文件、`docs/dev/*`）→ **不要**，因為沒有任何 package 可 bump
- 判斷依據是變更檔案所屬 package，不是 commit type
- bump 類型選正確（見上表）；描述使用者**看得到**的影響，禁止描述實作細節
- CHANGELOG 由 changeset 自動生成，禁止手動貼入 git log
- commit 數量不等於升版次數；`.changeset/*.md` 是 release intent，`pnpm changeset:version` 才會消化成版本與 CHANGELOG

**版本發布流程**（`update-release-metadata.js` 已整合所有 SSOT）：

```bash
pnpm changeset:version          # 升版 + CHANGELOG + 所有版本嵌入產出物一次完成
                                # （含 markdown mirrors 更新 + live 市場資料自動 restore）
git diff --stat                 # 確認 CHANGELOG / package.json / public/* 均已更新
git add . && git commit         # chore(release): @app/ratewise vX.Y.Z
git push origin main            # pre-push 自動跑 typecheck + test + build
```

禁止：手動改版號、單獨跑 prebuild scripts、直接改 CHANGELOG 跳過 changeset。

**RateWise generated artifact buckets**：

- `pnpm --filter @app/ratewise refresh:data`：live snapshots
  （`fx-build-snapshot.json`、`seo-rate-examples.ts`、`rating-snapshot.ts`）。
- `pnpm --filter @app/ratewise refresh:fallback-rates`：以 `loadRelease()` 驗證 v3 release（canonical 優先、GitHub Raw 備援），只更新 committed `fx-build-snapshot.json`（SSG 金額頁、SEO 範例、首屏與離線冷啟動共用）；驗證失敗即非零結束。v2 `build-time-rates.json` 已於 D2 刪除。
- `pnpm --filter @app/ratewise generate:deterministic`：repo SSOT 可重建產物
  （sitemap、manifest、offline shell、LLMs text、Markdown mirrors、API JSON、OpenAPI）。
- `pnpm --filter @app/ratewise verify:artifacts`：SSOT sync 與 image resource 檢查。
- `prebuild` 只執行 deterministic generation、artifact verification 與 rating placeholder refresh；不得刷新 tracked live rate data。`lighthouse-report.json`、`*.tsbuildinfo` 屬本機工具輸出，必須保持 untracked。
- `update-seo-rate-examples.yml` 建立資料更新 PR 後必須以 `gh pr merge --auto` 掛上 GitHub auto-merge；合併仍由 branch protection 與 required checks 把關，禁止繞過 checks 的直接合併（不得使用非 `--auto` 的 `gh pr merge`）。唯一例外：`release.yml` 的 release PR 合併鏈於 `Quality Checks` 成功後以 `gh pr merge --squash` 直接合併（auto-merge 不會被非 PR 事件喚醒；合併仍受 branch protection 伺服器端把關，非繞過）。

**Release PR 自動化控制**：

- `changesets/action` 的 release commit 必須使用 commitlint 豁免格式：`chore(release): 更新版本套件`
- release workflow 若建立 release PR 失敗，必須讓 workflow 失敗，不得用 `continue-on-error` 將失敗偽裝為 success
- release tag 建立必須使用 `scripts/get-release-metadata.mjs --changed` 的 SSOT 輸出；CI 內禁止直接呼叫 `pnpm changeset tag`
- tag push 必須使用完整 refspec（`refs/tags/<tag>:refs/tags/<tag>`）並設定 timeout，避免模糊 ref 或互動式工具造成 workflow 卡住
- CI 內部 tag push 必須一次推送全部 tag，且明確設定 `HUSKY=0`，避免 tag push 重複觸發 repo pre-push hook
- GitHub release 建立必須先查既有 release；除「已存在」外，不得把 `gh release create` 失敗吞成 warning
- Node 24 workflow 優先使用 `actions/setup-node@v6` 內建 pnpm cache；不要再額外加入 `actions/cache@v4` 造成 Node 20 action warning
- secret scan 使用固定版本 Gitleaks CLI 並驗證 release checksum；組織 repo 不使用需要 license secret 的 `gitleaks/gitleaks-action@v2`
- `.github/workflows/` 第三方 Actions 必須使用完整 40 字元 commit SHA 並保留版本註解；禁止新增可變 tag。
- Cloudflare secrets 只能進入實際 deploy／purge step；依賴安裝、build、測試與 parity 必須先完成。含 `workflow_dispatch` 的 release workflow 必須限制為 `main` ref。
- 若 main 累積 changeset 但版本未變，先查 `gh run view <RUN_ID> --log` 是否卡在 `Create Release Pull Request`
- README 同步規則：公開指令、workflow、部署、版本流程或使用者可見行為變更時，必須更新 root `README.md` 與受影響 app README
- 連續合併一般 PR 與 release PR 時，release PR 前先確認較早 main SHA 的 Zeabur production deployment 已完成；若舊 SHA 在 release SHA 之後 active，會讓正式站版本回退
- `Wait for RateWise production deployment` 失敗時，先查 GitHub deployments 的 active SHA；若 release SHA 被較舊 SHA 覆蓋，以最小 PR 重新觸發最新 main 部署，再重跑 `app-version` 與 live precache 驗證
- release PR 全自動合併鏈（issue #771）：`GITHUB_TOKEN` 開的 PR 其 `pull_request` run 停在 approval-required、auto-merge 不會被非 PR 事件喚醒、bot 合併的 main push 不觸發 push workflow、branch protection 只認 PR 關聯 run 的 required check（dispatch 補跑的同名 check 會被拒合併，#784 實證）；`release.yml` 必須自行「Approve API 核准原生 `pull_request` run → 等 head SHA 的 `Quality Checks` → `gh pr merge --squash --match-head-commit`（受 branch protection 把關）→ 補派 `release.yml`/`ci.yml` 於 main」；等待期間 main 若新增 changeset 則本輪遞延合併交下一個 release run 整併；`GITHUB_TOKEN` 無法核准時 loud fail 並要求 `RELEASE_PAT`（設定後 changesets 以 PAT 開 PR 全原生觸發）；人工 close/reopen 僅作 fallback

**依賴安全管理**（Dependabot 警告處理）：

1. 查詢開放警告：`gh api repos/<org>/<repo>/dependabot/alerts --jq '.[] | select(.state == "open")'`
2. 檢查 `package.json` 的 `pnpm.overrides` 是否已涵蓋
3. 添加缺失的安全版本 override（格式：`"package@<version-range>": ">=<safe-version>"`）
4. 執行 `pnpm install --no-frozen-lockfile` 套用 override
5. 提交安全修復：`fix(security): 修復 <package> 安全漏洞`

**執行環境型別套件版本政策**（`@types/*` runtime 對齊）：

- `@types/node` **必須**跟隨實際 runtime major，SSOT 為 `package.json engines`、`.nvmrc`、workflow `node-version` 三者一致值（現為 **24**）。
- 型別 major 先行（例如 `@types/node` 升 26 但 runtime 仍 24）會描述執行期不存在的 API；`pnpm typecheck` 綠燈**不構成**安全證據，故障會延後到執行期才顯現。
- 攔截設定為雙層，新增機器人或調整 runtime 時兩處都要同步：
  - `package.json` 的 `pnpm.overrides`：`"@types/node": "^24"`（同時收斂間接依賴）
  - `.github/dependabot.yml` 的 `ignore`
- runtime 升 major 時**必須**同批解除上述鎖定，不得只改其中之一。

**依賴機器人 SSOT**（2026-08-23 起）：

- 唯一在運作的依賴機器人是 **Dependabot**；`renovate.json` 已刪除（Renovate App 從未安裝，該設定自 2025-12-26 建立起零生效）。
- 自動化規則一律寫進 `.github/dependabot.yml`，**禁止**再引入第二套機器人設定造成重複 PR。
- minor/patch 由 `.github/workflows/dependabot-automerge.yml` 掛 GitHub auto-merge；major 只加 `major-update` 標籤，需人工評估相容性。
- React Router v7 是跨 workspace major 遷移，`.github/dependabot.yml` 暫停 `react-router-dom` major；須另開相容性 PR，同步 root `pnpm.overrides`、lockfile 與路由／SSG 測試。
- 以 CI 完成後的 `workflow_run` 驗證同 repo、目標 main、單筆已簽署的 Dependabot 提交及 head SHA。禁止 checkout PR 或執行 PR 產物。CI 與 PR checks 全綠才能自動合併，立即合併後補派主支 CI，應用或相依檔變更時補派 Pages。
- AJV 與 ajv-formats 獨立分組。升級後執行 `pnpm generate:fx`，將變動的驗證器一併提交，再執行 `pnpm generate:fx --check` 和 `pnpm test:fx`。
- Vitest 與 coverage provider 固定同版，合併 minor／patch 分組更新。major 及帶 pnpm patch 的 vite-react-ssg 須另案做相容性驗證。

**PR Rebase 與合併**（處理版本衝突）：

1. 檢查 PR 狀態：`gh pr view <NUMBER> --json mergeStateStatus,mergeable`
2. 若 `DIRTY/CONFLICTING`，fetch PR 分支並檢查衝突來源
3. 手動 rebase：`git checkout -b temp-rebase origin/<branch>` → `git rebase origin/main`
4. 解決版本衝突（優先採用 main 分支版本）
5. 強制推送：`git push origin temp-rebase:<branch> --force-with-lease`
6. 等待 CI 通過後使用 `gh pr merge <NUMBER> --squash` 合併

## Git Workflow & Commit Rules

Commit 格式、Husky hooks 規則詳見 `AGENTS.md` § Commit Format / Quality Gates。

### `gh` 合併主支 SOP

```bash
# 1. 檢查認證與 PR 狀態
gh auth status
gh pr status

# 2. 檢視當前分支 PR 狀態（checks / mergeable）
gh pr view --json number,title,headRefName,baseRefName,mergeStateStatus,statusCheckRollup

# 3. 等待 checks 完成後合併（範例用 squash）
gh pr merge <PR_NUMBER> --squash --delete-branch=false
```

**注意**：若 checks pending / failing，應先等待或修復，不應跳過審查控制。

- 發生 PR / review / checks 事件時，必須先使用 repo 既有 review 稽核腳本（如 `pnpm review:codex:audit`）盤點 review threads，再配合 `gh` 逐條回覆處理證據並標記 `resolved`；不得只改碼不收斂 thread 狀態。
- 發生 issue / backlog 事件時，必須先用 `gh issue list` 盤點現況；新 issue 一律用正式結構（摘要、背景/證據、影響、範圍、驗收標準）並加上 `severity:*` 與對應類型標籤；只有在確認具刪除權限且組織啟用 issue deletion 時，才可用 `gh issue delete` 移除舊 issue，否則改用 `close` 並註明原因。

## SEO 生產資源可用性檢查（SSOT）

- 使用 `node scripts/verify-production-resources.mjs` 驗證所有 app 的 `resources.seoFiles` 與 `resources.images`
- app 清單 **必須**由 `discoverApps()` 自動發現；禁止在腳本或 workflow 硬編碼 app 名稱
- 此腳本只負責 `200 / non200 / timeout` 資源可用性；`verify-all-apps.mjs` 保持 sitemap / robots / llms / 404 等語義驗證
- `SEO Production Validation` workflow 的 `health-check` 應先跑資源可用性檢查，再跑語義檢查
- `SEO Production Validation` 由 main 的 `Deploy Cloudflare Pages` 成功後觸發（不得改回 Release 觸發或固定 sleep），避免與 Pages 切版競態讀到舊 `sw.js` 而誤判 precache 404
- RateWise 發版後必須額外執行 `VERIFY_PRECACHE_SOURCE=live VERIFY_BASE_URL=https://app.haotool.org/ratewise/ node scripts/verify-precache-assets.mjs`
- 若 live precache 驗證出現「原 URL 404，但 querystring 後可 200」，應判定為 Cloudflare stale edge 404，先 purge CDN 再視為正式站可用

Live precache 驗證涵蓋全部 SW 清單，僅原始 URL 404 以 15/30/60/75 秒間隔重試（最多 5 次）；最終失敗輸出原 URL 與 querystring 狀態，querystring 成功仍判失敗。每個 HTTP 請求上限 10 秒。

RateWise Cache Storage 清理（含 hydration 前 bootstrap 與冷啟動逾時畫面與容量清理）必須共用 `src/utils/cacheOwnership.ts`：新 runtime cache 使用 `ratewise-` 前綴，Workbox precache 以完整 scope 辨識；舊通用 HTML/image/font cache 僅刪自身 scope URL，保留同 origin 其他 app。SW 修復與健康檢查使用 Workbox `cacheNames.precache`，禁止取第一個 Workbox cache。RateWise 停用跨 cache 的舊格式掃描，保留原生 manifest entry pruning；根路徑部署的 shared 清理需保護既有較窄 peer precache scope；hard reset 必須在 ACK 前保留當前 HTML、只原位刷新不可變 URL 的 precache（拒絕 SPA fallback 的 200 HTML／XHTML） 並於網路失敗時保留舊副本，ACK 需取消 15 秒 client 備援計時器；client/watchdog 使用 V2 request／ACK 避免觸發舊 worker 的破壞性 handler；無 ACK 的備援在線時清 runtime、保留 precache，離線只重載；目前 precache 首頁缺失或讀取失敗時保留 HTML／critical-launch 備份。

根站（haotool）的 generateSW 必須停用 `cleanupOutdatedCaches`，避免 root scope 子字串命中子 app；同一 precache 的舊 manifest entries 仍由 Workbox 原生 activate 清理。不相容歷史版本的整個 cache 暫保留，禁止全 origin 清除。

- RateWise release 若涉及正式站資產更新，必須先用 cache-busting probe 確認 `/ratewise/` 的 `app-version` 已切到目標版本，再執行 Cloudflare purge
- RateWise Cloudflare purge 必須使用目標 URL + prefix（至少涵蓋 `/ratewise/`、`sw.js`、`registerSW.js`、`manifest.webmanifest`、`offline.html`、`assets`、`workbox-`、`static-loader-data-manifest`），purge 後立即重跑 live precache 驗證

## SEO 內容新鮮度與真實性（SSOT 規則）

- SEO 文案（title / description / FAQ / JSON-LD）**必須**從 `src/config/seo-metadata/` 單一來源產生；禁止分散硬編碼。
- 幣別頁模板不得含其他幣別的專有名詞（例如非 JPY 頁出現「日圓」）；修改模板後必須執行 `pnpm test` 確認 template-bleed 測試通過。
- 技術設定（匯率來源域名、base path、版本號）若變更，**必須**同步更新 `seo-metadata/` 內相關 FAQ / JSON-LD 描述，避免 SEO 內容與實際行為不符。
- `buildShareImageJsonLd` 的 `dateModified` 必須使用 `BUILD_TIME`（buildtime 常數），不可寫死日期。
- 新增 FAQ 或 schema 時先確認無重複 `@type`（尤其 `FAQPage`、`BreadcrumbList`）；驗證指令：`grep -r "FAQPage" dist/ | wc -l`。

## SEO 迭代治理 SOP（進階）

- SEO 持續優化任務請同步參照 `docs/dev/036_seo_iterative_execution_protocol.md`，預設至少 20 輪、可選 A/B 對照。
- 每一輪至少紀錄 `seoScore`、`passRate`、`sitemap missingExpectedCount`，未達門檻可觸發回退。
- Lighthouse CI smoke URL 必須由 `APP_CONFIG.lighthouseSmokePaths` 取得，且一律使用 canonical trailing slash；不得在 workflow 或腳本維護第二份非 canonical URL 清單。
- Codex 回饋與 checks 變化請由 `review:codex:once` / `review:codex:watch` 管控，保留 traceability。

## QA Artifacts & Root Hygiene

截圖存 `screenshots/<name>.png`，不得污染 root；詳見 `AGENTS.md` § QA Artifact Rules / Root Hygiene。

## GitHub Actions Node 20 過渡規則

- GitHub Actions 出現 Node 20 deprecation warning 時，先查官方 changelog、release notes 或 `action.yml` 的 `runs.using`。
- 官方 action 優先升到 Node 24 相容 major；目前 `actions/checkout@v6`、`actions/setup-node@v6` 可直接升級。
- 若最新穩定版仍為 `node20`，受影響 job 保留 `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: 'true'` 作為過渡控制。
- 過渡控制應縮到最小範圍；上游一旦提供 Node 24 版，優先回到直接升版而非長期依賴 force flag。

## Documentation Sync Map（文件同步地圖）

- **CI/CD / Hooks / commitlint** 變更 → 更新 `AGENTS.md`、`CLAUDE.md`
- **Production Lighthouse baseline**：排程量測通過後以 `chore/lighthouse-production-baseline` 分支提出 PR，由人審查結果與必要 checks 並依 PR 控制合併；排程成功不代表 main 已更新，量測失敗不提出 PR。優先使用 `RELEASE_PAT`，否則使用 `GITHUB_TOKEN`；後者建立的 PR 可能需人工核准或重新觸發原生 CI，必須確認權限與 checks。正式站 Lighthouse 使用 desktop TBT 驗收導覽阻塞時間，真實使用者 INP 由現場 Core Web Vitals 資料判讀。
- **部署 / Docker / Nginx** 變更 → 更新 `docs/DEPLOYMENT.md` 與相關配置註解
- **Cloudflare Pages**：靜態子應用產物由 `scripts/build-pages.mjs` 組裝，GitHub Actions 以 lockfile 安裝的 Wrangler Direct Upload 先部署 immutable candidate，通過 contract-only parity 後才更新 `haotool-static` production；Pages Git integration 僅保留連線、停用自動 Production／Preview deployment；正式網域仍由 `security-headers` Worker 控制，未完成 preview／SEO／PWA／header／API 驗證前不得切換 `STATIC_ORIGIN`
- **安全策略** 變更 → 更新 `SECURITY.md` / `docs/SECURITY_BASELINE.md`
- **架構調整** → 更新 `docs/dev/ARCHITECTURE_BASELINE.md`
- **新長期決策** → 建立 `docs/dev/00X_*.md`

## 稽核證據要求（Audit Evidence Requirements）

結案或回報時，AI 助手 **建議**按任務適用性提供：

- 需求摘要（含限制條件）
- 變更檔案列表與重點
- 外部依據（Context7 / Web 官方文件）
- 驗證結果（執行/未執行與原因）
- 截圖路徑（若有 UI 驗證）
- commit SHA / PR 編號 / merge 結果（若有）

## 例外處理（Deviation Handling）

當無法完整遵守本文件流程（例如工具故障、CI 不可用、緊急修復）時，AI 助手應：

1. 說明偏離原因
2. 說明哪些步驟被略過
3. 評估風險與影響
4. 提供補償控制（例如額外人工檢查）
5. 提出後續補正計畫

## Troubleshooting

### Git / Commit

**文檔 diff 很大但內容改動不多**：`lint-staged` 對 `*.md` 執行 `prettier --write`，表格與長段落常被重排。

**commitlint body-bullets 失敗**：主體**第一個非空行**必須以 `- ` 開頭；全形條列無效；`#N` issue reference 會使 parser 把 body 置空（改用 `N.` 或 `N,`）；每行 ≤100 字元。

**發版後 `public/*.md` 或 generated 檔案觸發 SSOT 守門失敗**：`pnpm changeset:version` 只更新 api/latest.json 等 SSOT 產出物，不重新生成 markdown mirrors（`public/*.md`）；若這些修改殘留並另行 commit，`verify-version-ssot` 會因新 staged set 缺少 version bump 或 changeset 而擋下。修法：`git restore --staged --worktree apps/ratewise/public/*.md apps/ratewise/src/config/generated/`，讓 CI build 與每日 SEO 排程重新生成。

**本機 build / QA 產物出現在 git status**：`apps/ratewise/lighthouse-report.json` 與 `apps/ratewise/*.tsbuildinfo` 是工具輸出，不是 source。若它們被重新建立，保持 untracked；若意外 staged，執行 `git restore --staged <file>`。

**lint-staged stash/restore 循環復活已 restore 的檔案**：commit 失敗時 lint-staged 會還原其 stash，可能把已 `git restore` 的 working tree 修改重新帶回。修法：每次 commit 失敗後必須重新執行 `git restore --staged --worktree <files>` 再重試，不可假設檔案狀態與 restore 後相同。

### PWA

**冷啟動離線白屏（COEP 阻斷 precache）**：JS/CSS 資源帶 `COEP: require-corp` → SW 無法寫入 Cache Storage → precache 僅 5 項 → 白屏。修法：COEP/COOP 限定 `isRatewise && isHTML` 分支；JS/CSS 只保留 `CORP: same-origin`。診斷：`curl -sI <chunk.js> | grep -i cross-origin`；DevTools precache 應 50+ 項。

**PWA 版本撕裂（非首頁 Load failed）**：`autoUpdate` + `skipWaiting()` → 新 SW 立即接管 → 舊 chunk URL 消失。修法：改 `registerType: 'prompt'`；`sw.ts` 監聽 `SKIP_WAITING` message；`swUtils.ts` 對 `registration.waiting` 發送 `{ type: 'SKIP_WAITING' }`。

### SEO

**Search Console 報 `FAQPage` 重複**：只在真正 FAQ 頁輸出 `FAQPage`；首頁/幣別頁/About 保留文案不標 schema。

**`SEOHelmet` head 在 client 端重複或殘留**：`vite-react-ssg` + shim 勿直接移除；改做 head reconciliation，手動節點加 managed 標記；`useEffect` 必須有 cleanup，依賴用穩定 primitive。

### Build / Deploy

**`generate-manifest.mjs` 覆蓋品牌名稱**：hardcoded 品牌字串被 prebuild 覆蓋。修法：從 `src/config/app-info.ts`（SSOT）讀取，不直接 hardcode。

**`sortedCurrencies` 未將 TWD 置頂**：`useCurrencyConverter` 需與 `getAllCurrenciesSorted` 邏輯一致：TWD index 0 → 收藏幣依序 → 非收藏按字母。

**Node engine warning**：Repo 宣告 `^24.0.0`；warning 不等於阻塞，以實際 hook 結果為準。

**排程資料 workflow 在 post-push refresh 報 GitHub 500**：若 `Commit and push changes` 已成功、失敗發生在 `Refresh ... from remote data branch`，視為 GitHub 瞬時錯誤。修法：post-push refresh 使用 3 次重試並設為 `continue-on-error: true`；summary warning 必須看 `steps.<id>.outcome == 'failure'`，不得用 `conclusion`，否則會把失敗誤判成 success。

**匯率排程實際觸發遠少於 cron 設定**：GitHub schedule 在高負載時會延遲或丟單，5 分鐘與每小時 cron 實測都會大量丟失（每日一次的 cron 正常）。台銀主觸發為 `fx-scheduler/` Cloudflare Worker 每 5 分鐘呼叫 `workflow_dispatch`，GitHub cron 僅備援；MoneyBox 依上游 `max-age=14400` 每 4 小時（049 §18.2），同由 `fx-scheduler` cron `47 */4 * * *` 主觸發（低頻 GitHub cron 亦曾連丟兩輪）；workflow 內備援 cron 錯開 2 小時（`47 2-23/4`），schedule 觸發先經 `freshness-gate` 讀 `status.json`，180 分鐘內已成功即跳過 fetch 與 v3 發布，避免重複輪詢上游。授權採 GitHub App（Actions: Read and write、僅安裝於 `haotool/app`），Worker 每次以 App JWT 換短效 installation token；不得改用個人 PAT 或 workflow 自我接續（後者讓 runner 常駐待命，違反 Actions「不作 serverless 元件」條款精神且斷鏈需靠會丟單的 cron 重啟）。憑證 SSOT 為 repo secrets `FX_DISPATCH_APP_ID`、`FX_DISPATCH_APP_PRIVATE_KEY`（`gh secret set FX_DISPATCH_APP_PRIVATE_KEY < key.pem`），release workflow 部署 Worker 時同步為 Worker secret；輪替私鑰只需更新 repo secret 並觸發下一次 release。診斷：`gh run list --workflow update-latest-rates.yml --event workflow_dispatch` 應約每 5 分鐘一筆；否則查 Cloudflare `fx-scheduler` Cron 日誌（404 = App 未安裝於 repo、401 = 私鑰或 App ID 錯誤）。

**台銀牌告匯率停更（bot challenge）**：`rate.bot.com.tw` 對非瀏覽器請求回傳 Challenge Validation HTML（2026-06-29 起），純 fetch 與 headless/Playwright request context 均被擋。修法：direct fetch 偵測 challenge 後改走 `scripts/fetch-taiwan-bank-rates-browser.mjs`（xvfb headed Chrome，於頁面內 fetch CSV 沿用瀏覽器指紋），再以 `CSV_INPUT_FILE` 模式解析寫檔；抓取全數失敗且 latest.json 超過 6 小時未更新時 workflow 必須 fail 曝光事故，禁止綠燈掩蓋持續停更。

**匯率 API v3 發布**：`scripts/publish-fx-release.mjs` 先以內容雜湊驗證 immutable provider/history objects，再原子替換 `public/rates/v3/current.json`；`update-latest-rates.yml` 與 `update-moneybox-rates.yml` 的 v2 job 不依賴 `pnpm install`／v3 publish；`publish-v3` job 常駐執行（僅 `!cancelled()`，無 repository variable gate），呼叫共用 reusable workflow `publish-fx-v3.yml`，從觸發 SHA checkout 完整 publisher 依賴並推進 v3 pointer，失敗標紅；publisher 原生維護 `v3/history-index.json`（僅最新日期可取代、過去日期不可變）並以 30 日窗口產生 `manifest.history`；v2 檔案持續更新至停更日，停更時一次加註 `deprecated`／`replacement` 後凍結；v3 使用獨立 concurrency group（`data-branch-push` 在 v2 job 層級）、`timeout-minutes`、`persist-credentials: false`（token 只在 push 注入）。歷史 aggregate 失敗不阻斷當日快照 commit，但 run 結尾標紅。provider 狀態取自身最後檢查結果；內容未變不產生新 release，牌價未變不改寫 `latest.json`。RateWise 與 split-meow 只讀 v3（公開旗標與 v2 App 讀取路徑已於 D2 移除，回滾以 git revert 執行）。v3 current 是 mutable pointer，data branch push 後必須一併 purge current URL；immutable objects 不需 purge。前端以 `apps/shared/fx/release.ts` 驗證 current → manifest → latest snapshot 鏈，歷史資料另行驗證，不得把 v2 compatibility projection 當成 v3 release receipt。 公開正式網址為 `https://app.haotool.org/ratewise/api/v3/`，由 security-headers Worker 代理 data 分支並在驗證 pointer 結構與物件 SHA-256 後才寫入邊緣快取；App、split-meow 與文件依序讀 canonical → GitHub Raw；release 部署 Worker 後必須以 `node scripts/verify-fx-v3-canonical.mjs` 走完驗證鏈。

**匯率 status.json 顯示 delayed／monitor 紅燈**：先看 `fx-status` 分支 `status.json` 的 `lastAttemptAt`／`lastSuccessfulCheckAt`——兩者都停在舊時間代表排程沒跑（查 fx-scheduler 與 `gh run list --workflow update-latest-rates.yml`）；`lastAttemptAt` 新但成功時間舊代表上游抓取持續失敗。心跳寫入失敗時 publisher 會中止而非以空白覆寫，修正後下一輪自動恢復。`fx-api-monitor.yml` 每 30 分鐘外部驗證（`--require-healthy`），門檻 SSOT 為 `apps/shared/fx/health.mjs`。

**測試改壞主 repo（core.bare=true）**：pre-push 跑測試時環境帶有 `GIT_DIR`，暫存目錄內的 `git init --bare` 會作用到真正 repo。在暫存 repo 執行 git 的測試必須先清除 `GIT_*` 環境變數；若已發生，執行 `git --git-dir=<repo>/.git config core.bare false` 復原。

**MoneyBox `sell` 欄位全面回 0（上游停供）**：`cems.moneybox.or.kr` 自 2026-08-22 起對多數幣別回傳 `"sell": "0.0000"`（`parseFloat(...) || null` 會轉成 `null`）。腳本先判「上游停供」再判 TWD 個別數值，錯誤訊息為 `Upstream sell-quote outage: only N/M currencies carry a positive sell rate`；**不得**為了讓 CI 變綠而放寬 `TWD_SELL_MIN/MAX` 或由 `spbuy`／`spsell` 推導 `sell`——那等於對使用者輸出捏造的匯率。

**MoneyBox 換網域（2026-12）**：`moneybox-exchange.com` 全站 301 至 `global.m-box.com`。抓取器改讀官網分店頁自身使用的 `user-api.m-box.com/api/user/assets/myeongdong-main`，只發布 `exchangeRates`（等於官網今日匯率牌價、per-1 單位）；`onlineExchangeRates` 是線上申請價，維持不發布。上游無發布時間，`sourcePublishedAt` 必為 `null`。遇到轉址、HTML 或分店代碼不符即拒絕發布。分店 ID 後端用官方 slug，UI 顯示「明洞」，舊 `myeongdong` 經 `canonicalBranchId()` 遷移。

**排程資料 workflow 的持續中斷升級節流（SSOT）**：排程（台銀每 5 分鐘、MoneyBox 每 4 小時）在持續中斷時若每次都 fail，會產生同質失敗通知洪水而降低事故可見度。標準做法是**以 GitHub issue 作為持久信號**：MoneyBox 首次偵測建立同時帶 `outage:moneybox`、`severity:p1`、`bug` 的 issue，body 必須包含 `## 摘要`、`## 背景／證據`、`## 影響`、`## 範圍`、`## 驗收標準` 五段並 fail；其後每 `ESCALATION_INTERVAL_HOURS` 才留言＋fail 一次，節流視窗內輸出 `::warning::` 並 `exit 0`；抓取與 v2 發布流程完成後由 workflow 自動關閉該 issue。**此節流不等於綠燈掩蓋**——中斷期間必須同時存在常駐 open issue 與週期性紅燈，兩者缺一即回到原本「每次都 fail」的行為。所有 issue 查詢失敗一律 fallback 到 `exit 1`（fail-safe 只能更常失敗，不能更少）。恢復時未關閉 issue 會使下一次中斷從第一次執行就被節流，失去首次曝光，故自動關閉是必要環節而非優化。

**Release workflow 顯示 success 但沒有語意升版**：先查 `.changeset/*.md` 是否仍存在，再查 release run log。若 `Create Release Pull Request` 在 `git commit` 階段被 commitlint 擋下，將 `changesets/action` 的 `commit` / `title` 改為 `chore(release): 更新版本套件`，且失敗回報步驟必須 `exit 1`，避免 release PR 未建立卻顯示綠燈。

**bot PR（release／每日匯差／Lighthouse baseline／committed SEO）CI 停在 action_required**：GitHub 2026-06 起 `GITHUB_TOKEN` 建立的 PR 需有寫入權者核准才執行 workflow。`scripts/approve-bot-pr-workflows.sh` 會在觀察窗內逐批核准陸續出現的 run（舊版只核准第一批，CI 永遠卡住）；重新開啟 PR 前後均須比對原始 head SHA。人工補救用 `gh api -X POST repos/<repo>/actions/runs/<id>/approve`。勿重跑 release.yml（會重產 release PR、換 head，核准作廢）。

**Release workflow 卡在 Create release tags**：取消卡住 run 後檢查是否在 CI 內呼叫 `pnpm changeset tag`，或 tag push 是否觸發 `.husky/pre-push`。修法是移除互動式 changeset tag 呼叫，改由 `scripts/get-release-metadata.mjs --changed` 顯式輸出 package tag 與 app tag，先驗證 `git check-ref-format`，再用完整 refspec 一次推送全部 tag；CI tag push 必須設定 `HUSKY=0` 並為步驟設定 timeout。

**Release workflow `Wait for RateWise production deployment` 逾時**：先查 release commit 是否有 `Deploy Cloudflare Pages` run。bot 合併的 push 不觸發 workflow，必須由 `Re-dispatch main workflows after bot merge` 補派 `deploy-pages.yml`；缺漏時執行 `gh workflow run deploy-pages.yml --ref main`，確認 `app-version` 切版後再 `gh run rerun <RUN_ID> --failed`。

**Release workflow 版本已 tag 但正式站未切版**：先用 `gh api repos/haotool/app/deployments` 查 Zeabur production deployment 的 SHA 與 status。若 release SHA 已成功但較舊 SHA 隨後 active，表示 deployment race；以最小 PR 重新觸發最新 main 部署，不要手動改版本號或重跑 `changeset:version`。

**Cloudflare 邊緣同步**：release 需確認 `security-headers` worker 也已部署；`wrangler deploy` 需 `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`；secret 缺失時明確 `skip` 並回報，不可假設 edge 已同步。完整 SOP 見 `AGENTS.md` § security-headers Worker 部署 SOP。

**Zeabur Dockerfile 覆寫 split-brain**：GH/Zeabur 部署 success 但新路徑 404、build log 建置鏈與 repo `Dockerfile` 不符（`rg "pnpm build:" Dockerfile` 對照 log 缺步驟）→ 查 Zeabur `spec.source.dockerfile` 是否殘留排障貼入的舊版覆寫；修法：`updateDockerfile(serviceID, dockerfile: "")` 清空恢復 repo SSOT 後 redeploy。詳見 `docs/DEPLOYMENT.md` § Zeabur 服務層 Dockerfile 覆寫治理。

## Cloudflare SEO 直通實踐（CF SEO Straight-Path Patterns）

基於 2026-03 SEO 審核執行歷史提煉，避免重蹈彎路。

### 1. Email 連結 — 永遠用 `MailtoLink`

**問題根源**：CF Email Obfuscation 在邊緣將 `<a href="mailto:...">` 改寫為 `/cdn-cgi/l/email-protection#…`，無 JS 爬蟲存取返回 404，SEO 審核報 broken link。

**直通做法**：

```tsx
// ❌ 絕對不要在 SSG 頁面用 raw mailto
<a href={`mailto:${APP_INFO.email}`}>{APP_INFO.email}</a>;

// ✅ 永遠用 MailtoLink（SSG 無 href → CF 不動，hydration 後注入）
import { MailtoLink } from '../components/MailtoLink';
<MailtoLink email={APP_INFO.email} className="underline" />;
```

影響範圍：所有 SSG 頁面（FAQ、About、Privacy、ErrorBoundary、SkeletonLoader）。

### 2. squirrelscan 使用規則

- **範圍**：掃描整個 `app.haotool.org` 域，分數混入 nihonname / park-keeper / quake-school — ratewise 問題需以 `/ratewise/` 路徑篩選
- **假陽性**：`CSP`、`X-Frame-Options` 警告 = squirrelscan 被 CF 邊緣保護封鎖，無法看到 security-headers Worker 注入的標頭 → **不修，用 `curl` 驗證**
- **驗證優先**：`curl -s --compressed <URL> -D - -o /dev/null | grep -i 'content-security-policy\|x-frame-options'`

### 3. CF Wrangler OAuth vs CF API Token

- `~/Library/Preferences/.wrangler/config/default.toml` 的 token 是 wrangler OAuth token（約 87 字元），**不能**直接用於 CF API v4 Bearer header → 返回 `{"code":10000,"message":"Authentication error"}`
- 要用 CF API：需 `CLOUDFLARE_API_TOKEN` env var 或 `wrangler login` 重新授權
- 查 Zone ID / 設定：`npx wrangler whoami` 確認；部署前先確認登入有效

### 4. noindex 頁面 — 不加入 sitemap（正確行為）

| 頁面                  | 原因                  |
| --------------------- | --------------------- |
| `/ratewise/settings`  | 功能頁，無 SEO 價值   |
| `/ratewise/favorites` | 個人化頁，無 SEO 價值 |
| `/ratewise/multi`     | 功能頁，無 SEO 價值   |

squirrelscan 會將這些報為「not in sitemap」— **這是正確的**，不需修正。

## 程式碼註解風格

詳見 `AGENTS.md` § 程式碼註解風格（繁體中文、簡短正式、禁止翻譯程式碼）。

## 修訂紀錄（Revision History）

| 日期       | 版本      | 變更摘要                                                                                                                     |
| ---------- | --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | v5.7      | 新增匯率資料來源健康度（fx-status 心跳、status.json、fx-api-monitor）診斷與測試清除 GIT\_\* 環境變數規範                     |
| 2026-05-11 | v5.6      | 補充發版後 generated 殘留修改清理 SOP 與 lint-staged stash 復活問題的治理規則                                                |
| 2026-05-02 | v5.5      | 加入 SEO 迭代治理 SOP 與監控指引，補齊 `docs/dev/036_seo_iterative_execution_protocol.md` 同步點位                           |
| 2026-04-28 | v5.4      | 補充 Zeabur deployment race 診斷與修復規則，避免 release SHA 被較舊 main SHA 覆蓋                                            |
| 2026-04-28 | v5.3      | 修正 release PR 建立失敗被 workflow success 掩蓋的診斷規則，補充 README 同步與 changeset 消化檢查                            |
| 2026-04-24 | v5.2      | 新增 GitHub Actions Node 20 淘汰過渡規則：官方 action 優先升至 Node 24 major，僅對仍停留 Node 20 的 job 保留 force flag      |
| 2026-04-24 | v5.1      | 補充排程資料 workflow 的 post-push refresh 容錯規範：GitHub 瞬時 5xx 需重試、保留 warning，禁止將已成功的 data push 誤判失敗 |
| 2026-04-11 | v5.0      | SemVer 決策規則重寫：加入「使用者可感知」判斷標準，補充常見誤判速查（JSON-LD/schema/FAQ/E-E-A-T 均為 patch）                 |
| 2026-03-22 | v4.9      | 移除 AGENTS.md 重複區塊（Git rules、QA rules、Skills、Prettier#6、Worker SOP、code comment）→ 改為單行參考，精簡約 ~180 行   |
| 2026-03-22 | v4.8      | Phase 7 精簡：SemVer 決策表 + Changeset 規範 + 一鍵發版流程（pnpm changeset:version SSOT 整合）                              |
| 2026-03-22 | v4.7      | 補充 Worker 假陽性清單；新增資產快取驗證 curl 快查表                                                                         |
| 2026-03-17 | v4.6      | 新增 SEO 內容新鮮度 SSOT 規則（template-bleed、dateModified、FAQPage 重複）                                                  |
| 2026-03-13 | v4.5      | 補充 RateWise release 邊緣同步規範與 live precache 驗證 SOP                                                                  |
| 2026-02-27 | v3.0–v4.4 | 建立企業 SOP 執行手冊、CF SEO 直通實踐、PWA 防護、security-headers Worker 部署 SOP 等歷史迭代                                |

---

**最後更新**: 2026-05-02T09:00:00+0800
**版本**: v5.5（納入 SEO 迭代治理與監控 SOP）

### Playwright OS 套件安裝逾時

共用 `setup-playwright` 的 OS 套件安裝必須等待 `install-deps` 完整結束後才重試；禁止以非 root 的外層 `timeout` 中斷 root apt，避免遺留鎖。CI 呼叫步驟使用 `timeout-minutes: 15`，逾時直接失敗，不繼續重試。瀏覽器下載沿用 Playwright 原生 120 秒 socket 逾時，禁止以整體下載秒數中斷仍有進度的安裝。共用 action 變更必須觸發全部使用它的 app PR smoke。依據：[GitHub step timeout](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepstimeout-minutes)。

### 完整跨瀏覽器 E2E 環境

其他 app 的 PR smoke 與 main/full E2E 使用固定版 `mcr.microsoft.com/playwright:v1.61.1-noble`，沿用預裝瀏覽器及 OS 套件，避免臨時 apt mirror 安裝阻斷。image 版本必須與鎖定的 Playwright 版本一致，由 root 回歸測試守門；CI workflow 變更觸發全部受影響 app smoke。依據：[Playwright Docker](https://playwright.dev/docs/docker)。
