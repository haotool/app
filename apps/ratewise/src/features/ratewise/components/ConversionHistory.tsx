/**
 * ConversionHistory Component - Conversion History List
 * 轉換歷史記錄組件 - 轉換歷史列表
 *
 * @description ParkKeeper styled conversion history list component.
 *              Click on flag area (left) to quickly reconvert with the same currencies.
 *              Click on result area (right) to copy conversion result.
 *              ParkKeeper 風格的轉換歷史列表組件。
 *              點擊國旗區域（左側）可快速帶入相同貨幣進行換算。
 *              點擊結果區域（右側）可複製轉換結果。
 * @version 4.0.0
 */

import { ArrowRight, Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCallback } from 'react';
import type { ConversionHistoryEntry } from '../types';
import { copyToClipboard, formatConversionForCopy } from '../../../utils/clipboard';
import { useToast } from '../../../components/Toast';
import { CURRENCY_DEFINITIONS } from '../constants';
import { categorizeHistoryEntry } from '../../../stores/converterStore';
import { formatAmountDisplay } from '../../../utils/currencyFormatter';
import { getRelativeTimeString } from '../../../utils/timeFormatter';

/**
 * Props for ConversionHistory component
 * ConversionHistory 組件的屬性
 */
interface ConversionHistoryProps {
  /** Array of conversion history entries / 轉換歷史記錄陣列 */
  history: ConversionHistoryEntry[];
  /** Callback to reconvert / 按下重新轉換時的回調 */
  onReconvert?: (entry: ConversionHistoryEntry) => void;
}

export const ConversionHistory = ({ history, onReconvert }: ConversionHistoryProps) => {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const getCategoryLabel = useCallback(
    (entry: ConversionHistoryEntry): string | null => {
      const category = categorizeHistoryEntry(entry);
      if (category === 'legacy') return null;
      return t(`conversionHistory.categories.${category}`);
    },
    [t],
  );

  /**
   * Copy conversion result to clipboard
   * 複製轉換結果到剪貼簿
   *
   * @param entry - Conversion history entry to copy / 要複製的轉換歷史記錄
   */
  const handleCopy = useCallback(
    async (entry: ConversionHistoryEntry) => {
      const text = formatConversionForCopy(entry);
      const success = await copyToClipboard(text);
      if (success) {
        showToast(t('common.copied'), 'success');
      } else {
        showToast(t('conversionHistory.copyFailed'), 'error');
      }
    },
    [showToast, t],
  );

  /**
   * Handle keyboard events for accessibility (Enter to copy, Shift+Enter to reconvert)
   * 處理鍵盤事件以支援無障礙（Enter 複製，Shift+Enter 重新轉換）
   *
   * @param event - Keyboard event / 鍵盤事件
   * @param entry - Conversion history entry / 轉換歷史記錄
   */
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>, entry: ConversionHistoryEntry) => {
      // 子按鈕自行處理鍵盤啟用，群組快捷鍵只在整張卡片取得焦點時生效。
      if (event.target !== event.currentTarget || event.repeat) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        if (event.shiftKey) {
          onReconvert?.(entry);
        } else {
          void handleCopy(entry);
        }
      } else if (event.key === ' ') {
        event.preventDefault();
        void handleCopy(entry);
      }
    },
    [handleCopy, onReconvert],
  );

  if (history.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {history.map((item, index) => {
        const categoryLabel = getCategoryLabel(item);
        return (
          <div
            key={`${index}-${item.timestamp}`}
            onKeyDown={(e) => handleKeyDown(e, item)}
            role="group"
            tabIndex={0}
            className="fx-record card p-4 flex items-center gap-3 group transition-colors duration-200
                     hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/30"
            aria-label={t('conversionHistory.entryAriaLabel', {
              from: item.from,
              to: item.to,
              amount: formatAmountDisplay(item.amount, item.from),
              result: formatAmountDisplay(item.result, item.to),
            })}
          >
            <button
              type="button"
              onClick={() => onReconvert?.(item)}
              className="fx-record-replay transition-all"
              aria-label={t('conversionHistory.reconvertAriaLabel', {
                from: item.from,
                to: item.to,
              })}
            >
              <span aria-hidden="true">
                {CURRENCY_DEFINITIONS[item.from]?.flag}
                {CURRENCY_DEFINITIONS[item.to]?.flag}
              </span>
              {t('favorites.reconvert')}
            </button>
            <button
              type="button"
              onClick={() => void handleCopy(item)}
              className="fx-record-copy"
              title={t('conversionHistory.copyAriaLabel')}
            >
              <span className="fx-record-info">
                <span className="fx-record-amounts">
                  <span>
                    <span className="text-text">{formatAmountDisplay(item.amount, item.from)}</span>{' '}
                    {item.from}
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                  <span>
                    <span className="text-primary">
                      {formatAmountDisplay(item.result, item.to)}
                    </span>{' '}
                    {item.to}
                  </span>
                </span>
                <span className="fx-record-time">
                  {getRelativeTimeString(item.timestamp, i18n?.resolvedLanguage)}
                  {categoryLabel ? ` · ${categoryLabel}` : ''}
                </span>
              </span>
              <span className="fx-record-action">
                <Copy size={16} aria-hidden="true" />
                <span>{t('common.copy')}</span>
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
