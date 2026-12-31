#!/usr/bin/env bash
# bot PR（GITHUB_TOKEN 建立）的 pull_request workflow 補償鏈 SSOT。
# 用法：approve-bot-pr-workflows.sh <branch> <head_sha> [pr_number]
# 需 env：GH_TOKEN、GITHUB_REPOSITORY
set -euo pipefail

BRANCH="$1"
HEAD_SHA="$2"
PR_NUMBER="${3:-}"
BRANCH_ENC=$(node -e "console.log(encodeURIComponent(process.argv[1]))" "$BRANCH")

fetch_pending_ids() {
  gh api "repos/${GITHUB_REPOSITORY}/actions/runs?branch=${BRANCH_ENC}&event=pull_request&per_page=30" \
    --jq "[.workflow_runs[] | select(.head_sha == \"${HEAD_SHA}\" and (.status == \"action_required\" or .conclusion == \"action_required\"))] | map(.id) | join(\" \")"
}

fetch_any_run_count() {
  gh api "repos/${GITHUB_REPOSITORY}/actions/runs?branch=${BRANCH_ENC}&event=pull_request&per_page=30" \
    --jq "[.workflow_runs[] | select(.head_sha == \"${HEAD_SHA}\")] | length"
}

# 各 workflow 的 pull_request run 會陸續出現（數秒到一分鐘不等）；
# 只核准第一批會漏掉稍後才建立的 CI（2026-12-09 #1354/#1355 只核准到 SEO Audit）。
# 因此在觀察窗內持續輪詢、逐批核准，直到連續數次沒有新的待核准 run。
APPROVED=" "
approve_pending() {
  local ids
  # watch_and_approve 於 if 條件中呼叫時 errexit 失效，查詢失敗須明確中止，避免誤判為無待核准 run。
  if ! ids=$(fetch_pending_ids); then
    echo "::error::Failed to list pending pull_request runs for ${HEAD_SHA}."
    exit 1
  fi
  for RUN in $ids; do
    case "$APPROVED" in *" $RUN "*) continue ;; esac
    if gh api -X POST "repos/${GITHUB_REPOSITORY}/actions/runs/${RUN}/approve" >/dev/null; then
      echo "Approved pull_request run ${RUN}"
      APPROVED="${APPROVED}${RUN} "
    else
      echo "::error::Failed to approve pull_request run ${RUN}. GITHUB_TOKEN may lack permission; add RELEASE_PAT — issue #771."
      exit 1
    fi
  done
}

# 回傳 0＝觀察窗內出現過任何 run（已核准或原生啟動）。
watch_and_approve() {
  local quiet=0 seen=0
  for _ in {1..24}; do
    sleep 5
    local before="$APPROVED"
    approve_pending
    local count
    if ! count=$(fetch_any_run_count); then
      echo "::error::Failed to count pull_request runs for ${HEAD_SHA}."
      exit 1
    fi
    if [ "$count" -gt 0 ]; then seen=1; fi
    if [ "$seen" -eq 1 ] && [ "$before" = "$APPROVED" ]; then
      quiet=$((quiet + 1))
      # 連續 30 秒沒有新的待核准 run 才視為收斂。
      [ "$quiet" -ge 6 ] && break
    else
      quiet=0
    fi
  done
  [ "$seen" -eq 1 ]
}

if watch_and_approve; then
  echo "pull_request runs for ${HEAD_SHA} are active (approved:${APPROVED:- none})."
  exit 0
fi

if [ -z "$PR_NUMBER" ]; then
  echo "::error::No pull_request runs for ${HEAD_SHA} and no PR number for close/reopen."
  exit 1
fi
assert_expected_head() {
  local current
  current=$(gh pr view "$PR_NUMBER" --json headRefOid -q .headRefOid)
  if [ "$current" != "$HEAD_SHA" ]; then
    echo "::error::PR #${PR_NUMBER} head changed; refusing to approve a different commit."
    exit 1
  fi
}
assert_expected_head
echo "No pull_request runs for ${HEAD_SHA}; close/reopen PR #${PR_NUMBER} to trigger CI..."
gh pr close "$PR_NUMBER"
gh pr reopen "$PR_NUMBER"
sleep 15
assert_expected_head
if ! watch_and_approve; then
  echo "::error::No pull_request runs after close/reopen for ${HEAD_SHA}; add RELEASE_PAT secret (issue #771)."
  exit 1
fi
echo "pull_request runs for ${HEAD_SHA} are active after close/reopen."
