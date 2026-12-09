import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { SingleConverter } from '../SingleConverter';
import type { CurrencyCode } from '../../types';
import * as fxSnapshotService from '../../../../services/fxSnapshotService';
import { boardEstimate, boardQuote } from '../../../../__tests__/helpers/fxFixtures';

vi.mock('../../../../config/performance', () => ({
  TREND_CHART_DEFER_MS: 1,
  TREND_CHART_IDLE_TIMEOUT_MS: 1,
  ANALYTICS_INIT_DELAY_MS: 1,
  ANALYTICS_IDLE_TIMEOUT_MS: 1,
  PWA_STORAGE_INIT_DELAY_MS: 1,
  PWA_STORAGE_IDLE_TIMEOUT_MS: 1,
}));

// v3 歷史只經 fxSnapshotService 讀取已驗證 release。
vi.mock('../../../../services/fxSnapshotService', () => ({
  fetchFxHistory: vi.fn(),
}));

// Mock lightweight-charts
// Based on TradingView's official testing strategy: E2E tests for canvas rendering
// Unit tests only verify component logic without actual chart rendering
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

describe('SingleConverter - 趨勢圖整合測試', () => {
  const flushDeferredTrendLoad = async () => {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  };

  const twdUsdQuote = boardQuote('TWD', 'USD', '0.0322');
  const history = [
    { date: '2025-10-14', rate: '0.0322' },
    { date: '2025-10-15', rate: '0.0321' },
    { date: '2025-10-16', rate: '0.0320' },
  ];

  const mockProps = {
    fromCurrency: 'TWD' as CurrencyCode,
    toCurrency: 'USD' as CurrencyCode,
    fromAmount: '1000',
    toAmount: '32.23',
    fxQuote: twdUsdQuote,
    fxEstimate: boardEstimate('TWD', 'USD', '0.0322'),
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

  beforeEach(() => {
    vi.clearAllMocks();
    global.ResizeObserver = vi.fn().mockImplementation(() => ({
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    })) as unknown as typeof ResizeObserver;
    vi.mocked(fxSnapshotService.fetchFxHistory).mockResolvedValue(history as never);
  });

  describe('歷史匯率自動載入', () => {
    it('應在組件掛載時依報價序列載入已驗證歷史', async () => {
      render(<SingleConverter {...mockProps} />);
      await flushDeferredTrendLoad();

      await waitFor(() => {
        expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledWith(
          twdUsdQuote.quoteSeriesId,
          'auto',
        );
      });
    });

    it('應在載入失敗時優雅處理（不崩潰）', async () => {
      vi.mocked(fxSnapshotService.fetchFxHistory).mockRejectedValue(new Error('Network error'));

      expect(() => render(<SingleConverter {...mockProps} />)).not.toThrow();
      await flushDeferredTrendLoad();

      await waitFor(() => expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalled());
      expect(screen.queryByTestId('mini-trend-chart')).not.toBeInTheDocument();
      // 載入失敗與無歷史分開提示
      expect(
        await screen.findByText('歷史資料暫時無法載入，請稍後下拉重新整理。'),
      ).toBeInTheDocument();
      expect(screen.queryByText('尚無此方向的可驗證歷史。')).not.toBeInTheDocument();
    });

    it('無可用報價時不請求歷史', async () => {
      render(<SingleConverter {...mockProps} fxQuote={null} />);
      await flushDeferredTrendLoad();

      expect(fxSnapshotService.fetchFxHistory).not.toHaveBeenCalled();
      expect(screen.getByText('尚無此方向的可驗證歷史。')).toBeInTheDocument();
    });
  });

  describe('趨勢圖呈現狀態', () => {
    it('在取得歷史數據後會渲染迷你趨勢圖', async () => {
      render(<SingleConverter {...mockProps} />);
      await flushDeferredTrendLoad();

      await waitFor(() => expect(screen.getByTestId('mini-trend-chart')).toBeInTheDocument(), {
        timeout: 10000,
      });
    }, 15000);

    it('歷史資料為空時顯示無歷史提示且不渲染迷你趨勢圖', async () => {
      vi.mocked(fxSnapshotService.fetchFxHistory).mockResolvedValue([]);

      render(<SingleConverter {...mockProps} />);
      await flushDeferredTrendLoad();

      await waitFor(() => expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalled());
      expect(screen.getByText('尚無此方向的可驗證歷史。')).toBeInTheDocument();
      expect(screen.queryByTestId('mini-trend-chart')).not.toBeInTheDocument();
    });

    it('歷史含缺值時不連線並揭露原因', async () => {
      vi.mocked(fxSnapshotService.fetchFxHistory).mockResolvedValue([
        { date: '2025-10-14', rate: '0.0322' },
        { date: '2025-10-15', rate: null },
      ] as never);

      render(<SingleConverter {...mockProps} />);
      await flushDeferredTrendLoad();

      await waitFor(() => expect(screen.getByText('歷史含缺值，暫不連線。')).toBeInTheDocument());
      expect(screen.queryByTestId('mini-trend-chart')).not.toBeInTheDocument();
    });
  });

  describe('貨幣交換時趨勢圖自動更新', () => {
    it('應該在交換幣別後重新載入趨勢圖數據', async () => {
      const onSwapCurrencies = vi.fn();
      const { rerender } = render(
        <SingleConverter {...mockProps} onSwapCurrencies={onSwapCurrencies} />,
      );
      await flushDeferredTrendLoad();
      await waitFor(() => expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledTimes(1));

      fireEvent.click(screen.getByLabelText('交換幣別'));
      expect(onSwapCurrencies).toHaveBeenCalled();

      const usdTwdQuote = boardQuote('USD', 'TWD', '31.05');
      rerender(
        <SingleConverter
          {...mockProps}
          fromCurrency="USD"
          toCurrency="TWD"
          fxQuote={usdTwdQuote}
          fxEstimate={boardEstimate('USD', 'TWD', '31.05')}
          onSwapCurrencies={onSwapCurrencies}
        />,
      );
      await flushDeferredTrendLoad();

      await waitFor(() => {
        expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledTimes(2);
        expect(fxSnapshotService.fetchFxHistory).toHaveBeenLastCalledWith(
          usdTwdQuote.quoteSeriesId,
          'auto',
        );
      });
    });

    it('應該在貨幣改變時顯示新的匯率並重新載入趨勢', async () => {
      const { rerender } = render(<SingleConverter {...mockProps} />);
      await flushDeferredTrendLoad();
      await waitFor(() => expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledTimes(1));
      expect(screen.getByText(/1 USD =/)).toBeInTheDocument();

      rerender(
        <SingleConverter
          {...mockProps}
          toCurrency="EUR"
          fxQuote={boardQuote('TWD', 'EUR', '0.0277')}
          fxEstimate={boardEstimate('TWD', 'EUR', '0.0277')}
        />,
      );
      await flushDeferredTrendLoad();

      await waitFor(() => expect(screen.getByText(/1 EUR =/)).toBeInTheDocument());
      expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledTimes(2);
    });
  });

  describe('無需刷新頁面的自動更新機制', () => {
    it('試算匯率更新時即時顯示，同一報價序列不重新載入歷史', async () => {
      const { rerender } = render(<SingleConverter {...mockProps} />);
      await flushDeferredTrendLoad();
      await waitFor(() => expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledTimes(1));

      rerender(
        <SingleConverter {...mockProps} fxEstimate={boardEstimate('TWD', 'USD', '0.031746032')} />,
      );

      expect(screen.getByText(/31.5000/)).toBeInTheDocument();
      expect(fxSnapshotService.fetchFxHistory).toHaveBeenCalledTimes(1);
    });
  });
});
