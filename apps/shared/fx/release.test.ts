import { describe, expect, it } from 'vitest';
import {
  FX_BASE_URLS,
  FxReleaseError,
  fetchVerifiedObject,
  hashBytes,
  loadRelease,
  restoreRelease,
} from './release';
import { buildProviderSnapshot, buildReleaseManifest, normalizeBankSnapshot } from './index';
import type { ReleaseManifest } from './types';

describe('immutable release transport', () => {
  it('rejects a corrupt CDN 200 and tries the same immutable raw path', async () => {
    const body = JSON.stringify({ version: 3 });
    const sha256 = await hashBytes(body);
    const requested: string[] = [];
    const data = await fetchVerifiedObject(
      { path: `objects/${sha256}.json`, sha256 },
      ['https://cdn.test/', 'https://raw.test/'],
      (input) => {
        requested.push(
          input instanceof URL ? input.href : typeof input === 'string' ? input : input.url,
        );
        return Promise.resolve(new Response(requested.length === 1 ? '{"version":2}' : body));
      },
    );
    expect(data).toEqual({ version: 3 });
    expect(requested).toEqual([
      `https://cdn.test/objects/${sha256}.json`,
      `https://raw.test/objects/${sha256}.json`,
    ]);
  });
});

async function makeReleaseFixture(history: ReleaseManifest['history'] = []) {
  const time = '2026-09-21T01:00:00Z';
  const snapshot = buildProviderSnapshot(
    'bot',
    normalizeBankSnapshot({
      timestamp: time,
      sourcePublishedAt: time,
      details: { USD: { cash: { buy: '31', sell: '32' } } },
    }),
  );
  const snapshotText = JSON.stringify(snapshot);
  const snapshotHash = await hashBytes(snapshotText);
  const snapshotPath = `objects/${snapshotHash}.json`;
  const manifest = buildReleaseManifest({
    generatedAt: time,
    providers: [
      {
        providerId: 'bot',
        snapshot: { path: snapshotPath, sha256: snapshotHash },
        checkStatus: 'ok',
        lastSuccessfulCheckAt: time,
      },
    ],
    history,
    deprecation: { activatedAt: null, sunsetAt: null, replacement: 'https://example.test/' },
  });
  const manifestText = JSON.stringify(manifest);
  const releaseId = await hashBytes(manifestText);
  const manifestPath = `releases/${releaseId}.json`;
  const currentText = JSON.stringify({
    schemaVersion: '3.0',
    releaseId,
    manifest: { path: manifestPath, sha256: releaseId },
  });
  return { releaseId, currentText, manifestPath, manifestText, snapshotPath, snapshotText };
}

describe('release origin priority', () => {
  it.each([
    { name: 'CDN remains first by default' },
    { name: 'Raw pointer, CDN manifest and snapshot', rawPointerFirst: true },
    {
      name: 'CDN pointer fallback after Raw 503',
      rawPointerFirst: true,
      rawPointerStatus: 503,
    },
    {
      name: 'Raw immutable fallback after CDN 403/404',
      rawPointerFirst: true,
      cdnObjectsUnavailable: true,
    },
    {
      name: 'caller-provided order for both pointer and immutable objects',
      bases: ['https://second.test/', 'https://first.test/'] as const,
    },
  ])('$name', async ({ rawPointerStatus, rawPointerFirst, cdnObjectsUnavailable, bases }) => {
    const { releaseId, currentText, manifestPath, manifestText, snapshotPath, snapshotText } =
      await makeReleaseFixture();
    const [cdn, raw] = bases ?? FX_BASE_URLS;
    const bodies = new Map([
      ['current.json', currentText],
      [manifestPath, manifestText],
      [snapshotPath, snapshotText],
    ]);
    const requests: string[] = [];
    const fetcher: typeof fetch = (input, init) => {
      if (!(input instanceof URL)) throw new Error('Expected a release URL');
      requests.push(input.href);
      const base = input.href.startsWith(raw) ? raw : cdn;
      const path = input.href.slice(base.length);
      if (path === 'current.json') {
        expect(init?.cache).toBe('no-cache');
        if (base === raw && rawPointerStatus)
          return Promise.resolve(new Response(null, { status: rawPointerStatus }));
      }
      if (base === cdn && cdnObjectsUnavailable && path !== 'current.json') {
        return Promise.resolve(new Response(null, { status: path === manifestPath ? 403 : 404 }));
      }
      return Promise.resolve(new Response(bodies.get(path)));
    };

    const release = await loadRelease(
      bases,
      fetcher,
      rawPointerFirst ? { currentPointerBases: [raw, cdn] } : undefined,
    );

    expect(release.current.releaseId).toBe(releaseId);
    expect(release.pointerBase).toBe(rawPointerFirst && !rawPointerStatus ? raw : cdn);
    expect(release.snapshots[0]?.quotes[0]?.rate).toBe('31');
    expect(requests).toEqual([
      `${rawPointerFirst ? raw : cdn}current.json`,
      ...(rawPointerStatus ? [`${cdn}current.json`] : []),
      `${cdn}${manifestPath}`,
      ...(cdnObjectsUnavailable ? [`${raw}${manifestPath}`] : []),
      `${cdn}${snapshotPath}`,
      ...(cdnObjectsUnavailable ? [`${raw}${snapshotPath}`] : []),
    ]);
  });
});

describe('release atomic unit', () => {
  it('classifies an unpublished current pointer separately from integrity failures', async () => {
    const notPublished = await loadRelease(['https://cdn.test/'], () =>
      Promise.resolve(new Response('', { status: 404 })),
    ).catch((error: unknown) => error);
    expect(notPublished).toBeInstanceOf(FxReleaseError);
    expect((notPublished as FxReleaseError).kind).toBe('unpublished');

    const corrupt = await loadRelease(['https://cdn.test/'], () =>
      Promise.resolve(new Response('{"schemaVersion":"3.0"}')),
    ).catch((error: unknown) => error);
    expect(corrupt).toBeInstanceOf(FxReleaseError);
    expect((corrupt as FxReleaseError).kind).toBe('integrity');
  });

  it('loads latest without fetching missing historical objects and rejects partial latest', async () => {
    const { currentText, manifestText, snapshotText } = await makeReleaseFixture([
      {
        providerId: 'bot',
        date: '2020-01-01',
        snapshot: { path: `objects/${'0'.repeat(64)}.json`, sha256: '0'.repeat(64) },
      },
    ]);
    const requests: string[] = [];
    let corrupt = false;
    const fetcher: typeof fetch = (input) => {
      const path =
        input instanceof URL ? input.href : typeof input === 'string' ? input : input.url;
      requests.push(path);
      return Promise.resolve(
        new Response(
          path.endsWith('current.json')
            ? currentText
            : path.includes('releases/')
              ? manifestText
              : corrupt
                ? '{}'
                : snapshotText,
        ),
      );
    };
    const previous = await loadRelease(['https://cdn.test/', 'https://raw.test/'], fetcher);
    expect(previous.snapshots[0]?.quotes[0]?.rate).toBe('31');
    expect(requests.some((path) => path.includes('00000000'))).toBe(false);
    corrupt = true;
    await expect(loadRelease(['https://cdn.test/', 'https://raw.test/'], fetcher)).rejects.toThrow(
      'Unavailable verified object',
    );
    expect(previous.snapshots[0]?.quotes[0]?.rate).toBe('31');
  });

  it('rejects a locally persisted snapshot whose bytes belong to another release', async () => {
    const time = '2026-09-21T01:00:00Z';
    const makeSnapshot = (sell: string) =>
      buildProviderSnapshot(
        'bot',
        normalizeBankSnapshot({
          timestamp: time,
          sourcePublishedAt: time,
          details: { USD: { cash: { buy: '31', sell } } },
        }),
      );
    const snapshotA = JSON.stringify(makeSnapshot('32'));
    const snapshotB = JSON.stringify(makeSnapshot('33'));
    const snapshotAHash = await hashBytes(snapshotA);
    const manifest = buildReleaseManifest({
      generatedAt: time,
      providers: [
        {
          providerId: 'bot',
          snapshot: { path: `objects/${snapshotAHash}.json`, sha256: snapshotAHash },
          checkStatus: 'ok' as const,
          lastSuccessfulCheckAt: time,
        },
      ],
      history: [],
      deprecation: { activatedAt: null, sunsetAt: null, replacement: 'https://example.test/' },
    });
    const manifestBytes = JSON.stringify(manifest);
    const manifestHash = await hashBytes(manifestBytes);
    const current = {
      schemaVersion: '3.0' as const,
      releaseId: manifestHash,
      manifest: { path: `releases/${manifestHash}.json`, sha256: manifestHash },
    };
    const restored = await restoreRelease({
      current,
      manifest,
      snapshots: [makeSnapshot('33')],
      manifestBytes,
      snapshotBytes: [snapshotA],
      pointerBase: 'https://untrusted.test/',
    });
    expect(restored).not.toHaveProperty('pointerBase');
    expect(
      restored?.snapshots[0]?.quotes.find((quote) => quote.fromCurrency === 'TWD')?.sourceQuote
        .providerSellPrice,
    ).toBe('32');
    expect(
      await restoreRelease({
        current: { ...current, releaseId: '0'.repeat(64) },
        manifestBytes,
        snapshotBytes: [snapshotA],
      }),
    ).toBeNull();
    expect(
      await restoreRelease({
        current,
        manifest,
        snapshots: [makeSnapshot('33')],
        manifestBytes,
        snapshotBytes: [snapshotB],
      }),
    ).toBeNull();
  });
});

describe('R5 manifest contract', () => {
  it('omits nextSourceCheckAt and only accepts https provider URLs', async () => {
    const { buildReleaseManifest } = await import('./index');
    const { validateReleaseManifest, validateProvider } = await import('./validators.js');
    const manifest = buildReleaseManifest({
      generatedAt: '2026-09-28T00:00:00Z',
      providers: [
        {
          providerId: 'bot',
          snapshot: { path: `objects/${'a'.repeat(64)}.json`, sha256: 'a'.repeat(64) },
          checkStatus: 'ok',
          lastSuccessfulCheckAt: '2026-09-28T00:00:00Z',
        },
      ],
      history: [],
      deprecation: { activatedAt: null, sunsetAt: null, replacement: 'v3' },
    });
    expect(manifest.providers[0]).not.toHaveProperty('nextSourceCheckAt');
    expect(validateReleaseManifest(manifest)).toBe(true);
    const provider = {
      providerId: 'bot',
      kind: 'bank',
      name: '臺灣銀行',
      sourceUrl: 'https://rate.bot.com.tw/xrt',
      serviceCountries: ['TW'],
      termsUrl: null,
      redistributionStatus: 'unknown',
      attribution: '資料來源：臺灣銀行牌告匯率',
    };
    expect(validateProvider(provider)).toBe(true);
    expect(validateProvider({ ...provider, sourceUrl: 'http://rate.bot.com.tw/xrt' })).toBe(false);
    expect(validateProvider({ ...provider, termsUrl: 'javascript:alert(1)' })).toBe(false);
    expect(
      validateReleaseManifest({
        ...manifest,
        publisher: { ...manifest.publisher, termsUrl: 'http://example.com/' },
      }),
    ).toBe(false);
  });
});
