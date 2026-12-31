import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CurrencyLandingPage } from '../CurrencyLandingPage';

const BASE_PROPS = {
  currencyCode: 'KRW',
  currencyFlag: '🇰🇷',
  currencyName: '韓元',
  title: 'KRW 對 TWD 匯率換算器',
  description: '測試用描述',
  pathname: '/krw-twd',
  canonical: 'https://app.haotool.org/ratewise/krw-twd/',
  keywords: ['韓元換台幣'],
  faqEntries: [{ question: '測試問題', answer: '測試答案' }],
  howToSteps: [{ position: 1, name: '選擇幣別', text: '測試步驟' }],
  highlights: ['測試重點'],
  commonAmounts: [{ amount: 50000, label: '五萬韓元', question: '50000 韓元多少台幣？' }],
};

describe('CurrencyLandingPage', () => {
  it('常見金額對照表以可爬連結指向路徑型 URL（/krw-twd/50000/），並輸出實算台幣', () => {
    render(
      <MemoryRouter>
        <CurrencyLandingPage {...BASE_PROPS} />
      </MemoryRouter>,
    );

    const amountLink = screen.getByRole('link', { name: '五萬韓元' });
    expect(amountLink).toHaveAttribute('href', '/krw-twd/50000/');
    const row = amountLink.closest('tr');
    expect(row?.textContent).toMatch(/NT\$ [\d,]+/);
  });

  // ─── P8: 相關攻略連結（hub-and-spoke 內部鏈接 SEO）───
  it('P8: relatedGuides 為空陣列時不渲染相關攻略區塊', () => {
    render(
      <MemoryRouter>
        <CurrencyLandingPage {...BASE_PROPS} relatedGuides={[]} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('heading', { name: /相關換算與攻略/ })).not.toBeInTheDocument();
  });

  it('P8: relatedGuides 有資料時應渲染相關攻略連結（含 label 與 href）', () => {
    const guides = [
      { href: '/sell-rate-vs-mid-rate/', label: '賣出價 vs 中間價', description: '了解匯率差異' },
      { href: '/cash-vs-spot-rate/', label: '現金 vs 即期匯率', description: '哪種匯率適合你' },
    ];
    render(
      <MemoryRouter>
        <CurrencyLandingPage {...BASE_PROPS} relatedGuides={guides} />
      </MemoryRouter>,
    );

    // 相關攻略標題
    expect(screen.getByRole('heading', { name: /相關換算與攻略/ })).toBeInTheDocument();

    // 每個 guide 的連結存在且指向正確路徑
    const link1 = screen.getByRole('link', { name: /賣出價 vs 中間價/ });
    expect(link1).toHaveAttribute('href', '/sell-rate-vs-mid-rate/');

    const link2 = screen.getByRole('link', { name: /現金 vs 即期匯率/ });
    expect(link2).toHaveAttribute('href', '/cash-vs-spot-rate/');
  });

  it('P8: relatedGuides 連結應有 description 說明文字', () => {
    const guides = [
      {
        href: '/sell-rate-vs-mid-rate/',
        label: '賣出價 vs 中間價',
        description: '了解為何 Google 匯率和台銀不同',
      },
    ];
    render(
      <MemoryRouter>
        <CurrencyLandingPage {...BASE_PROPS} relatedGuides={guides} />
      </MemoryRouter>,
    );
    expect(screen.getByText('了解為何 Google 匯率和台銀不同')).toBeInTheDocument();
  });

  it('P8: relatedGuides 未傳入時不應崩潰（backward compatible）', () => {
    // 不傳 relatedGuides 時應正常渲染，無 error
    expect(() =>
      render(
        <MemoryRouter>
          <CurrencyLandingPage {...BASE_PROPS} />
        </MemoryRouter>,
      ),
    ).not.toThrow();
  });

  // ─── AnswerCapsule：AEO/GEO 快速答案區塊 ───
  it('answerCapsule 有資料時應渲染快速答案區塊（AnswerCapsule，供 AI 引擎直接引用）', () => {
    const answerCapsule = [
      {
        question: '韓元換台幣今日匯率是多少？',
        answer: '台銀現金賣出價：1 KRW = 0.023 TWD（測試資料）。',
      },
    ];
    render(
      <MemoryRouter>
        <CurrencyLandingPage {...BASE_PROPS} answerCapsule={answerCapsule} />
      </MemoryRouter>,
    );
    // 快速答案標題
    expect(screen.getByRole('heading', { name: '快速答案' })).toBeInTheDocument();
    // 答案問題文字
    expect(screen.getByText('韓元換台幣今日匯率是多少？')).toBeInTheDocument();
  });

  it('answerCapsule 為空或未傳時不渲染快速答案區塊', () => {
    render(
      <MemoryRouter>
        <CurrencyLandingPage {...BASE_PROPS} answerCapsule={[]} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('heading', { name: '快速答案' })).not.toBeInTheDocument();
  });

  it('answerCapsule 未傳入時不應崩潰（backward compatible）', () => {
    expect(() =>
      render(
        <MemoryRouter>
          <CurrencyLandingPage {...BASE_PROPS} />
        </MemoryRouter>,
      ),
    ).not.toThrow();
  });
});

it.each([
  ['to-twd', 'KRW', 'TWD'],
  ['twd-to-foreign', 'TWD', 'KRW'],
] as const)('幣對頁入口依 %s 帶入實際換算方向', (direction, from, to) => {
  render(
    <MemoryRouter>
      <CurrencyLandingPage {...BASE_PROPS} direction={direction} />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /開始換算/ })).toHaveAttribute(
    'href',
    `/?from=${from}&to=${to}`,
  );
});
