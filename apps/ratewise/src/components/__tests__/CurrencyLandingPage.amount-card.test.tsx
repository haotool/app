import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CurrencyLandingPage } from '../CurrencyLandingPage';
import {
  getCurrencyLandingPageContent,
  getReverseCurrencyLandingPageContent,
} from '../../config/seo-metadata';
import { SEO_RATE_EXAMPLES } from '../../config/generated/seo-rate-examples';

const usd = SEO_RATE_EXAMPLES['USD']!;
const renderAt = (url: string, direction: 'to-twd' | 'twd-to-foreign') =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[url]}>
        <CurrencyLandingPage
          {...(direction === 'to-twd'
            ? getCurrencyLandingPageContent('USD')
            : getReverseCurrencyLandingPageContent('USD'))}
        />
      </MemoryRouter>
    </HelmetProvider>,
  );

describe('金額換算結果卡依方向取台銀現金買入／賣出價', () => {
  it('外幣換台幣使用台銀現金買入價（使用者實拿）', () => {
    renderAt('/usd-twd/?amount=500', 'to-twd');
    expect(screen.getByText('換算結果（台銀現金買入參考）')).toBeInTheDocument();
    // 舊行為兩方向皆用現金賣出（500 × cashSell）。
    const expected = Math.round(500 * usd.cashBuy!).toLocaleString('zh-TW');
    expect(screen.getByText(`${expected} TWD`)).toBeInTheDocument();
    expect(
      screen.getByText(
        `參考台銀現金買入 1 USD = ${usd.cashBuy} TWD（每日更新）。實際匯率以台銀牌告為準。`,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('換算結果（台銀現金賣出參考）')).not.toBeInTheDocument();
  });

  it('台幣換外幣維持台銀現金賣出價', () => {
    renderAt('/twd-usd/?amount=10000', 'twd-to-foreign');
    expect(screen.getByText('換算結果（台銀現金賣出參考）')).toBeInTheDocument();
    const expected = (Math.round((10000 / usd.cashSell) * 100) / 100).toLocaleString('zh-TW');
    expect(screen.getByText(`${expected} USD`)).toBeInTheDocument();
  });
});
