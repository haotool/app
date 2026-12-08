import { expect, it } from 'vitest';
import { buildOpenDataDatasetJsonLd } from '../seo-metadata/core';
import { RATES_API } from '../api-endpoints';

it('Open Data Dataset 列出 v3 發版指標', () => {
  const dataset = buildOpenDataDatasetJsonLd() as { distribution: { contentUrl: string }[] };
  expect(
    dataset.distribution.filter((entry) => entry.contentUrl === RATES_API.v3Current),
  ).toHaveLength(1);
});
