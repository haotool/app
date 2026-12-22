# Multi-stage Dockerfile for haotool.org Apps
# Includes: haotool (root), ratewise (/ratewise/), nihonname (/nihonname/), quake-school (/quake-school/), park-keeper (/park-keeper/), split-meow (/split-meow/), starpuff (/starpuff/), papertrade (/papertrade/), a320-flight-deck (/a320-flight-deck/), cloudwatch (/cloudwatch/)
# [2026-07-05] haotool 根站 v2 回歸根路徑（重建依據 docs/dev/046 §9）
# syntax=docker/dockerfile:1

# Build stage
FROM node:24-alpine AS builder

# [fix:2025-12-13] Build arguments for version generation
# 這些參數在建置時從 Git 取得，傳遞到容器內
ARG GIT_COMMIT_COUNT
ARG GIT_COMMIT_HASH
ARG BUILD_TIME
# [fix:2026-07-26] Zeabur build 階段內建 Git 特殊變數；multi-stage 需宣告 ARG 才會自動注入。
# 生產部署唯一可得的 commit 來源（.dockerignore 排除 .git，容器內無 git repo）。
# https://zeabur.com/docs/en-US/deploy/config/environment-variables
ARG ZEABUR_GIT_COMMIT_SHA
ARG VITE_HAOTOOL_BASE_PATH=/
ARG VITE_RATEWISE_BASE_PATH=/ratewise/
ARG VITE_NIHONNAME_BASE_PATH=/nihonname/
ARG VITE_QUAKE_SCHOOL_BASE_PATH=/quake-school/
ARG VITE_PARK_KEEPER_BASE_PATH=/park-keeper/
ARG VITE_SPLIT_MEOW_BASE_PATH=/split-meow/

# Enable corepack for pnpm
RUN corepack enable && corepack prepare pnpm@9.10.0 --activate

# 安裝 git 供版本計算使用（node:alpine 預設未內建）
RUN apk add --no-cache git

WORKDIR /app

# Set pnpm store directory for cache mount
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

# [fix:2025-11-05] 設定環境變數供 vite.config.ts 使用
ENV GIT_COMMIT_COUNT=${GIT_COMMIT_COUNT}
ENV GIT_COMMIT_HASH=${GIT_COMMIT_HASH}
ENV ZEABUR_GIT_COMMIT_SHA=${ZEABUR_GIT_COMMIT_SHA}
ENV BUILD_TIME=${BUILD_TIME}
ENV CI=true

# Copy package files and pnpm config
COPY .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/ratewise/package.json ./apps/ratewise/
COPY apps/nihonname/package.json ./apps/nihonname/
COPY apps/haotool/package.json ./apps/haotool/
COPY apps/quake-school/package.json ./apps/quake-school/
COPY apps/park-keeper/package.json ./apps/park-keeper/
COPY apps/split-meow/package.json ./apps/split-meow/
COPY apps/starpuff/package.json ./apps/starpuff/
COPY apps/papertrade/package.json ./apps/papertrade/
COPY apps/a320-flight-deck/package.json ./apps/a320-flight-deck/
COPY apps/cloudwatch/package.json ./apps/cloudwatch/
COPY apps/shared/package.json ./apps/shared/

# [fix:2026-07-14] patchedDependencies 需要 patch 檔於安裝時可讀（pnpm 讀檔算 hash）
# 必須在 pnpm install 前先複製 patches/，否則 frozen install 報 ENOENT 導致 Zeabur build 失敗
COPY patches ./patches/

# [fix:2025-11-06] 安裝依賴時禁用 Husky 並清空 NODE_ENV
# Zeabur 可能自動設置 NODE_ENV=production，導致 devDependencies 被跳過
# Builder 階段需要 devDependencies（TypeScript, Vite 等構建工具）
# 參考: https://typicode.github.io/husky/#/?id=disable-husky-in-cidockerprod
# Reference: https://pnpm.io/docker
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  NODE_ENV= HUSKY=0 pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build applications（若外部未提供 build args，於此自動回退計算）
# GIT_COMMIT_HASH 灌入前做 hex 校驗（審查 nit）：髒值不得外流給只讀此變數的其他 app
# （starpuff 於 JS 層另有防禦，其餘 app 沒有），不合格一律清空視同不可得。
# [fix:2025-12-13] 分別為每個專案設置對應的 base 變數，避免相互污染
# [2025 Best Practice] Sitemaps 現在由 vite-ssg-sitemap 在 build 時自動生成
# [2026-07-05] haotool 根站先建（根站優先，見 docs/dev/046 §9）
RUN set -eux; \
  if [ -z "${GIT_COMMIT_COUNT:-}" ]; then \
    GIT_COMMIT_COUNT="$(git rev-list --count HEAD 2>/dev/null || true)"; \
    export GIT_COMMIT_COUNT; \
  fi; \
  if [ -z "${GIT_COMMIT_HASH:-}" ]; then \
    GIT_COMMIT_HASH="${ZEABUR_GIT_COMMIT_SHA:-}"; \
  fi; \
  if [ -z "${GIT_COMMIT_HASH:-}" ]; then \
    GIT_COMMIT_HASH="$(git rev-parse --short HEAD 2>/dev/null || true)"; \
  fi; \
  if ! printf '%s' "${GIT_COMMIT_HASH:-}" | grep -Eq '^[0-9a-f]{7,40}$'; then \
    GIT_COMMIT_HASH=""; \
  fi; \
  export GIT_COMMIT_HASH; \
  echo "build fingerprint: GIT_COMMIT_HASH=${GIT_COMMIT_HASH:-<unavailable>}"; \
  if [ -z "${BUILD_TIME:-}" ]; then \
    BUILD_TIME="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"; \
    export BUILD_TIME; \
  fi; \
  VITE_HAOTOOL_BASE_PATH=/ pnpm build:haotool && \
  VITE_RATEWISE_BASE_PATH=/ratewise/ pnpm build:ratewise && \
  VITE_NIHONNAME_BASE_PATH=/nihonname/ pnpm build:nihonname && \
  VITE_QUAKE_SCHOOL_BASE_PATH=/quake-school/ pnpm build:quake-school && \
  VITE_PARK_KEEPER_BASE_PATH=/park-keeper/ pnpm build:park-keeper && \
  VITE_SPLIT_MEOW_BASE_PATH=/split-meow/ pnpm build:split-meow && \
  pnpm build:starpuff && \
  pnpm build:papertrade && \
  pnpm build:a320-flight-deck && \
  pnpm build:cloudwatch

# [fix:2025-12-30] 驗證 sitemaps 已生成並包含在構建中
# Sitemaps 應該在 dist/ 目錄（構建輸出）而非 public/
RUN test -f /app/apps/haotool/dist/sitemap.xml && \
    test -f /app/apps/ratewise/dist/sitemap.xml && \
    test -f /app/apps/nihonname/dist/sitemap.xml && \
    test -f /app/apps/quake-school/dist/sitemap.xml && \
    test -f /app/apps/park-keeper/dist/sitemap.xml || \
    { echo "ERROR: Sitemaps not generated in Docker build"; exit 1; }

# Production stage
# [fix:2026-03-07] 改用官方 nginx:stable（Debian trixie）以避開 Alpine zlib 供應鏈告警，
# 並只安裝 healthcheck 所需的 wget，避免額外擴大攻擊面。
FROM nginx:stable

# [fix:2026-04-10] 安裝安全更新以修復 CVE-2026-4775 (libtiff) 等漏洞
# [fix:2026-06-28] 明確升級 libssh2-1t64 以修復 DSA-6365-1（CVE-2026-55200 等）
# 參考: https://security-tracker.debian.org/tracker/DSA-6365-1
RUN apt-get update && \
    apt-get upgrade -y && \
    apt-get install -y --no-install-recommends wget && \
    apt-get install -y --only-upgrade libssh2-1t64 && \
    rm -rf /var/lib/apt/lists/*

# [2026-07-05] 恢復 haotool 作為根路徑站點（docs/dev/046 §9）
# 複製 haotool 作為根目錄（首頁）
COPY --from=builder /app/apps/haotool/dist /usr/share/nginx/html

# Copy built assets for ratewise 到子目錄
COPY --from=builder /app/apps/ratewise/dist /usr/share/nginx/html/ratewise-app

# Copy built assets for nihonname 到子目錄
COPY --from=builder /app/apps/nihonname/dist /usr/share/nginx/html/nihonname-app

# [fix:2025-12-29] Copy built assets for quake-school 到子目錄
COPY --from=builder /app/apps/quake-school/dist /usr/share/nginx/html/quake-school-app

# Copy park-keeper static assets
COPY --from=builder /app/apps/park-keeper/dist /usr/share/nginx/html/park-keeper-app

# Copy split-meow static assets
COPY --from=builder /app/apps/split-meow/dist /usr/share/nginx/html/split-meow-app

# Copy starpuff static assets
COPY --from=builder /app/apps/starpuff/dist /usr/share/nginx/html/starpuff-app

# Copy papertrade static assets
COPY --from=builder /app/apps/papertrade/dist /usr/share/nginx/html/papertrade-app

# Copy a320-flight-deck static assets
COPY --from=builder /app/apps/a320-flight-deck/dist /usr/share/nginx/html/a320-flight-deck-app

# Copy cloudwatch static assets
COPY --from=builder /app/apps/cloudwatch/dist /usr/share/nginx/html/cloudwatch-app

# 創建符號連結以支援路由
RUN ln -s /usr/share/nginx/html/ratewise-app /usr/share/nginx/html/ratewise && \
    ln -s /usr/share/nginx/html/nihonname-app /usr/share/nginx/html/nihonname && \
    ln -s /usr/share/nginx/html/quake-school-app /usr/share/nginx/html/quake-school && \
    ln -s /usr/share/nginx/html/park-keeper-app /usr/share/nginx/html/park-keeper && \
    ln -s /usr/share/nginx/html/split-meow-app /usr/share/nginx/html/split-meow && \
    ln -s /usr/share/nginx/html/starpuff-app /usr/share/nginx/html/starpuff && \
    ln -s /usr/share/nginx/html/papertrade-app /usr/share/nginx/html/papertrade && \
    ln -s /usr/share/nginx/html/a320-flight-deck-app /usr/share/nginx/html/a320-flight-deck && \
    ln -s /usr/share/nginx/html/cloudwatch-app /usr/share/nginx/html/cloudwatch

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Create non-root user for security
RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid 1001 nodejs
RUN chown -R nodejs:nodejs /usr/share/nginx/html /var/cache/nginx /var/run /var/log/nginx

# Expose port
EXPOSE 8080

# Health check - 測試 nginx 是否正常回應 HTTP 請求
# 檔案存在不代表 nginx 運作正常,必須測試實際 HTTP 回應
# [2026-07-05] 根站回歸後改回 GET /（docs/dev/046 §9）
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/ || exit 1

# Use non-root user
USER nodejs

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
