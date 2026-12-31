/** 公開切換後，generated artifacts 必須宣告 v3 contract 與 current pointer。 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_INFO } from '../app-info';
import { FX_V2_SUNSET_DATE } from '../api-endpoints';

const PUBLIC = resolve(__dirname, '../../../public');
const read = (path: string) => readFileSync(resolve(PUBLIC, path), 'utf8');

describe('v3 public surface is enabled', () => {
  it('publishes api/latest.json on schema 3.0 with the canonical contract and current pointer', () => {
    const latest = JSON.parse(read('api/latest.json')) as Record<string, unknown>;
    expect(latest['schemaVersion']).toBe('3.0');
    expect(latest['v3ContractUrl']).toContain('/api/v3/contract.schema.json');
    // contract 根層只有 $defs，站台 metadata 不得宣稱 $schema 驗證關係。
    expect(latest).not.toHaveProperty('$schema');
    expect(latest['legacySchemaVersion']).toBe('2.0');
    expect(JSON.stringify(latest)).toContain(
      'https://app.haotool.org/ratewise/api/v3/current.json',
    );
    const v3 = latest['v3'] as Record<string, unknown>;
    expect(v3['availability']).toContain('目前啟用');
    expect(v3['currentDescription']).toContain('release manifest');
    expect(latest['endpoints']).not.toHaveProperty('legacyLatest');
  });

  it('publishes OpenAPI v3 entry points and schemas', () => {
    const spec = JSON.parse(read('openapi.json')) as {
      info: Record<string, unknown>;
      paths: Record<string, unknown>;
      components: { schemas: Record<string, unknown> };
    };
    expect(spec.info['version']).toBe('3.0.0');
    expect(spec.info['x-schema-version']).toBe('3.0');
    expect(Object.keys(spec.paths).some((path) => path.includes('/v3/current.json'))).toBe(true);
    expect(spec.components.schemas).toHaveProperty('CurrentRelease');
    expect(spec).toHaveProperty('x-fx-v3-contract');
    expect(spec).toHaveProperty(
      ['x-fx-v3-contract', 'canonicalRate'],
      expect.stringContaining('12 位小數 ROUND_HALF_EVEN'),
    );
    expect(spec.info['description']).toContain('EXACT_OUT');
    expect(spec.info['description']).toContain('v2 相容匯率模式對應');
    expect(spec.components.schemas['PairInfo']).toHaveProperty('properties.legacyRateUrl');
  });

  it('公開 API 文件的發布者名稱與應用程式品牌一致', () => {
    const spec = JSON.parse(read('openapi.json')) as {
      components: { schemas: { Publisher: { description: string; example: { name: string } } } };
    };
    const publisher = spec.components.schemas.Publisher;
    expect(publisher.example.name).toBe(APP_INFO.name);
    expect(publisher.description).toContain(APP_INFO.shortName);
    for (const file of [
      'openapi.json',
      'api/latest.json',
      'llms.txt',
      'llms-full.txt',
      'open-data.md',
    ]) {
      expect(read(file).match(/\bRateWise\b/g), file).toBeNull();
    }
  });

  it('全域 server 為 canonical；legacy CDN 只補在未指定 server 的 operation', () => {
    interface Op {
      servers?: { url: string }[];
    }
    const spec = JSON.parse(read('openapi.json')) as {
      servers: { url: string }[];
      paths: Record<string, Record<string, Op>>;
    };
    expect(spec.servers.map((server) => server.url)).toEqual(['https://app.haotool.org']);
    for (const [path, item] of Object.entries(spec.paths)) {
      const urls = Object.values(item).flatMap((op) => op.servers?.map((s) => s.url) ?? []);
      if (path.startsWith('/ratewise/api/')) {
        expect(urls, path).not.toContainEqual(expect.stringContaining('jsdelivr'));
      }
    }
  });

  it('publishes pair endpoints with v3 current pointers', () => {
    for (const file of readdirSync(resolve(PUBLIC, 'api/pairs'))) {
      const pair = JSON.parse(read(`api/pairs/${file}`)) as Record<string, unknown>;
      expect(pair['schemaVersion'], file).toBe('3.0');
      expect(pair['v3CurrentUrl'], file).toBe(
        'https://app.haotool.org/ratewise/api/v3/current.json',
      );
      expect(pair['liveRateUrl'], file).toMatch(/\/public\/rates\/latest\.json$/);
      expect(pair['liveRateUrl'], file).not.toContain('/v3/');
      expect(pair['v3CurrentUrlDescription'], file).toContain('release manifest');
    }
  });

  it.each(['llms-full.txt', 'open-data.md', 'openapi.json'])(
    '%s announces the v2 sunset date from the publisher SSOT',
    (file) => {
      expect(read(file)).toContain(FX_V2_SUNSET_DATE);
      expect(read(file)).not.toContain('2026-12-31');
    },
  );

  it.each(['llms.txt', 'llms-full.txt', 'open-data.md'])(
    '%s advertises v3 current as the canonical rate endpoint',
    (file) => {
      expect(read(file)).toContain('https://app.haotool.org/ratewise/api/v3/current.json');
    },
  );
});

describe('v2 provider metadata 與 v3 manifest 同源', () => {
  it('開放資料 metadata 的來源、條款與標示等於 FX_PROVIDER_METADATA', async () => {
    const { buildPublicRateProviderMetadata } = await import('../rateProviderPublicMetadata');
    const { FX_PROVIDER_METADATA } = await import('../../../../shared/fx/provider-metadata.mjs');
    const { providers } = buildPublicRateProviderMetadata({
      dataBaseUrl: 'https://example.com',
      supportedCurrencies: ['USD'],
    });
    expect(providers.length).toBeGreaterThan(0);
    for (const provider of providers) {
      const meta = FX_PROVIDER_METADATA[provider.providerId as keyof typeof FX_PROVIDER_METADATA];
      expect(meta).toBeDefined();
      expect({
        sourceUrl: provider.sourceUrl,
        termsUrl: provider.termsUrl,
        redistributionStatus: provider.redistributionStatus,
        attribution: provider.attribution,
      }).toEqual({
        sourceUrl: meta.sourceUrl,
        termsUrl: meta.termsUrl,
        redistributionStatus: meta.redistributionStatus,
        attribution: meta.attribution,
      });
    }
  });
});
