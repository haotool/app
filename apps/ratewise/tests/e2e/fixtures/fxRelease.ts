import { createHash } from 'node:crypto';
import { buildProviderSnapshot, buildReleaseManifest, normalizeBankSnapshot } from '@app/shared/fx';
import { ACTIVE_RELEASE_KEY, FX_BASE_URLS } from '@app/shared/fx/release';
import { expect, type BrowserContext, type Page } from '@playwright/test';

type BankDetails = Parameters<typeof normalizeBankSnapshot>[0]['details'];

const sha256 = (body: string) => createHash('sha256').update(body).digest('hex');

/**
 * 固定 v3 release：正式用戶端與 Service Worker 仍走 current → manifest → snapshot 雜湊驗證，
 * 讓測試不受臺銀即時掛牌與建置快照差異影響。
 */
// 預設為現在：過舊牌告會被新鮮度規則判為不可用，改走備援路徑而非受測的正常換算。
export function buildFxRelease(
  details: BankDetails,
  date = new Date().toISOString(),
  {
    checkStatus = 'ok',
    withHistory = false,
    lastSuccessfulAt,
  }: { checkStatus?: 'ok' | 'failed'; withHistory?: boolean; lastSuccessfulAt?: string } = {},
) {
  const responses = new Map<string, string>();
  function addSnapshot(timestamp: string) {
    const snapshot = JSON.stringify(
      buildProviderSnapshot(
        'bot',
        normalizeBankSnapshot({ timestamp, sourcePublishedAt: timestamp, details }),
      ),
    );
    const digest = sha256(snapshot);
    const path = `objects/${digest}.json`;
    responses.set(path, snapshot);
    return { path, sha256: digest };
  }

  // 檢查失敗時仍提供上次成功的快照，不能把失敗時間當成成功時間。
  const checkedAt =
    checkStatus === 'ok'
      ? date
      : (lastSuccessfulAt ?? new Date(Date.parse(date) - 300_000).toISOString());
  const snapshotRef = addSnapshot(checkedAt);
  const history = withHistory
    ? [2, 1].map((daysAgo) => {
        const timestamp = new Date(Date.parse(checkedAt) - daysAgo * 86_400_000).toISOString();
        return {
          providerId: 'bot',
          date: timestamp.slice(0, 10),
          snapshot: addSnapshot(timestamp),
        };
      })
    : [];
  const manifest = JSON.stringify(
    buildReleaseManifest({
      generatedAt: date,
      providers: [
        {
          providerId: 'bot',
          snapshot: snapshotRef,
          checkStatus,
          lastSuccessfulCheckAt: checkedAt,
        },
      ],
      history,
      deprecation: { activatedAt: null, sunsetAt: null, replacement: 'https://example.test/' },
    }),
  );
  const releaseId = sha256(manifest);
  const manifestRef = { path: `releases/${releaseId}.json`, sha256: releaseId };
  responses.set(
    'current.json',
    JSON.stringify({ schemaVersion: '3.0', releaseId, manifest: manifestRef }),
  );
  responses.set(manifestRef.path, manifest);
  return { releaseId, responses };
}

/** context 層攔截可同時涵蓋頁面與 Service Worker 發出的 v3 請求；未預期路徑回 404 並記錄。 */
export async function routeFxRelease(
  context: BrowserContext,
  responses: ReadonlyMap<string, string>,
  errors: string[],
) {
  await context.route(
    (url) => FX_BASE_URLS.some((base) => url.href.startsWith(base)),
    async (route) => {
      const url = route.request().url();
      const base = FX_BASE_URLS.find((candidate) => url.startsWith(candidate));
      const body = base && responses.get(url.slice(base.length));
      if (body === undefined) {
        errors.push(`Unexpected FX fixture request: ${url}`);
        await route.fulfill({ status: 404 });
        return;
      }
      await route.fulfill({
        body,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
      });
    },
  );
}

/** 等到用戶端已採用指定 release（取代建置快照備援），之後讀取的換算結果才可比較。 */
export async function expectActiveRelease(page: Page, releaseId: string) {
  await expect
    .poll(() =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.current.releaseId,
        ACTIVE_RELEASE_KEY,
      ),
    )
    .toBe(releaseId);
}
