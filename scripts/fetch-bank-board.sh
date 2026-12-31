#!/usr/bin/env bash
# 正式排程和唯讀預檢使用同一條下載與驗證路徑。臨時目錄不讀取 data 分支的依賴。
set -euo pipefail
scripts_dir="$(cd "$(dirname "$0")" && pwd)"
: "${FX_DATA_ROOT:?Set FX_DATA_ROOT to public/rates}"
dir="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/bank-board.XXXXXXXX")"
trap 'rm -rf "$dir"' EXIT
cp "$scripts_dir/fetch-taiwan-bank-rates-browser.mjs" "$dir/"
printf '%s\n' '{"private":true}' > "$dir/package.json"
npm install --prefix "$dir" --ignore-scripts --no-audit --no-fund --silent @playwright/test@1.61.1
node "$dir/fetch-taiwan-bank-rates-browser.mjs" "$dir/board.csv"
CSV_INPUT_FILE="$dir/board.csv" REQUIRE_BANK_TIME=1 node "$scripts_dir/fetch-taiwan-bank-rates.js"
