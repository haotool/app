# AGENTS.md

RateWise Monorepo -- Agent 標準作業程序（SOP）與稽核控制規範。

## 文件控制（Document Control）

| 欄位       | 內容                                                                                                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 文件名稱   | `AGENTS.md`                                                                                                                                                            |
| 文件性質   | Agent 操作 SOP / 稽核控制基準                                                                                                                                          |
| 適用範圍   | 本 repo 全部 workspace (`apps/*`)、root 流程與文件更新                                                                                                                 |
| 文件狀態   | Active                                                                                                                                                                 |
| 文件擁有者 | Repo Maintainer                                                                                                                                                        |
| 核准角色   | Repo Maintainer                                                                                                                                                        |
| 生效日期   | 2026-02-27                                                                                                                                                             |
| 審查週期   | 每 90 日或重大流程變更後                                                                                                                                               |
| 下次審查日 | 2026-05-28                                                                                                                                                             |
| 關聯文件   | `CLAUDE.md`, `commitlint.config.cjs`, `.husky/*`, `package.json`, `docs/dev/002_development_reward_penalty_log.md`, `docs/dev/036_seo_iterative_execution_protocol.md` |

## 用語等級（Normative Language）

為避免稽核歧義，本文件使用以下等級詞：

- **必須（MUST）**：不可省略；違反視為流程不合規
- **建議（RECOMMENDED）**：通常應遵守；若不採用需說明理由
- **可（MAY）**：視任務情境選用

## 語言政策

- Agent 與使用者互動、狀態更新、錯誤說明與結案摘要，**必須**使用繁體中文。

## Project Overview

- **Repo 型態**: `pnpm` monorepo（`apps/*` workspace）
- **主要技術棧**: React 19 + TypeScript + Vite 8.0.10 + Vitest 5.1 + Playwright
- **樣式與互動**: Tailwind CSS v4、Framer Motion（部分 app）
- **PWA/SSG**: `vite-plugin-pwa` v2 + Workbox、`vite-react-ssg`（以 `ratewise` 為主）
- **品質閘門**: Husky (`commit-msg`, `pre-commit`, `pre-push`) + Commitlint
- **版本管理**: Changesets + package.json SSOT（`ratewise` 有版本 SSOT 驗證）

### 主要應用（apps）

- `apps/ratewise`：匯率換算主站（PWA/SEO/測試密度最高）
- `apps/nihonname`：日文命名工具（SSG/SEO）
- `apps/haotool`：作品入口與視覺展示
- `apps/quake-school`：地震學習工具（SSG）
- `apps/park-keeper`：停車紀錄工具（Leaflet / i18n / Tailwind v4）
- `apps/a320-flight-deck`：A320neo 物理驅動飛行模擬（React + three.js，`/a320-flight-deck/`）
- `apps/cloudwatch`：手機橫式 3D 離線塔防遊戲（WebGL，`/cloudwatch/`）
- `apps/poplog`：子應用（依任務確認）
- `apps/shared`：共用程式碼/資源

## Environment

```bash
pnpm install --frozen-lockfile
pnpm dev                     # 預設啟動 @app/ratewise
pnpm build                   # 建置所有 workspace apps
pnpm build:ratewise          # 單一 app 建置（常用）
pnpm typecheck               # 實際為 pnpm -r typecheck
pnpm test                    # workspace tests + root Lighthouse regression tests
pnpm test:e2e                # ratewise + nihonname（Playwright）
pnpm lint
pnpm format                  # prettier --check .
pnpm format:fix              # prettier --write .
```

### Engines（以 root `package.json` 為準）

- **Node.js**: `^24.0.0`
- **pnpm**: `9.10.0`

## Project Structure

```text
apps/                 # workspace apps（前端為主）
docs/                 # 使用手冊、部署、安全、功能文件
docs/dev/             # 開發決策與基線文件（強制編號）
scripts/              # 驗證/SEO/版本/SSOT 腳本
.husky/               # Git hooks（commit-msg / pre-commit / pre-push）
.changeset/           # Changesets 版本管理資料
```

## 控制目標（Control Objectives）

本 SOP 的控制目標如下：

1. **可追溯性**：每次變更可追溯到需求、提交、PR、驗證與依據
2. **一致性**：文件敘述與 repo 實際設定一致（SSOT）
3. **可重現性**：重要操作有命令、條件與驗證結果
4. **最小風險**：避免無關改動、避免破壞既有功能
5. **稽核可證明性**：保留必要證據（logs、CI、PR、截圖、記錄）

## 核心原則（Engineering Principles）

1. **Linus 三問先行**（真問題 / 更簡單 / 會破壞什麼）
2. **KISS / MVP First**：先解決問題，再做延伸優化
3. **SSOT 優先**：規則以 `package.json`、`.husky/*`、`commitlint.config.cjs` 為準
4. **最小必要變更**：降低回歸風險與審查成本
5. **文件同步責任**：流程/規則變更時同步更新本文件與 `CLAUDE.md`

## 角色與責任（Roles & Responsibilities）

| 角色                       | 責任                                           |
| -------------------------- | ---------------------------------------------- |
| User / Requester           | 提供需求、確認業務決策與授權範圍               |
| Agent                      | 執行變更、驗證、更新文件、提交證據、遵守本 SOP |
| Repo Maintainer / Reviewer | 審核 PR、處理例外批准、決定合併策略            |
| CI / Git Hooks             | 自動化驗證提交品質、阻擋不合規提交/推送        |

## 控制矩陣（Audit Control Matrix）

| 控制 ID      | 控制項       | 必須要求                                                                                                | 證據                                     | SSOT / 來源                                              |
| ------------ | ------------ | ------------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------- |
| `AGT-CTX-01` | 官方文件查證 | 遇 build/test/lint 錯誤、新工具、CI/CD 變更、major 升級時，先查官方文件                                 | Context7 / Web 查詢紀錄、引用來源        | 本 SOP、`CLAUDE.md`                                      |
| `AGT-DOC-01` | 開發文檔編號 | `docs/dev/` 新檔名必須 `00X_*.md`                                                                       | `git diff`, 檔名紀錄                     | `docs/dev/` 結構                                         |
| `AGT-LOG-01` | 獎懲記錄更新 | 每個 PR 必須更新 `docs/dev/002...`（含本次分數變化與累計總分）；落盤時機依 `AGT-LOG-03`                 | 002 檔案 diff、總分更新                  | `docs/dev/002_development_reward_penalty_log.md`         |
| `AGT-LOG-02` | 002 格式治理 | `docs/dev/002...` 新增紀錄格式必須與該檔案當前檔頭規範一致；若調整檔頭格式，必須同 PR 同步更新 002 本體 | 002 檔案 diff、格式區塊一致性            | `docs/dev/002_development_reward_penalty_log.md`         |
| `AGT-LOG-03` | 002 單一提交 | 一個 PR 的 002 條目必須集中在單一 commit，檔頭寫 PR 聚合淨變化                                          | `git log --oneline -- docs/dev/002...`   | `scripts/verify-002-log.mjs`、`.github/workflows/ci.yml` |
| `AGT-CMT-01` | 提交格式     | commit message 通過 commitlint 硬規則                                                                   | `commit-msg` hook / commitlint 結果      | `commitlint.config.cjs`                                  |
| `AGT-PC-01`  | 提交前檢查   | `pre-commit` 6 步驟通過                                                                                 | hook log                                 | `.husky/pre-commit`                                      |
| `AGT-PP-01`  | 推送前檢查   | `typecheck` + `test` + `build:ratewise` 通過                                                            | hook log / CI                            | `.husky/pre-push`                                        |
| `AGT-QA-01`  | QA 截圖管理  | 截圖集中於 `screenshots/`，不得污染 root                                                                | 檔案路徑、`git status --ignored --short` | `.gitignore`, 本 SOP                                     |
| `AGT-DOC-02` | 文件同步     | 流程/規則變更需同步更新 `AGENTS.md` / `CLAUDE.md`                                                       | 文件 diff                                | 本 SOP、`CLAUDE.md`                                      |
| `AGT-MRG-01` | 主支合併     | 透過 PR 與 `gh` 進行合併；避免未審查直推主支                                                            | PR 編號、merge 記錄                      | GitHub / `gh`                                            |
| `AGT-VER-01` | SemVer 決策  | **有 package 變更**（`apps/*/**`）的 PR 必須以正確 bump 類型建立 changeset；純 root 工具變更則否        | `.changeset/*.md` 存在、CHANGELOG diff   | `CLAUDE.md` Phase 7、semver.org                          |
| `AGT-VER-02` | 發版 SSOT    | 執行 `pnpm changeset:version` 完成版本升級；禁止手動修改版本號或個別執行 prebuild scripts               | `git diff` 包含全部版本嵌入產出物        | `scripts/update-release-metadata.js`                     |

### 已知殘餘風險（非自動化控制，不列入上表）

上表每一列都是**有自動化或流程強制**的控制項。以下項目**沒有**對應的自動守門，僅靠人工審查；刻意與控制矩陣分開列出，避免只掃表格的稽核者因「有編號＝有控制」的視覺慣性而誤判覆蓋範圍。

| 殘餘風險                             | 說明                                                                                                                                                                 | 責任歸屬                                                                                                                                          |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 002 條目語意掏空／內容對調           | ID 與各欄位非空性都保留、只改寫敘述文字（可淡化或對調 penalty 敘事）。守門判準是「有沒有從有變成無」而非「內容有沒有變」，故**不擋**——擋了會同時封死合法的精確性修正 | PR review（見 § 為什麼堵「掏空」但不堵「改寫」）                                                                                                  |
| 無基準版時首次加入 002               | 沒有可對帳的歷史，任何累計總分皆合法。屬設計允許                                                                                                                     | PR review                                                                                                                                         |
| `before` 為全零時跳過 main push 守門 | 分支初建情境；屬 GitHub 營運權限面，非腳本可涵蓋                                                                                                                     | branch protection 設定                                                                                                                            |
| 本機 object store 被清空後掏空 002   | orphan＋刪光 named refs＋`reflog expire`＋`gc --prune=now` 會讓 commit 物件真正消失，結構上與真空 repo 無法區分，本機守門視為無基準版而放行                          | CI 兜底：PR／main push 守門以 GitHub 事件的基準 SHA 在 actions/checkout 的乾淨 clone 上重驗（本機物件刪除不影響遠端），基準無法解析亦 fail-closed |

## Mandatory Workflow (Agent SOP)

### Phase 1. 需求確認（Intake & Risk Screening）

Agent **必須**先完成：

1. 確認需求屬真實問題（bug / 功能 / 文件 /維運）
2. 判斷影響面（程式碼、文件、CI、部署、SEO、PWA、版本）
3. 選擇最小可行方案並說明不採用更複雜方案的理由（Linus 三問）

### Phase 2. 文件與依據查證（Evidence-First）

以下情境 **必須**先查官方文件（Context7 或官方網站）：

- build / test / lint 錯誤
- 不確定最佳實踐或設計模式
- 新 library / framework / 工具導入
- CI/CD、部署設定修改
- major 版本依賴升級

**建議**：在回報或 `docs/dev/002...` 記錄查詢來源與結論。

### Phase 3. 實作與驗證（Execution & Validation）

- 功能/修復/重構任務 **建議**採 BDD/TDD（RED → GREEN → REFACTOR）
- 文檔任務 **必須**校對內容與 repo 實際設定一致
- 驗證範圍採最小必要原則；高風險變更再擴大驗證

### Phase 4. 提交前控制（Pre-Commit Controls）

提交前 Agent **必須**：

1. 更新 `docs/dev/002_development_reward_penalty_log.md`（條目累積後於單一 commit 落盤，見 `AGT-LOG-03`）
2. 確認 002 新增內容符合 002 檔頭當前規範；歷史整理僅能寫入精簡索引，不得新增巨型 table
3. 若本次調整 002 格式規範，必須同步更新 002 本體並在同 PR 提供遷移差異
4. 依「獎懲分數計算 SSOT」更新本次分數與累計總分
5. 檢查 QA 截圖與暫存檔未污染 root
6. 確認受影響文件同步（至少 `AGENTS.md` / `CLAUDE.md`）
7. 使用符合 commitlint 規範的 commit message

## 002 格式與分數計算 SSOT

### 002 檔案格式（MUST）

- 檔名固定：`docs/dev/002_development_reward_penalty_log.md`
- 文件頂部與條目模板，必須以 `docs/dev/002_development_reward_penalty_log.md` 當前內容為 SSOT。
- 若要調整檔頭版本或模板，必須同 PR 同步更新：
  - `AGENTS.md`
  - `CLAUDE.md`
  - `docs/dev/002_development_reward_penalty_log.md`
- 當前 002 模板為四行大綱：
  - `- 日期：YYYY-MM-DD`
  - `- ID：<唯一識別>`
  - `- 原因：<一句話 root cause>`
  - `- 解法：<一句話 resolution>`

### 獎懲分數計算（MUST）

- 單筆分數規則：
  - `reward`：`+1`
  - `penalty`：`-1`
  - `neutral`（純追蹤/資訊同步）：`0`
- 計算公式：
  - `本次分數變化 = reward_count - penalty_count`
  - `最新總分 = 前次總分 + 本次分數變化`
- 新增 002 條目時，必須同步更新本次分數變化與累計總分；條目累積後於單一 commit 落盤（`AGT-LOG-03`），檔頭寫該 PR 的聚合淨變化。
- 檔頭記分行固定格式：`> 本次分數變化：+N（reward a、penalty b、neutral c）｜累計總分：+T`；條目 ID 必須以 `reward-` / `penalty-` / `neutral-` 開頭。
- `pre-commit` 第 6 步由 `scripts/verify-002-log.mjs` 自動守門（issue #608）：驗證 `a+b+c` = 本次新增條目數、`N = a - b`、`T` = 前版（HEAD）累計 + `N`、條目四行模板、ID 全檔唯一性與歷史條目不可刪除；staged 刪除整份 002（`git rm`）亦必紅。只有「無基準版」（初始 commit）才跳過總分鏈；**有基準版卻讀不出前版累計總分時 fail-closed**。
- ID 全檔唯一，但**只對本次造成的重複**擋 commit：無條件掃全檔會讓歷史一旦出現重複，之後每個 commit 都被卡死（即使沒動 002）。判準比照格式檢查的「歷史不回溯」。
- 刪除比對只採信基準版的解析結果；區段外的獨立 `- ID：` 行（文件範例等）不是條目，移除它不算刪除歷史條目。基準版不可解析時才退回全檔原始文字掃描。
- **既有條目的欄位不可被掏空**：某欄位在基準版為非空時，修改後不得為空（含刪掉整行、留空值、只剩空白）。日期／原因／解法適用；ID 被掏空則由「歷史條目不可刪除」攔下。歷史上本來就為空的欄位維持豁免，不回溯擋 commit。

##### 為什麼堵「掏空」但不堵「改寫」（此分界為刻意設計，不是漏做）

- **掏空 = 就地刪除**。已堵住 `git rm` 整份刪除後，「保留檔案與 ID、把內容清空」是等效的規避路徑，實質同樣湮滅了 penalty 證據，因此必須擋。
- **改寫不擋**（同 ID 但描述被換成另一段非空文字）。理由是它與**合法且必要的精確性修正無法機械區分**——更正錯字、修正誤植數字都是同一個操作。守門若連內容改動一併擋下，會封死唯一的更正管道，而歷史條目又不可刪除重寫，將形成死結。
- 因此判準是「**有沒有從有變成無**」，而不是「內容有沒有變」。非空性可機械判定、誤判風險低；語意品質需要人判斷，交由審查把關。
- 同理，也**不採用**「回溯驗證所有既有條目的四行完整性」：main 上有 218 筆歷史條目無標準 ID 前綴、3 筆帶額外欄位，全面回溯會讓守門對現存資料直接報錯，而修正歷史條目本身又觸犯不可刪改原則。守門的一貫立場是**對歷史寬鬆、對新增嚴格、對「從有到無」零容忍**。
- `pre-commit` 第 6 步**無條件執行**，不以 `git diff` 判斷是否觸發：`git mv` 的 `--name-only` 只列新路徑，任何 diff-based 觸發條件都會被它繞過。跳過與否由腳本以 index／HEAD 的存在性決定；開銷主要是 node 啟動，四方觀測跨越一個數量級（p50 54ms～148ms、曾見 max 784ms），故**不記具體數字**——唯一在任何機器上都成立的敘述是「遠低於同一 hook 內的 `pnpm typecheck`，對體感無影響」。
- 條目區段（`## 條目`）必須唯一：只解析第一個區段，多個等於替後續區段開永久盲區（前置 decoy 抄齊全部 ID 即滿足刪除防護，真區段從此不受檢視）。
- **基準版不可解析時 fail-closed**：基準版若本身解析失敗（區段重複或缺失），`entries` 會是空集合而讓刪除檢查落入真空——「先讓 tip 變成不可解析、下一個 commit 清空全部歷史」即可兩道閘全綠。故基準版有 `globalErrors` 一律判失敗；並且**僅在該情境下**，刪除比對才退回全檔原始文字掃描 `- ID：` 作第二道保險（基準版可解析時只採信解析結果，見上一條）。
- CI `Quality Checks` 於 install 前強制同一守門（issue #661）：PR 事件以 `--base-ref origin/<base_ref>`（基準版為 `merge-base(base, HEAD)`、待驗版為 PR 最終態）；**main push 事件以 `--base-commit <github.event.before>` 兜底**（守門不假設 branch protection 永遠有效），`before` 為全零（分支初建）時跳過。002 未變更時跳過。
- **已知缺口（由 CI 兜底）**：`git merge` 產生的 merge commit 走 `pre-merge-commit` 而非 `pre-commit`，本 repo 未設前者，故 merge commit 在 hook 層不受守門。**刻意不補**——`git merge origin/main` 併入 main 側 002 條目時，staged vs HEAD 會把它們全數視為新增而誤紅，屬合法工作流。此情境由 PR CI 與 main push CI 覆蓋，與 rebase 的處置一致。**pre-commit 只看單一 commit，攔不到 squash 聚合的記帳錯誤**（逐 commit 各自 +1 皆合法，squash 後檔頭仍寫 +1 但實際淨變化為 +N）；本 repo 以 squash 為主要合併方式，故 CI 端才是聚合記帳的真守門。
- **一個 PR 的 002 條目必須集中在單一 commit**（`AGT-LOG-03`）。pre-commit 以「本 commit 新增條目」對帳檔頭，CI 以「PR 聚合淨變化」對帳檔頭；**在現行兩種語意下**002 分散於多個 commit 必然互斥——逐 commit 檔頭各自正確則 CI 紅（聚合不符），末個 commit 改寫為聚合檔頭則 pre-commit 紅。因此 002 更新一律累積後於單一 commit 落盤，檔頭直接寫 PR 聚合值。

#### `AGT-LOG-03` 已評估但不採用的替代方案（此為設計取捨，非技術必然）

- **替代方案**：讓 pre-commit 也改用聚合語意，即以 `merge-base(<base>, HEAD)` 而非 `HEAD` 當基準版。技術上可行，且能保留「逐 commit 更新 002」的舊寫法（各 commit 都對聚合基準對帳，末態自然正確）。
- **不採用的理由**：
  1. **base 不恆為 main**。本 repo 的長期實驗線（例如 ratewise 2026H2）PR base 指向 experiment 分支；pre-commit 若硬寫 `origin/main`，對這類分支會算出錯誤的 `merge-base` 與 `previousTotal`，產生**假紅或假綠**——而假綠比沒有守門更危險。
  2. **本機沒有權威 base 來源**。commit 當下 PR 可能尚未建立；`@{upstream}` 指向自身的遠端追蹤分支而非 base。要正確就得引入設定檔或環境變數，等於為守門新增一個可被設錯的狀態。
  3. **CI 已有零猜測的 base**（`github.base_ref`，以 `origin/<base_ref>` 取現行分支頭；不用可能過期的 `pull_request.base.sha`）。把聚合判斷放在唯一確知 base 的環節，而讓 pre-commit 維持「零外部依賴、只看 index vs HEAD」的確定性。
- **代價**：SOP 由「逐 commit 更新」改為「累積後單一 commit」。若日後判定保留逐 commit 的價值更高，`--base-ref` 已是現成入口，pre-commit 只需再加一層 base 解析——**必須走顯式設定，不得以 `origin/main` 猜測**。
- 承上：002 落盤後才收到的審查修正，其 commit **不得再新增 002 條目**（pre-commit 以「本 commit 新增條目 vs 檔頭」對帳，必紅）。補記一律併回同一個 002 commit——002 commit 仍在 tip 時用 `git commit --amend`，否則延到分支 rebase 時 fold 補齊。故實務上**盡量讓 002 commit 留在分支最後**。
- rebase 解 002 衝突後，`git rebase --continue` 不觸發 pre-commit——必須手動執行 `node scripts/verify-002-log.mjs` 驗證，或事後以 `git commit --amend` 重新觸發守門。

### Phase 5. 推送與合併（Push & Merge Controls）

- 推送前 **必須**通過 `pre-push` hook
- 合併主支 **必須**透過 PR 與 `gh`（避免本地未審查直推 `main`）
- 發生 PR / review / checks 事件時，**必須**先使用 repo 既有 review 稽核腳本（如 `pnpm review:codex:audit`）盤點 review threads，再配合 `gh` 逐條回覆並轉為 `resolved`；不得留下未回覆或未關閉的審查狀態
- 發生 issue / backlog 事件時，**必須**先使用 `gh issue list` 盤點現況；新增 issue **必須**使用正式格式（至少含：摘要、背景/證據、影響、範圍、驗收標準），並套用 `severity:*` + 類型標籤（如 `seo`、`bug`、`enhancement`）；若需移除舊 issue，僅可在具備刪除權限且組織已啟用 issue deletion 時使用 `gh issue delete`，否則必須改以 `close` 並留下原因
- 若 PR checks 未完成或失敗，**不得**強制合併（除非維護者批准例外）

## Quality Gates (Repo SSOT)

### `commit-msg`（Husky）

- 執行：`npx --no -- commitlint --edit $1`
- 規則來源：`commitlint.config.cjs`

### `pre-commit`（Husky，實際 6 步驟）

1. `pnpm lint-staged`（JS/TS 透過 `eslint --fix --no-warn-ignored` + `prettier --write`，避免 ignored file 警告誤擋 commit）
2. `pnpm typecheck`
3. `pnpm format`（`prettier --check .`）
4. `node scripts/verify-ssot-sync.mjs`（僅相關檔變更時）
5. `node scripts/verify-version-ssot.mjs`（僅版本相關檔變更時）
6. `node scripts/verify-002-log.mjs`（**無條件執行**；驗證檔頭記分與新增條目一致、累計總分鏈與條目格式，002 未變更時由腳本自行跳過）

### `pre-push`（Husky，快速必要檢查）

1. `pnpm typecheck`
2. `pnpm test`（workspace tests + root Lighthouse regression tests）
3. `pnpm build:ratewise`

- E2E / coverage / Lighthouse 由 CI 執行（本地 pre-push 不做完整長時間檢查）
- PR CI E2E 只跑受影響 app 的 smoke；StarPuff 固定以 `E2E starpuff` required check 驗證 Desktop + Mobile landscape，main/nightly/release dispatch 才跑 2-way sharded 完整套件（含 portrait 與完整教學；見 `docs/dev/039_ci_e2e_speed_optimization.md`）

### CI `Quality Checks`（002 記分守門，PR 專屬）

- 位置：`.github/workflows/ci.yml` 的 `quality` job，置於 `Install dependencies` 之前（零 npm 依賴、搶先紅燈）
- PR 事件：`node scripts/verify-002-log.mjs --base-ref "origin/$BASE_REF"`（`BASE_REF` 由 `env` 帶入 `github.base_ref`）；`merge-base(base, HEAD)` 為基準版、PR 最終態為待驗版
- 不得改回 `github.event.pull_request.base.sha`：PR 合入新 main 後該值可能仍停在舊 SHA，merge-base 退回舊點，會把 main 已有的 002 條目誤算成 PR 新增（PR 1050 實例）；Lighthouse 路徑偵測同理
- main push 事件：`--base-commit "${{ github.event.before }}"`；基準為本次 push 前的 main tip，可涵蓋一次推多個 commit，merge commit 的 `before` 即第一父。`before` 為全零（分支初建）時跳過而非誤紅
- **兩種模式的基準取法不同，不可混用**：`--base-ref` 取 `merge-base(ref, HEAD)`（PR 的 base 分支會前進，需退回分岔點）；`--base-commit` 直接取該 commit。main push 若誤用 `--base-ref`，force push 時 `before` 並非 HEAD 的祖先，merge-base 會退到更早的共同祖先，使被改寫掉的條目驗不出來——而那正是此模式的存在理由
- 兩個 flag **互斥**，同時指定即失敗；靜默取其一會讓誤用得到假綠

#### 失敗行為契約：所有錯誤路徑一律 fail-closed

守門至今被找出的破口有半數屬同一模式——**檢查在錯誤路徑上靜默失效**。故以下情境全部視為驗證失敗，不得放行；新增分支時必須維持此契約：

| 情境                                               | 行為                                             |
| -------------------------------------------------- | ------------------------------------------------ |
| 基準版解析失敗（區段重複／缺失）                   | 失敗（該情境另退回全檔原始文字掃描作第二道保險） |
| `git` 無法執行，或物件存在卻讀不出                 | 失敗（「無基準版」須由三層結構探測證明，見下）   |
| 基準版讀不出累計總分                               | 失敗                                             |
| 待驗版解析失敗、檔頭缺失或格式不符                 | 失敗                                             |
| base ref／base commit 無法解析                     | 失敗                                             |
| base ref 與 HEAD 無共同祖先（orphan PR）           | 失敗（專用診斷訊息，不與 ref 打錯混淆）          |
| flag 缺值、兩 flag 同時指定                        | 失敗                                             |
| 002 在基準版存在但待驗版消失（`git rm`／`git mv`） | 失敗                                             |

僅三種情境放行：002 相對基準未變更、002 在 index 與 HEAD 皆不存在、`before` 為全零（分支初建）。

**`catch` 區塊的判準**：每一個吞掉錯誤的 `catch` 都必須說得出「為什麼這個錯誤可以安全忽略」，說不出來就 rethrow。本守門各 `catch` 的理由記於程式碼註解；`refResolves` 是唯一會吞的一處，但它只回報「ref 是否解析得到」，不代表「無基準版」——**「無基準版」必須由三層結構探測（refs／reflog／object store）證明**（見下）。

**存在性判定不得依賴 git 的 fatal 訊息**：`cat-file -e` 把「物件不存在」表達成 status 128 ＋ 人類可讀訊息，與「repo 不可用」共用同一個離開碼，只能靠比對英文訊息區分。這條路徑連續破了三次（漏訊息種類、依賴英文輸出、又漏第五種），根因是把人類可讀輸出當成 API 契約。

現行做法把「不存在」變成正常回傳值：先 `git rev-parse --git-dir` 確認 repo 可用（僅一次），之後 index 用 `git ls-files -- <path>`、tree 用 `git ls-tree --name-only <ref> -- <path>`——路徑不存在時輸出空字串且 exit 0，非零離開一律是環境問題並上拋 fail-closed。**新增存在性判定時不得退回訊息比對，測試有結構鎖把關。**

**「無基準版」只能由三層結構探測證明**：`git rev-list -n 1 --all --reflog` 為空（named refs＋HEAD＋reflog 皆無 commit），且 object store 無任何 commit 型別物件（`git cat-file --batch-all-objects --batch-check` 探測；只在前層為空時執行，正常 repo 永不觸發）。不可用 `rev-parse --verify HEAD` 失敗代替：`git checkout --orphan <branch>` 之後 HEAD 指向尚未存在的分支，verify 一樣失敗，但 repo 的歷史 commit 都還在；也不可只看 named refs——orphan 後 `branch -D` 全部分支＋清 `packed-refs` 即可讓 `--all` 為空，而歷史 commit 物件仍在。把這些情境當成無基準版會讓刪除防護與總分鏈整個跳過，而這全是標準 Git 指令即可觸發、不需劫持環境。ref 不解析但 repo 已有 commit（orphan、損毀 symref、基準 ref 失效）一律 fail-closed。

所有 git 子行程收斂在唯一的 `git()` wrapper（帶 `LC_ALL=C`／`LANGUAGE=C` 使輸出決定性），測試斷言全檔只有一個子行程呼叫點——讓「忘記帶 env」在結構上不可能，而非事後字串偵測。

#### 改動守門行為時的固定掃描清單（不需判斷邊界）

漂移在本守門上重複發生過四次，每次都是靠人記得去掃某個檔案。故把範圍與關鍵字都寫死，並由 `scripts/__tests__/verify-002-log.test.ts` 機械強制：

- **固定範圍**（有新檔案描述守門行為就加進來）：`scripts/verify-002-log.mjs`、`scripts/__tests__/verify-002-log.test.ts`、`.husky/pre-commit`、`.github/workflows/ci.yml`、`AGENTS.md`、`CLAUDE.md`
- **固定關鍵字**（現行用語）：`verify-002-log`、`002 記分守門`、`--base-ref`、`--base-commit`、`AGT-LOG-`、`fail-closed`
- **已被取代的措辭**：維護在測試檔的 `SUPERSEDED_PATTERNS`，任一命中即測試紅。**改寫守門行為時，把被取代的舊說法加進該清單**——這是唯一需要人做的動作，其餘由測試代勞
- 用 `rg --hidden`：預設會跳過 `.husky`／`.github` 等隱藏目錄，本守門的兩次漏掃都源於此

- 共同：002 相對基準未變更時即刻跳過，整檔刪除或改名必紅
- 定位：堵 `--no-verify`、`core.hooksPath` 改設定、GitHub 網頁端 merge/squash，以及 merge commit 不走 `pre-commit` 等所有繞過 hook 的路徑；**不假設 branch protection 永遠有效**

## Commit Format（commitlint SSOT）

```text
type(scope): 繁體中文標題

- 條列說明變更內容
- 第二點（如有）

測試：執行了哪些測試 / 未執行原因
```

### Allowed Types

- `feat`
- `fix`
- `docs`
- `style`
- `refactor`
- `perf`
- `test`
- `build`
- `ci`
- `chore`
- `revert`

### Hard Rules（目前實作）

- 標題 **必須**包含中文（CJK）
- 主體 **必須**存在，且第一個非空行 **必須**以 `- ` 開頭
- 內容 **必須**包含 `測試：...`（全形冒號）
- 內容 **必須**使用繁體中文（禁止常見簡體字）
- `header` 長度上限 `100`

### Bot / Release 豁免（已內建）

以下訊息由 commitlint 忽略：

- `Version Packages`
- `chore(release): ...`
- `chore(deps): ...`
- `build(deps): ...`

## QA Artifact Rules（截圖與測試產物）

### 強制規則

- QA 截圖 **必須**存放於 `screenshots/<name>.png`
- QA 圖檔 **不得**放在專案根目錄（`*.png`, `*.jpg`, `*.jpeg`, `*.webp`）
- Playwright / Puppeteer MCP 截圖 **必須**顯式指定 `filename: "screenshots/<name>.png"`
- `screenshots/` 視為 QA 暫存目錄，除非任務明確要求，**不得**提交

### QA 完成前最小檢查

- browser console error = `0`
- `git status --short` / `git status --ignored --short` 確認未污染 root
- UI/PWA 變更至少完成對應 app 的 build 或核心測試驗證

### 截圖指令範例

```bash
browser_take_screenshot --filename "screenshots/homepage.png"
```

## Root Hygiene（根目錄整潔控制）

### 常見噪音來源（正常現象）

- `.playwright-mcp/`（大量瀏覽器暫存截圖）
- root-level QA 截圖（通常已被 `.gitignore` 忽略）
- AI 工具目錄（`.agents` / `.claude` / `.cursor` / `.agent`）
- monorepo 共用設定檔集中於 root

### 排查命令（建議）

```bash
git status --short
git status --ignored --short
ls -la
```

### 清理原則

- 先辨識「正式資產」與「本機 QA 暫存」再刪除
- **不得**誤刪未追蹤的 `.agents/skills/*`（可能為本機技能庫）
- `.example/` 為參考模板目錄（已忽略），清理通常不會進入 commit

## Skills Strategy（專案本地 / 全域）

### 優先順序

1. `.agents/skills/*`（專案本地）
2. `~/.agents/skills/*`（使用者全域）
3. `~/.codex/skills/*`（Codex 全域備援）

### 專案高優先 Skills（建議預設考慮）

- `react`
- `vite-react-best-practices`
- `vitest`
- `pwa-development`
- `typescript`
- `wcag-compliance`
- `ui-ux-pro-max`
- `framer-motion`
- `tailwind-v4-shadcn`
- `zod`
- `tdd`

### 全域補強 Skills（按任務啟用）

- `seo-audit`, `audit-website`
- `frontend-design`, `web-design-guidelines`
- `vercel-react-best-practices`
- `leaflet-mapping`
- `security-review`
- `find-skills`

### Skill 使用規則

- 任務明確提到 skill 名稱或內容明顯符合 skill 描述時，**必須**先讀 `SKILL.md`
- 同一任務 **建議**使用最小必要 skill 集合（避免規則衝突）
- 若 skill 不可用或內容不清楚，**必須**在回報中說明並採次佳方案

## Documentation Sync Rules（文件同步控制）

### 流程 / CI / 部署變更

- 修改 CI/CD 或 Git hooks → 更新 `AGENTS.md`、`CLAUDE.md`（必要時 `docs/DEPLOYMENT.md`）
- Production Lighthouse baseline 排程量測通過後，僅透過 `chore/lighthouse-production-baseline` 分支提出 PR，人工審查量測與必要 checks 並依 PR 控制合併；排程成功不代表 main 已更新。優先使用 `RELEASE_PAT`，否則使用 `GITHUB_TOKEN`；後者建立的 PR 可能需要人工核准或重新觸發原生 CI，必須確認權限與 checks，不得以缺少檢查當作通過。失敗量測不提出 baseline PR。正式站 Lighthouse 使用 desktop TBT 驗收導覽阻塞時間，真實使用者 INP 由現場 Core Web Vitals 資料判讀。
- 台銀更新由 `scripts/fetch-bank-board.sh` 在暫存目錄使用鎖定版 Playwright 與系統 Chrome，從[臺銀牌告頁](https://rate.bot.com.tw/xrt)按公開 CSV 下載按鈕。檢查檔名掛牌時間、欄位與四種買賣價。遇拒絕、時間倒退或驗證失敗須停止本輪，保留上版及失敗心跳。台銀同一分支的排程從下載到心跳寫入須依序執行。同價時由 `fx-status` 記錄最近觀測的掛牌時間，六小時中斷門檻以最近成功檢查為準。非主線手動觸發只跑唯讀預檢，只有 main 允許發布。
- 匯率排程觸發：台銀 `update-latest-rates.yml` 主觸發為 `fx-scheduler/` Cloudflare Worker 每 5 分鐘 `workflow_dispatch`（GitHub schedule 高負載會丟單），workflow 內 cron 僅備援；MoneyBox 依上游 `max-age=14400` 每 4 小時（049 §18.2），同由 `fx-scheduler` cron `47 */4 * * *` 主觸發（低頻 GitHub cron 亦曾連丟兩輪）；workflow 內備援 cron 錯開 2 小時（`47 2-23/4`），schedule 觸發先經 `freshness-gate` 讀 `status.json`，180 分鐘內已成功即跳過 fetch 與 v3 發布，避免重複輪詢上游。授權一律使用 GitHub App 短效 installation token（僅 `actions: write`），憑證 SSOT 為 repo secrets `FX_DISPATCH_APP_ID`／`FX_DISPATCH_APP_PRIVATE_KEY`，由 release workflow 同步至 Worker secret；禁止改用個人 PAT 或 workflow 自我接續迴圈
- SEO 匯差快照排程：`update-seo-rate-examples.yml` 主觸發為 `fx-scheduler/` Worker cron `30 1,8 * * MON-FRI`（UTC，台北 09:30／16:30，臺銀開盤後與收盤後），以 `controller.cron` 路由至該 workflow；workflow 內 cron 僅備援。Cloudflare cron 星期欄 1＝週日，工作日必須寫 `MON-FRI`，禁止寫 `1-5`。
- bot PR（`GITHUB_TOKEN` 建立）的 `pull_request` run 核准以 `scripts/approve-bot-pr-workflows.sh` 為 SSOT：觀察窗內每 5 秒輪詢（最多 24 次）逐批核准陸續出現的 run，連續 6 次無新待核准 run 才收斂；任何 `gh api` 查詢失敗必須以非零結束，不得視為「無待核准」。完全無 run 才 close/reopen PR 重新觸發，前後須確認原始 head SHA。此規則也適用 Lighthouse baseline 與 committed SEO 同步 PR。
- MoneyBox 持續中斷升級節流以 `.github/workflows/update-moneybox-rates.yml` 為 SSOT：首次停供建立同時帶 `outage:moneybox`、`severity:p1`、`bug` 的正式 issue，body 必須包含摘要、背景／證據、影響、範圍與驗收標準；後續按節流視窗留言並保留週期性失敗訊號，恢復時自動關閉 issue，任何 issue 查詢失敗採 fail-safe `exit 1`。
- 匯率 v3 資料工作流以 `scripts/publish-fx-release.mjs` 為發布 SSOT：`update-latest-rates.yml` 與 `update-moneybox-rates.yml` 分成兩個 job：v2 job（fetch → commit → purge）不得安裝 workspace 依賴、執行 `generate:fx` 或發布 v3；`publish-v3` job 在 v2 job 之後常駐執行（僅限 main 且 `!cancelled()`，禁止 `always()`，不設 repository variable gate），呼叫共用 reusable workflow `publish-fx-v3.yml`，於觸發 SHA 的完整 code checkout 安裝鎖定依賴並更新 `/public/rates/v3/current.json`，失敗必須讓 job 標紅（禁止 `continue-on-error`）。publisher 原生維護 `v3/history-index.json`（台銀取發布當下台北日、MoneyBox 取首爾掛牌日；僅最新日期可被取代、過去日期不可變），再以 30 日窗口產生 `manifest.history`，不得再由 v2 history 重算遷移。v2 檔案（latest 與每日 history）持續更新至停更日（`FX_V2_SUNSET_AT`），停更時一次加註 `deprecated`／`replacement` 後凍結保留（050 L2）。`data-branch-push` concurrency 置於 v2 job 層級，v3 使用獨立 group 並設 `timeout-minutes`；data checkout 一律 `persist-credentials: false`，token 只在 push 步驟注入。rate workflows 不得以 `pnpm-lock.yaml`／`apps/shared/fx/**` 作為 push 觸發。歷史 aggregate 以應有視窗判斷覆蓋率（缺日／壞檔跳過並警示，視窗全空才拒寫），aggregate 失敗不得阻斷當日快照或 v2 latest commit，但 run 結尾必須標紅。每個 provider 的 `checkStatus` 取自身最後一次檢查結果；內容與狀態未變時不產生新 release。牌價未變時 fetch 腳本不得改寫 `latest.json`（避免每輪 commit/purge）。`MONEYBOX_FETCH_OUTPUT_FILE` 必須是絕對路徑。RateWise 與 split-meow 只讀 v3（公開旗標與 v2 App 讀取路徑已於 D2 移除，回滾以 git revert 執行）；站台生成器宣告 v3，v2 端點僅以已棄用相容投影記載至 sunset（`fx-v3-public-surface.test.ts` 守門）。v3 current 是 mutable pointer，data branch push 後必須一併 purge current URL；content-addressed objects 不需 purge。 公開正式網址為 `https://app.haotool.org/ratewise/api/v3/`，由 security-headers Worker 代理 data 分支並在驗證 pointer 結構與物件 SHA-256 後才寫入邊緣快取；App、split-meow 與文件依序讀 canonical → GitHub Raw；release 部署 Worker 後必須以 `node scripts/verify-fx-v3-canonical.mjs` 走完驗證鏈。
- 匯率資料來源健康度與 quote 新鮮度分離：`publish-fx-v3.yml` 每次檢查後以 `scripts/publish-fx-status.mjs` 寫入 orphan 分支 `fx-status`（單一無 parent commit、`force-with-lease`、重試前重讀遠端；只有 `ls-remote` 確認分支不存在才從空白開始，其他讀取或解析錯誤必須中止，禁止以空白覆寫其他 provider 心跳）。Worker 合併心跳與 release 輸出 `/ratewise/api/v3/status.json`（healthy／delayed／degraded／unavailable／unknown；門檻 SSOT 為 `apps/shared/fx/health.mjs`）。`fx-api-monitor.yml` 每 30 分鐘以 `verify-fx-v3-canonical.mjs --require-healthy` 外部合成監測，非 healthy 或驗證鏈失敗必須標紅；它是 fx-scheduler 之外的第二道防線，不取代主觸發。current pointer 上游失敗時 Worker 回 24 小時內 Last Known Good（`no-store` + `X-FX-Last-Known-Good: true`）。
- 測試在暫存目錄執行 git 時必須先清除 `GIT_*` 環境變數：git hook（pre-push）會注入 `GIT_DIR`，否則 `git init --bare` 等指令會改寫真正 repo（曾把主 repo 設為 `core.bare=true`）。
- 修改 commit 規範 → 同步 `commitlint.config.cjs` 與文件說明
- 修改版本流程 → 同步 `AGENTS.md`、`CLAUDE.md`、Changesets / `CHANGELOG.md` 說明
- `Release` workflow 若涉及 Cloudflare 邊緣行為，必須確認 app release、`security-headers` worker 與 CDN purge 的先後順序一致；缺 secret 時需明確回報 `skip`，不可假設正式站已同步
- `security-headers` worker 部署見下方「security-headers Worker 部署 SOP」
- Cloudflare Pages 靜態部署以 `.github/workflows/deploy-pages.yml` 與 `scripts/build-pages.mjs` 為 SSOT：同 repo 非 Dependabot PR 建立 preview，`main` 先部署 immutable candidate、通過 contract-only parity 後才更新 production；Pages Git integration 僅保留 GitHub 連線並停用自動 Production／Preview deployment，避免與 Direct Upload 重複；`data` branch 與獨立 Worker/API/Docker 變更不得觸發 Pages；正式 DNS 不直指 Pages，須由 `security-headers` Worker 以 `STATIC_ORIGIN` 控制切換與回退。詳見 `docs/DEPLOYMENT.md` § Cloudflare Pages Direct Upload
- Zeabur 服務層 `spec.source.dockerfile` 非空時**完全覆蓋** repo `Dockerfile`（不合併、不自動同步）；排障期間貼入的臨時覆寫收工時**必須**以 `updateDockerfile(serviceID, dockerfile: "")` 清空恢復 repo SSOT 後 redeploy；部署顯示 success 但新路徑 404 時，必須以 `rg "pnpm build:" Dockerfile` 對照 Zeabur build log 建置鏈。詳見 `docs/DEPLOYMENT.md` § Zeabur 服務層 Dockerfile 覆寫治理

### 量測工具同步（#961）

- 變更玩法契約（按鍵映射、技能觸發條件、資源取得節奏）時，**量測工具與文件、e2e 同級**必須同批更新
- 量測工具不受型別檢查守門，契約脫節不會編譯失敗、只會安靜產出假數據，而假數據會被當成調整依據
- 適用實例：`apps/starpuff/scripts/lib/audit-driver.mjs`（`level-audit` 全部難度數據的來源）；細則見 `apps/starpuff/docs/design/00-foundations.md` §12.1
- 判讀紀律：難度數據出現「行為完全消失」型訊號（計數歸零、命中率驟降、TTK 從未達成）時，先驗證工具與契約一致性，再談平衡

### 安全 / 架構 / 功能變更

- 安全標頭或責任界面 → 更新 `SECURITY.md` / `docs/SECURITY_BASELINE.md`
- 架構分層變更 → 更新 `docs/dev/ARCHITECTURE_BASELINE.md`
- 新增長期技術決策 → 建立 `docs/dev/00X_*.md`

### 文檔品質最低要求

- 有更新時間（重大文件）
- 有版本或狀態標記（重大文件）
- 有資料來源（技術決策需附權威來源）
- 不保留一次性報告檔（見下方禁止清單）

## security-headers Worker 部署 SOP

**唯一維護對象**：`security-headers/src/worker.js`（wrangler deploy 時由 esbuild 自動編譯，Cloudflare Dashboard 顯示編譯輸出為正常現象）

**認證前置**（wrangler OAuth token 會過期）：

```bash
npx wrangler whoami          # 確認登入狀態
# 若失敗：npx wrangler login 或設定 CLOUDFLARE_API_TOKEN env var
```

**部署**：

```bash
cd security-headers && npx wrangler deploy
```

**版本號同步**：修改 worker 時必須同步 4 處（JSDoc 標題、變更記錄、`__network_probe__` header、主回應 header）

**部署後驗證**（必須用 GET，HEAD 請求無 body 故 CSP 不含 hash — 正確行為）：

```bash
curl -s --compressed <TARGET_URL> -D - -o /dev/null | grep -i 'x-security-policy-version\|script-src'
# 範例：curl -s --compressed https://app.haotool.org/ratewise/ -D - -o /dev/null | grep -i 'x-security-policy-version\|script-src'
```

**已知假陽性（不需處理）**：

- Playwright 顯示 `ERR_FAILED @ gtag/js` → `--disable-background-networking` 測試環境攔截，非 CSP 問題
- HEAD 請求 CSP 無 hash → 正確行為
- Cloudflare 程式碼與本地不同 → esbuild 編譯輸出，正常現象
- `.webmanifest` Worker 未設 Cache-Control → 正確行為；上游回傳 `no-cache, must-revalidate` + ETag 符合 PWA 最佳實踐（filename 無 hash，禁用 `immutable`）
- `.webmanifest` 出現 `cf-cache-status: HIT` + 大 age → 正常現象；CF edge 快取 manifest 屬預期，瀏覽器仍透過 ETag 做條件式請求

**ratewise CSP connect-src 必要域名**：`googletagmanager.com`（GA4 配置請求）、`google-analytics.com`、`region1.google-analytics.com`、`analytics.google.com`、`cdn.jsdelivr.net`

**資產快取驗證**（預期回應快查）：

```bash
# HTML：no-cache + DYNAMIC（nonce CSP 無法 edge 緩存）
curl -sI https://app.haotool.org/ratewise/ | grep -i "cache-control\|cf-cache"
# Hashed JS/CSS：max-age=31536000, immutable + HIT
curl -sI "https://app.haotool.org/ratewise/assets/<hash>.js" | grep -i "cache-control\|cf-cache"
# .webmanifest：no-cache, must-revalidate（HIT 正常）
curl -sI https://app.haotool.org/ratewise/manifest.webmanifest | grep -i "cache-control\|cf-cache\|etag"
# OG 圖片：max-age=86400 + CORS
curl -sI https://app.haotool.org/ratewise/og-image.jpg | grep -i "cache-control\|access-control"
```

## Prohibited Files / Actions

### 禁止建立或保留（除非任務明確要求）

- `*_REPORT*.md`
- `*_REVIEW*.md`
- `*_SUMMARY*.md`
- `ANALYSIS*.md`
- root-level QA 圖檔（`*.png`, `*.jpg`, `*.jpeg`, `*.webp`）

### 禁止操作

- 提交 `.env` / secrets / token
- 在應用層重複設定 Cloudflare 已處理之安全標頭（未確認責任界面前）
- 未經確認執行 destructive git 指令（如 `git reset --hard`）
- 未經 PR 審查直推 `main`（緊急例外除外）

## 實務成功模式（Proven Workflow Patterns）

基於多次成功執行歷史，以下為經驗證的高效流程模式：

### 版本發布流程（SSOT 整合版）

SemVer 決策規則見 `CLAUDE.md` Phase 7。

每個 **有 package 變更**的 PR 完成後 **必須**建立 changeset（AGT-VER-01）：

- `pnpm changeset` → 選 bump 類型 → 描述使用者可見影響（禁止描述實作細節）

**適用界線（changeset 的對象是 package，不是 commit）**：

- **要**：變更落在任一 workspace package 目錄內（`apps/*/**`，含該 app 的 `docs/`、`README.md` 等非程式碼檔）——該 package 確實有變更，需要版本與 CHANGELOG intent
- **不要**：純 root 層變更（`scripts/`、`.husky/`、`.github/`、root `package.json`／設定檔、root `AGENTS.md`／`CLAUDE.md`／`README.md`、`docs/dev/*`）——沒有任何 package 可 bump，硬補只會產生對使用者無意義的 CHANGELOG 條目
- 判斷依據為 **變更檔案所屬 package**，不是 commit type；`ci`／`chore` 若動到 `apps/*` 仍要 changeset，`feat` 若只動 root 工具則不用

發版指令（AGT-VER-02）：

```bash
pnpm changeset:version   # 一鍵：升版 + CHANGELOG + 版本嵌入產出物 + markdown mirrors + restore live data
git diff --stat          # 確認 public/* 均已更新
git add . && git commit  # chore(release): @app/ratewise vX.Y.Z
git push origin main     # pre-push 自動驗證
```

禁止：手動改版號 / 單獨跑 prebuild scripts / 直接改 CHANGELOG。

**發版後殘留修改陷阱（AGT-VER-03）**：

- `public/*.md`（markdown mirrors）版本號由完整 build 更新；`pnpm changeset:version` 不觸發此步驟，故 mirrors 版本會暫時落後一個版本。
- `src/config/generated/`（fx-build-snapshot.json、seo-rate-examples.ts）由每日 SEO 排程更新；v2 build-time-rates.json 已於 D2 移除。
- `apps/ratewise/lighthouse-report.json` 與 `apps/ratewise/*.tsbuildinfo` 屬本機工具輸出；已由 `.gitignore` 管理，必須保持 untracked。
- **MUST NOT**：把上述兩類修改單獨建立 release 後的 follow-up commit，`verify-version-ssot` 會因為 staged set 內沒有 version bump 或 changeset 而擋下。
- **MUST**：commit 失敗後必須重新執行 `git restore --staged --worktree <files>` 再重試；lint-staged 的 stash/restore 循環會把失敗前的 working tree 狀態還原，使已 restore 的修改重新出現。

### RateWise Generated Artifact Buckets（SSOT）

- `pnpm --filter @app/ratewise refresh:data`：更新 live snapshots（v3 build snapshot、SEO rate examples、rating snapshot）。
- `pnpm --filter @app/ratewise refresh:fallback-rates`：驗證 v3 release 並只更新 committed `fx-build-snapshot.json`；驗證失敗即非零結束。
- `pnpm --filter @app/ratewise generate:deterministic`：由 repo SSOT 重建 sitemap、manifest、offline shell、LLMs text、Markdown mirrors、API JSON 與 OpenAPI。
- `pnpm --filter @app/ratewise verify:artifacts`：執行 SSOT sync 與 image resource 檢查。
- `pnpm --filter @app/ratewise prebuild`：只執行 deterministic generation、artifact verification 與 rating placeholder refresh；禁止把 tracked live rate refresh 塞回單一長命令。
- `update-seo-rate-examples.yml`：建立資料更新 PR 後必須以 `gh pr merge --auto` 掛上 GitHub auto-merge；合併仍由 branch protection 與 required checks 把關，禁止繞過 checks 的直接合併（不得使用非 `--auto` 的 `gh pr merge`）。唯一例外：`release.yml` 的 release PR 合併鏈——因 auto-merge 不會被非 PR 事件喚醒，必須在 `Quality Checks` 成功後以 `gh pr merge --squash` 直接合併；該合併仍受 branch protection 伺服器端把關，required check 未過會被 GitHub 拒絕，不構成繞過。

### Release PR 自動化失敗治理

**觸發條件**：main 累積 `.changeset/*.md`，但 package version / CHANGELOG 長期未更新；或 `Release` workflow 顯示 success 但未建立 `changeset-release/main` PR。

**根因快查**：

1. `gh run list --workflow release.yml --limit 10`
2. `gh run view <RUN_ID> --log | rg "Create Release Pull Request|commitlint|Version Packages|error"`
3. 若 log 顯示 `git commit -m chore: Version Packages` 被 commitlint 擋下，表示 release commit message 未對齊 repo 規則。

**修法（MUST）**：

1. `changesets/action` 的 `commit` / `title` 必須使用 commitlint 豁免格式：`chore(release): 更新版本套件`。
2. release PR 建立失敗時 workflow 必須 `exit 1`，不得讓 release run 顯示 success。
3. release tag 建立必須使用 `scripts/get-release-metadata.mjs --changed` 的 SSOT 輸出；CI 內禁止直接呼叫 `pnpm changeset tag`。
4. tag push 必須使用完整 refspec（`refs/tags/<tag>:refs/tags/<tag>`）並設定 timeout，避免模糊 ref 或互動式工具造成 workflow 卡住。
5. CI 內部 tag push 必須一次推送全部 tag，且明確設定 `HUSKY=0`，避免 tag push 重複觸發 repo pre-push hook。
6. GitHub release 建立必須先查既有 release；除「已存在」外，不得把 `gh release create` 失敗吞成 warning。
7. root `README.md` 必須說明 changeset / release PR 流程；公開指令、workflow、部署或使用者可見行為變更時，必須同步更新 README。
8. 發版前以 `pnpm changeset:status` 確認待發 changeset，並以 release PR 的 package / CHANGELOG diff 作為 AGT-VER-02 證據。
9. 若一般 PR 與 release PR 連續合併，合併 release PR 前必須確認前一個 main SHA 的 Zeabur production deployment 已完成；避免較舊 SHA 在 release SHA 後才 active，造成正式站版本回退。
10. Release workflow 若在 `Wait for RateWise production deployment` 失敗，必須查 GitHub deployments；若最新 release SHA 已成功部署但較舊 SHA 隨後 active，需以最小 PR 重新觸發最新 main 部署，並重新跑正式站 `app-version` 與 live precache 驗證。
11. changesets/action 以 `GITHUB_TOKEN` 開/更新 release PR 時，`pull_request` run 停在 approval-required 狀態（GITHUB_TOKEN 防遞迴），必要檢查 `Quality Checks` 永不自動執行；非 PR 事件的 check 完成不會喚醒 GitHub auto-merge；bot 合併產生的 main push 不會觸發 push workflow；且 branch protection 只接受 PR 關聯 run 的 required check——workflow_dispatch 補跑的同名 check run 會被 `base branch policy prohibits the merge` 拒絕（#784 實證），故禁止以 dispatch CI 作為 release PR 的合併依據。`release.yml` 全自動合併鏈：以 Approve API（`POST /actions/runs/{id}/approve`）核准 pending 的原生 `pull_request` run → 等待 head SHA 的 `Quality Checks` check-run 成功 → `gh pr merge --squash --match-head-commit` 直接合併（仍受 branch protection 伺服器端把關，非繞過）→ `gh workflow run release.yml --ref main`、`gh workflow run ci.yml --ref main` 與 `gh workflow run deploy-pages.yml --ref main` 補派被抑制的 main push workflows（tags / GitHub releases / Cloudflare Pages 部署）；漏派 `deploy-pages.yml` 會讓正式站停在舊版，`Wait for RateWise production deployment` 逾時失敗。等待 QC 期間若 main 又新增 changeset，本輪跳過合併並遞延給下一個 release run 整併，避免 `--changed`（HEAD^ 比對）漏建 tag。若 `GITHUB_TOKEN` 無法核准（GitHub 限制），workflow 會 loud fail 並要求設定 `RELEASE_PAT`（fine-grained PAT，限本 repo，Actions/Contents/Pull requests 均 Read&Write）；設定後 changesets 以 PAT 開 PR，`pull_request` 原生觸發免核准。手動排障 fallback：close/reopen release PR 觸發原生 `pull_request` run（issue #771）。

**GitHub Actions Node 24 控制**：

- Node 24 workflow 優先使用官方 action 內建快取（例如 `actions/setup-node@v6` 的 `cache: pnpm`）。
- 若 action 已被內建快取取代，禁止額外加入 `actions/cache@v4` 等 Node 20 JavaScript action，避免 release run 產生可預防的 deprecation warning。
- secret scan 使用固定版本 Gitleaks CLI + checksum 驗證；組織 repo 不使用 `gitleaks/gitleaks-action@v2`，避免 license secret 缺失與 Node 20 action warning。
- `.github/workflows/` 的第三方 Actions 必須固定至完整 40 字元 commit SHA，並保留原始版本註解；新增或升級 action 時不得只使用可變 tag。
- Cloudflare secrets 只能注入實際部署／purge step；任何 `npm install`、`pnpm install`、Wrangler 安裝／驗證、build 或 parity step 必須在 secret scope 外完成。Pages main deploy 必須先通過 candidate parity 才能更新 production；Dependabot PR 不得進入需要 secrets 的 Pages deploy。含 `workflow_dispatch` 的發版 workflow 必須拒絕非 `main` ref。

### Dependabot PR 驗證（2026-12-31）

- 公開 repo 以 CI 完成後的 `workflow_run` 處理 Dependabot PR。僅核對同 repo、目標 main、單筆簽章已驗證的機器人提交。禁止 checkout PR 或執行其產物。
- minor／patch 須同一 head 的 CI 與 PR checks 通過才可自動合併。major 需人工評估。機器人立即合併後補派主支 CI，應用或相依檔有變更時一併補派 Pages。
- AJV 與 ajv-formats 獨立分組。升級後執行 `pnpm generate:fx`，將變動的驗證器一併提交，再執行 `pnpm generate:fx --check` 和 `pnpm test:fx`。
- Vitest 與 coverage provider 同版分組，跨主版另案驗證。更新 vite-react-ssg 時須同步遷移 pnpm patch 並驗證 CSR 與 SSG。

### Dependabot 安全警告處理流程

1. **查詢警告**：`gh api repos/<org>/<repo>/dependabot/alerts --jq '.[] | select(.state == "open")'`
2. **檢查現有 override**：核對 `package.json` 的 `pnpm.overrides` 區塊
3. **添加安全版本**：
   ```json
   "pnpm": {
     "overrides": {
       "package-name": ">=safe.version",
       "package@version-range": ">=safe.version"
     }
   }
   ```
4. **套用並鎖定**：`pnpm install --no-frozen-lockfile`
5. **提交修復**：`fix(security): 修復 <package> 安全漏洞（<CVE-ID>）`

React Router v7 屬於跨 workspace 的 major 遷移，已由 `.github/dependabot.yml` 暫停自動提出；必須另開相容性遷移 PR，同步更新 root `pnpm.overrides`、lockfile 與路由／SSG 測試。

### PR Rebase 與版本衝突解決（#156 實例）

1. **診斷衝突**：`gh pr view <NUMBER> --json mergeStateStatus,mergeable`
2. **檢查衝突源**：`git merge-tree origin/main FETCH_HEAD $(git merge-base origin/main FETCH_HEAD)`
3. **手動 rebase**：
   ```bash
   git fetch origin <branch>
   git checkout -b temp-rebase origin/<branch>
   git rebase origin/main
   # 解決版本衝突（優先採用 main 版本）
   git add <resolved-files>
   git rebase --continue
   ```
4. **強制推送**：`git push origin temp-rebase:<branch> --force-with-lease`
5. **清理分支**：`git checkout main && git branch -D temp-rebase`
6. **等待 CI 後合併**：`gh pr merge <NUMBER> --squash`（檢查通過後）

### MoneyBox 上游中斷與復原

- MoneyBox 抓取器只接受設定來源的有效 JSON 雙向牌告。上游轉址、HTML 或不完整的報價不可寫入既有資料序列。分店線上預約價與臨櫃牌告適用條件不同，不能互相替代。
- 告警來源 URL 取自抓取器。維持既有 30 小時過期告警與事故節流，v2 發布流程成功後才關閉事故。
- 韓元 SEO 雙向比較範例使用同一筆 MoneyBox 牌告的兩側報價與來源發布日期。缺少日期或任一側報價時省略比較。

### 排程匯率更新 workflow 收尾容錯（GitHub 5xx）

**觸發條件**：`Commit and push changes` 已成功，但 `Refresh ... from remote data branch` 因 `git fetch origin data` 返回 GitHub `500` 失敗。

**判定原則**：若 `data` 分支已有新 commit，或目標檔案已可由遠端 API 讀取，視為 post-push verification 暫時失敗，不視為資料更新失敗。

**修法（MUST）**：

1. post-push refresh 僅作摘要校對，不得作為主要成功條件。
2. `git fetch origin data` 與 `git checkout origin/data -- <file>` 必須使用最多 3 次重試。
3. refresh step 必須設為 `continue-on-error: true`，避免 GitHub 瞬時 5xx 將已成功的 push 誤判為 workflow failure。
4. workflow summary 必須以 `steps.<id>.outcome == 'failure'` 判定 warning；`continue-on-error: true` 下不得使用 `conclusion` 判斷失敗。
5. 同型 workflow（至少 `update-latest-rates.yml`、`update-moneybox-rates.yml`）必須同步修正，避免行為漂移。

### GitHub Actions Node 20 淘汰過渡

**觸發條件**：GitHub Actions runner 對 Node 20 JavaScript actions 發出 deprecation warning，或官方 action 進行 Node 24 major 升版。

**修法（MUST）**：

1. 官方 action 需優先升到最新的 Node 24 相容 major（目前 `actions/checkout@v6`、`actions/setup-node@v6`）。
2. 升版前必須查官方 release 或 `action.yml` 的 `runs.using`，不得只靠 warning 文字猜測。
3. 若官方 action 可被 CLI 安全替代，優先使用固定版本 CLI + checksum 驗證，移除 action deprecation 與授權 secret 依賴。
4. 若官方 action 最新穩定版仍停留在 `node20` 且不可替代，受影響 job 必須加上 `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: 'true'` 作為過渡控制。
5. 過渡控制只保留在仍依賴 Node 20 action 的 job；上游提供 Node 24 版本後應回到直接升版。
6. workflow 版本升級後，必須至少做 YAML 解析與相關 workflow / `gh` checks 驗證，確認未引入語意漂移。

### SEO 最佳實踐遷移（Schema.org @graph）

1. **證據查詢**：使用 Context7 查詢官方最佳實踐（Google 2026 結構化資料指南）
2. **漸進式遷移**：
   - 更新 `SEOHelmet.tsx`：單一 `<script type="application/ld+json">` 包含 @graph
   - 更新 SSOT：`seo-metadata/` 集中管理所有 schema
   - 標記舊版：`constants.ts` 添加 `@deprecated` 註解
3. **測試更新**：修改所有依賴舊結構的測試檔案
4. **型別安全**：移除所有 TypeScript 非空斷言，改用 `.at(-1) ?? 0` 模式
5. **原子化提交**：每個邏輯變更獨立 commit（SEO 結構 → 測試修復 → 型別安全）

### SEO 迭代執行（進階）

- SEO 逐步優化採 `docs/dev/036_seo_iterative_execution_protocol.md` 規範：至少 20 輪迭代、A/B 對照、指標比較、未達門檻需回退。
- Lighthouse CI smoke URL 必須由 `APP_CONFIG.lighthouseSmokePaths` 取得，且一律使用 canonical trailing slash；不得在 workflow 或腳本維護第二份非 canonical URL 清單。

### SEO 內容新鮮度與真實性（SSOT 同步規則）

- SEO 文案 SSOT：`apps/ratewise/src/config/seo-metadata/`；技術路徑/域名 SSOT：`seo-paths.config.mjs`。
- 幣別頁模板（`getCurrencyLandingPageContent`）禁止混入其他幣別專有名詞；修改後**必須**執行 `pnpm test` 確認 `seo-ssot.test.ts` template-bleed 測試通過。
- 任何技術設定變更（匯率來源、base path、版本號）若影響 SEO 描述，**必須**同步更新 `seo-metadata/` 對應 FAQ / JSON-LD，否則視為 SEO debt。
- `buildShareImageJsonLd` 的 `dateModified` 必須使用 `BUILD_TIME` 常數，不可寫死日期字串。

### RateWise SEO / Head 問題速解

1. **FAQPage 重複**：預設只在真正 FAQ 頁輸出 `FAQPage`；首頁、幣別頁、About/Guide 保留可讀 FAQ 內容即可，避免重複 rich results 訊號
2. **Hydration 後 head 重複**：若 `vite-react-ssg` + shim 架構仍需保留，優先在 client 端做 head reconciliation；**不要**直接移除 shim 破壞 SSG head 輸出
3. **手動寫入 `document.head`**：必須加 managed 標記、`unmount` cleanup，且 `useEffect` 依賴只能用穩定 primitive/signature，避免跨頁殘留或同 props 重跑整份 head

### PWA 冷啟動 / 離線失效修復（COEP 阻塞 precache）

**觸發條件**：冷啟動離線白屏；SW Cache Storage 僅 5 項（HTML/icons），無 JS/CSS chunk。

**診斷流程**：

1. DevTools → Application → Cache Storage → `workbox-precache-v2-…` 計數（正常應 50+）
2. `curl -sI <JS_ASSET_URL> | grep -i cross-origin`（正常不應有 COEP）
3. 若有 `cross-origin-embedder-policy: require-corp` → security-headers Worker 設錯是根因

**修法**：`security-headers/src/worker.js`

- COEP/COOP 限定 `isRatewise && isHTML` 分支（HTML document 才需要）
- 非 HTML 的 ratewise 路徑：僅保留 `CORP: same-origin`

**部署驗證**：Worker 版本號同步 4 處後部署；確認 JS asset 無 COEP、precache 達 50+ 項。

### PWA 版本撕裂修法（registerType: 'prompt'）

**根因**：`registerType: 'autoUpdate'` + `skipWaiting()` 自動觸發 → 新 SW 接管 → `cleanupOutdatedCaches()` 清除舊 chunk URL → 舊頁面找不到 JS → `Load failed`。

**修法（三處聯動）**：

1. `vite.config.ts`：`registerType: 'prompt'`
2. `sw.ts`：移除主動 `skipWaiting()`；`message` handler 監聽 `SKIP_WAITING` 才呼叫
3. `swUtils.ts`：`forceServiceWorkerUpdate()` 對 `registration.waiting` 發送 `{ type: 'SKIP_WAITING' }`

**關鍵差異**：`prompt` 模式確保整頁刷新後才切換 SW，新舊 chunk URL 不再衝突。

### 多步驟任務執行範本

1. **TodoWrite 建立**：任務開始前建立清單追蹤進度
2. **分階段執行**：每完成一個邏輯單元立即標記 completed
3. **證據收集**：保留關鍵命令輸出與測試結果
4. **錯誤恢復**：遇到失敗立即修復並記錄修正方式
5. **結案總結**：提供完整進度報告與未完成項目清單

### 工人分支 rebase 稽核前置（PR #906 審查缺口）

**觸發條件**：PM 側需要對工人進行中的分支執行 rebase（如 main 推進、002 聚合）。

**規則（MUST）**：

1. rebase 前**必須**先留痕 rebase 前狀態：本地打 tag（`pre-rebase/<branch>`）或推一次暫存
   ref——否則下游審查無法以 patch-id 覆核「rebase 是否夾帶語意變更」（GitHub 端在
   PR 開啟前查無 `head_ref_force_pushed` 事件，事後不可補證）。
2. rebase 後工人**必須**重跑全部閘門並在 PR 中揭露 rebase 事件與時點。
3. 覆核方式：`git range-diff <pre-rebase-ref> <rebased-head>` 或逐 commit `git patch-id`。

### 難度驗收證據階層（bot 勝率非裁決真值）

**背景（#906 實測）**：level-audit bot 勝率對機器負載高度敏感——同一 main 版本在不同
時段可從 25% 掉到 14%（11pp 噪訊），遠大於典型待測差異；跨時段批次不可比。

**規則（MUST）**：

1. 行為零改變／難度驗收的證據階層（高→低）：機械搬移 diff 逐項對等 → 既有測試套件
   零修改全綠 → 靜態軸全等＋確定性指標（clearRate、TTK 包絡）→ 新增單元測試 →
   bot 勝率（**僅得作為觀測，不得作為裁決真值**）。
2. 若必須用 bot 勝率裁決，比照 Lighthouse 序列化真值：單機序列執行、**至少 ×7 取中位**
   （沿 Lighthouse 序列化真值 SSOT 的最低次數；bot 量測成本更高時得另訂 N 但不得低於
   ×5 且須在報告中說明理由）、固定負載，且先以同版雙批證明該指標在當下環境穩定；
   跨版本對照一律交錯 A/B。

### Strangler 拆分兩段式 commit 慣例（測試先行可證性）

**背景（#906 審查）**：「characterization test 先行鎖定」若與模組搬移同一 commit 落地，
git 史上無法證明測試曾在舊架構上驗證過語意等價（checkout 到 base 直接 Cannot find module）。

**規則（RECOMMENDED）**：

1. strangler 拆分拆成兩個 commit：①新增模組＋測試（原檔仍走舊路徑或先複製）
   ②切換 wiring 並移除舊路徑——「測試先行」在 git 史上可證。
2. 若不採兩段式，PR 敘事**必須**誠實寫成「機械搬移＋同步撰寫新模組測試；行為零改變
   由既有套件零修改全綠＋機械搬移 diff＋e2e 既有失敗集合逐字重現共同佐證」，
   **不得**使用「characterization test 先行鎖定」措辭。

### Cloudflare SEO 直通實踐（2026-03 審核精煉）

**Email 連結**（P0，必須遵守）：

- SSG 頁面禁止使用 `<a href="mailto:...">` — CF Email Obfuscation 在邊緣改寫為 `/cdn-cgi/l/email-protection#…`，爬蟲存取返回 404，squirrelscan 報 broken link
- **直通做法**：永遠用 `MailtoLink` 元件（`apps/ratewise/src/components/MailtoLink.tsx`），SSG 無 href，hydration 後才注入

**squirrelscan 快速識別**：

- 分數 = 整個 `app.haotool.org` 域，ratewise 問題需以 `/ratewise/` 路徑篩選
- `CSP`、`X-Frame-Options` 警告 = CF 邊緣保護封鎖掃描器（假陽性）→ 用 `curl -s --compressed <URL> -D - -o /dev/null | grep -i 'csp\|x-frame'` 確認真實狀態
- `/ratewise/settings`、`/ratewise/favorites`、`/ratewise/multi` 不在 sitemap = 正確（noindex 功能頁）

**CF Wrangler 認證**：

- wrangler OAuth token ≠ CF API Bearer token；不可互用
- 部署前：`npx wrangler whoami`；失效時：`npx wrangler login` 或設定 `CLOUDFLARE_API_TOKEN`

### SEO 生產資源可用性檢查（SSOT）

**目的**：驗證每個 app `app.config.mjs` 定義的 `resources.seoFiles` 與 `resources.images` 在正式站皆可返回 `200`。

**腳本**：`node scripts/verify-production-resources.mjs`

**規則（MUST）**：

- 必須透過 `discoverApps()` 自動發現 apps；禁止硬編碼 app 清單
- 必須直接從 `resources.seoFiles` 與 `resources.images` 展開 URL；禁止重複維護第二份名單
- 輸出必須明確分類為 `200`、`non200`、`timeout`
- `SEO Production Validation` workflow 的 `health-check` 必須先跑此腳本，再跑 `verify-all-apps.mjs`
- RateWise PWA 發版後，`health-check` 必須再跑 `VERIFY_PRECACHE_SOURCE=live VERIFY_BASE_URL=https://app.haotool.org/ratewise/ node scripts/verify-precache-assets.mjs`
- live precache 驗證若出現「querystring 可 200、原 URL 為 404」，必須判定為 Cloudflare stale edge 404，先 purge CDN 再視為部署完成

Live precache 驗證涵蓋全部 SW 清單，僅原始 URL 404 以 15/30/60/75 秒間隔重試（最多 5 次）；最終失敗輸出原 URL 與 querystring 狀態，querystring 成功仍判失敗。每個 HTTP 請求上限 10 秒。

RateWise Cache Storage 清理（含 hydration 前 bootstrap 與冷啟動逾時畫面與容量清理）必須共用 `src/utils/cacheOwnership.ts`：新 runtime cache 使用 `ratewise-` 前綴，Workbox precache 以完整 scope 辨識；舊通用 HTML/image/font cache 僅刪自身 scope URL，保留同 origin 其他 app。SW 修復與健康檢查使用 Workbox `cacheNames.precache`，禁止取第一個 Workbox cache。RateWise 停用跨 cache 的舊格式掃描，保留原生 manifest entry pruning；根路徑部署的 shared 清理需保護既有較窄 peer precache scope；hard reset 必須在 ACK 前保留當前 HTML、只原位刷新不可變 URL 的 precache（拒絕 SPA fallback 的 200 HTML／XHTML） 並於網路失敗時保留舊副本，ACK 需取消 15 秒 client 備援計時器；client/watchdog 使用 V2 request／ACK 避免觸發舊 worker 的破壞性 handler；無 ACK 的備援在線時清 runtime、保留 precache，離線只重載；目前 precache 首頁缺失或讀取失敗時保留 HTML／critical-launch 備份。

根站（haotool）的 generateSW 必須停用 `cleanupOutdatedCaches`，避免 root scope 子字串命中子 app；同一 precache 的舊 manifest entries 仍由 Workbox 原生 activate 清理。不相容歷史版本的整個 cache 暫保留，禁止全 origin 清除。

- RateWise release 若涉及正式站資產更新，必須先用 cache-busting probe 確認 `/ratewise/` 的 `app-version` 已切到目標版本，再執行 Cloudflare purge
- RateWise Cloudflare purge 必須使用目標 URL + prefix（至少涵蓋 `/ratewise/`、`sw.js`、`registerSW.js`、`manifest.webmanifest`、`offline.html`、`assets`、`workbox-`、`static-loader-data-manifest`），purge 後立即重跑 live precache 驗證

**定位**：

- `verify-production-resources.mjs` = 資源可用性 smoke check
- `verify-all-apps.mjs` / `verify-production-seo.mjs` = sitemap / robots / llms / 404 等語義驗證
- `verify-precache-assets.mjs`（live） = `sw.js` / app shell / precache 實際可達性與 stale edge 404 偵測

### generate-manifest.mjs 品牌名稱被覆蓋（pre-push 回退）

**根因**：`scripts/generate-manifest.mjs` 有 hardcoded 品牌名稱，`pnpm build:ratewise` 觸發後覆蓋 `manifest.webmanifest`。

**修法（MUST）**：從 SSOT（`src/config/app-info.ts` 或 constants）讀取品牌名稱；禁止在腳本中直接 hardcode `name`/`short_name`。

**驗證**：`prebuild` 後檢查 `public/manifest.webmanifest` 的 `name` 是否等於 SSOT 值。

### commitlint body-bullets 失敗

**根因**：commit 主體第一個非空行不以 `- ` 開頭（例如寫章節標題）。

**修法（MUST）**：主體第一個非空行 = `- 條列說明`；每行 ≤100 字；含 `測試：...`。

### sortedCurrencies 未固定 TWD 在首位

**根因**：`useCurrencyConverter` 的舊版 `sortedCurrencies` 僅做 `[...favorites, ...remaining]`，TWD 未明確置頂，非收藏幣也未排序。

**修法（MUST）**：改為與 `getAllCurrenciesSorted` 完全一致：TWD 固定 index 0 → 收藏幣（用戶順序）→ 非收藏幣（字母排序）。

### Prettier 格式漂移修法（prebuild 產出物）

**觸發場景**：`prettier --check` 在 pre-commit 報 `api/latest.json`、`openapi.json`、`llms.txt` 等格式不一致。

**根本原因**：`JSON.stringify(null, 2)` 總是展開多行；Prettier 依 `printWidth` 決定單行/多行。每次 prebuild 重新生成 → 格式永遠漂移。

**正確做法（MUST）**：

1. 將所有 prebuild 產出物加入 `.prettierignore`
2. prebuild script **禁止**呼叫 `prettier.format()` / `prettier.resolveConfig()`
3. script 直接寫 `JSON.stringify(data, null, 2) + '\n'`

```
# .prettierignore
apps/ratewise/public/api/latest.json
apps/ratewise/public/openapi.json
apps/ratewise/public/llms.txt
apps/ratewise/public/llms-full.txt
```

**反模式（MUST NOT）**：在 prebuild script 內 `import prettier from 'prettier'` 然後呼叫格式化 — 這是過度複雜且會造成漂移的做法。

## 程式碼註解風格（繁體中文，簡短正式）

### 原則（MUST）

- 繁體中文，句末加句號
- 一句話說明「目的」或「設計決策」；禁止翻譯變數名稱
- 多行說明用連續 `//`，不用 `/* */`

### 範例

```typescript
// 預快取 Vite 產出的靜態資源。
// prompt 模式：新 SW 進入 waiting 狀態，防止版本撕裂導致 Load failed。
// 導覽請求（HTML）：NetworkFirst，2 秒 timeout 後回落快取。
// request.mode === 'navigate' 為 Workbox 官方建議，較 destination === 'document' 更精確。
```

### 反模式（MUST NOT）

```typescript
// ❌ 翻譯程式碼（無意義）
// ❌ 過長敘述（拆短句）
// ✅ 格式：// 目的：說明。
```

## 例外處理（Deviation / Exception Handling）

當任務需偏離本 SOP（例如緊急 hotfix、CI 故障、工具失效），Agent **必須**記錄：

1. 偏離原因（Why）
2. 偏離範圍（What changed / What was skipped）
3. 風險評估（Impact）
4. 暫時補償控制（Compensating controls）
5. 批准者或確認者（Who approved）
6. 後續補正計畫（Follow-up）

**建議記錄位置**：PR 描述、PR comment、或 `docs/dev/002...` 條目。

## 稽核證據清單（Evidence Pack Checklist）

Agent 在結案或提交時，應能提供下列證據（依任務適用性）：

- 需求來源（user 指示 / issue / PR comment）
- 變更檔案清單與摘要
- 官方文件 / 權威來源引用（Context7 或 Web）
- 測試/建置命令與結果（成功/跳過原因）
- 截圖路徑（若有 UI 驗證）
- commit SHA、PR 編號、merge 結果

## 外部寫作與 SOP 格式基準（2026-02-27 查詢）

本文件格式與寫法吸收以下最佳實踐，並結合 `.example/config/AGENTS.md` 的簡潔風格：

- Google Developer Documentation Style Guide（簡潔、以任務為中心、強制用語一致）: <https://developers.google.com/style>
- Google Documentation Best Practices（結構清晰、維護性、受眾導向）: <https://developers.google.com/style/documentation>
- Microsoft Writing Style Guide（清楚、一致、可掃讀）: <https://learn.microsoft.com/en-us/style-guide/welcome/>
- Diátaxis（區分 how-to / reference / explanation / tutorial）: <https://diataxis.fr/start-here/>
- University of Utah SOP Template Guidance（SOP 欄位結構參考）: <https://campusguides.lib.utah.edu/c.php?g=160840&p=1055382>

## 修訂紀錄（Revision History）

| 日期       | 版本  | 變更摘要                                                                                                                       |
| ---------- | ----- | ------------------------------------------------------------------------------------------------------------------------------ |
| 2026-07-27 | v5.7  | 新增三項實務模式（#906 審查採納）：工人分支 rebase 稽核前置、難度驗收證據階層（bot 勝率非裁決真值）、strangler 兩段式 commit   |
| 2026-05-11 | v5.6  | 新增 AGT-VER-03：發版後 generated 殘留修改清理規則與 lint-staged stash 循環復活問題的治理契約                                  |
| 2026-05-02 | v5.5  | 新增 SEO 迭代驅動與監控 SOP 引用（`docs/dev/036_seo_iterative_execution_protocol.md`），並補齊腳本與回滾治理規範對齊           |
| 2026-05-01 | v4.11 | 對齊 002 超短版 SSOT：全面改為 `outline-v2-ultra` 四行模板，並新增固定獎懲分數計算公式（reward/penalty/neutral 與總分公式）    |
| 2026-04-28 | v4.10 | 補充 Zeabur production deployment race 治理：release PR 前確認前一個 deployment 完成，失敗時以最小 PR 重新觸發最新 main 部署   |
| 2026-04-28 | v4.9  | 新增 Release PR 自動化失敗治理：commitlint 豁免格式、失敗不得 success、README 同步與 changeset status 檢查                     |
| 2026-04-24 | v4.8  | 新增 GitHub Actions Node 20 淘汰過渡規範：官方 action 優先升至 Node 24 major，force flag 僅保留在仍依賴 Node 20 action 的 job  |
| 2026-04-24 | v4.7  | 新增排程匯率更新 workflow 收尾容錯規範：GitHub 瞬時 5xx 需重試、warning 呈現，禁止將已成功的 data push 誤判為失敗              |
| 2026-03-22 | v4.6  | 補充 Worker 假陽性：`.webmanifest` no-cache 為正確行為、CF HIT 屬正常；curl 快查表驗證所有資產快取策略                         |
| 2026-03-13 | v4.5  | 補充 RateWise release 邊緣同步規範：正式版版本探測後才可做 Cloudflare 定點 purge，且 purge 後必須立刻做 live precache 驗證     |
| 2026-03-12 | v4.4  | 新增 RateWise live precache 驗證與 stale edge 404 判定規範，要求 SEO Production Validation 補跑 live PWA 檢查                  |
| 2026-03-12 | v4.3  | 新增 SEO 生產資源可用性檢查 SOP：以 `app.config.mjs` 的 `resources.seoFiles` / `resources.images` 為 SSOT，自動探測並接入 CI   |
| 2026-03-10 | v4.2  | 補充 lint-staged ignored file 治理：`eslint --fix --no-warn-ignored`，避免 e2e / ignored 檔誤擋 pre-commit                     |
| 2026-03-10 | v4.1  | 新增 PWA COEP precache 失敗與版本撕裂修法實務模式；新增「程式碼註解風格」規範                                                  |
| 2026-03-09 | v4.0  | 新增「實務模式」：generate-manifest 品牌覆蓋修法、commitlint body-bullets 修法、sortedCurrencies TWD 未置頂修法                |
| 2026-03-08 | v3.9  | 新增「Cloudflare SEO 直通實踐」：MailtoLink 模式、squirrelscan 假陽性識別、CF API token 限制、noindex 正確行為                 |
| 2026-03-08 | v3.8  | 補充 002 v2 結構化索引規格與 incident 規則                                                                                     |
| 2026-03-08 | v3.7  | 補充 `002` 格式治理與 incident 規則：新紀錄使用 entry blocks，失敗紀錄必須寫出根因、影響、修復與預防                           |
| 2026-03-08 | v3.6  | 新增「RateWise SEO / Head 問題速解」：FAQPage 範圍、SSR shim 保留原則、head cleanup 與穩定依賴規則                             |
| 2026-03-07 | v3.5  | 新增「Prettier 格式漂移修法」實務模式：prebuild 產出物 .prettierignore 管理規則與反模式說明                                    |
| 2026-03-06 | v3.4  | 新增「security-headers Worker 部署 SOP」：wrangler 認證、esbuild 說明、版本號同步、假陽性清單、CSP connect-src 必要域名        |
| 2026-03-02 | v3.3  | 新增「實務成功模式」章節：版本發布、Dependabot 處理、PR Rebase、SEO 遷移、多步驟任務範本（基於 v2.6.0 發布與安全修復執行歷史） |
| 2026-02-27 | v3.2  | 補充 Cloudflare 邊緣同步規則：release 不得假設 app 發版即等於 edge worker 與 CDN 已同步                                        |
| 2026-02-27 | v3.1  | 升級為企業 SOP / 稽核友善格式：新增文件控制、控制矩陣、例外流程、稽核證據清單與外部格式基準                                    |
| 2026-02-27 | v3.0  | 依 `.example/config` 風格重寫為精簡且對齊 monorepo 實際規則版本                                                                |

## Learned User Preferences

- RateWise UI/UX 以韓國 fintech（Toss、Wowpass）為對標；目標為 native 級產品感，而非精緻 PWA 工具站。
- UI/UX 或基礎設施深度審查時，偏好並行多 agent 分面向分析並產出可執行 SPEC。
- 調整 Cloudflare 邊緣設定（Worker、Cache Rules、Transform Rules）前，必須先做本地安全備份。
- 生產環境有真實使用者；release 與 edge 變更需依 phased 順序（app → Worker → purge → live 驗證）且足夠嚴謹。
- 合併 PR 時，較大型或功能型 PR 必須等待使用者明確批准，不可自動合併；可先合併無衝突的小型 PR。
- RateWise 產品與 SEO 文案定位強調銀行賣出價（實際換匯/刷卡），而非中間價；目標成為台灣最精準匯率工具。

## Learned Workspace Facts

- `security-headers` 掛 `app.haotool.org/*` 等萬用路由時，即使回應最終 edge cache HIT，仍計一次 Worker invocation；典型日量約 20 萬+，超 Free 10 萬/日上限。
- Workers 配額治理 SSOT 為 `docs/dev/044_workers_quota_governance_spec.md`；退回 Free 前需連續 14 日 <80,000 requests/day。
- `wrangler.jsonc` 的 observability/logs 取樣不應長期維持 100%；044 目標 ≤0.1。
- 本地 `wrangler deploy` 後若 `curl` 的 `x-security-policy-version` 與預期不符，可能是 edge 仍回舊版，需 purge 或 cache-busting 後再驗證。
- RateWise 2026 UX 產品規格 SSOT：`docs/superpowers/specs/2026-06-12-ratewise-2026-product-ux-spec.md`。
- RateWise UI/UX 審查框架 SSOT：`docs/prompt/UIUX.md`。
- RateWise 行動 PWA QA 稽核 SPEC：`docs/superpowers/specs/2026-06-26-ratewise-mobile-pwa-qa-audit-spec.md`。
- SEO 治理 Master SSOT：`docs/SEO_MASTER_SSOT.md`。
- Zen 主題主色已收斂為 violet-600（`apps/ratewise/src/index.css` 的 `--color-primary`）。

---

**最後更新**: 2026-07-27T13:10:00+0800
**版本**: v5.7（rebase 稽核前置、難度驗收證據階層與 strangler 兩段式 commit 慣例）

### Playwright OS 套件安裝逾時

共用 `setup-playwright` 的 OS 套件安裝必須等待 `install-deps` 完整結束後才重試；禁止以非 root 的外層 `timeout` 中斷 root apt，避免遺留鎖。CI 呼叫步驟使用 `timeout-minutes: 15`，逾時直接失敗，不繼續重試。瀏覽器下載沿用 Playwright 原生 120 秒 socket 逾時，禁止以整體下載秒數中斷仍有進度的安裝。共用 action 變更必須觸發全部使用它的 app PR smoke。依據：[GitHub step timeout](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepstimeout-minutes)。

### 完整跨瀏覽器 E2E 環境

其他 app 的 PR smoke 與 main/full E2E 使用固定版 `mcr.microsoft.com/playwright:v1.61.1-noble`，沿用預裝瀏覽器及 OS 套件，避免臨時 apt mirror 安裝阻斷。image 版本必須與鎖定的 Playwright 版本一致，由 root 回歸測試守門；CI workflow 變更觸發全部受影響 app smoke。依據：[Playwright Docker](https://playwright.dev/docs/docker)。
