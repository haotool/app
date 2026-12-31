import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error Worker 由 Cloudflare runtime 執行，這裡以整合測試方式直接匯入 JS 檔。
import worker from '../../../../security-headers/src/worker.js';
// @ts-expect-error 驗證腳本為 Node ESM，無型別宣告；以整合測試直接匯入。
import { verifyCanonicalDelivery } from '../../../../scripts/verify-fx-v3-canonical.mjs';
import {
  buildProviderSnapshot,
  buildReleaseManifest,
  estimate,
  normalizeQuote,
} from '../../../shared/fx/index';

const RAW_BASE = 'https://raw.githubusercontent.com/haotool/app/data/public/rates/v3/';
const API = 'https://app.haotool.org/ratewise/api/v3/';
const NOW = '2026-12-09T04:00:00Z';
const HEARTBEAT_URL = 'https://raw.githubusercontent.com/haotool/app/fx-status/status.json';

const row = {
  providerId: 'bot',
  subjectCurrency: 'JPY',
  priceCurrency: 'TWD',
  unitAmount: '1',
  providerBuyPrice: '0.2012',
  providerSellPrice: '0.2088',
  dataKind: 'published_board' as const,
  sourcePublishedAt: '2026-12-09T03:50:00Z',
  fetchedAt: '2026-12-09T03:51:00Z',
  lastSuccessfulCheckAt: '2026-12-09T03:51:00Z',
  serviceCountry: 'TW',
  deliveryMethod: 'cash' as const,
  channel: 'branch' as const,
};

async function sha256(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** 以真實 FX Core 建出 current → manifest → snapshot，並回傳 Raw 路徑對照表。 */
async function buildRelease(heartbeat: unknown = null) {
  const quotes = [
    ...normalizeQuote(row),
    ...normalizeQuote({
      ...row,
      deliveryMethod: 'account',
      providerBuyPrice: '0.2050',
      providerSellPrice: '0.2070',
    }),
  ];
  const snapshotBody = JSON.stringify(buildProviderSnapshot('bot', quotes));
  const snapshotSha = await sha256(snapshotBody);
  const manifestBody = JSON.stringify(
    buildReleaseManifest({
      generatedAt: '2026-12-09T03:51:00Z',
      providers: [
        {
          providerId: 'bot',
          snapshot: { path: `objects/${snapshotSha}.json`, sha256: snapshotSha },
          checkStatus: 'ok',
          lastSuccessfulCheckAt: '2026-12-09T03:51:00Z',
        },
      ],
      history: [],
      deprecation: { activatedAt: null, sunsetAt: null, replacement: 'https://example.test/' },
    }),
  );
  const releaseId = await sha256(manifestBody);
  const files = new Map([
    [
      'current.json',
      JSON.stringify({
        schemaVersion: '3.0',
        releaseId,
        manifest: { path: `releases/${releaseId}.json`, sha256: releaseId },
      }),
    ],
    [`releases/${releaseId}.json`, manifestBody],
    [`objects/${snapshotSha}.json`, snapshotBody],
  ]);
  globalThis.fetch = vi.fn((url: string) => {
    if (String(url) === HEARTBEAT_URL) {
      return Promise.resolve(
        heartbeat ? new Response(JSON.stringify(heartbeat)) : new Response('', { status: 404 }),
      );
    }
    const body = files.get(String(url).replace(RAW_BASE, ''));
    return Promise.resolve(new Response(body ?? 'Not Found', { status: body ? 200 : 404 }));
  }) as unknown as typeof fetch;
  return { releaseId, quotes };
}

const get = (path: string, init?: RequestInit): Promise<Response> =>
  worker.fetch(new Request(`${API}${path}`, init));

describe('匯率 API v3 查詢層（latest／rates／convert）', () => {
  const originalFetch = globalThis.fetch;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW));
  });
  afterEach(() => {
    vi.useRealTimers();
    globalThis.fetch = originalFetch;
  });

  it('根目錄免上游即可找到規格與操作入口，HEAD 包含探索連結且沒有正文', async () => {
    globalThis.fetch = vi.fn();
    const response = await get('');
    expect(response.status).toBe(200);
    const directory = await response.json();
    expect(directory.links.agentOpenapi.href).toBe(API + 'openapi.json');
    const alias = await worker.fetch(new Request(API.slice(0, -1)));
    expect(await alias.json()).toEqual(directory);
    expect(directory.links.status.href).toBe(API + 'status.json');
    expect(directory.operations.convert.required).toEqual(['from', 'to', 'amount']);
    expect(directory.operations.rates.href).toBe(API + 'rates');
    for (const path of ['', 'rates?from=JPY', 'unknown']) {
      const head = await get(path, { method: 'HEAD' });
      expect(head.status).toBe(path === '' ? 200 : path === 'unknown' ? 404 : 400);
      expect(head.headers.get('link')).toContain('rel="service-desc"');
      expect(await head.text()).toBe('');
    }
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('精簡版規格與完整規格、探索目錄一致，僅列可由代理使用的 v3 操作', async () => {
    const directory = (await (await get('')).json()) as {
      operations: Record<string, { parameters: string[]; required: string[] }>;
    };
    const load = (path: string) =>
      JSON.parse(readFileSync(resolve(__dirname, '../../public', path), 'utf8'));
    const spec = load('api/v3/openapi.json');
    const full = load('openapi.json');
    const prefix = '/ratewise/api/v3/';
    expect(Object.keys(spec.paths as object).sort()).toEqual(
      ['', ...Object.keys(directory.operations)].map((k) => prefix + k).sort(),
    );
    for (const [key, entry] of Object.entries(directory.operations)) {
      const path = prefix + key;
      expect(spec.paths[path]).toEqual(full.paths[path]);
      const op = spec.paths[path].get;
      const params: { name: string; required: boolean }[] = op.parameters ?? [];
      expect(params.map((p) => p.name).sort()).toEqual([...entry.parameters].sort());
      expect(
        params
          .filter((p) => p.required)
          .map((p) => p.name)
          .sort(),
      ).toEqual([...entry.required].sort());
      if (key === 'rates' || key === 'convert') expect(op.responses[409]).toBeDefined();
    }
    for (const ref of JSON.stringify(spec).matchAll(/"#\/components\/schemas\/([^"]+)"/g)) {
      expect(spec.components.schemas[ref[1] ?? '']).toBeDefined();
    }
    expect(spec.components.schemas.QuoteCandidate.required).toContain('convertParams');
    expect(spec.components.schemas.Problem.properties.code.enum).toContain('release-changed');
    expect(spec.components.schemas.ConvertResult.required).toContain('priceSide');
  });

  it('rates 候選可原樣交給 convert，使用者選定業者、方向與同版牌告', async () => {
    const { releaseId } = await buildRelease();
    for (const [from, to, side] of [
      ['TWD', 'JPY', 'providerSellPrice'],
      ['JPY', 'TWD', 'providerBuyPrice'],
    ] as const) {
      const response = await get(`rates?from=${from}&to=${to}`);
      const rates = await response.json();
      expect(rates.candidates).toHaveLength(2);
      expect(rates.lastKnownGood).toBe(false);
      for (const candidate of rates.candidates) {
        expect(candidate.convertParams).toMatchObject({
          from,
          to,
          expectedReleaseId: releaseId,
          provider: 'bot',
          quoteId: candidate.quoteId,
        });
        expect(candidate.convertParams).not.toHaveProperty('branchId');
        const query = new URLSearchParams({
          ...(candidate.convertParams as Record<string, string>),
          amount: '10000',
          mode: 'EXACT_OUT',
        });
        const result = await get('convert?' + query.toString());
        expect(result.status).toBe(200);
        expect(result.headers.get('cache-control')).toBe('no-store');
        expect(await result.json()).toMatchObject({
          releaseId,
          quoteId: candidate.quoteId,
          toAmount: '10000',
          mode: 'EXACT_OUT',
          priceSide: side,
          providerCheckStatus: 'ok',
          freshness: 'fresh',
          publisher: { termsUrl: expect.stringMatching(/api-terms/) },
        });
      }
    }
  });

  it('同一組參數無法修復不適用的金額，只有多筆符合時才指引選價', async () => {
    await buildRelease();
    const response = await get(
      'convert?from=TWD&to=JPY&deliveryMethod=cash&amount=9007199254740991',
    );
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      code: 'quote-not-applicable',
      nextAction: 'check_conditions',
    });
    const decimal = await get(
      'convert?from=TWD&to=JPY&deliveryMethod=cash&amount=100.5&mode=EXACT_OUT',
    );
    expect(await decimal.json()).toMatchObject({ toAmount: '100.5', fromAmount: '20.99' });
    expect((await get('status.json?v=1')).status).toBe(400);
  });

  it('422 候選保留金額與模式，版本改變時回 409，不能自動改價', async () => {
    const { releaseId } = await buildRelease();
    const problem = await (await get('convert?from=twd&to=jpy&amount=10000&mode=EXACT_OUT')).json();
    expect(problem.nextAction).toBe('choose_quote');
    const params = new URLSearchParams(
      problem.candidates[0].convertParams as Record<string, string>,
    );
    expect(params.get('mode')).toBe('EXACT_OUT');
    expect(params.get('amount')).toBe('10000');
    expect((await get('convert?' + params.toString())).status).toBe(200);
    params.set('expectedReleaseId', 'f'.repeat(64));
    const conflict = await get('convert?' + params.toString());
    expect(conflict.status).toBe(409);
    expect(conflict.headers.get('cache-control')).toBe('no-store');
    const detail = await conflict.json();
    expect(detail).toMatchObject({
      code: 'release-changed',
      nextAction: 'refresh_rates',
      expectedReleaseId: 'f'.repeat(64),
      releaseId,
    });
    expect(detail).not.toHaveProperty('toAmount');
    params.set('expectedReleaseId', releaseId);
    params.set('provider', 'moneybox');
    expect((await get('convert?' + params.toString())).status).toBe(404);
  });

  it('無效查詢在讀取上游前回報逐欄代碼，貨幣限 ASCII，0 是有效金額', async () => {
    await buildRelease();
    const response = await get(
      'convert?from=ßa&to=JPY&amount=1e3&expectedReleaseId=x&to=JPY&junk=1',
    );
    expect(response.status).toBe(400);
    expect((await response.json()).invalidParams).toEqual([
      expect.objectContaining({ name: 'from', code: 'invalid_value' }),
      expect.objectContaining({ name: 'amount', code: 'invalid_value' }),
      expect.objectContaining({ name: 'expectedReleaseId', code: 'invalid_value' }),
      expect.objectContaining({ name: 'to', code: 'duplicate' }),
      expect.objectContaining({ name: 'junk', code: 'unsupported' }),
    ]);
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect((await get('convert?from=TWD&to=JPY&deliveryMethod=cash&amount=0')).status).toBe(200);
  });

  it('latest.json 一次回傳同一 release 的全部報價，附 manifest 連結與 release ETag', async () => {
    const { releaseId, quotes } = await buildRelease();
    const response = await get('latest.json');
    expect(response.status).toBe(200);
    expect(response.headers.get('etag')).toBe(`"latest-${releaseId}"`);
    expect(response.headers.get('link')).toContain('rel="describedby"');
    const body = await response.json();
    expect(body.releaseId).toBe(releaseId);
    expect(body.manifest.url).toBe(`${API}releases/${releaseId}.json`);
    expect(body.quotes).toEqual(JSON.parse(JSON.stringify(quotes)));
    expect(body.providers[0]).toMatchObject({ providerId: 'bot', checkStatus: 'ok' });

    const notModified = await get('latest.json', {
      headers: { 'If-None-Match': `"latest-${releaseId}"` },
    });
    expect(notModified.status).toBe(304);
  });

  it('summary.json 以業者／交付方式分組列出牌告原值，附探索連結與 release ETag', async () => {
    const { releaseId } = await buildRelease();
    const response = await get('summary.json');
    expect(response.status).toBe(200);
    expect(response.headers.get('etag')).toBe(`"summary-${releaseId}"`);
    const link = response.headers.get('link') ?? '';
    expect(link).toContain('rel="service-desc"');
    expect(link).toContain('summary.json>; rel="alternate"');
    const body = await response.json();
    expect(body.releaseId).toBe(releaseId);
    expect(body.boards).toEqual([
      expect.objectContaining({
        providerId: 'bot',
        deliveryMethod: 'cash',
        priceCurrency: 'TWD',
        sourcePublishedAt: '2026-12-09T03:50:00Z',
        rates: { JPY: { unit: '1', buy: '0.2012', sell: '0.2088' } },
      }),
      expect.objectContaining({
        deliveryMethod: 'account',
        rates: { JPY: { unit: '1', buy: '0.2050', sell: '0.2070' } },
      }),
    ]);
    expect(body.links.summary.href).toBe(`${API}summary.json`);
    expect(body.links.current.purpose).toMatch(/驗證/);
  });

  it('current.json 與物件回應帶探索 Link 標頭', async () => {
    await buildRelease();
    const link = (await get('current.json')).headers.get('link') ?? '';
    expect(link).toContain('rel="terms-of-service"');
    expect(link).toContain('rel="service-doc"');
    expect(link).toContain('summary.json>; rel="alternate"');
  });

  it('rates 依幣別與交付方式篩選', async () => {
    await buildRelease();
    const body = await (await get('rates?from=twd&to=JPY&deliveryMethod=cash')).json();
    expect(body.quotes).toHaveLength(1);
    expect(body.quotes[0]).toMatchObject({ fromCurrency: 'TWD', toCurrency: 'JPY' });
    expect(body.quotes[0].sourceQuote.deliveryMethod).toBe('cash');
  });

  it('convert 唯一報價時以 FX Core 試算，結果與 estimate() 相同', async () => {
    const { quotes } = await buildRelease();
    const response = await get('convert?from=TWD&to=JPY&amount=10000&deliveryMethod=cash');
    expect(response.status).toBe(200);
    const body = await response.json();
    const cash = quotes.find(
      (q) => q.fromCurrency === 'TWD' && q.sourceQuote.deliveryMethod === 'cash',
    )!;
    const expected = estimate(cash, {
      fromCurrency: 'TWD',
      toCurrency: 'JPY',
      amount: '10000',
      mode: 'EXACT_IN',
    });
    expect(body).toMatchObject({
      fromAmount: expected.fromAmount,
      toAmount: expected.toAmount,
      rate: expected.rate,
      mode: 'EXACT_IN',
      feeStatus: 'unknown',
      quoteAvailability: 'indicative_not_transaction_guarantee',
      freshness: 'fresh',
      providerCheckStatus: 'ok',
      quoteId: cash.quoteId,
      deliveryMethod: 'cash',
      channel: 'branch',
    });

    const exactOut = await (
      await get('convert?from=TWD&to=JPY&amount=50000&mode=EXACT_OUT&deliveryMethod=cash')
    ).json();
    expect(exactOut.toAmount).toBe('50000');
    expect(exactOut.fromAmount).toBe(
      estimate(cash, { fromCurrency: 'TWD', toCurrency: 'JPY', amount: '50000', mode: 'EXACT_OUT' })
        .fromAmount,
    );
  });

  it('多筆符合時回 422 ambiguous-quote 並列出可選組合，不代為挑價', async () => {
    await buildRelease();
    const response = await get('convert?from=TWD&to=JPY&amount=10000');
    expect(response.status).toBe(422);
    expect(response.headers.get('content-type')).toBe('application/problem+json; charset=utf-8');
    const problem = await response.json();
    expect(problem).toMatchObject({ status: 422, code: 'ambiguous-quote' });
    expect(problem.candidates.map((c: { deliveryMethod: string }) => c.deliveryMethod)).toEqual([
      'cash',
      'account',
    ]);
  });

  it('參數錯誤回 400 problem+json 並逐項列出；查無報價回 404', async () => {
    await buildRelease();
    const bad = await get('convert?from=TW&to=JPY&amount=-1&mode=fast&foo=1');
    expect(bad.status).toBe(400);
    const problem = await bad.json();
    expect(problem.code).toBe('invalid-parameter');
    expect(problem.invalidParams.map((p: { name: string }) => p.name).sort()).toEqual([
      'amount',
      'foo',
      'from',
      'mode',
    ]);
    expect((await get('rates')).status).toBe(400);

    const none = await get('convert?from=TWD&to=KRW&amount=1');
    expect(none.status).toBe(404);
    expect((await none.json()).code).toBe('no-matching-quote');
  });

  it('上游不可用時回 503 problem+json 與 Retry-After；未知路徑 404 也為 problem+json', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
    const down = await get('latest.json');
    expect(down.status).toBe(503);
    expect(down.headers.get('retry-after')).toBe('60');
    expect((await down.json()).code).toBe('upstream-unavailable');

    const missing = await get('history.json');
    expect(missing.status).toBe(404);
    expect(missing.headers.get('content-type')).toContain('application/problem+json');
  });

  it('sha256 正確但不符 v3 契約的 snapshot 回 502 upstream-invalid，不包裝成空結果', async () => {
    await buildRelease();
    const bad = JSON.stringify({ providerId: 'bot', quotes: { bad: true } });
    const badSha = await sha256(bad);
    const manifest = JSON.stringify(
      buildReleaseManifest({
        generatedAt: '2026-12-09T03:51:00Z',
        providers: [
          {
            providerId: 'bot',
            snapshot: { path: `objects/${badSha}.json`, sha256: badSha },
            checkStatus: 'ok',
            lastSuccessfulCheckAt: '2026-12-09T03:51:00Z',
          },
        ],
        history: [],
        deprecation: { activatedAt: null, sunsetAt: null, replacement: 'https://example.test/' },
      }),
    );
    const releaseId = await sha256(manifest);
    const files = new Map([
      [
        'current.json',
        JSON.stringify({
          schemaVersion: '3.0',
          releaseId,
          manifest: { path: `releases/${releaseId}.json`, sha256: releaseId },
        }),
      ],
      [`releases/${releaseId}.json`, manifest],
      [`objects/${badSha}.json`, bad],
    ]);
    globalThis.fetch = vi.fn((url: string) => {
      const body = files.get(String(url).replace(RAW_BASE, ''));
      return Promise.resolve(new Response(body ?? '', { status: body ? 200 : 404 }));
    }) as unknown as typeof fetch;

    const response = await get('rates?from=TWD&to=JPY');
    expect(response.status).toBe(502);
    expect((await response.json()).code).toBe('upstream-invalid');
  });

  it('status.json 合併心跳與 release：release 未變但持續檢查為 healthy，心跳停擺為 delayed', async () => {
    const beat = (at: string) => ({
      schemaVersion: '1',
      providers: [
        { providerId: 'bot', lastAttemptAt: at, lastCheckStatus: 'ok', lastSuccessfulCheckAt: at },
      ],
    });
    const { releaseId } = await buildRelease(beat('2026-12-09T03:58:00Z'));
    const healthy = await (await get('status.json')).json();
    expect(healthy).toMatchObject({ state: 'healthy', heartbeatAvailable: true });
    expect(healthy.release.releaseId).toBe(releaseId);
    expect(healthy.providers[0]).toMatchObject({
      providerId: 'bot',
      state: 'healthy',
      lastChangedAt: '2026-12-09T03:51:00Z',
      lastSuccessfulCheckAt: '2026-12-09T03:58:00Z',
    });

    await buildRelease(beat('2026-12-09T03:00:00Z'));
    expect((await (await get('status.json')).json()).state).toBe('delayed');

    await buildRelease(null);
    const unknown = await (await get('status.json')).json();
    expect(unknown).toMatchObject({ state: 'unknown', heartbeatAvailable: false });

    globalThis.fetch = vi.fn().mockRejectedValue(new Error('down')) as unknown as typeof fetch;
    const down = await get('status.json');
    expect(down.status).toBe(200);
    expect(await down.json()).toMatchObject({ state: 'unavailable', release: null });
  });

  it('status.json 改用 Last Known Good 時標示降級且不快取', async () => {
    const store = new Map<string, Response>();
    vi.stubGlobal('caches', {
      default: {
        match: (req: Request) => Promise.resolve(store.get(req.url)?.clone()),
        put: (req: Request, res: Response) => {
          store.set(req.url, res);
          return Promise.resolve();
        },
      },
    });
    try {
      await buildRelease();
      const normal = await get('status.json');
      expect(normal.headers.get('x-fx-last-known-good')).toBeNull();
      expect(normal.headers.get('cache-control')).toBe('public, max-age=30');

      for (const key of store.keys()) if (key.endsWith('/v3/current.json')) store.delete(key);
      const upstream = globalThis.fetch;
      globalThis.fetch = vi.fn((url: string) =>
        String(url).endsWith('/current.json')
          ? Promise.resolve(new Response('', { status: 503 }))
          : upstream(url),
      ) as unknown as typeof fetch;

      const degraded = await get('status.json');
      expect(degraded.headers.get('x-fx-last-known-good')).toBe('true');
      expect(degraded.headers.get('cache-control')).toBe('no-store');
      expect(await degraded.json()).toMatchObject({ lastKnownGood: true });
      for (const method of ['GET', 'HEAD']) {
        for (const [suffix, status] of [
          ['', 422],
          ['&expectedReleaseId=' + 'f'.repeat(64), 409],
        ] as const) {
          const error = await get('convert?from=TWD&to=JPY&amount=10' + suffix, { method });
          expect(error.status).toBe(status);
          expect(error.headers.get('x-fx-last-known-good')).toBe('true');
          if (method === 'GET') expect(await error.json()).toMatchObject({ lastKnownGood: true });
          else expect(await error.text()).toBe('');
        }
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('正式網址驗證：發布恰好落在 latest 與 current 之間時重讀，不誤判紅燈', async () => {
    const { releaseId } = await buildRelease();
    const fetcher = (url: string | URL, init?: RequestInit) =>
      worker.fetch(new Request(String(url), init));
    let raced = false;
    const racing = async (url: string | URL, init?: RequestInit) => {
      const response = await fetcher(url, init);
      if (!raced && String(url).endsWith('/latest.json')) {
        raced = true;
        return new Response(
          JSON.stringify({ ...(await response.json()), releaseId: 'a'.repeat(64) }),
        );
      }
      return response;
    };
    const result = await verifyCanonicalDelivery(API, racing as typeof fetch, { retryDelayMs: 0 });
    expect(result.releaseId).toBe(releaseId);

    const stale = (url: string | URL, init?: RequestInit) =>
      String(url).endsWith('/latest.json')
        ? Promise.resolve(new Response(JSON.stringify({ releaseId: 'a'.repeat(64), quotes: [{}] })))
        : fetcher(url, init);
    await expect(
      verifyCanonicalDelivery(API, stale as typeof fetch, { retryDelayMs: 0 }),
    ).rejects.toThrow('!= current');
  });
});
