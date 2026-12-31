// 匯率資料來源健康度 SSOT：與報價新鮮度（freshness，依來源發布時間）分離。
// 健康度只回答「系統是否仍在正常檢查上游」，依心跳（每次排程檢查都會寫入）判斷。

/** 預期檢查間隔與延遲門檻（分鐘）。台銀由 Cloudflare Cron 每 5 分鐘觸發；MoneyBox 依上游 max-age 每 4 小時。 */
export const FX_PROVIDER_CHECK_POLICY = Object.freeze({
  bot: Object.freeze({ intervalMinutes: 5, delayedAfterMinutes: 20 }),
  moneybox: Object.freeze({ intervalMinutes: 240, delayedAfterMinutes: 480 }),
});
/** 心跳檔位置（孤兒分支 fx-status，由 scripts/publish-fx-status.mjs 寫入）。 */
export const FX_STATUS_HEARTBEAT_URL =
  'https://raw.githubusercontent.com/haotool/app/fx-status/status.json';

const DEFAULT_POLICY = Object.freeze({ intervalMinutes: 60, delayedAfterMinutes: 180 });

export const FX_HEALTH_STATES = Object.freeze([
  'healthy',
  'delayed',
  'degraded',
  'unavailable',
  'unknown',
]);
const SEVERITY = { healthy: 0, unknown: 1, delayed: 2, degraded: 3, unavailable: 4 };

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const PROVIDER_ID = /^[a-z0-9-]{1,64}$/;

/** 心跳檔結構驗證（上游可變檔案，不可信任）。 */
export function isValidHeartbeat(value) {
  if (!value || typeof value !== 'object' || value.schemaVersion !== '1') return false;
  if (!Array.isArray(value.providers) || value.providers.length > 100) return false;
  return value.providers.every(
    (entry) =>
      entry &&
      PROVIDER_ID.test(entry.providerId) &&
      (entry.lastObservedPublishedAt === undefined ||
        (ISO.test(entry.lastObservedPublishedAt) &&
          Number.isFinite(Date.parse(entry.lastObservedPublishedAt)))) &&
      ISO.test(entry.lastAttemptAt) &&
      (entry.lastSuccessfulCheckAt === null || ISO.test(entry.lastSuccessfulCheckAt)) &&
      (entry.lastCheckStatus === 'ok' || entry.lastCheckStatus === 'failed'),
  );
}

/** 依本次檢查結果更新心跳（純函式；不動到其他 provider）。 */
export function nextHeartbeat(previous, { providerId, now, ok, observedAt }) {
  const providers = isValidHeartbeat(previous) ? previous.providers : [];
  const prior = providers.find((entry) => entry.providerId === providerId);
  // 同價不改寫 latest.json；已驗證的新掛牌時間仍須保留，防止下次接納倒退資料。
  const last = prior?.lastObservedPublishedAt;
  const latest =
    ok && observedAt && (!last || Date.parse(observedAt) > Date.parse(last)) ? observedAt : last;
  const entry = {
    ...(latest ? { lastObservedPublishedAt: latest } : {}),
    providerId,
    lastAttemptAt: now,
    lastCheckStatus: ok ? 'ok' : 'failed',
    lastSuccessfulCheckAt: ok ? now : (prior?.lastSuccessfulCheckAt ?? null),
  };
  return {
    schemaVersion: '1',
    providers: [...providers.filter((p) => p.providerId !== providerId), entry].sort((a, b) =>
      a.providerId < b.providerId ? -1 : 1,
    ),
  };
}

const minutesSince = (iso, now) => (Date.parse(now) - Date.parse(iso)) / 60000;

/**
 * 單一 provider 健康度。
 * - unavailable：release 中沒有這個 provider 的有效快照。
 * - degraded：最近一次檢查失敗，對外仍提供最後有效資料。
 * - delayed：最近成功檢查超過門檻（排程停擺或上游長期失敗）。
 * - unknown：沒有心跳可判斷。
 */
export function providerHealth({ providerId, manifestProvider, heartbeat, now }) {
  const policy = FX_PROVIDER_CHECK_POLICY[providerId] ?? DEFAULT_POLICY;
  const base = {
    providerId,
    expectedCheckIntervalMinutes: policy.intervalMinutes,
    delayedAfterMinutes: policy.delayedAfterMinutes,
    checkStatus: manifestProvider?.checkStatus ?? null,
    lastChangedAt: manifestProvider?.lastSuccessfulCheckAt ?? null,
    lastAttemptAt: heartbeat?.lastAttemptAt ?? null,
    lastSuccessfulCheckAt: heartbeat?.lastSuccessfulCheckAt ?? null,
  };
  if (!manifestProvider) return { ...base, state: 'unavailable' };
  if (!heartbeat) return { ...base, state: 'unknown' };
  if (
    !heartbeat.lastSuccessfulCheckAt ||
    minutesSince(heartbeat.lastSuccessfulCheckAt, now) > policy.delayedAfterMinutes
  ) {
    return { ...base, state: 'delayed' };
  }
  if (heartbeat.lastCheckStatus === 'failed' || manifestProvider.checkStatus !== 'ok') {
    return { ...base, state: 'degraded' };
  }
  return { ...base, state: 'healthy' };
}

/** 整體狀態取最嚴重者；沒有任何 provider 時為 unavailable。 */
export function overallHealth(states) {
  if (!states.length) return 'unavailable';
  return states.reduce((worst, state) => (SEVERITY[state] > SEVERITY[worst] ? state : worst));
}
