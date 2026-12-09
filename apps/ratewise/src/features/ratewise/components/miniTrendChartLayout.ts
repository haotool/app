/**
 * 將 tooltip 中心 x 夾在 viewport 內，確保首尾資料點的 tooltip 完整可見。
 */
export function clampTooltipCenterX(
  x: number,
  tooltipWidth: number,
  viewportWidth: number,
  margin = 8,
): number {
  const halfWidth = tooltipWidth / 2;
  const min = halfWidth + margin;
  const max = viewportWidth - halfWidth - margin;
  if (max < min) return viewportWidth / 2;
  return Math.min(Math.max(x, min), max);
}
