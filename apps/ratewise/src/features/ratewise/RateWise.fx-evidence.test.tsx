import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { formatIsoTimestamp } from '../../utils/timeFormatter';
import { normalizeQuote } from '@app/shared/fx';
import { useConverterStore } from '../../stores/converterStore';
import RateWise from './RateWise';

vi.mock('../../components/Toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
const fxState = vi.hoisted(() => ({
  error: null as string | null,
  fallback: false,
  rows: null as unknown[] | null,
  lastUpdate: null as string | null,
  providerStatuses: undefined as Map<string, string> | undefined,
}));
vi.mock('./hooks/useFxQuotes', () => ({
  useFxQuotes: () => ({
    quotes: fxState.fallback ? [] : (fxState.rows ?? rows),
    releaseId: null,
    isLoading: false,
    error: fxState.error,
    providerStatuses: fxState.providerStatuses,
  }),
}));
const now = new Date().toISOString();
const source = {
  providerId: 'bot',
  subjectCurrency: 'USD',
  priceCurrency: 'TWD',
  unitAmount: '1',
  providerBuyPrice: '30',
  providerSellPrice: '32',
  sourcePublishedAt: '2020-01-01T00:00:00Z',
  fetchedAt: now,
  lastSuccessfulCheckAt: now,
  serviceCountry: 'TW',
  deliveryMethod: 'cash' as const,
  channel: 'branch' as const,
  dataKind: 'published_board' as const,
};
const rows = [
  ...normalizeQuote(source),
  ...normalizeQuote({
    ...source,
    providerId: 'second-bank',
    sourcePublishedAt: '2020-01-02T00:00:00Z',
  }),
  ...normalizeQuote({
    ...source,
    subjectCurrency: 'JPY',
    providerBuyPrice: '0.2',
    providerSellPrice: '0.25',
    sourcePublishedAt: now,
  }),
];
afterEach(() => {
  vi.useRealTimers();
});
beforeEach(() => {
  fxState.rows = null;
  fxState.error = null;
  fxState.fallback = false;
  fxState.providerStatuses = undefined;
  fxState.lastUpdate = null;
  useConverterStore.setState({
    fromCurrency: 'USD',
    toCurrency: 'JPY',
    rateType: 'cash',
    rateMode: 'auto',
    rateSource: 'bank',
    serviceCountry: 'TW',
    branchId: null,
    history: [],
    providerPreference: {
      mode: 'manual',
      manualProvider: { providerId: 'bot', sourceKind: 'bank' },
    },
  });
});
it('discloses stale underlying data for a manually selected cross-currency route', () => {
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  expect(
    screen.getByText('經中介幣別的兩腿推算，非業者直接牌告；不納入推薦。'),
  ).toBeInTheDocument();
  expect(
    screen.getByText('牌告已超過更新門檻（台銀 36 小時、換錢所 24 小時），僅供參考。'),
  ).toBeInTheDocument();
  const details = within(screen.getByTestId('fx-quote-details'));
  expect(details.getByText('USD → TWD')).toBeInTheDocument();
  // 跨年資料必須顯示年份，避免誤讀為今年。
  expect(
    details.getAllByText(formatIsoTimestamp('2020-01-01T00:00:00Z', { includeYear: true })),
  ).not.toHaveLength(0);
});

it('keeps the stale provider excluded from best recommendation in quote details, not the main card', () => {
  useConverterStore.setState({
    fromCurrency: 'USD',
    toCurrency: 'TWD',
    providerPreference: {
      mode: 'manual',
      manualProvider: { providerId: 'bot', sourceKind: 'bank' },
    },
  });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  const details = screen.getByTestId('fx-quote-details');
  expect(details).toHaveTextContent('未列入最佳推薦');
  expect(details).toHaveTextContent('01/02 08:00');
  expect(screen.queryByRole('status', { name: '報價來源狀態' })).not.toHaveTextContent(
    '未列入最佳推薦',
  );
});

it('discloses a provider excluded from best recommendation because its publication time is unknown', () => {
  fxState.rows = [
    ...normalizeQuote({ ...source, sourcePublishedAt: now }),
    ...normalizeQuote({ ...source, providerId: 'second-bank', sourcePublishedAt: null }),
  ];
  useConverterStore.setState({
    fromCurrency: 'USD',
    toCurrency: 'TWD',
    providerPreference: { mode: 'best' },
  });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  expect(screen.getByTestId('fx-quote-details')).toHaveTextContent(
    '來源未提供可判斷的發布時間，未列入最佳推薦',
  );
});

it('tells the user when a refresh failed and cached verified quotes are still shown', () => {
  fxState.error = 'network';
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  expect(screen.getByRole('status', { name: '報價來源狀態' })).toHaveTextContent(
    '最新報價更新失敗，暫以上次已驗證的報價顯示',
  );
  expect(
    screen.queryByText('最新報價載入失敗，暫以備援牌告顯示，換錢所報價暫不可用。'),
  ).not.toBeInTheDocument();
  fxState.error = null;
});

it('換錢所徽章取自已驗證的 v3 quote', () => {
  const published = '2026-09-30T08:00:00Z';
  fxState.lastUpdate = published;
  fxState.rows = normalizeQuote({
    ...source,
    providerId: 'moneybox',
    subjectCurrency: 'TWD',
    priceCurrency: 'KRW',
    serviceCountry: 'KR',
    branchId: 'myeongdong',
    sourcePublishedAt: published,
  });
  useConverterStore.setState({
    fromCurrency: 'TWD',
    toCurrency: 'KRW',
    serviceCountry: 'KR',
    branchId: 'myeongdong',
    providerPreference: {
      mode: 'manual',
      manualProvider: { providerId: 'moneybox', sourceKind: 'exchange-shop' },
    },
  });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  const badge = screen.getByTestId('ratewise-data-source');
  expect(badge).toHaveTextContent(formatIsoTimestamp(published, { includeYear: true }));
  expect(badge).not.toHaveTextContent('備援');
  fxState.lastUpdate = null;
});

it('shows the exchange shop badge for a direct non-TWD v3 quote such as USD to KRW', () => {
  const published = '2026-09-30T08:00:00Z';
  fxState.lastUpdate = published;
  fxState.rows = normalizeQuote({
    ...source,
    providerId: 'moneybox',
    subjectCurrency: 'USD',
    priceCurrency: 'KRW',
    serviceCountry: 'KR',
    branchId: 'myeongdong',
    sourcePublishedAt: published,
  });
  useConverterStore.setState({
    fromCurrency: 'USD',
    toCurrency: 'KRW',
    serviceCountry: 'KR',
    branchId: 'myeongdong',
    providerPreference: {
      mode: 'manual',
      manualProvider: { providerId: 'moneybox', sourceKind: 'exchange-shop' },
    },
  });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  const badge = screen.getByTestId('ratewise-data-source');
  expect(badge).toHaveTextContent('MoneyBox');
  expect(badge).not.toHaveTextContent('臺灣銀行');
  fxState.lastUpdate = null;
});

it('shows the BoT publication time from the adopted v3 quote instead of the legacy update time', () => {
  const published = '2026-09-30T08:00:00Z';
  fxState.lastUpdate = '2020-01-01T00:00:00Z';
  fxState.rows = normalizeQuote({ ...source, sourcePublishedAt: published });
  useConverterStore.setState({
    fromCurrency: 'USD',
    toCurrency: 'TWD',
    providerPreference: {
      mode: 'manual',
      manualProvider: { providerId: 'bot', sourceKind: 'bank' },
    },
  });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  const badge = screen.getByTestId('ratewise-data-source');
  expect(badge).toHaveTextContent(formatIsoTimestamp(published, { includeYear: true }));
  expect(badge).not.toHaveTextContent('2020');
  fxState.lastUpdate = null;
});

it('discloses a fresh provider excluded from best recommendation because its check failed', () => {
  fxState.rows = [
    ...normalizeQuote({ ...source, sourcePublishedAt: now }),
    ...normalizeQuote({ ...source, providerId: 'second-bank', sourcePublishedAt: now }),
  ];
  fxState.providerStatuses = new Map([
    ['bot', 'ok'],
    ['second-bank', 'failed'],
  ]);
  useConverterStore.setState({
    fromCurrency: 'USD',
    toCurrency: 'TWD',
    providerPreference: { mode: 'best' },
  });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  expect(screen.getByTestId('fx-quote-details')).toHaveTextContent(
    '來源最近檢查未成功，未列入最佳推薦',
  );
  fxState.providerStatuses = undefined;
});

it('renders two stale quotes from one provider without duplicate React keys', () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  fxState.rows = [
    ...normalizeQuote({ ...source, sourcePublishedAt: now }),
    ...normalizeQuote({
      ...source,
      providerId: 'second-bank',
      sourcePublishedAt: '2020-01-01T00:00:00Z',
    }),
    ...normalizeQuote({
      ...source,
      providerId: 'second-bank',
      sourcePublishedAt: '2020-01-02T00:00:00Z',
    }),
  ];
  useConverterStore.setState({
    fromCurrency: 'USD',
    toCurrency: 'TWD',
    providerPreference: { mode: 'best' },
  });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  const details = screen.getByTestId('fx-quote-details');
  expect(within(details).getAllByText(/second-bank.*未列入最佳推薦|未列入最佳推薦/)).toHaveLength(
    2,
  );
  expect(errors.mock.calls.flat().join(' ')).not.toMatch(/unique "key" prop/i);
  errors.mockRestore();
});

it('shows one degraded notice when v3 fetch fails and a BoT fallback quote is available', () => {
  fxState.error = 'network';
  fxState.fallback = true;
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  expect(screen.getByRole('status', { name: '報價來源狀態' })).toHaveTextContent(
    '最新報價載入失敗，暫以備援牌告顯示，換錢所報價暫不可用',
  );
  fxState.error = null;
  fxState.fallback = false;
});

it('restores the original rate switch and keeps normal v3 details outside the conversion card', () => {
  useConverterStore.setState({ fromCurrency: 'TWD', toCurrency: 'JPY' });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  expect(screen.getByRole('button', { name: /切換到現金/ })).toBeVisible();
  expect(screen.getByText('未含手續費，實際以業者為準。')).not.toBeVisible();
  expect(screen.getByText('報價詳情')).toBeVisible();
  // 只有單一地點時不需要使用者另外選地點；來源選擇仍收在條件區塊內。
  expect(screen.queryByLabelText('換匯地點')).not.toBeInTheDocument();
  expect(screen.getByLabelText('牌告來源')).not.toBeVisible();
  expect(screen.queryByLabelText('換匯方式')).not.toBeInTheDocument();
});

it('the restored cash/account switch changes the v3 estimate without overwriting location', async () => {
  fxState.rows = [
    ...normalizeQuote({ ...source, sourcePublishedAt: now }),
    ...normalizeQuote({
      ...source,
      sourcePublishedAt: now,
      deliveryMethod: 'account',
      channel: 'online',
      providerSellPrice: '31',
    }),
  ];
  useConverterStore.setState({ fromCurrency: 'TWD', toCurrency: 'USD', serviceCountry: 'KR' });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  await waitFor(() =>
    expect(screen.getByRole('button', { name: /轉換結果/ })).toHaveTextContent('31.25'),
  );
  fireEvent.click(screen.getByRole('button', { name: /切換到即期/ }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: /轉換結果/ })).toHaveTextContent('32.26'),
  );
  expect(useConverterStore.getState().rateType).toBe('spot');
  expect(useConverterStore.getState().serviceCountry).toBe('KR');
  expect(useConverterStore.getState().providerPreference.manualProvider?.providerId).toBe('bot');
});

it('cash substitution is shown as cash while the requested account preference is preserved', () => {
  useConverterStore.setState({ fromCurrency: 'TWD', toCurrency: 'JPY', rateType: 'spot' });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  expect(screen.getByRole('button', { name: /切換到現金/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(screen.getByRole('button', { name: /切換到即期/ })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(useConverterStore.getState().rateType).toBe('spot');
  expect(screen.getByTestId('fx-quote-details')).toHaveTextContent('JPY無即期報價，改以現鈔計算');
  expect(screen.queryByRole('status', { name: '報價來源狀態' })).not.toBeInTheDocument();
});

it.each([
  ['TWD', 'USD', 'auto', '32'],
  ['USD', 'TWD', 'auto', '30'],
  ['USD', 'TWD', 'sell', '32'],
  ['TWD', 'USD', 'mid', null],
] as const)(
  '牌告比較以 %s → %s 的 %s 模式標記採用價格',
  (fromCurrency, toCurrency, rateMode, expected) => {
    fxState.rows = normalizeQuote({ ...source, sourcePublishedAt: now });
    useConverterStore.setState({ fromCurrency, toCurrency, rateMode });
    render(
      <MemoryRouter>
        <HelmetProvider>
          <RateWise />
        </HelmetProvider>
      </MemoryRouter>,
    );
    const disclosure = screen.getByTestId('fx-quote-details');
    const summary = disclosure.querySelector('summary');
    expect(summary).toHaveTextContent('台灣銀行');
    fireEvent.click(within(disclosure).getByText('報價詳情'));
    expect(disclosure).toHaveTextContent('1 USD');
    expect(disclosure).toHaveTextContent('TWD');
    const applied = disclosure.querySelectorAll('[data-applied="true"]');
    expect(applied).toHaveLength(expected ? 1 : 0);
    if (expected) {
      expect(applied[0]).toHaveTextContent(expected);
      expect(applied[0]).toHaveTextContent('本次採用');
    } else {
      expect(disclosure).toHaveTextContent('參考中間價');
    }
  },
);

it('指定要買的日圓金額時，以台幣付款，不會反向出售日圓', async () => {
  render(
    <MemoryRouter initialEntries={['/?amount=10000&from=TWD&to=JPY&amountMode=target']}>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.getByTestId('amount-output')).toHaveTextContent('10,000'));
  expect(screen.getByTestId('amount-input')).toHaveTextContent('2,500');
});

it.each([
  ['failed', 'ok', true],
  ['carried_forward', 'ok', true],
  ['ok', 'failed', false],
] as const)('刷卡估算只提示臺銀的檢查狀態 %s，其他來源 %s', (bank, shop, warned) => {
  useConverterStore.setState({ fromCurrency: 'TWD', toCurrency: 'JPY' });
  // 固定在銀行營業日，避免由執行測試的當地日期決定警示。
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime('2027-01-04T10:00:00+08:00');
  fxState.rows = normalizeQuote({
    ...source,
    subjectCurrency: 'JPY',
    sourcePublishedAt: '2027-01-04T01:30:00.000Z',
  });
  fxState.providerStatuses = new Map([
    ['bot', bank],
    ['moneybox', shop],
  ]);
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: '刷卡估算' }));
  expect(screen.queryByTestId('fx-quote-details')).not.toBeInTheDocument();
  const status = screen.queryByRole('status', { name: '報價來源狀態' });
  if (warned) expect(status).toHaveTextContent('沿用上次驗證的牌告');
  else expect(status).not.toBeInTheDocument();
});

it.each([
  ['2027-01-03T15:00:00+08:00', false],
  ['2027-01-04T10:00:00+08:00', true],
] as const)('刷卡以實際即期來源時間判斷離線舊牌告，即使上次成功也不漏報 %s', (at, warned) => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(at);
  fxState.rows = [
    ...normalizeQuote({
      ...source,
      subjectCurrency: 'JPY',
      sourcePublishedAt: new Date(at).toISOString(),
    }),
    ...normalizeQuote({
      ...source,
      subjectCurrency: 'JPY',
      deliveryMethod: 'account',
      channel: 'online',
      sourcePublishedAt: '2026-12-31T13:46:00.000Z',
    }),
  ];
  fxState.providerStatuses = new Map([['bot', 'ok']]);
  fxState.error = 'network';
  useConverterStore.setState({ fromCurrency: 'TWD', toCurrency: 'JPY' });
  render(
    <MemoryRouter>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('button', { name: '刷卡估算' }));
  const status = screen.queryByRole('status', { name: '報價來源狀態' });
  if (warned) expect(status).toHaveTextContent('已超過更新門檻');
  else expect(status).not.toBeInTheDocument();
  expect(document.querySelector('.fx-card-source')).toHaveTextContent('12/31 21:46');
});

it('從指定金額開啟換算器時，保留即期偏好和日圓目標', async () => {
  fxState.rows = [
    ...rows,
    ...normalizeQuote({
      ...source,
      subjectCurrency: 'JPY',
      sourcePublishedAt: now,
      deliveryMethod: 'account',
      channel: 'online',
      providerBuyPrice: '0.18',
      providerSellPrice: '0.22',
    }),
  ];
  useConverterStore.setState({ fromCurrency: 'TWD', toCurrency: 'JPY', rateType: 'spot' });
  render(
    <MemoryRouter initialEntries={['/?amount=10000&from=TWD&to=JPY&amountMode=target']}>
      <HelmetProvider>
        <RateWise />
      </HelmetProvider>
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.getByTestId('amount-output')).toHaveTextContent('10,000'));
  expect(screen.getByTestId('amount-input')).toHaveTextContent('2,200');
  expect(screen.getByRole('button', { name: /切換到即期/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(useConverterStore.getState().rateType).toBe('spot');
});

it.each([null, 'network'])(
  '元旦保留最後營業日的牌告時間，單幣及刷卡都不顯示抓取警告 %s',
  (error) => {
    fxState.error = error;
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime('2027-01-01T00:25:00+08:00');
    useConverterStore.setState({ fromCurrency: 'TWD', toCurrency: 'JPY' });
    fxState.rows = normalizeQuote({
      ...source,
      subjectCurrency: 'JPY',
      sourcePublishedAt: '2026-12-31T13:46:00Z',
      providerBuyPrice: '0.19430',
      providerSellPrice: '0.20710',
    });
    fxState.providerStatuses = new Map([['bot', 'failed']]);
    render(
      <MemoryRouter>
        <HelmetProvider>
          <RateWise />
        </HelmetProvider>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('ratewise-data-source')).toHaveTextContent('2026/12/31 21:46');
    expect(screen.queryByRole('status', { name: '報價來源狀態' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '刷卡估算' }));
    expect(screen.queryByRole('status', { name: '報價來源狀態' })).not.toBeInTheDocument();
  },
);
