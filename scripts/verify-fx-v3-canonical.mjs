#!/usr/bin/env node
/**
 * 匯率 API v3 正式網址驗證：以 App 相同的 loadRelease() 只走 canonical base，
 * 驗證 current → manifest → provider/history objects 的結構與 SHA-256，
 * 再檢查公開交付契約（CORS、immutable、If-None-Match 304、前綴內未列名路徑 404），
 * 以及查詢層（latest 與 current 同 release、convert 可試算、problem+json、status.json）。
 * --require-healthy：排程監測用，status.json 非 healthy 即失敗。
 */
import { pathToFileURL } from 'node:url';
import { FX_V3_CANONICAL_BASE_URL } from '../apps/shared/fx/publisher-metadata.mjs';
import { loadRelease } from '../apps/shared/fx/release.ts';

export async function verifyCanonicalDelivery(
  base = FX_V3_CANONICAL_BASE_URL,
  fetcher = fetch,
  { requireHealthy = false, retryDelayMs = 2000 } = {},
) {
  const release = await loadRelease([base], fetcher, { currentPointerBases: [base] });
  if (release.pointerBase !== base) throw new Error(`Pointer not served by ${base}`);

  const manifestUrl = new URL(release.current.manifest.path, base);
  const manifest = await fetcher(manifestUrl, { headers: { Origin: 'https://example.com' } });
  await manifest.body?.cancel();
  if (manifest.headers.get('access-control-allow-origin') !== '*')
    throw new Error('Missing public CORS on release manifest');
  if (!manifest.headers.get('cache-control')?.includes('immutable'))
    throw new Error('Release manifest is not immutable');

  // Cloudflare 壓縮時會改為弱 ETag；原樣送回即須命中 304。
  const etag = manifest.headers.get('etag');
  const revalidated = await fetcher(manifestUrl, { headers: { 'If-None-Match': etag ?? '' } });
  await revalidated.body?.cancel();
  if (revalidated.status !== 304) throw new Error(`If-None-Match returned ${revalidated.status}`);

  const unlisted = await fetcher(new URL('history-index.json', base));
  await unlisted.body?.cancel();
  if (unlisted.status !== 404) throw new Error(`Unlisted API path returned ${unlisted.status}`);

  // 查詢層：同一 release 投影、可試算、錯誤為 problem+json、健康度可讀。
  // current 是 mutable pointer：兩次請求間若剛好發布新 release 屬正常競態，有界重讀後仍不一致才失敗。
  let latest;
  let pointer;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    latest = await fetcher(new URL('latest.json', base)).then((res) => res.json());
    pointer = await fetcher(new URL('current.json', base)).then((res) => res.json());
    if (latest.releaseId === pointer.releaseId) break;
    if (attempt === 3)
      throw new Error(`latest.json ${latest.releaseId} != current ${pointer.releaseId}`);
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
  }
  if (!latest.quotes?.length) throw new Error('latest.json has no quotes');

  const convert = await fetcher(
    new URL('convert?from=TWD&to=JPY&amount=10000&provider=bot&deliveryMethod=cash', base),
  );
  const converted = await convert.json();
  if (convert.status !== 200 || !converted.toAmount)
    throw new Error(`convert returned ${convert.status}: ${converted.code ?? ''}`);

  const problem = await fetcher(new URL('convert?from=TW', base));
  await problem.body?.cancel();
  if (!problem.headers.get('content-type')?.includes('application/problem+json'))
    throw new Error('Errors are not application/problem+json');

  const status = await fetcher(new URL('status.json', base)).then((res) => res.json());
  if (status.state === 'unavailable') throw new Error('status.json reports unavailable');
  if (requireHealthy && status.state !== 'healthy')
    throw new Error(`status.json state=${status.state}: ${JSON.stringify(status.providers)}`);

  return {
    releaseId: release.current.releaseId,
    health: status.state,
    generatedAt: release.manifest.generatedAt,
    providers: release.manifest.providers.map(({ providerId, checkStatus }) => ({
      providerId,
      checkStatus,
    })),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const requireHealthy = process.argv.includes('--require-healthy');
  console.log(JSON.stringify(await verifyCanonicalDelivery(undefined, fetch, { requireHealthy })));
}
