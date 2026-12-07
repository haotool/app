#!/usr/bin/env node
/**
 * 匯率 API v3 正式網址驗證：以 App 相同的 loadRelease() 只走 canonical base，
 * 驗證 current → manifest → provider/history objects 的結構與 SHA-256，
 * 再檢查公開交付契約（CORS、immutable、If-None-Match 304、前綴內未列名路徑 404）。
 */
import { pathToFileURL } from 'node:url';
import { FX_V3_CANONICAL_BASE_URL } from '../apps/shared/fx/publisher-metadata.mjs';
import { loadRelease } from '../apps/shared/fx/release.ts';

export async function verifyCanonicalDelivery(base = FX_V3_CANONICAL_BASE_URL, fetcher = fetch) {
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

  return {
    releaseId: release.current.releaseId,
    generatedAt: release.manifest.generatedAt,
    providers: release.manifest.providers.map(({ providerId, checkStatus }) => ({
      providerId,
      checkStatus,
    })),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await verifyCanonicalDelivery()));
}
