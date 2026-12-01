/**
 * Production Lighthouse 漂移比較邏輯（可單元測試）。
 * 有相對值時，退化與絕對波動須同時超過門檻。TBT 可從零基準比較絕對波動。
 */

export const DRIFT_ABSOLUTE_TOLERANCE = {
  performanceScore: 1,
  lcpMs: 500,
  tbtMs: 30,
  cls: 0.01,
};

export function readLighthouseTbt(report) {
  const value = report?.audits?.['total-blocking-time']?.numericValue;
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function safeRound(value, digits = 2) {
  return Number.isFinite(value) ? Number(value.toFixed(digits)) : null;
}

export function compareDirection(
  current,
  baseline,
  direction,
  absoluteTolerance = 0,
  driftPercent = 5,
  { compareZeroBaseline = false } = {},
) {
  if (
    !Number.isFinite(current) ||
    !Number.isFinite(baseline) ||
    (baseline === 0 && !compareZeroBaseline)
  ) {
    return { changed: 0, absoluteChanged: 0, exceed: false };
  }

  const absoluteChanged = direction === 'higherBetter' ? baseline - current : current - baseline;
  const changed = baseline === 0 ? null : (absoluteChanged / baseline) * 100;
  return {
    changed: safeRound(changed, 2),
    absoluteChanged: safeRound(absoluteChanged, 2),
    exceed: absoluteChanged > absoluteTolerance && (changed === null || changed > driftPercent),
  };
}

export function isHardThresholdBreached(value, { direction, threshold }) {
  if (!Number.isFinite(value)) {
    return false;
  }
  if (direction === 'higherBetter') {
    return value < threshold;
  }
  return value > threshold;
}
