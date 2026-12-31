/**
 * Calculator Feature - Calculator Key Component
 * @file CalculatorKey.tsx
 * @description 計算機單一按鍵元件，支援 Ripple 效果和無障礙功能
 * @see docs/dev/010_calculator_keyboard_feature_spec.md Section 5.1, 7.4
 * @see docs/dev/011_calculator_apple_ux_enhancements.md - Apple UX 增強
 */

import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import type { CalculatorKeyProps } from '../types';
import { lightHaptic, mediumHaptic } from '../utils/haptics';
import { getCalculatorKeyClasses } from '@app/ratewise/utils/classnames';
import { transitions, calculatorKeyVariants } from '../../../config/animations';
import '../styles/calculator-animations.css';

/**
 * 計算機按鍵元件
 * @description 單一按鍵元件，支援數字、運算符、操作鍵
 *
 * @example
 * ```tsx
 * <CalculatorKey
 *   keyDef={{ label: '7', value: '7', type: 'number', ariaLabel: '數字 7' }}
 *   onClick={(value, type) => console.log(value, type)}
 * />
 * ```
 */
export function CalculatorKey({ keyDef, onClick, disabled = false }: CalculatorKeyProps) {
  const { label, value, type, ariaLabel } = keyDef;

  const longPressTimerRef = useRef<number | null>(null);
  const longPressIntervalRef = useRef<number | null>(null);
  const isLongPressActiveRef = useRef(false); // 追蹤是否已進入長按模式

  /**
   * 按鍵樣式映射
   * @description 根據按鍵類型返回對應的 Tailwind CSS 類別
   *
   * 🔄 重構 2026-01-22: 遷移到計算機專用 Design Token 系統 (iOS-inspired)
   * - 數字鍵：calcNumber（深灰背景、白字）
   * - 運算符：calcOperator（橙色背景、白字）- 含等號
   * - 功能鍵：calcFunction（淺灰背景、深色字）- AC, ⌫, %, +/-
   *
   * @see src/utils/classnames.ts - 計算機專用 token 類別
   * @see src/index.css - 6 種風格的 CSS Variables 定義
   * @see Apple Calculator、UX Collective 最佳實踐
   *
   * 🐛 修復：移除 transition-all，避免與 Motion 動畫衝突
   * @see Bug Report 2025-11-19 - 按鈕放大動畫未顯現
   *
   * 🔄 重構 2026-01-23: 分離運算符與等號樣式
   * - 運算符（+, -, ×, ÷）：淺色背景、深色字
   * - 等號（=）：深色背景、淺色字（最高視覺優先）
   */
  const getKeyStyles = (): string => {
    // 數字鍵樣式（淺灰背景、深色字）- 背景級視覺優先
    if (type === 'number' || type === 'decimal') {
      return getCalculatorKeyClasses('calcNumber', { size: 'text-2xl' });
    }

    // 運算符鍵樣式（淺色背景、深色字）- 中等視覺優先級
    if (type === 'operator') {
      return getCalculatorKeyClasses('calcOperator', {
        size: 'text-2xl',
        customClass: 'calculator-key--operator',
      });
    }

    // 清除鍵樣式（淺灰背景、深色字）- iOS 標準
    if (value === 'clear') {
      return getCalculatorKeyClasses('calcFunction', { size: 'text-lg' });
    }

    // 刪除鍵樣式（淺灰背景、深色字）- iOS 標準
    if (value === 'backspace') {
      return getCalculatorKeyClasses('calcFunction', { size: 'text-lg' });
    }

    // 功能鍵樣式（%, +/-）- 淺灰背景、深色字
    if (value === 'percent' || value === 'negate') {
      return getCalculatorKeyClasses('calcFunction', { size: 'text-lg' });
    }

    // 等號鍵樣式（=）- 深色背景、淺色字（最高視覺優先級）
    if (value === 'calculate') {
      return getCalculatorKeyClasses('calcEquals', {
        size: 'text-2xl',
        customClass: 'calculator-key--equals',
      });
    }

    // 基礎樣式（應該不會到達這裡）
    return 'calculator-key relative h-16 rounded-xl font-semibold select-none overflow-hidden';
  };

  // 原生 click 是唯一的單次啟用路徑，鍵盤、觸控與輔助技術共用。
  // 長按刪除只在按住期間重複，放開後忽略緊接著的指標 click。
  const stopRepeat = () => {
    if (longPressTimerRef.current !== null) clearTimeout(longPressTimerRef.current);
    if (longPressIntervalRef.current !== null) clearInterval(longPressIntervalRef.current);
    longPressTimerRef.current = null;
    longPressIntervalRef.current = null;
  };
  useEffect(() => stopRepeat, []);

  const startRepeat = () => {
    stopRepeat();
    isLongPressActiveRef.current = false;
    const remove = () => {
      lightHaptic();
      onClick(value);
    };
    longPressTimerRef.current = window.setTimeout(() => {
      isLongPressActiveRef.current = true;
      remove();
      longPressIntervalRef.current = window.setInterval(remove, 150);
    }, 500);
  };
  const isBackspace = value === 'backspace';

  return (
    <motion.button
      type="button"
      className={getKeyStyles()}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        if (event.pointerType === 'mouse') event.preventDefault();
        if (isBackspace) startRepeat();
      }}
      onPointerUp={isBackspace ? stopRepeat : undefined}
      onPointerLeave={isBackspace ? stopRepeat : undefined}
      onPointerCancel={isBackspace ? stopRepeat : undefined}
      onClick={(event) => {
        if (event.detail > 0 && isLongPressActiveRef.current) return;
        if (value === 'calculate' || value === 'clear') mediumHaptic();
        else lightHaptic();
        onClick(value);
      }}
      disabled={disabled}
      aria-label={ariaLabel}
      whileTap={calculatorKeyVariants.tap}
      whileHover={calculatorKeyVariants.hover}
      transition={transitions.spring}
    >
      <span className="relative z-10">{label}</span>
      {disabled && <div className="absolute inset-0 bg-neutral-darker/50 cursor-not-allowed" />}
    </motion.button>
  );
}
