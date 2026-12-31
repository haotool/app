import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import { MotionConfig } from 'motion/react';
import * as lessons from '../data/lessons';
import { afterEach, expect, it, vi } from 'vitest';
import { TestMemoryRouter } from '../test/RouterWrapper';
import Quiz from './Quiz';

it('預渲染不抽題，瀏覽器接手後顯示五題測驗且不需重建畫面', async () => {
  const view = (
    <TestMemoryRouter>
      <HelmetProvider>
        <Quiz />
      </HelmetProvider>
    </TestMemoryRouter>
  );
  const container = document.createElement('div');
  container.innerHTML = renderToString(view);
  expect(container.querySelector('h3')).toBeNull();
  expect(container.textContent).toContain('知識檢定');
  document.body.append(container);
  const onRecoverableError = vi.fn();
  render(view, { container, hydrate: true, onRecoverableError });
  await waitFor(() => expect(screen.getByRole('heading', { level: 3 })).toBeVisible());
  expect(screen.getByText('題目進度').parentElement).toHaveTextContent('01 / 05');
  expect(onRecoverableError).not.toHaveBeenCalled();
});

afterEach(() => vi.restoreAllMocks());

// 固定每輪的題庫範圍，讓元件照常洗牌，四輪涵蓋全部題目與對應解說。
const bank = lessons.QUIZ_QUESTIONS;
const batches = Array.from({ length: Math.ceil(bank.length / 5) }, (_, i) =>
  bank.concat(bank).slice(i * 5, i * 5 + 5),
);

it.each(batches.map((questions, index) => ({ questions, index })))(
  '第 $index 組逐題回饋、計分並重新挑戰',
  async ({ questions }) => {
    vi.spyOn(lessons, 'QUIZ_QUESTIONS', 'get').mockReturnValue(questions);
    render(
      <TestMemoryRouter>
        <HelmetProvider>
          <MotionConfig transition={{ duration: 0 }}>
            <Quiz />
          </MotionConfig>
        </HelmetProvider>
      </TestMemoryRouter>,
    );

    const seen = new Set<number>();
    for (let step = 0; step < 5; step++) {
      const heading = await screen.findByRole('heading', {
        level: 3,
        name: (text) => questions.some((q) => !seen.has(q.id) && q.question === text),
      });
      const item = questions.find((q) => q.question === heading.textContent);
      if (!item) throw new Error('題目不在本輪題庫');
      expect(seen.has(item.id)).toBe(false);
      seen.add(item.id);
      const correct = step !== 0;
      const choice = correct ? item.correctIndex : (item.correctIndex + 1) % item.options.length;
      const answer = item.options[choice];
      if (!answer) throw new Error('題目缺少選項');
      fireEvent.click(await screen.findByText(answer));
      expect(await screen.findByText(item.explanation)).toBeInTheDocument();
      expect(
        screen.getByText(correct ? '專業認證：答對了' : '科學筆記：深入解析'),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByText(step === 4 ? '完成檢定課程' : '前進下一題'));
    }
    expect(await screen.findByText('80')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '重新挑戰測驗' }));
    expect(await screen.findByText('題目進度')).toBeInTheDocument();
    expect(screen.queryByText('80')).not.toBeInTheDocument();
  },
);
