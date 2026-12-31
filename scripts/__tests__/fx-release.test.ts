import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  legacyPayload,
  publishProviderRelease,
  publishRelease,
  retainedHistory,
  sunsetAt,
} from '../publish-fx-release.mjs';
import { validateCurrentRelease } from '../../apps/shared/fx/validators.js';
import { parseRequiredProviders, verifyDataRoot } from '../verify-fx-v3-release.mjs';
import {
  FX_PUBLISHER,
  FX_V2_DEPRECATION_ANNOUNCED_AT,
  FX_V2_SUNSET_AT,
} from '../../apps/shared/fx/publisher-metadata.mjs';

describe('v3 publication', () => {
  it('reads and validates the MoneyBox watermark only for MoneyBox publication', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-watermark-'));
    const time = '2026-09-21T01:00:00Z';
    mkdirSync(join(dir, 'state'));
    writeFileSync(join(dir, 'state/moneybox-watermark.json'), '{broken');
    try {
      await expect(
        publishRelease(
          dir,
          { bot: { timestamp: time, details: { USD: { cash: { buy: '31', sell: '32' } } } } },
          time,
        ),
      ).resolves.toBeDefined();
      await expect(
        publishRelease(
          dir,
          { moneybox: { timestamp: time, rates: { TWD: { buy: '46', sell: '45' } } } },
          time,
        ),
      ).rejects.toThrow('Invalid MoneyBox publishedAt watermark');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('writes content-addressed objects before moving current and carries failed providers', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-'));
    const time = '2026-09-21T01:00:00Z';
    try {
      const input = {
        timestamp: time,
        sourcePublishedAt: time,
        details: { USD: { cash: { buy: '31', sell: '32' }, spot: { buy: '31.5', sell: '31.8' } } },
      };
      const a = await publishRelease(dir, { bot: input }, time);
      const b = await publishRelease(dir, { bot: null }, '2026-09-21T01:05:00Z');
      expect(b.manifest.providers[0]!.snapshot).toEqual(a.manifest.providers[0]!.snapshot);
      expect(b.manifest.providers[0]!.checkStatus).toBe('failed');
      const pointer = JSON.parse(readFileSync(join(dir, 'current.json'), 'utf8'));
      expect(pointer.releaseId).toBe(b.current.releaseId);
      // 探索欄位為附加欄位：agent 不讀 manifest 也知道新鮮度與一般讀取端點，既有驗證器仍接受。
      expect(pointer.generatedAt).toBe('2026-09-21T01:05:00Z');
      expect(pointer.links.summary.href).toBe(
        'https://app.haotool.org/ratewise/api/v3/summary.json',
      );
      expect(validateCurrentRelease(pointer)).toBe(true);
      expect(readFileSync(join(dir, String(a.current.manifest.path)), 'utf8')).toContain(
        'schemaVersion',
      );
      const snapshot = b.snapshots.get('bot');
      expect(snapshot).toBeUndefined();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('publishes manifest-level publisher, provider attribution, rule and $schema once', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-manifest-'));
    const time = '2026-09-21T01:00:00Z';
    try {
      const { manifest, snapshots } = await publishRelease(
        dir,
        { bot: { timestamp: time, details: { USD: { cash: { buy: '31', sell: '32' } } } } },
        time,
      );
      const schemaUrl = 'https://app.haotool.org/ratewise/api/v3/contract.schema.json';
      expect(manifest).toMatchObject({
        $schema: schemaUrl,
        publisher: FX_PUBLISHER,
        calculationRule: expect.stringContaining('toAmount = fromAmount × rate'),
        quoteAvailability: 'indicative_not_transaction_guarantee',
      });
      expect(manifest.providers[0]).toMatchObject({
        providerId: 'bot',
        name: '臺灣銀行',
        kind: 'bank',
        sourceUrl: 'https://rate.bot.com.tw/xrt?Lang=zh-TW',
        termsUrl: null,
        redistributionStatus: 'unknown',
        attribution: '資料來源：臺灣銀行牌告匯率',
      });
      // PRD §18.5：恆 null 欄位不輸出，日後相容新增。
      expect(manifest.providers[0]).not.toHaveProperty('nextSourceCheckAt');
      expect(snapshots.get('bot')).toMatchObject({ $schema: schemaUrl, schemaVersion: '3.0' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('keeps each provider on its own last check result instead of carried_forward', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-status-'));
    const time = '2026-09-21T01:00:00Z';
    try {
      const bot = {
        timestamp: time,
        sourcePublishedAt: time,
        details: { USD: { cash: { buy: '31', sell: '32' } } },
      };
      await publishRelease(dir, { bot }, time);
      const next = await publishRelease(
        dir,
        { moneybox: { timestamp: time, rates: { TWD: { buy: '46', sell: '45' } } } },
        '2026-09-21T01:05:00Z',
      );
      const status = Object.fromEntries(
        next.manifest.providers.map((p) => [p.providerId, p.checkStatus]),
      );
      expect(status).toEqual({ bot: 'ok', moneybox: 'ok' });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('stores response-generation publishedAt as unknown on the v3 current snapshot', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-published-at-'));
    const time = '2026-09-21T01:00:00.000Z';
    const input = {
      timestamp: time,
      fetchedAt: time,
      sourcePublishedAt: time,
      rates: { TWD: { buy: '46', sell: '45' } },
    };
    try {
      const result = await publishRelease(dir, { moneybox: input }, time);
      expect(input.sourcePublishedAt).toBe(time);
      const snapshot = result.snapshots.get('moneybox') as {
        quotes: { sourceQuote: { sourcePublishedAt: string | null } }[];
      };
      expect(snapshot.quotes[0]?.sourceQuote.sourcePublishedAt).toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects a MoneyBox snapshot when every quote is unavailable', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-unavailable-moneybox-'));
    const time = '2026-09-21T01:00:00.000Z';
    try {
      await expect(
        publishRelease(
          dir,
          { moneybox: { timestamp: time, rates: { TWD: { buy: null, sell: null } } } },
          time,
        ),
      ).rejects.toThrow('Provider snapshot has no available quotes');
      expect(() => readFileSync(join(dir, 'current.json'))).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('台銀較舊或缺少掛牌時間的資料不可取代已有掛牌時間的 v3 快照', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-rollback-'));
    try {
      const now = '2026-12-31T18:58:29.000Z';
      const current = {
        timestamp: now,
        sourcePublishedAt: '2026-12-31T18:26:00.000Z',
        details: { JPY: { cash: { buy: '0.194', sell: '0.2068' } } },
      };
      await publishRelease(dir, { bot: current }, now);
      const pointer = readFileSync(join(dir, 'current.json'), 'utf8');
      for (const sourcePublishedAt of ['2026-12-31T13:46:00.000Z', null]) {
        await expect(
          publishRelease(dir, { bot: { ...current, sourcePublishedAt } }, now),
        ).rejects.toThrow(/publication time/i);
        expect(readFileSync(join(dir, 'current.json'), 'utf8')).toBe(pointer);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('does not write a new release when content and provider status are unchanged', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-churn-'));
    const time = '2026-09-21T01:00:00Z';
    try {
      const bot = {
        timestamp: time,
        sourcePublishedAt: time,
        details: { USD: { cash: { buy: '31', sell: '32' } } },
      };
      const first = await publishRelease(dir, { bot }, time);
      const pointer = readFileSync(join(dir, 'current.json'), 'utf8');
      const second = await publishRelease(dir, { bot }, '2026-09-21T01:05:00Z');
      expect(second.unchanged).toBe(true);
      expect(second.current.releaseId).toBe(first.current.releaseId);
      expect(readFileSync(join(dir, 'current.json'), 'utf8')).toBe(pointer);
      const failed = await publishRelease(dir, { bot: null }, '2026-09-21T01:10:00Z');
      expect(failed.unchanged).toBeUndefined();
      const stillFailed = await publishRelease(dir, { bot: null }, '2026-09-21T01:15:00Z');
      expect(stillFailed.unchanged).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('announces the v2 sunset in the manifest and keeps it stable across releases', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-deprecation-'));
    const time = '2026-12-08T01:00:00Z';
    const bot = (sell: string) => ({
      timestamp: time,
      sourcePublishedAt: time,
      details: { USD: { cash: { buy: '31', sell } } },
    });
    try {
      const first = await publishRelease(dir, { bot: bot('32') }, time);
      expect(first.manifest.deprecation).toEqual({
        activatedAt: FX_V2_DEPRECATION_ANNOUNCED_AT,
        sunsetAt: FX_V2_SUNSET_AT,
        replacement: 'https://app.haotool.org/ratewise/open-data/',
      });
      // 停更日不早於 2026-12-31，且距公告至少 30 日。
      expect(
        Date.parse(FX_V2_SUNSET_AT) - Date.parse(FX_V2_DEPRECATION_ANNOUNCED_AT),
      ).toBeGreaterThanOrEqual(30 * 86400000);

      const next = await publishRelease(dir, { bot: bot('33') }, '2026-12-09T01:00:00Z');
      expect(next.manifest.deprecation).toEqual(first.manifest.deprecation);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('does not churn manifests when supplied history references are unchanged', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-history-stable-'));
    const time = '2026-09-21T01:00:00Z';
    const bot = {
      timestamp: time,
      sourcePublishedAt: time,
      details: { USD: { cash: { buy: '31', sell: '32' } } },
    };
    try {
      const initial = await publishRelease(dir, { bot }, time);
      const history = [
        {
          providerId: 'bot',
          date: '2026-09-21',
          snapshot: initial.manifest.providers[0]!.snapshot,
        },
      ];
      const first = await publishRelease(dir, { bot }, time, history);
      const next = await publishRelease(dir, { bot }, '2026-09-21T01:05:00Z', history);
      expect(first.manifest.history).toEqual(history);
      expect(next.manifest.history).toEqual(history);
      expect(next.unchanged).toBe(true);
      expect(next.current.releaseId).toBe(first.current.releaseId);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses to advance current when a carried snapshot is missing and keeps legacy detail metadata', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-integrity-'));
    try {
      const time = '2026-09-21T01:00:00Z';
      const input = {
        timestamp: time,
        sourcePublishedAt: time,
        details: { USD: { name: '美金', cash: { buy: '31', sell: '32' } } },
      };
      const first = await publishRelease(dir, { bot: input }, time);
      const currentBefore = readFileSync(join(dir, 'current.json'), 'utf8');
      const snapshotRef = first.manifest.providers[0]!.snapshot;
      const snapshotPath = join(dir, String(snapshotRef.path));
      const { unlinkSync } = await import('node:fs');
      unlinkSync(snapshotPath);
      await expect(publishRelease(dir, { bot: null }, '2026-09-21T01:05:00Z')).rejects.toThrow(
        'ENOENT',
      );
      expect(readFileSync(join(dir, 'current.json'), 'utf8')).toBe(currentBefore);
      const legacy = legacyPayload(first.snapshots.get('bot'), input);
      expect(legacy.details['USD']!.name).toBe('美金');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('refuses history references whose verified object belongs to another provider', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'fx-release-history-'));
    try {
      const time = '2026-09-21T01:00:00Z';
      const input = {
        timestamp: time,
        sourcePublishedAt: time,
        details: { USD: { cash: { buy: '31', sell: '32' } } },
      };
      const first = await publishRelease(dir, { bot: input }, time);
      const currentBefore = readFileSync(join(dir, 'current.json'), 'utf8');
      await expect(
        publishRelease(dir, { bot: null }, '2026-09-21T01:05:00Z', [
          {
            providerId: 'moneybox',
            date: '2026-09-20',
            snapshot: first.manifest.providers[0]!.snapshot,
          },
        ]),
      ).rejects.toThrow('Invalid history snapshot');
      expect(readFileSync(join(dir, 'current.json'), 'utf8')).toBe(currentBefore);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('retires no earlier than December 31 and thirty days after activation', () => {
    expect(sunsetAt(null)).toBeNull();
    expect(sunsetAt('2026-09-22T00:00:00Z')).toBe('2026-12-31T00:00:00.000Z');
    expect(sunsetAt('2026-12-20T00:00:00Z')).toBe('2027-01-19T00:00:00.000Z');
  });
});

it('rejects an unsupported persisted current schema without advancing it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-release-schema-'));
  const time = '2026-09-21T01:00:00Z';
  try {
    await publishRelease(
      dir,
      { bot: { timestamp: time, details: { USD: { cash: { buy: '31', sell: '32' } } } } },
      time,
    );
    const { writeFileSync } = await import('node:fs');
    const pointerPath = join(dir, 'current.json');
    const pointer = JSON.parse(readFileSync(pointerPath, 'utf8'));
    pointer.schemaVersion = '99.0';
    writeFileSync(pointerPath, JSON.stringify(pointer));
    const before = readFileSync(pointerPath, 'utf8');
    await expect(publishRelease(dir, { bot: null }, time)).rejects.toThrow(
      'Invalid previous pointer',
    );
    expect(readFileSync(pointerPath, 'utf8')).toBe(before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('preserves current when referenced provider bytes or a new history object fail integrity', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-release-corrupt-'));
  const time = '2026-09-21T01:00:00Z';
  try {
    const initial = await publishRelease(
      dir,
      { bot: { timestamp: time, details: { USD: { cash: { buy: '31', sell: '32' } } } } },
      time,
    );
    const before = readFileSync(join(dir, 'current.json'), 'utf8');
    await expect(
      publishRelease(dir, { bot: null }, time, [
        {
          providerId: 'bot',
          date: '2026-09-20',
          snapshot: { path: `objects/${'0'.repeat(64)}.json`, sha256: '0'.repeat(64) },
        },
      ]),
    ).rejects.toThrow();
    expect(readFileSync(join(dir, 'current.json'), 'utf8')).toBe(before);
    const { writeFileSync } = await import('node:fs');
    writeFileSync(join(dir, initial.manifest.providers[0]!.snapshot.path), '{}\n');
    await expect(publishRelease(dir, { bot: null }, time)).rejects.toThrow('Invalid object hash');
    expect(readFileSync(join(dir, 'current.json'), 'utf8')).toBe(before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('rejects a history reference stored before its source date', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-release-history-date-'));
  const time = '2026-09-21T01:00:00Z';
  try {
    const initial = await publishRelease(
      dir,
      {
        bot: {
          timestamp: time,
          sourcePublishedAt: time,
          details: { USD: { cash: { buy: '31', sell: '32' } } },
        },
      },
      time,
    );
    const before = readFileSync(join(dir, 'current.json'), 'utf8');
    await expect(
      publishRelease(dir, { bot: null }, time, [
        {
          providerId: 'bot',
          date: '2026-09-20',
          snapshot: initial.manifest.providers[0]!.snapshot,
        },
      ]),
    ).rejects.toThrow('History date mismatch');
    expect(readFileSync(join(dir, 'current.json'), 'utf8')).toBe(before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('binds a history date to the provider local fetch date when publication time is unknown', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-release-history-local-date-'));
  try {
    const initial = await publishRelease(
      dir,
      {
        bot: {
          timestamp: '2026-09-21T16:00:00Z',
          details: { USD: { cash: { buy: '31', sell: '32' } } },
        },
      },
      '2026-09-21T16:00:00Z',
    );
    await expect(
      publishRelease(dir, { bot: null }, '2026-09-22T00:00:00Z', [
        {
          providerId: 'bot',
          date: '2026-09-21',
          snapshot: initial.manifest.providers[0]!.snapshot,
        },
      ]),
    ).rejects.toThrow('History date mismatch');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('accepts a weekend history date carrying the previous published board', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-release-history-carry-forward-'));
  try {
    const initial = await publishRelease(
      dir,
      {
        bot: {
          timestamp: '2026-09-18T08:00:00Z',
          sourcePublishedAt: '2026-09-18T08:00:00Z',
          details: { USD: { cash: { buy: '31', sell: '32' } } },
        },
      },
      '2026-09-18T08:05:00Z',
    );
    const next = await publishRelease(dir, { bot: null }, '2026-09-19T01:00:00Z', [
      {
        providerId: 'bot',
        date: '2026-09-19',
        snapshot: initial.manifest.providers[0]!.snapshot,
      },
    ]);
    expect(next.manifest.history).toHaveLength(1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('rejects a history date after the release calendar date', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-release-history-future-date-'));
  try {
    const initial = await publishRelease(
      dir,
      {
        bot: {
          timestamp: '2026-09-18T08:00:00Z',
          details: { USD: { cash: { buy: '31', sell: '32' } } },
        },
      },
      '2026-09-18T08:05:00Z',
    );
    await expect(
      publishRelease(dir, { bot: null }, '2026-09-19T01:00:00Z', [
        {
          providerId: 'bot',
          date: '2026-09-20',
          snapshot: initial.manifest.providers[0]!.snapshot,
        },
      ]),
    ).rejects.toThrow('History date mismatch');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('rejects a delayed reattachment of an old snapshot', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-release-history-delayed-'));
  try {
    const initial = await publishRelease(
      dir,
      {
        bot: {
          timestamp: '2026-09-01T08:00:00Z',
          details: { USD: { cash: { buy: '31', sell: '32' } } },
        },
      },
      '2026-09-01T08:05:00Z',
    );
    await expect(
      publishRelease(dir, { bot: null }, '2026-09-30T01:00:00Z', [
        {
          providerId: 'bot',
          date: '2026-09-29',
          snapshot: initial.manifest.providers[0]!.snapshot,
        },
      ]),
    ).rejects.toThrow('History date mismatch');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('preserves bank detail and side metadata for spot-only and missing-side legacy output', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-release-legacy-'));
  const time = '2026-09-21T01:00:00Z';
  const input = {
    timestamp: time,
    details: {
      USD: {
        name: '美金',
        displayOrder: 1,
        cash: { buy: null, sell: '32', label: '現鈔' },
        spot: { buy: '31', sell: '31.5', label: '即期' },
      },
      ZAR: { name: '南非幣', spot: { buy: '1.5', sell: '1.6', label: '僅帳戶' } },
    },
  };
  try {
    const result = await publishRelease(dir, { bot: input }, time);
    const legacy = legacyPayload(result.snapshots.get('bot'), input);
    expect(legacy).toMatchObject({
      details: {
        USD: {
          name: '美金',
          displayOrder: 1,
          cash: { buy: null, sell: 32, label: '現鈔' },
          spot: { buy: 31, sell: 31.5, label: '即期' },
        },
        ZAR: {
          name: '南非幣',
          cash: { buy: null, sell: null },
          spot: { buy: 1.5, sell: 1.6, label: '僅帳戶' },
        },
      },
      rates: { USD: 32 },
    });
    expect(legacy).not.toHaveProperty('rates.ZAR');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('retains a 30-day bank calendar window and the latest 30 MoneyBox snapshots', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-retained-window-'));
  const v3 = join(dir, 'v3');
  const dataRoot = dir;
  const dates = (start: string, count: number) =>
    Array.from({ length: count }, (_, index) => {
      const date = new Date(`${start}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() + index);
      return date.toISOString().slice(0, 10);
    });
  try {
    const entries = [
      ...dates('2026-08-30', 32).map((date) => ({ providerId: 'bot', date })),
      ...dates('2026-08-30', 32).map((date) => ({ providerId: 'moneybox', date })),
    ];
    mkdirSync(v3, { recursive: true });
    writeFileSync(join(v3, 'history-index.json'), JSON.stringify(entries));
    const retained = retainedHistory(dataRoot, new Date('2026-09-30T00:00:00Z'));
    expect(retained.filter((entry) => entry.providerId === 'bot')).toHaveLength(30);
    expect(retained.find((entry) => entry.providerId === 'bot')?.date).toBe('2026-08-31');
    expect(retained.filter((entry) => entry.providerId === 'bot').at(-1)?.date).toBe('2026-09-29');
    expect(retained.filter((entry) => entry.providerId === 'moneybox')).toHaveLength(30);
    expect(retained.filter((entry) => entry.providerId === 'moneybox').at(-1)?.date).toBe(
      '2026-09-30',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('uses each provider calendar when UTC crosses into the next Seoul day', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-provider-calendars-'));
  const v3 = join(dir, 'v3');
  try {
    mkdirSync(v3, { recursive: true });
    writeFileSync(
      join(v3, 'history-index.json'),
      JSON.stringify([
        { providerId: 'bot', date: '2026-09-27' },
        { providerId: 'bot', date: '2026-09-28' },
        { providerId: 'moneybox', date: '2026-09-29' },
      ]),
    );
    const retained = retainedHistory(dir, new Date('2026-09-28T15:30:00Z'));
    expect(retained).toContainEqual({ providerId: 'bot', date: '2026-09-27' });
    expect(retained).not.toContainEqual({ providerId: 'bot', date: '2026-09-28' });
    expect(retained).toContainEqual({ providerId: 'moneybox', date: '2026-09-29' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('reports per-provider history, date gaps and quarantines; rejects a provider with no history', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-provider-coverage-'));
  const v3 = join(dir, 'v3');
  const time = '2026-09-20T10:00:00Z';
  const inputs = {
    bot: {
      timestamp: time,
      sourcePublishedAt: time,
      details: { USD: { cash: { buy: '31', sell: '32' } } },
    },
    moneybox: { timestamp: time, rates: { TWD: { buy: '46', sell: '45' } } },
  };
  try {
    const initial = await publishRelease(v3, inputs, time);
    const history = initial.manifest.providers.flatMap(({ providerId, snapshot }) =>
      providerId === 'bot'
        ? [
            { providerId, date: '2026-09-20', snapshot },
            { providerId, date: '2026-09-22', snapshot },
          ]
        : [{ providerId, date: '2026-09-20', snapshot }],
    );
    await publishRelease(v3, inputs, '2026-09-22T10:00:00Z', history);
    writeFileSync(
      join(v3, 'migration.json'),
      JSON.stringify({
        entries: [
          { providerId: 'bot', status: 'quarantined' },
          { providerId: 'moneybox', status: 'converted' },
        ],
      }),
    );
    const verified = verifyDataRoot(dir);
    expect(verified.providers).toMatchObject({
      bot: {
        history: 2,
        dateGaps: [{ after: '2026-09-20', before: '2026-09-22', missingDays: 1 }],
        quarantined: 1,
      },
      moneybox: { history: 1, dateGaps: [], quarantined: 0 },
    });

    await publishRelease(v3, inputs, time, []);
    expect(() => verifyDataRoot(dir)).toThrow('No history for provider: bot');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('requires bot and MoneyBox providers in the verified release', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-required-providers-'));
  const v3 = join(dir, 'v3');
  const time = '2026-09-20T10:00:00Z';
  try {
    const initial = await publishRelease(
      v3,
      {
        bot: {
          timestamp: time,
          sourcePublishedAt: time,
          details: { USD: { cash: { buy: '31', sell: '32' } } },
        },
      },
      time,
      [],
    );
    const result = await publishRelease(v3, { bot: null }, time, [
      {
        providerId: 'bot',
        date: '2026-09-20',
        snapshot: initial.manifest.providers[0]!.snapshot,
      },
    ]);
    expect(result.manifest.providers.map((provider) => provider.providerId)).toEqual(['bot']);
    writeFileSync(join(v3, 'migration.json'), JSON.stringify({ entries: [] }));
    expect(verifyDataRoot(dir, ['bot']).providers).toHaveProperty('bot');
    expect(() => verifyDataRoot(dir)).toThrow('Missing required provider: moneybox');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('rejects a release that drops a provider from the previous published manifest', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'fx-dropped-provider-'));
  const previousDir = join(dir, 'previous');
  const nextDir = join(dir, 'next');
  const nextV3 = join(nextDir, 'v3');
  const time = '2026-09-20T10:00:00Z';
  try {
    const previous = await publishRelease(
      previousDir,
      {
        bot: {
          timestamp: time,
          sourcePublishedAt: time,
          details: { USD: { cash: { buy: '31', sell: '32' } } },
        },
        moneybox: { timestamp: time, rates: { TWD: { buy: '46', sell: '45' } } },
      },
      time,
      [],
    );
    const next = await publishRelease(
      nextV3,
      {
        bot: {
          timestamp: time,
          sourcePublishedAt: time,
          details: { USD: { cash: { buy: '31', sell: '32' } } },
        },
      },
      time,
      [],
    );
    writeFileSync(join(nextV3, 'migration.json'), JSON.stringify({ entries: [] }));
    expect(previous.manifest.providers.map(({ providerId }) => providerId)).toEqual([
      'bot',
      'moneybox',
    ]);
    expect(next.manifest.providers.map(({ providerId }) => providerId)).toEqual(['bot']);
    expect(() => verifyDataRoot(nextDir, ['bot', 'moneybox'])).toThrow(
      'Missing required provider: moneybox',
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it('parses an optional comma-separated required-provider list while defaulting to both', () => {
  expect(parseRequiredProviders(['--data-root', 'rates'])).toEqual(['bot', 'moneybox']);
  expect(parseRequiredProviders(['--require-providers', 'bot'])).toEqual(['bot']);
  expect(parseRequiredProviders(['--require-providers', ' bot, moneybox,bot '])).toEqual([
    'bot',
    'moneybox',
  ]);
  expect(() => parseRequiredProviders(['--require-providers'])).toThrow('--require-providers');
  expect(() => parseRequiredProviders(['--require-providers', 'unknown'])).toThrow(
    '--require-providers',
  );
});

describe('v3 原生歷史索引', () => {
  interface IndexEntry {
    providerId: string;
    date: string;
    snapshot: { sha256: string };
  }
  const bankInput = (time: string, sell: string) => ({
    timestamp: time,
    fetchedAt: time,
    sourcePublishedAt: time,
    base: 'TWD',
    rates: { USD: Number(sell) },
    details: { USD: { cash: { buy: '31', sell } } },
  });
  const setup = (prefix: string) => {
    const dataRoot = mkdtempSync(join(tmpdir(), prefix));
    mkdirSync(join(dataRoot, 'providers/moneybox'), { recursive: true });
    return dataRoot;
  };
  const writeLatest = (dataRoot: string, path: string, data: unknown) =>
    writeFileSync(join(dataRoot, path), JSON.stringify(data, null, 2));
  const readIndex = (dataRoot: string): IndexEntry[] =>
    JSON.parse(readFileSync(join(dataRoot, 'v3/history-index.json'), 'utf8'));
  const publishBot = (dataRoot: string, time: string, sell: string) => {
    writeLatest(dataRoot, 'latest.json', bankInput(time, sell));
    return publishProviderRelease(dataRoot, 'bot', { now: new Date(time) });
  };

  it('新日期附加、同日以最後快照取代、過去日期不可變', async () => {
    const dataRoot = setup('fx-native-upsert-');
    try {
      await publishBot(dataRoot, '2026-09-21T01:00:00Z', '32');
      const morning = readIndex(dataRoot);
      expect(morning.map(({ providerId, date }) => `${providerId}:${date}`)).toEqual([
        'bot:2026-09-21',
      ]);
      await publishBot(dataRoot, '2026-09-21T08:00:00Z', '33');
      const close = readIndex(dataRoot);
      expect(close).toHaveLength(1);
      expect(close[0]!.snapshot.sha256).not.toBe(morning[0]!.snapshot.sha256);
      const next = await publishBot(dataRoot, '2026-09-22T01:00:00Z', '34');
      const index = readIndex(dataRoot);
      expect(index.map(({ date }) => date)).toEqual(['2026-09-21', '2026-09-22']);
      expect(index[0]).toEqual(close[0]);
      // 台銀當日條目僅進索引；前一日收盤快照進入 manifest.history。
      expect(next.manifest.history).toEqual([close[0]]);
      // 晚於最新日期的既有索引存在時，不得回寫較早日期。
      writeFileSync(
        join(dataRoot, 'v3/history-index.json'),
        JSON.stringify([...index, { ...index[1]!, date: '2026-09-23' }]) + '\n',
      );
      const before = readFileSync(join(dataRoot, 'v3/history-index.json'), 'utf8');
      await publishBot(dataRoot, '2026-09-22T09:00:00Z', '35');
      expect(readFileSync(join(dataRoot, 'v3/history-index.json'), 'utf8')).toBe(before);
    } finally {
      rmSync(dataRoot, { recursive: true, force: true });
    }
  });

  it('台銀窗口全空時以當日條目引導，次日恢復只取已收盤日期', async () => {
    const dataRoot = setup('fx-native-bootstrap-');
    try {
      const first = await publishBot(dataRoot, '2026-09-21T01:00:00Z', '32');
      expect(first.manifest.history.map(({ date }) => date)).toEqual(['2026-09-21']);
      expect(() => verifyDataRoot(dataRoot, ['bot'])).not.toThrow();
      const next = await publishBot(dataRoot, '2026-09-22T01:00:00Z', '33');
      expect(next.manifest.history.map(({ date }) => date)).toEqual(['2026-09-21']);
    } finally {
      rmSync(dataRoot, { recursive: true, force: true });
    }
  });

  it('索引保留完整歷史，manifest.history 僅取 30 日窗口', async () => {
    const dataRoot = setup('fx-native-window-');
    try {
      const first = await publishBot(dataRoot, '2026-09-21T01:00:00Z', '32');
      const old = {
        providerId: 'bot',
        date: '2026-08-01',
        snapshot: first.manifest.providers[0]!.snapshot,
      };
      writeFileSync(
        join(dataRoot, 'v3/history-index.json'),
        JSON.stringify([old, ...readIndex(dataRoot)]) + '\n',
      );
      const next = await publishBot(dataRoot, '2026-09-22T01:00:00Z', '32');
      expect(readIndex(dataRoot)).toContainEqual(old);
      expect(next.manifest.history.map(({ date }) => date)).toEqual(['2026-09-21']);
    } finally {
      rmSync(dataRoot, { recursive: true, force: true });
    }
  });

  it('MoneyBox 以首爾掛牌日（updateTime）作為歷史日期', async () => {
    const dataRoot = setup('fx-native-moneybox-');
    try {
      const time = '2026-09-21T15:01:00.000Z'; // 2026-09-22 00:01 KST
      writeLatest(dataRoot, 'providers/moneybox/latest.json', {
        timestamp: time,
        fetchedAt: time,
        updateTime: '2026/09/21 23:59:58',
        base: 'KRW',
        rates: { TWD: { buy: 43, sell: 42 } },
      });
      const result = await publishProviderRelease(dataRoot, 'moneybox', {
        now: new Date('2026-09-21T15:05:00Z'),
      });
      expect(readIndex(dataRoot).map(({ date }) => date)).toEqual(['2026-09-21']);
      expect(
        result.manifest.history.map(({ providerId, date }) => `${providerId}:${date}`),
      ).toEqual(['moneybox:2026-09-21']);
    } finally {
      rmSync(dataRoot, { recursive: true, force: true });
    }
  });
});
