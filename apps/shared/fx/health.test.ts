import { describe, expect, it } from 'vitest';
import { isValidHeartbeat, nextHeartbeat, overallHealth, providerHealth } from './health.mjs';

const NOW = '2026-12-09T04:00:00Z';
const ok = { checkStatus: 'ok', lastSuccessfulCheckAt: '2026-12-09T01:00:00Z' };
const beat = (minutesAgo: number, lastCheckStatus: 'ok' | 'failed' = 'ok') => ({
  providerId: 'bot',
  lastAttemptAt: new Date(Date.parse(NOW) - minutesAgo * 60000).toISOString(),
  lastCheckStatus,
  lastSuccessfulCheckAt: new Date(Date.parse(NOW) - minutesAgo * 60000).toISOString(),
});

describe('provider health（與報價 freshness 分離）', () => {
  it('release 未變但心跳正常時為 healthy；lastChangedAt 取 manifest、檢查時間取心跳', () => {
    const health = providerHealth({
      providerId: 'bot',
      manifestProvider: ok,
      heartbeat: beat(4),
      now: NOW,
    });
    expect(health).toMatchObject({ state: 'healthy', lastChangedAt: ok.lastSuccessfulCheckAt });
    expect(health.lastSuccessfulCheckAt).toBe(beat(4).lastSuccessfulCheckAt);
  });

  it('超過門檻為 delayed；最近檢查失敗為 degraded；無快照為 unavailable；無心跳為 unknown', () => {
    expect(
      providerHealth({ providerId: 'bot', manifestProvider: ok, heartbeat: beat(21), now: NOW })
        .state,
    ).toBe('delayed');
    expect(
      providerHealth({
        providerId: 'moneybox',
        manifestProvider: ok,
        heartbeat: { ...beat(300), providerId: 'moneybox' },
        now: NOW,
      }).state,
    ).toBe('healthy');
    expect(
      providerHealth({
        providerId: 'bot',
        manifestProvider: ok,
        heartbeat: { ...beat(3, 'failed'), lastSuccessfulCheckAt: beat(10).lastSuccessfulCheckAt },
        now: NOW,
      }).state,
    ).toBe('degraded');
    expect(providerHealth({ providerId: 'bot', heartbeat: beat(1), now: NOW }).state).toBe(
      'unavailable',
    );
    expect(providerHealth({ providerId: 'bot', manifestProvider: ok, now: NOW }).state).toBe(
      'unknown',
    );
  });

  it('整體狀態取最嚴重者', () => {
    expect(overallHealth(['healthy', 'delayed', 'unknown'])).toBe('delayed');
    expect(overallHealth([])).toBe('unavailable');
  });
});

describe('heartbeat', () => {
  it('失敗時保留上次成功時間，且不影響其他 provider', () => {
    const first = nextHeartbeat(null, {
      providerId: 'moneybox',
      now: '2026-12-09T00:00:00Z',
      ok: true,
    });
    const second = nextHeartbeat(first, {
      providerId: 'bot',
      now: '2026-12-09T00:05:00Z',
      ok: true,
    });
    const failed = nextHeartbeat(second, {
      providerId: 'bot',
      now: '2026-12-09T00:10:00Z',
      ok: false,
    });
    expect(failed.providers.map((p) => p.providerId)).toEqual(['bot', 'moneybox']);
    expect(failed.providers[0]).toEqual({
      providerId: 'bot',
      lastAttemptAt: '2026-12-09T00:10:00Z',
      lastCheckStatus: 'failed',
      lastSuccessfulCheckAt: '2026-12-09T00:05:00Z',
    });
    expect(isValidHeartbeat(failed)).toBe(true);
  });

  it('拒絕格式不符的心跳', () => {
    expect(isValidHeartbeat({ schemaVersion: '1', providers: [{ providerId: 'BOT' }] })).toBe(
      false,
    );
    expect(isValidHeartbeat({ schemaVersion: '2', providers: [] })).toBe(false);
  });
});
