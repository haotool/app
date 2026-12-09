/**
 * 貨幣格式化工具函數
 * 使用瀏覽器原生 Intl.NumberFormat API
 * 符合 ISO 4217 國際貨幣標準
 *
 * @module currencyFormatter
 * @created 2025-11-05T00:20:00+08:00
 */

import { CURRENCY_DEFINITIONS } from '../features/ratewise/constants';
import type { CurrencyCode } from '../features/ratewise/types';

/**
 * 格式化貨幣數字（用於顯示）
 * 自動處理小數位數和千位分隔符
 *
 * @param value - 數值
 * @param currencyCode - ISO 4217 貨幣代碼
 * @returns 格式化後的字串（不含貨幣符號）
 *
 * @example
 * formatCurrency(1234.567, 'USD') // "1,234.57"
 * formatCurrency(1234.567, 'JPY') // "1,235"
 * formatCurrency(1234.567, 'TWD') // "1,235"
 */
export function formatCurrency(value: number, currencyCode: CurrencyCode): string {
  if (!Number.isFinite(value)) return '0';
  const decimals = getCurrencyDecimalPlaces(currencyCode);
  // 以 decimal style 搭配顯示 SSOT 位數，避免 currency style 移除代碼後殘留空白（如負數 "- 5.00"）。
  return value.toLocaleString('zh-TW', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * 格式化匯率顯示（保留 4 位小數）
 *
 * @param value - 匯率數值
 * @returns 格式化後的字串
 *
 * @example
 * formatExchangeRate(30.9123) // "30.9123"
 * formatExchangeRate(0.2061) // "0.2061"
 */
export function formatExchangeRate(value: number): string {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return '0.0000';
  }

  return value.toLocaleString('zh-TW', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  });
}

/**
 * 顯示用單位匯率（v3 的 decimal string 最多 12 位小數，直接顯示會難以閱讀）。
 * 約 4 位有效數字：>=100 取 2 位小數、>=1 取 4 位、<1 依量級補足（上限 8 位），並去除多餘的 0。
 * 僅用於顯示，換算一律使用完整精度。
 *
 * @example
 * formatUnitRateDisplay('4.7906976744') // "4.7907"
 * formatUnitRateDisplay('735.714285714292') // "735.71"
 * formatUnitRateDisplay('0.030518518529') // "0.03052"
 */
export function formatUnitRateDisplay(rate: string | number): string {
  const value = Number(rate);
  if (!Number.isFinite(value) || value <= 0) return String(rate);
  const decimals =
    value >= 100 ? 2 : value >= 1 ? 4 : Math.min(8, Math.max(4, 3 - Math.floor(Math.log10(value))));
  return value.toLocaleString('zh-TW', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

/**
 * 取得貨幣的顯示小數位數（SSOT：CURRENCY_DEFINITIONS.decimals，採現鈔實務位數）。
 * 換算精度另由 @app/shared/fx MINOR_UNITS 決定，此處僅影響顯示。
 */
export function getCurrencyDecimalPlaces(currencyCode: CurrencyCode): number {
  return CURRENCY_DEFINITIONS[currencyCode]?.decimals ?? 2;
}

/**
 * 格式化金額顯示（用於 input value 顯示，包含千位分隔符）
 *
 * @param value - 數值或字串
 * @param currencyCode - 貨幣代碼
 * @returns 格式化後的字串（包含千位分隔符）
 */
export function formatAmountDisplay(value: string | number, currencyCode: CurrencyCode): string {
  if (value === null || value === undefined) return '';

  if (typeof value === 'string') {
    if (value.trim() === '') return '';

    const numValue = parseFloat(value);
    if (!Number.isFinite(numValue) || Number.isNaN(numValue)) {
      return value;
    }

    return formatCurrency(numValue, currencyCode);
  }

  if (!Number.isFinite(value) || Number.isNaN(value)) return '';

  return formatCurrency(value, currencyCode);
}
