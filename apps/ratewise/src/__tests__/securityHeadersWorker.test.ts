import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
// @ts-expect-error Worker 由 Cloudflare runtime 執行，這裡以整合測試方式直接匯入 JS 檔。
import worker from '../../../../security-headers/src/worker.js';
import { FX_PUBLISHER } from '../../../shared/fx/publisher-metadata.mjs';
import { APP_INFO } from '../config/app-info';

class MockElement {
  constructor(private readonly element: Element) {}

  getAttribute(name: string) {
    return this.element.getAttribute(name);
  }

  setAttribute(name: string, value: string) {
    this.element.setAttribute(name, value);
  }
}

class MockHTMLRewriter {
  private readonly handlers: {
    selector: string;
    handler: { element?: (element: MockElement) => void };
  }[] = [];

  on(selector: string, handler: { element?: (element: MockElement) => void }) {
    this.handlers.push({ selector, handler });
    return this;
  }

  transform(response: Response) {
    const handlers = [...this.handlers];

    return new Response(
      new ReadableStream({
        async start(controller) {
          const html = await response.text();
          const document = new DOMParser().parseFromString(html, 'text/html');

          handlers.forEach(({ selector, handler }) => {
            if (!handler.element) return;

            const matchedElements = document.querySelectorAll(selector) as NodeListOf<Element>;
            matchedElements.forEach((element) => {
              handler.element?.(new MockElement(element));
            });
          });

          const serializedHtml = `<!DOCTYPE html>${document.documentElement.outerHTML}`;
          controller.enqueue(new TextEncoder().encode(serializedHtml));
          controller.close();
        },
      }),
      response,
    );
  }
}

const originalFetch = globalThis.fetch;

function createHtmlResponse(html: string) {
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
    },
  });
}

describe('security-headers worker', () => {
  beforeEach(() => {
    vi.stubGlobal('HTMLRewriter', MockHTMLRewriter);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('為 HTML 頁面產生 nonce 型 CSP，並只為 inline script 注入 nonce', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      createHtmlResponse(`<!doctype html>
<html>
  <head>
    <script type="application/ld+json">{"@context":"https://schema.org"}</script>
    <script src="/ratewise/assets/app-abcdef.js"></script>
  </head>
  <body>
    <script>window.__staticRouterHydrationData = {};</script>
  </body>
</html>`),
    );

    const response = await worker.fetch(new Request('https://app.haotool.org/ratewise/'));
    const csp = response.headers.get('content-security-policy') ?? '';
    const nonceMatch = csp.match(/'nonce-([^']+)'/);
    const scriptSrcDirective = csp.match(/script-src[^;]+/)?.[0] ?? '';
    const body = await response.text();

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'nonce-");
    expect(csp).not.toContain('sha256-');
    expect(scriptSrcDirective).not.toContain("'unsafe-inline'");
    expect(csp).not.toContain('vitals.vercel-insights.com');
    expect(nonceMatch).not.toBeNull();
    expect(body.match(/nonce="/g)).toHaveLength(2);
    expect(body).not.toMatch(/<script[^>]*src="\/ratewise\/assets\/app-abcdef\.js"[^>]*nonce="/);
    expect(response.headers.get('cross-origin-embedder-policy')).toBe('require-corp');
    expect(response.headers.get('cross-origin-opener-policy')).toBe('same-origin');
    expect(response.headers.get('cross-origin-resource-policy')).toBe('same-origin');
  });

  it('為 RateWise API 與 OpenAPI 回應附加 SSOT 條款 Link', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(new Response('{}', { headers: { 'content-type': 'application/json' } }));

    for (const path of ['/ratewise/api/latest.json', '/ratewise/openapi.json']) {
      const response = await worker.fetch(new Request(`https://app.haotool.org${path}`));
      expect(response.headers.get('link')).toBe(
        `<${FX_PUBLISHER.termsUrl}>; rel="terms-of-service"`,
      );
    }
  });

  describe('匯率 API v3 canonical 交付', () => {
    const sha256Hex = async (text: string) =>
      Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))),
        (byte) => byte.toString(16).padStart(2, '0'),
      ).join('');
    const v3Url = (path: string, host = 'app.haotool.org') =>
      `https://${host}/ratewise/api/v3/${path}`;
    const RAW_BASE = 'https://raw.githubusercontent.com/haotool/app/data/public/rates/v3/';
    const pointerBody = (releaseId: string) =>
      JSON.stringify({
        schemaVersion: '3.0',
        releaseId,
        manifest: { path: `releases/${releaseId}.json`, sha256: releaseId },
      });
    const RELEASE_ID = 'b'.repeat(64);

    it('current.json 驗證結構後代理，回短 TTL、強 ETag 與 CORS', async () => {
      const body = pointerBody(RELEASE_ID);
      const upstream = vi.fn().mockResolvedValue(new Response(body, { status: 200 }));
      globalThis.fetch = upstream;

      const response = await worker.fetch(new Request(v3Url('current.json')));

      expect(upstream).toHaveBeenCalledWith(
        `${RAW_BASE}current.json`,
        expect.objectContaining({ redirect: 'manual', cf: { cacheTtl: -1 } }),
      );
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(body);
      expect(response.headers.get('content-type')).toBe('application/json; charset=utf-8');
      expect(response.headers.get('cache-control')).toBe('public, max-age=30, s-maxage=60');
      expect(response.headers.get('etag')).toBe(`"${await sha256Hex(body)}"`);
      expect(response.headers.get('access-control-allow-origin')).toBe('*');
      expect(response.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    });

    it('結構不完整或 manifest 不一致的 pointer 回 502 no-store', async () => {
      for (const body of [
        '{"schemaVersion":"3.0"}',
        JSON.stringify({ ...JSON.parse(pointerBody(RELEASE_ID)), releaseId: 'c'.repeat(64) }),
        'not json',
      ]) {
        globalThis.fetch = vi.fn().mockResolvedValue(new Response(body));
        const response = await worker.fetch(new Request(v3Url('current.json')));
        expect(response.status, body).toBe(502);
        expect(response.headers.get('cache-control')).toBe('no-store');
      }
    });

    it('內容定址物件 sha256 相符時回 immutable；不符時回 502 且不快取', async () => {
      const body = '{"providerId":"bot"}';
      const sha = await sha256Hex(body);
      globalThis.fetch = vi.fn().mockResolvedValue(new Response(body));

      const ok = await worker.fetch(new Request(v3Url(`objects/${sha}.json`)));
      expect(ok.status).toBe(200);
      expect(ok.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');

      globalThis.fetch = vi.fn().mockResolvedValue(new Response('{"tampered":true}'));
      const tampered = await worker.fetch(new Request(v3Url(`releases/${sha}.json`)));
      expect(tampered.status).toBe(502);
      expect(tampered.headers.get('cache-control')).toBe('no-store');
    });

    it('If-None-Match 採弱比較並支援清單與 *；HEAD 無 body', async () => {
      const body = pointerBody(RELEASE_ID);
      const etag = `"${await sha256Hex(body)}"`;
      for (const header of [etag, `W/${etag}`, `"x", ${etag}`, '*']) {
        globalThis.fetch = vi.fn().mockResolvedValue(new Response(body));
        const response = await worker.fetch(
          new Request(v3Url('current.json'), { headers: { 'If-None-Match': header } }),
        );
        expect(response.status, header).toBe(304);
        expect(response.headers.get('etag')).toBe(etag);
      }

      globalThis.fetch = vi.fn().mockResolvedValue(new Response(body));
      const head = await worker.fetch(new Request(v3Url('current.json'), { method: 'HEAD' }));
      expect(head.status).toBe(200);
      expect(await head.text()).toBe('');
    });

    it('API 前綴內未列名路徑回 404，不代理；contract schema 與非 canonical host 交給 Pages', async () => {
      const upstream = vi.fn().mockResolvedValue(new Response('{}'));
      globalThis.fetch = upstream;

      for (const path of ['..%2Flatest.json', 'objects/abc.json', 'history-index.json']) {
        const response = await worker.fetch(new Request(v3Url(path)));
        expect(response.status, path).toBe(404);
      }
      await worker.fetch(new Request(v3Url('contract.schema.json')));
      await worker.fetch(new Request(v3Url('current.json', 'haotool.org')));

      expect(upstream.mock.calls.every(([url]) => !String(url).startsWith(RAW_BASE))).toBe(true);
    });

    it('上游 404 回 404 不快取；3xx/格式錯誤 502；5xx/逾時 503；寫入方法 405', async () => {
      const objectUrl = v3Url(`objects/${'a'.repeat(64)}.json`);
      const cases: [() => Promise<Response>, number][] = [
        [() => Promise.resolve(new Response('Not Found', { status: 404 })), 404],
        [() => Promise.resolve(new Response(null, { status: 301 })), 502],
        [() => Promise.resolve(new Response('', { status: 500 })), 503],
        [() => Promise.reject(new DOMException('timeout', 'TimeoutError')), 503],
        [
          () =>
            Promise.resolve(
              new Response(
                new ReadableStream({
                  pull: (controller) =>
                    controller.error(new DOMException('timeout', 'TimeoutError')),
                }),
              ),
            ),
          503,
        ],
      ];
      for (const [impl, status] of cases) {
        globalThis.fetch = vi.fn().mockImplementation(impl);
        const response = await worker.fetch(new Request(objectUrl));
        expect(response.status).toBe(status);
        expect(response.headers.get('cache-control')).toBe('no-store');
        if (status === 503) expect(response.headers.get('retry-after')).toBe('60');
      }

      const post = await worker.fetch(new Request(v3Url('current.json'), { method: 'POST' }));
      expect(post.status).toBe(405);
    });

    it('邊緣快取僅存驗證通過的回應，命中時不再請求上游', async () => {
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
      const body = pointerBody(RELEASE_ID);
      const upstream = vi.fn().mockResolvedValue(new Response(body));
      globalThis.fetch = upstream;

      await worker.fetch(new Request(v3Url('current.json?bust=1')));
      const cached = await worker.fetch(new Request(v3Url('current.json')));

      expect(upstream).toHaveBeenCalledOnce();
      expect(await cached.text()).toBe(body);

      globalThis.fetch = vi.fn().mockResolvedValue(new Response('{"tampered":true}'));
      await worker.fetch(new Request(v3Url(`objects/${'d'.repeat(64)}.json`)));
      expect([...store.keys()]).toEqual([v3Url('current.json'), v3Url('__lkg/current.json')]);

      // Last Known Good：pointer 快取過期且上游失敗時，回最後驗證通過的 pointer 並標示、不快取。
      store.delete(v3Url('current.json'));
      globalThis.fetch = vi.fn().mockResolvedValue(new Response('', { status: 503 }));
      const lkg = await worker.fetch(new Request(v3Url('current.json')));
      expect(lkg.status).toBe(200);
      expect(await lkg.text()).toBe(body);
      expect(lkg.headers.get('x-fx-last-known-good')).toBe('true');
      expect(lkg.headers.get('cache-control')).toBe('no-store');

      // 上游明確 404（尚無 release）不使用 LKG。
      globalThis.fetch = vi.fn().mockResolvedValue(new Response('', { status: 404 }));
      expect((await worker.fetch(new Request(v3Url('current.json')))).status).toBe(404);
    });
  });

  it('CSP report 端點只接受 POST 且限制媒體型別', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const getResponse = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/csp-report', {
        method: 'GET',
      }),
    );

    expect(getResponse.status).toBe(405);
    expect(getResponse.headers.get('allow')).toBe('POST');

    const invalidTypeResponse = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/csp-report', {
        method: 'POST',
        headers: {
          'content-type': 'text/plain',
        },
        body: 'invalid',
      }),
    );

    expect(invalidTypeResponse.status).toBe(415);

    const validResponse = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/csp-report', {
        method: 'POST',
        headers: {
          'content-type': 'application/csp-report',
        },
        body: '{"csp-report":{"effective-directive":"script-src"}}',
      }),
    );

    expect(validResponse.status).toBe(204);
    expect(warnSpy).toHaveBeenCalledOnce();
  });

  it.each([
    ['https://haotool.org/revuelto-drive/', '(self)'],
    ['https://haotool.org/revuelto-drive/index.html', '(self)'],
    ['https://haotool.org/revuelto-drive/time-trial/', '(self)'],
    ['https://haotool.org/revuelto-drive/time-trial/index.html', '(self)'],
    ['https://app.haotool.org/revuelto-drive/?car=emira&track=west&event=race', '(self)'],
    ['https://app.haotool.org/revuelto-drive/index.html', '(self)'],
    ['https://app.haotool.org/revuelto-drive/time-trial/', '(self)'],
    ['https://app.haotool.org/revuelto-drive/time-trial/index.html', '(self)'],
    ['https://app.haotool.org/revuelto-drive/other/', '()'],
    ['https://app.haotool.org/tools/', '()'],
    ['https://haotool.org/revuelto-drive/other/', '()'],
    ['https://haotool.org/tools/', '()'],
  ])('依遊戲文件路徑限制感測器權限 %s', async (url, allow) => {
    globalThis.fetch = vi.fn().mockResolvedValue(createHtmlResponse('<html><body></body></html>'));
    const response = await worker.fetch(new Request(url));
    const policy = response.headers.get('permissions-policy');
    expect(policy).toContain(`accelerometer=${allow}`);
    expect(policy).toContain(`gyroscope=${allow}`);
    expect(policy).toContain('magnetometer=()');
    expect(policy).toContain('geolocation=()');
  });

  it('為 Park Keeper HTML 套用 geolocation 白名單與地圖資源 CSP', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        createHtmlResponse(
          `<!doctype html><html><head><script>{"ok":true}</script></head><body></body></html>`,
        ),
      );

    const response = await worker.fetch(new Request('https://app.haotool.org/park-keeper/'));
    const csp = response.headers.get('content-security-policy') ?? '';

    expect(csp).toContain("script-src 'self' 'nonce-");
    expect(csp).toContain('https://unpkg.com');
    expect(csp).toContain('https://wmts.nlsc.gov.tw');
    expect(csp).toContain('https://*.basemaps.cartocdn.com');
    expect(response.headers.get('permissions-policy')).toContain('geolocation=(self)');
    expect(response.headers.get('permissions-policy')).toContain('accelerometer=(self)');
    expect(response.headers.get('permissions-policy')).toContain('gyroscope=(self)');
    expect(response.headers.get('permissions-policy')).toContain('magnetometer=(self)');
  });

  it('為 NihonName 保留 legacy inline script policy，直到 preload handoff 被清理', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        createHtmlResponse('<!doctype html><html><head></head><body></body></html>'),
      );

    const response = await worker.fetch(new Request('https://app.haotool.org/nihonname/'));
    const csp = response.headers.get('content-security-policy') ?? '';

    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain('https://fonts.googleapis.com');
    expect(csp).toContain('https://www.transparenttextures.com');
  });

  it('為 Quake School 保留 legacy inline script policy，避免 onload preload 斷線', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        createHtmlResponse('<!doctype html><html><head></head><body></body></html>'),
      );

    const response = await worker.fetch(new Request('https://app.haotool.org/quake-school/'));
    const csp = response.headers.get('content-security-policy') ?? '';

    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain('https://fonts.googleapis.com');
  });

  it('split-meow 應使用專屬 profile，connect-src 含 jsdelivr 以允許匯率 API 請求', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        createHtmlResponse('<!doctype html><html><head></head><body></body></html>'),
      );

    const response = await worker.fetch(new Request('https://app.haotool.org/split-meow/'));
    const csp = response.headers.get('content-security-policy') ?? '';

    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain('https://fonts.googleapis.com');
    expect(csp).toContain('https://cdn.jsdelivr.net');
  });

  it('未定義專屬 profile 的 app 路徑應保留 fallback CSP，避免 legacy 遠端頭像被誤擋', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        createHtmlResponse('<!doctype html><html><head></head><body></body></html>'),
      );

    const response = await worker.fetch(new Request('https://app.haotool.org/unknown-app/'));
    const csp = response.headers.get('content-security-policy') ?? '';

    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain('img-src');
    expect(csp).toContain('https:');
    expect(csp).toContain('https://unpkg.com');
  });

  it('root host 的首頁接受 markdown negotiation 時應導向 root markdown mirror', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response('# haotool markdown mirror', {
        headers: {
          'content-type': 'text/markdown; charset=utf-8',
        },
      }),
    );
    globalThis.fetch = fetchSpy;

    const response = await worker.fetch(
      new Request('https://app.haotool.org/', {
        headers: {
          accept: 'text/markdown',
        },
      }),
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://app.haotool.org/index.md',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(response.headers.get('content-type')).toContain('text/markdown');
    expect(response.headers.get('vary')).toMatch(/(?:^|,\s*)accept(?:\s*,|$)/i);
  });

  it('root HTML 首頁應輸出 agent discovery Link headers 且不得誤指向 ratewise markdown', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        createHtmlResponse('<!doctype html><html><head></head><body>haotool root</body></html>'),
      );

    const response = await worker.fetch(new Request('https://app.haotool.org/'));
    const link = response.headers.get('link') ?? '';

    expect(link).toContain(
      '<https://app.haotool.org/index.md>; rel="alternate"; type="text/markdown"',
    );
    expect(link).toContain(
      '<https://app.haotool.org/.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
    );
    expect(link).toContain(
      '<https://app.haotool.org/.well-known/agent-skills/index.json>; rel="service-desc"; type="application/json"',
    );
    expect(link).not.toContain('/ratewise/index.md');
    expect(response.headers.get('vary')).toMatch(/(?:^|,\s*)accept(?:\s*,|$)/i);
  });

  it('ratewise 首頁接受 markdown negotiation 時應導向對應 mirror', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response('# ratewise markdown mirror', {
        headers: {
          'content-type': 'text/markdown; charset=utf-8',
        },
      }),
    );
    globalThis.fetch = fetchSpy;

    const response = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/', {
        headers: {
          accept: 'text/markdown',
        },
      }),
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://app.haotool.org/ratewise/index.md',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(response.headers.get('content-type')).toContain('text/markdown');
    expect(response.headers.get('vary')).toMatch(/(?:^|,\s*)accept(?:\s*,|$)/i);
  });

  it('authority guide HTML 頁應輸出對應的 Markdown alternate Link header', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        createHtmlResponse('<!doctype html><html><head></head><body>authority guide</body></html>'),
      );

    const response = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/sell-rate-vs-mid-rate/'),
    );
    const link = response.headers.get('link') ?? '';

    expect(link).toContain(
      '<https://app.haotool.org/ratewise/sell-rate-vs-mid-rate.md>; rel="alternate"; type="text/markdown"',
    );
  });

  it('既有 Vary 標頭存在時，Markdown negotiable 路徑只會 append Accept、不重複', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        '<!doctype html><html><head></head><body>haotool root with upstream vary</body></html>',
        {
          headers: {
            'content-type': 'text/html; charset=utf-8',
            // 模擬上游/CDN 已寫入 Accept-Encoding（gzip 協商）
            vary: 'Accept-Encoding',
          },
        },
      ),
    );

    const response = await worker.fetch(new Request('https://app.haotool.org/'));
    const vary = response.headers.get('vary') ?? '';
    const tokens = vary.split(',').map((token: string) => token.trim().toLowerCase());

    expect(tokens).toContain('accept');
    expect(tokens).toContain('accept-encoding');
    expect(tokens.filter((token: string) => token === 'accept')).toHaveLength(1);
  });

  it('root API catalog 應輸出 RFC 9727 linkset JSON', async () => {
    globalThis.fetch = vi.fn();

    const response = await worker.fetch(
      new Request('https://app.haotool.org/.well-known/api-catalog', {
        headers: {
          accept: 'application/linkset+json, application/json',
        },
      }),
    );
    const catalog = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/linkset+json');
    expect(catalog.linkset).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          anchor: 'https://app.haotool.org/ratewise/',
          'service-desc': expect.arrayContaining([
            expect.objectContaining({
              href: 'https://app.haotool.org/ratewise/openapi.json',
            }),
          ]),
          'service-doc': expect.arrayContaining([
            expect.objectContaining({
              href: 'https://app.haotool.org/ratewise/open-data/',
            }),
          ]),
          status: expect.arrayContaining([
            expect.objectContaining({
              href: 'https://app.haotool.org/ratewise/__network_probe__',
            }),
          ]),
        }),
      ]),
    );
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('root Agent Skills index 應輸出 v0.2.0 schema 與 sha256 digest', async () => {
    globalThis.fetch = vi.fn();

    const response = await worker.fetch(
      new Request('https://app.haotool.org/.well-known/agent-skills/index.json'),
    );
    const index = await response.json();

    expect(response.status).toBe(200);
    expect(index.$schema).toBe('https://schemas.agentskills.io/discovery/0.2.0/schema.json');
    expect(index.skills).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'haotool-discovery',
          type: 'skill-md',
          url: '/.well-known/agent-skills/haotool-discovery/SKILL.md',
          digest: expect.stringMatching(/^sha256:[a-f0-9]{64}$/),
        }),
        expect.objectContaining({
          name: 'ratewise-api',
          type: 'skill-md',
          url: '/.well-known/agent-skills/ratewise-api/SKILL.md',
          digest: expect.stringMatching(/^sha256:[a-f0-9]{64}$/),
        }),
      ]),
    );
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('root Agent Skill artifact 應可直接讀取 Markdown', async () => {
    globalThis.fetch = vi.fn();

    const response = await worker.fetch(
      new Request('https://app.haotool.org/.well-known/agent-skills/haotool-discovery/SKILL.md'),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/markdown');
    expect(await response.text()).toContain('name: haotool-discovery');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('直連 Markdown mirror 應強制回 text/markdown，避免上游 octet-stream 影響 AI crawler', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(`# ${APP_INFO.shortName} markdown mirror`, {
        headers: {
          'content-type': 'application/octet-stream',
        },
      }),
    );

    const response = await worker.fetch(new Request('https://app.haotool.org/ratewise/index.md'));

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/markdown');
    expect(response.headers.get('x-robots-tag')).toBe('noindex');
  });

  it('markdown negotiation 應保留 canonical HTML URL 可索引性，不得誤設 noindex', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('# ratewise markdown mirror', {
        headers: {
          'content-type': 'text/markdown; charset=utf-8',
          'x-robots-tag': 'noindex',
        },
      }),
    );

    const response = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/', {
        headers: {
          accept: 'text/markdown',
        },
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/markdown');
    expect(response.headers.get('x-robots-tag')).toBeNull();
  });

  it('SEO Master SSOT 不得把 Worker 已完成的 AI readiness 能力回寫成 fail 或待補', () => {
    const seoMaster = readFileSync(
      resolve(process.cwd(), '../../docs/SEO_MASTER_SSOT.md'),
      'utf-8',
    );
    const section = (start: string, end: string) => {
      const startIndex = seoMaster.indexOf(start);
      const endIndex = seoMaster.indexOf(end, startIndex + start.length);
      expect(startIndex).toBeGreaterThanOrEqual(0);
      expect(endIndex).toBeGreaterThan(startIndex);
      return seoMaster.slice(startIndex, endIndex);
    };

    const agentReadinessSection = section('#### 12.6.6 IsItAgentReady', '#### 12.6.7');
    const remediationSection = section('#### 12.7.6 待補項與優先級', '#### 12.7.7');
    const latestTodoSection = section('**12.7.9.4 仍待補項清單', '---\n\n### 12.8');
    const p1TodoSection = section('### 🟠 P1', '### 🟡 P2');

    expect(agentReadinessSection).not.toMatch(
      /\|\s*(Link header|Markdown negotiation|apiCatalog|agentSkills)\s*\|\s*fail\s*\|/,
    );
    expect(agentReadinessSection).not.toMatch(
      /\|\s*(oauthDiscovery|oauthProtectedResource|mcpServerCard|a2aAgentCard|webMcp)\s*\|\s*fail\s*\|/,
    );
    expect(remediationSection).not.toMatch(/\/\.well-known\/(?:api-catalog|agent-skills).*仍 404/);
    expect(latestTodoSection).not.toMatch(
      /^\|.*(\.md Content-Type|\/\.well-known\/api-catalog|\/\.well-known\/agent-skills)/m,
    );
    expect(p1TodoSection).toMatch(/\| P1-9 \|[^|]+\|[^|]+\| Cloudflare Worker\s+\| ✅\s+\|/);
  });

  it('公開分享圖開放 CORS，所有 Vite hashed asset 一律 immutable', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('image-bytes', {
        headers: {
          'content-type': 'image/jpeg',
        },
      }),
    );

    const ogResponse = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/og-image.jpg'),
    );

    expect(ogResponse.headers.get('access-control-allow-origin')).toBe('*');
    expect(ogResponse.headers.get('cross-origin-resource-policy')).toBe('cross-origin');

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('console.log("ok")', {
        headers: {
          'content-type': 'application/javascript',
        },
      }),
    );

    const assetResponse = await worker.fetch(
      new Request('https://app.haotool.org/nihonname/assets/app-Dfg5aO0c.js'),
    );

    expect(assetResponse.headers.get('cache-control')).toBe('max-age=31536000, public, immutable');
  });

  it('缺檔資產回傳 404 時必須 no-store，避免邊緣快取 stale 404', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('<!doctype html><html><body>Not Found</body></html>', {
        status: 404,
        headers: {
          'content-type': 'text/html; charset=utf-8',
        },
      }),
    );

    const response = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/assets/vendor-router-D21zu8CL.js'),
    );

    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBe('no-store, no-cache, must-revalidate');
    expect(response.headers.get('cdn-cache-control')).toBe('no-store');
    expect(response.headers.get('cloudflare-cdn-cache-control')).toBe('no-store');
    expect(response.headers.get('cross-origin-embedder-policy')).toBeNull();
    expect(response.headers.get('cross-origin-opener-policy')).toBeNull();
    expect(response.headers.get('cross-origin-resource-policy')).toBe('same-origin');
  });

  it('改寫 root robots.txt 時必須移除條件式驗證 header 與過期 validators', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        [
          'User-agent: *',
          'Allow: /',
          'Content-Signal: ai-train=no, search=yes, ai-input=no',
          'Sitemap: https://app.haotool.org/ratewise/sitemap.xml',
          '',
        ].join('\n'),
        {
          status: 200,
          headers: {
            'content-type': 'text/plain; charset=utf-8',
            etag: 'W/"origin-robots"',
            'last-modified': 'Sat, 25 Apr 2026 10:08:07 GMT',
            'cache-control': 'public, max-age=0, must-revalidate',
          },
        },
      ),
    );
    globalThis.fetch = fetchSpy;

    const response = await worker.fetch(
      new Request('https://app.haotool.org/robots.txt', {
        headers: {
          'If-None-Match': 'W/"origin-robots"',
          'If-Modified-Since': 'Sat, 25 Apr 2026 10:08:07 GMT',
        },
      }),
    );

    const init = fetchSpy.mock.calls[0]?.[1] as RequestInit | undefined;
    const forwardedHeaders = new Headers(init?.headers);

    expect(forwardedHeaders.get('if-none-match')).toBeNull();
    expect(forwardedHeaders.get('if-modified-since')).toBeNull();
    expect(response.status).toBe(200);
    expect(await response.text()).not.toContain('Content-Signal:');
    expect(response.headers.get('etag')).toBeNull();
    expect(response.headers.get('last-modified')).toBeNull();
    expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('ratewise robots.txt 與 llms.txt 必須收斂為單一 text/plain Content-Type', async () => {
    const duplicateContentTypeHeaders = new Headers();
    duplicateContentTypeHeaders.append('content-type', 'text/plain');
    duplicateContentTypeHeaders.append('content-type', 'text/plain');
    duplicateContentTypeHeaders.set('cache-control', 'public, max-age=3600');

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('plain text body', {
        status: 200,
        headers: duplicateContentTypeHeaders,
      }),
    );

    const robotsResponse = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/robots.txt'),
    );
    expect(robotsResponse.headers.get('content-type')).toBe('text/plain; charset=utf-8');

    const llmsResponse = await worker.fetch(
      new Request('https://app.haotool.org/ratewise/llms.txt'),
    );
    expect(llmsResponse.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('Wrangler route 必須覆蓋整個 app.haotool.org', () => {
    const wranglerConfig = readFileSync(
      resolve(process.cwd(), '../../security-headers/wrangler.jsonc'),
      'utf-8',
    );

    expect(wranglerConfig).toContain('"pattern": "app.haotool.org/*"');
  });

  it('www.haotool.org 應永久轉址到 apex，避免落到上游 404', async () => {
    globalThis.fetch = vi.fn();

    const response = await worker.fetch(
      new Request('https://www.haotool.org/projects/?ref=nav', {
        method: 'GET',
      }),
    );

    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('https://haotool.org/projects/?ref=nav');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('STATIC_ORIGIN 應轉送至 Pages origin，且不轉送公開 Host', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValue(createHtmlResponse('<!doctype html><html><body>ok</body></html>'));
    globalThis.fetch = fetchSpy;

    await worker.fetch(new Request('https://app.haotool.org/ratewise/'), {
      STATIC_ORIGIN: 'https://haotool-static.pages.dev',
    });

    const init = fetchSpy.mock.calls[0]?.[1] as RequestInit | undefined;
    const forwardedHeaders = new Headers(init?.headers);
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://haotool-static.pages.dev/ratewise/',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(forwardedHeaders.get('host')).toBeNull();
    expect(forwardedHeaders.get('x-forwarded-host')).toBeNull();
  });

  it('STATIC_ORIGIN 的同源 redirect 應改寫回公開 host', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 301,
        headers: {
          location: 'https://haotool-static.pages.dev/ratewise/',
        },
      }),
    );
    globalThis.fetch = fetchSpy;

    const response = await worker.fetch(new Request('https://app.haotool.org/ratewise'), {
      STATIC_ORIGIN: 'https://haotool-static.pages.dev',
    });

    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe('https://app.haotool.org/ratewise/');
  });

  it('非法 STATIC_ORIGIN 不得改變既有 origin', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createHtmlResponse('<html><body>ok</body></html>'));
    globalThis.fetch = fetchSpy;

    await worker.fetch(new Request('https://app.haotool.org/ratewise/'), {
      STATIC_ORIGIN: 'http://evil.example/path',
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://app.haotool.org/ratewise/',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('已淘汰的 VERCEL_ORIGIN 不得再改變 origin', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(createHtmlResponse('<html><body>ok</body></html>'));
    globalThis.fetch = fetchSpy;

    await worker.fetch(new Request('https://app.haotool.org/ratewise/'), {
      VERCEL_ORIGIN: 'https://haotool-app.vercel.app',
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      'https://app.haotool.org/ratewise/',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('上游 apex→www 308 應改寫回 apex，避免與 Worker www→apex 互撞', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 308,
        headers: {
          location: 'https://www.haotool.org/tools/',
        },
      }),
    );
    globalThis.fetch = fetchSpy;

    const response = await worker.fetch(new Request('https://haotool.org/tools/'), {
      STATIC_ORIGIN: 'https://haotool-static.pages.dev',
    });

    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('https://haotool.org/tools/');
  });
});
