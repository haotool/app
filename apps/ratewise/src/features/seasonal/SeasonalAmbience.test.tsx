import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import SeasonalAmbience from './SeasonalAmbience';
import { CHRISTMAS_AMBIENCES, type ChristmasAmbience } from './season';

const holiday = CHRISTMAS_AMBIENCES[CHRISTMAS_AMBIENCES.length - 1]!;
const allLayers: ChristmasAmbience = { ...holiday, layers: ['snow', 'sparkle', 'lights', 'frost'] };

function fakeContext() {
  return {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    globalAlpha: 1,
    filter: 'none',
    fillStyle: '',
    shadowBlur: 0,
    shadowColor: '',
  };
}

describe('SeasonalAmbience', () => {
  let frames: FrameRequestCallback[];
  let ctx: ReturnType<typeof fakeContext>;

  beforeEach(() => {
    frames = [];
    ctx = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D,
    );
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const runFrames = (count: number) => {
    for (let i = 0; i < count; i += 1) {
      const next = frames.shift();
      // 與元件同一時鐘（performance.now），暴風雪強度才計算正確。
      act(() => next?.(performance.now() + i * 16));
    }
  };

  it('依氛圍掛上各裝飾層，落雪實際繪製並在暴風雪後持續繪製', async () => {
    const { container, rerender, unmount } = render(
      <SeasonalAmbience ambience={allLayers} burst={0} />,
    );

    expect(container.querySelector(`[data-seasonal-ambience="${allLayers.id}"]`)).not.toBeNull();
    expect(await screen.findByTestId('seasonal-snow')).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(container.querySelectorAll('.rw-season-sparkle').length).toBeGreaterThan(0);
      expect(container.querySelectorAll('.rw-season-bulb').length).toBeGreaterThan(0);
      expect(container.querySelectorAll('.rw-season-crystal')).toHaveLength(2);
    });

    runFrames(3);
    expect(ctx.drawImage).toHaveBeenCalled();

    // 暴風雪觸發後動畫持續繪製（強度依 performance.now 計時，不在此比較數量）。
    rerender(<SeasonalAmbience ambience={allLayers} burst={1} />);
    ctx.drawImage.mockClear();
    runFrames(3);
    expect(ctx.drawImage).toHaveBeenCalled();

    // 分頁隱藏時停止動畫、恢復時重啟；卸載時解除監聽。
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    fireEvent(document, new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    fireEvent(document, new Event('visibilitychange'));
    fireEvent(window, new Event('resize'));
    unmount();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });

  it('減少動態效果時不下雪，但保留靜態裝飾', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );

    const { container } = render(<SeasonalAmbience ambience={allLayers} burst={0} />);

    await vi.waitFor(() =>
      expect(container.querySelectorAll('.rw-season-crystal')).toHaveLength(2),
    );
    expect(screen.queryByTestId('seasonal-snow')).toBeNull();
  });
});
