import { describe, expect, it, vi } from 'vitest';
import type * as ApiEndpoints from '../api-endpoints';

const gate = vi.hoisted(() => ({ v3Public: true }));
vi.mock('../api-endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof ApiEndpoints>();
  return {
    ...actual,
    get FX_V3_PUBLIC() {
      return gate.v3Public;
    },
  };
});

const v3Distributions = async () => {
  vi.resetModules();
  const { buildOpenDataDatasetJsonLd } = await import('../seo-metadata/core');
  const { RATES_API } = await import('../api-endpoints');
  const dataset = buildOpenDataDatasetJsonLd() as { distribution: { contentUrl: string }[] };
  return dataset.distribution.filter((entry) => entry.contentUrl === RATES_API.v3Current);
};

describe('Open Data Dataset 的 v3 宣告由 FX_V3_PUBLIC 控制', () => {
  it('公開時列出 v3 發版指標', async () => {
    gate.v3Public = true;
    expect(await v3Distributions()).toHaveLength(1);
  });

  it('停用時撤回 v3 發版指標', async () => {
    gate.v3Public = false;
    expect(await v3Distributions()).toHaveLength(0);
  });
});
