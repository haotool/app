import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { SingleConverter } from '../SingleConverter';
import type { CurrencyCode } from '../../types';
import * as fxSnapshotService from '../../../../services/fxSnapshotService';
import { boardQuote } from '../../../../__tests__/helpers/fxFixtures';
import { TREND_CHART_DEFER_MS } from '../../../../config/performance';

// v3 歷史只經 fxSnapshotService 讀取已驗證 release。
vi.mock('../../../../services/fxSnapshotService', () => ({
  fetchFxHistory: vi.fn(),
}));

// Mock lightweight-charts
vi.mock('lightweight-charts', () => ({
  createChart: vi.fn(() => ({
    addSeries: vi.fn(() => ({
      setData: vi.fn(),
      applyOptions: vi.fn(),
    })),
    timeScale: vi.fn(() => ({
      fitContent: vi.fn(),
      applyOptions: vi.fn(),
    })),
    priceScale: vi.fn(() => ({
      applyOptions: vi.fn(),
    })),
    applyOptions: vi.fn(),
    subscribeCrosshairMove: vi.fn(),
    unsubscribeCrosshairMove: vi.fn(),
    remove: vi.fn(),
    resize: vi.fn(),
  })),
  ColorType: {
    Solid: 'solid',
    VerticalGradient: 'gradient',
  },
  CrosshairMode: {
    Normal: 0,
    Magnet: 1,
  },
  TrackingModeExitMode: {
    OnTouchEnd: 0,
    OnNextTap: 1,
  },
  LineStyle: {
    Solid: 0,
    Dotted: 1,
    Dashed: 2,
    LargeDashed: 3,
    SparseDotted: 4,
  },
  AreaSeries: 'AreaSeries',
}));

describe('SingleConverter - 趨勢圖載入測試', () => {
  const twdUsdQuote = boardQuote('TWD', 'USD', '0.0316');
  const history = [
    { date: '2025-11-27', rate: '0.0317' },
    { date: '2025-11-28', rate: '0.0316' },
  ];

  const mockProps = {
    fromCurrency: 'TWD' as CurrencyCode,
    toCurrency: 'USD' as CurrencyCode,
    fromAmount: '1000',
    toAmount: '31.58',
    fxQuote: twdUsdQuote,
    rateType: 'spot' as const,
    onFromCurrencyChange: vi.fn(),
    onToCurrencyChange: vi.fn(),
    onFromAmountChange: vi.fn(),
    onToAmountChange: vi.fn(),
    onQuickAmount: vi.fn(),
    onSwapCurrencies: vi.fn(),
    onAddToHistory: vi.fn(),
    onRateTypeChange: vi.fn(),
  };

  const flush = () =>
    act(async () => {
      await vi.runAllTimersAsync();
    });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    Object.defineProperty(navigator, 'vibrate', {
      value: vi.fn(),
      writable: true,
      configurable: true,
    });
    global.ResizeObserver = vi.fn().mockImplementation(() => ({
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    })) as unknown as typeof ResizeObserver;
    vi.mocked(fxSnapshotService.fetchFxHistory).mockResolvedValue(history as never);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('歷史數據載入', () => {
    it('走勢變化對應實際首尾日期，切換報價時不顯示舊序列數值', async () => {
      const { rerender } = render(<SingleConverter {...mockProps} />);
      await flush();
      expect(screen.getByTestId('fx-trend-range')).toHaveTextContent('11/27');
      expect(screen.getByTestId('fx-trend-range')).toHaveTextContent('11/28');
      expect(screen.getByTestId('fx-trend-range')).toHaveTextContent('-0.32%');
      rerender(<SingleConverter {...mockProps} rateMode="mid" />);
      expect(screen.queryByTestId('fx-trend-range')).not.toBeInTheDocument();
    });
    it('掛載後依報價序列與匯率模式載入歷史', async () => {
      render(<SingleConverter {...mockProps} rateMode="mid" />);
      await flush();

      expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledWith(
        twdUsdQuote.quoteSeriesId,
        'mid',
      );
    });

    it('換錢所報價同樣載入其報價序列歷史', async () => {
      const moneyboxQuote = boardQuote('TWD', 'KRW', '44.8', {
        providerId: 'moneybox',
        serviceCountry: 'KR',
        branchId: 'myeongdong',
      });

      render(
        <SingleConverter
          {...mockProps}
          toCurrency="KRW"
          rateType="cash"
          rateSource="exchange-shop"
          hasExchangeShop
          fxQuote={moneyboxQuote}
          onRateSourceChange={vi.fn()}
        />,
      );
      await flush();

      expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledWith(
        moneyboxQuote.quoteSeriesId,
        'auto',
      );
    });

    it('趨勢歷史請求延遲至瀏覽器空閒時才觸發', () => {
      render(<SingleConverter {...mockProps} />);

      if (TREND_CHART_DEFER_MS > 0) {
        vi.advanceTimersByTime(TREND_CHART_DEFER_MS - 1);
      }
      expect(fxSnapshotService.fetchFxHistory).not.toHaveBeenCalled();
    });

    it('歷史載入失敗時不影響換算介面', async () => {
      vi.mocked(fxSnapshotService.fetchFxHistory).mockRejectedValue(new Error('Network error'));

      render(<SingleConverter {...mockProps} />);
      await flush();

      expect(screen.getByText('轉換金額')).toBeInTheDocument();
      expect(screen.queryByTestId('mini-trend-chart')).not.toBeInTheDocument();
    });

    it('未傳入報價時顯示骨架且不請求歷史', async () => {
      render(<SingleConverter {...mockProps} fxQuote={undefined} />);
      await flush();

      expect(fxSnapshotService.fetchFxHistory).not.toHaveBeenCalled();
      expect(screen.getByTestId('trend-chart-skeleton')).toBeInTheDocument();
    });
  });

  describe('重新載入時機', () => {
    it('背景分頁回到前景且本地日期已變更時重新載入', async () => {
      vi.setSystemTime(new Date('2026-04-29T12:00:00'));
      render(<SingleConverter {...mockProps} />);
      await flush();
      const initialCallCount = vi.mocked(fxSnapshotService.fetchFxHistory).mock.calls.length;

      vi.setSystemTime(new Date('2026-05-01T12:00:00'));
      await act(async () => {
        window.dispatchEvent(new Event('focus'));
        await vi.runAllTimersAsync();
      });

      expect(vi.mocked(fxSnapshotService.fetchFxHistory).mock.calls.length).toBeGreaterThan(
        initialCallCount,
      );
    });

    it('報價改變（幣別變更）時重新載入', async () => {
      const { rerender } = render(<SingleConverter {...mockProps} />);
      await flush();
      const initialCallCount = vi.mocked(fxSnapshotService.fetchFxHistory).mock.calls.length;

      const eurQuote = boardQuote('EUR', 'USD', '1.16');
      rerender(<SingleConverter {...mockProps} fromCurrency="EUR" fxQuote={eurQuote} />);
      await flush();

      expect(vi.mocked(fxSnapshotService.fetchFxHistory).mock.calls.length).toBeGreaterThan(
        initialCallCount,
      );
      expect(fxSnapshotService.fetchFxHistory).toHaveBeenLastCalledWith(
        eurQuote.quoteSeriesId,
        'auto',
      );
    });
  });

  describe('ErrorBoundary 處理', () => {
    it('趨勢區塊包在 ErrorBoundary 內仍正常渲染', async () => {
      vi.mocked(fxSnapshotService.fetchFxHistory).mockResolvedValue([]);
      render(<SingleConverter {...mockProps} />);
      await flush();

      expect(screen.getByText('轉換金額')).toBeInTheDocument();
    });
  });
});
