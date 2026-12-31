import { useState } from 'react';
import type React from 'react';
import { Check, ChevronDown, ChevronRight, Copy, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SEOHelmet } from '../components/SEOHelmet';
import { PageNavHeader } from '../components/PageNavHeader';
import { AnswerCapsule } from '../components/AnswerCapsule';
import { MailtoLink } from '../components/MailtoLink';
import { OPEN_DATA_PAGE_SEO } from '../config/seo-metadata';
import { API_ATTRIBUTION } from '../config/seo-metadata/api-attribution';
import { APP_INFO } from '../config/app-info';
import {
  CDN_DATA_BASE,
  FX_V2_SUNSET_DATE,
  FX_V3_AVAILABILITY_NOTE,
  PROVIDER_RATES_PATH,
  RATES_API,
  RAW_DATA_BASE,
} from '../config/api-endpoints';
import {
  buildProviderSemanticFieldMapping,
  buildSemanticFieldMapping,
} from '../config/api-semantics-v2';
import { buildPublicRateProviderMetadata } from '../config/rateProviderPublicMetadata';
import { SITE_CONFIG } from '../config/seo-paths';
import rateModeStrategies from '../config/rate-mode-strategies.json';
import { V3_QUOTE_EXAMPLE_JS, V3_QUOTE_EXAMPLE_PY } from '../config/v3-quote-example';
import { FX_API_PROBLEMS } from '../../../shared/fx/api-problems.mjs';
import {
  CURRENCY_DEFINITIONS,
  SUPPORTED_FOREIGN_CURRENCY_COUNT,
} from '../features/ratewise/constants';
import {
  FX_PROVIDER_METADATA,
  FX_PROVIDER_OPEN_DATA_NAMES,
} from '../../../shared/fx/provider-metadata.mjs';

// ─── 資料來源架構 ──────────────────────────────────────────────────────────────

const DATA_SOURCES = [
  {
    label: '原始來源',
    name: FX_PROVIDER_OPEN_DATA_NAMES.bot,
    url: FX_PROVIDER_METADATA.bot.sourceUrl,
    note: '官方每日公布，現金買入／賣出、即期買入／賣出四種報價',
  },
  {
    label: '換錢所來源',
    name: FX_PROVIDER_OPEN_DATA_NAMES.moneybox,
    url: FX_PROVIDER_METADATA.moneybox.sourceUrl,
    note: '目前用於 KRW 換錢所現金匯率，獨立保存 provider latest 與 history 快照',
  },
  {
    label: '同步機制',
    name: 'GitHub Actions',
    url: RATES_API.actionsUrl,
    note: '排程約每 5 分鐘檢查台銀牌告，成功後寫入 data 分支 JSON',
  },
  {
    label: 'CDN 鏡像',
    name: 'jsDelivr CDN',
    url: 'https://cdn.jsdelivr.net',
    note: '加速各地的資料讀取。更新後可能需要等待 CDN 節點同步',
  },
  {
    label: '原始檔端點',
    name: 'GitHub Raw',
    url: 'https://raw.githubusercontent.com',
    note: 'v3 發版指標的建議端點。GitHub Raw 仍有短期快取',
  },
] as const;

// ─── API 端點 ──────────────────────────────────────────────────────────────────

const V3_CURRENT_ENDPOINT = {
  method: 'GET',
  path: '/public/rates/v3/current.json',
  cdnUrl: RATES_API.v3Current,
  rawUrl: RATES_API.v3CurrentFallback,
  description: 'v3 current release pointer',
  badge: 'SHA-256 驗證',
  note: `先讀取 canonical 發版指標，再沿 manifest 取得 provider snapshot。使用前必須驗證每個不可變物件的 SHA-256。${FX_V3_AVAILABILITY_NOTE}`,
} as const;

const API_ENDPOINTS = [
  V3_CURRENT_ENDPOINT,
  {
    method: 'GET',
    path: '/public/rates/latest.json',
    cdnUrl: RATES_API.latestCdn,
    rawUrl: RATES_API.latestRaw,
    description: '最新匯率',
    badge: '每 5 分鐘更新',
    note: `legacy 相容投影，已棄用並將於 ${FX_V2_SUNSET_DATE}（臺北時間）停止更新；新整合請使用 v3 current pointer，以 fromCurrency → toCurrency 與 decimal string rate 為準。`,
  },
  {
    method: 'GET',
    path: '/public/rates/history/{YYYY-MM-DD}.json',
    cdnUrl: RATES_API.historyCdnExample,
    rawUrl: RATES_API.historyRawExample,
    description: '歷史匯率',
    badge: '指定日期',
    note: '以日期替換 {YYYY-MM-DD}。若該日無資料（如假日），回傳 404。',
  },
] as const;

// ─── 速率限制 ──────────────────────────────────────────────────────────────────

const RATE_LIMIT_ITEMS = [
  {
    source: 'jsDelivr CDN',
    limit: '無明確上限',
    note: '遵守 jsDelivr 服務條款；禁止爬蟲式大量歷史批次抓取',
  },
  {
    source: 'GitHub Raw',
    limit: '60 req/hr（未認證）',
    note: '超出返回 HTTP 429；建議以 CDN 為主',
  },
  {
    source: '資料更新頻率',
    limit: '每 5 分鐘',
    note: '建議 client 端快取 5 分鐘（與 Actions 更新週期一致）',
  },
] as const;

// ─── 使用範例 ──────────────────────────────────────────────────────────────────

const CODE_EXAMPLES = [
  {
    id: 'curl',
    label: 'cURL',
    language: 'bash',
    code: `# 一次試算：10,000 新台幣買日圓現鈔（臺銀臨櫃）
curl -s "${RATES_API.v3ConvertExample}"

# 依條件列出報價；多筆符合時 convert 會回 422 並列出 candidates
curl -s "${RATES_API.v3RatesExample}"

# 最新 release 全部報價（同一 releaseId）
curl -s "${RATES_API.v3Latest}"

# 資料來源健康度：healthy／delayed／degraded／unavailable／unknown
curl -s "${RATES_API.v3Status}"

# 需獨立驗證時：v3 current pointer → manifest → object（SHA-256）
curl -s "${RATES_API.v3Current}"

# legacy 相容投影
curl -s "${RATES_API.latestCdn}" | python3 -m json.tool

# 歷史匯率（2026-03-19）
curl -s "${RATES_API.historyCdnExample}"`,
  },
  {
    id: 'js',
    label: 'JavaScript',
    language: 'javascript',
    code: V3_QUOTE_EXAMPLE_JS,
  },
  {
    id: 'python',
    label: 'Python',
    language: 'python',
    code: V3_QUOTE_EXAMPLE_PY,
  },
  {
    id: 'html',
    label: 'Deep Link',
    language: 'html',
    code: `<!-- 主要可索引 URL：金額落地頁（建議用於內容頁、SEO、AI 引用） -->
<a href="${SITE_CONFIG.url}usd-twd/1000/">
  查看 1000 USD 換多少台幣
</a>

<!-- 互動 deep link：首頁 query 參數（建議用於 App 內導流或分享當下狀態） -->
<a href="${SITE_CONFIG.url}?amount=1000&from=USD&to=TWD">
  查看 1000 USD 換多少台幣
</a>

<!-- URL 參數（首頁互動模式） -->
<!-- amount  換算金額（數字）      -->
<!-- from    來源幣別（ISO 三碼）   -->
<!-- to      目標幣別（預設 TWD）   -->`,
  },
] as const;

// ─── 資料欄位說明 ──────────────────────────────────────────────────────────────

const BANK_SEMANTIC_MAPPING = buildSemanticFieldMapping();
const MONEYBOX_SEMANTIC_MAPPING = buildProviderSemanticFieldMapping('exchange-shop', {
  providerId: 'moneybox',
  quoteUnit: 'KRW_PER_TWD',
});

const QUOTE_UNIT_COMPARISON_ROWS = [
  {
    source: '臺灣銀行（details）',
    quoteUnit: BANK_SEMANTIC_MAPPING.quoteUnit,
    sellMeaning: '每 1 單位外幣的 TWD 賣價（例 USD cash.sell ≈ 32）',
    twdToForeign: BANK_SEMANTIC_MAPPING.bankComparison.botTwdToForeign,
    v2Field: 'customerBuyForeignRate ← sell',
  },
  {
    source: 'MoneyBox（rates.TWD）',
    quoteUnit: MONEYBOX_SEMANTIC_MAPPING.quoteUnit,
    sellMeaning: '每 1 TWD 可換的 KRW（例 sell ≈ 46.5 KRW/TWD）',
    twdToForeign: MONEYBOX_SEMANTIC_MAPPING.bankComparison.moneyboxTwdToKrw,
    v2Field: 'customerBuyForeignRate ← sell（直接乘算）',
  },
] as const;

const V2_SCHEMA_FIELDS = [
  {
    field: 'schemaVersion',
    type: 'string',
    description: 'API 語意版本（2.0）；有別於頂層 version（App semver）',
  },
  {
    field: 'semanticFieldMapping',
    type: 'object',
    description: 'v2 欄位對照與換算公式；latest.json metadata 與換錢所 provider JSON 皆可引用',
  },
  {
    field: 'customerBuyForeignRate',
    type: 'number | null',
    description: '客戶用 TWD 買外幣；台銀對應 details.{CCY}.{rateType}.sell',
  },
  {
    field: 'customerSellForeignRate',
    type: 'number | null',
    description: '客戶用外幣賣回 TWD；台銀對應 details.{CCY}.{rateType}.buy',
  },
  {
    field: 'midMarketRate',
    type: 'number | null',
    description: '參考中間價：(buy + sell) / 2',
  },
  {
    field: 'quoteUnit',
    type: 'TWD_PER_FOREIGN | KRW_PER_TWD',
    description: '報價方向；台銀與 MoneyBox 皆叫 sell 但 quote 方向相反，換算前必須確認',
  },
  {
    field: 'quotePerBaseUnit',
    type: 'number | null',
    description: '換錢所：KRW_PER_TWD 時等同 sell；台銀外幣計價時為 1/sell',
  },
] as const;

const SCHEMA_FIELDS = [
  { field: 'timestamp', type: 'string (ISO 8601)', description: '資料抓取時間（UTC）' },
  {
    field: 'updateTime',
    type: 'string',
    description: '台灣銀行牌告顯示時間，台灣時間（UTC+8），例如 2026/05/08 01:25:48',
  },
  { field: 'source', type: 'string', description: '固定為「Taiwan Bank (臺灣銀行牌告匯率)」' },
  { field: 'base', type: 'string', description: '基準幣，固定為 "TWD"' },
  {
    field: 'rates',
    type: 'object',
    description: '相容舊版的簡化參考匯率；新整合請改用 v3 quotes（方向、交付方式與通路明確）',
  },
  { field: 'details', type: 'object', description: '各幣別完整四種報價（cash/spot × buy/sell）' },
  {
    field: 'details.{CODE}.cash.buy',
    type: 'number',
    description: '現金買入：銀行收購外幣現鈔（你拿外幣換台幣）',
  },
  {
    field: 'details.{CODE}.cash.sell',
    type: 'number',
    description: '現金賣出：銀行賣出外幣現鈔（你拿台幣換外幣現金）',
  },
  { field: 'details.{CODE}.spot.buy', type: 'number', description: '即期買入：電匯匯款回台灣' },
  { field: 'details.{CODE}.spot.sell', type: 'number', description: '即期賣出：電匯從台灣匯出' },
] as const;

const RATE_MODE_STRATEGY_ROWS = Object.entries(rateModeStrategies).map(([mode, strategy]) => ({
  mode,
  name: strategy.label,
  from: strategy.fromCurrencyField,
  to: strategy.toCurrencyField,
  description: strategy.description,
}));

const BANK_PROVIDER_ACTIVATION_NOTE = 'bank provider 超過一家';
const PROVIDER_LATEST_TEMPLATE = PROVIDER_RATES_PATH.latest('{providerId}');
const PROVIDER_HISTORY_TEMPLATE = PROVIDER_RATES_PATH.history('{providerId}', '{YYYY-MM-DD}');

const SUPPORTED_CURRENCIES = Object.entries(CURRENCY_DEFINITIONS).map(([code, def]) => ({
  code,
  name: code === 'TWD' ? `${def.name}（基準幣）` : def.name,
}));

const PUBLIC_PROVIDER_METADATA = buildPublicRateProviderMetadata({
  dataBaseUrl: `${RAW_DATA_BASE}/public/rates`,
  cdnBaseUrl: `${CDN_DATA_BASE}/public/rates`,
  supportedCurrencies: SUPPORTED_CURRENCIES.map((currency) => currency.code),
});

const PROVIDER_PATH_METADATA = buildPublicRateProviderMetadata({
  dataBaseUrl: '/public/rates',
  supportedCurrencies: SUPPORTED_CURRENCIES.map((currency) => currency.code),
});

const EXCHANGE_SHOP_PROVIDER_ENDPOINTS = PUBLIC_PROVIDER_METADATA.providers.find(
  (provider) => provider.sourceKind === 'exchange-shop',
);
const EXCHANGE_SHOP_PROVIDER_PATHS = PROVIDER_PATH_METADATA.providers.find(
  (provider) => provider.providerId === EXCHANGE_SHOP_PROVIDER_ENDPOINTS?.providerId,
);

const PROVIDER_API_ENDPOINTS = EXCHANGE_SHOP_PROVIDER_ENDPOINTS
  ? [
      {
        method: 'GET',
        path: EXCHANGE_SHOP_PROVIDER_PATHS?.currentEndpoint ?? PROVIDER_LATEST_TEMPLATE,
        cdnUrl: EXCHANGE_SHOP_PROVIDER_ENDPOINTS.cdnCurrentEndpoint ?? RATES_API.moneyboxCdn,
        rawUrl: EXCHANGE_SHOP_PROVIDER_ENDPOINTS.currentEndpoint,
        description: `${EXCHANGE_SHOP_PROVIDER_ENDPOINTS.shortName} 最新換錢所匯率`,
        badge: 'KRW 換錢所',
        note: `${EXCHANGE_SHOP_PROVIDER_ENDPOINTS.shortName} 以 KRW 為基準；目前 App 只在 KRW 相關換算啟用，且換錢所來源固定視為現金匯率。`,
      },
      {
        method: 'GET',
        path: EXCHANGE_SHOP_PROVIDER_PATHS?.historyEndpoint ?? PROVIDER_HISTORY_TEMPLATE,
        cdnUrl:
          EXCHANGE_SHOP_PROVIDER_ENDPOINTS.cdnHistoryEndpoint ??
          RATES_API.moneyboxHistoryCdnExample,
        rawUrl: EXCHANGE_SHOP_PROVIDER_ENDPOINTS.historyEndpoint,
        description: `${EXCHANGE_SHOP_PROVIDER_ENDPOINTS.shortName} 歷史換錢所匯率`,
        badge: '指定日期',
        note: '以日期替換 {YYYY-MM-DD}。此路徑與台銀 history 分離，避免銀行與換錢所歷史資料語意混用。',
      },
    ]
  : [];

const OPEN_DATA_API_ENDPOINTS = [...API_ENDPOINTS, ...PROVIDER_API_ENDPOINTS] as const;

const PROVIDER_CONTRACT_ROWS = PUBLIC_PROVIDER_METADATA.providers.map((provider) => ({
  providerId: provider.providerId,
  sourceKind: provider.sourceKind,
  name: provider.name,
  status:
    provider.sourceKind === 'bank'
      ? '目前唯一銀行 provider'
      : `${provider.supportedCurrencies.join(', ')} 換錢所現金匯率`,
  endpoints: `${provider.currentEndpoint} + ${provider.historyEndpoint}`,
}));

// ─── 子元件 ────────────────────────────────────────────────────────────────────

const LEGACY_ENDPOINT_PATHS = new Set<string>([API_ENDPOINTS[1].path, API_ENDPOINTS[2].path]);

function CopyButton({ text, className = '' }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? '已複製' : '複製'}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
        copied
          ? 'bg-primary/10 text-primary-on-surface'
          : 'bg-surface text-text-muted hover:text-text'
      } ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden />
      )}
      {copied ? '已複製' : '複製'}
    </button>
  );
}

/** 單行網址：等寬字、可點、右側複製；長網址在小螢幕斷行而非橫向捲動。 */
function UrlRow({ label, url }: { label: string; url: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2 text-sm font-medium">
        <span>{label}</span>
        <CopyButton text={url} />
      </div>
      <div className="flex min-w-0 items-center gap-2 rounded-xl bg-background px-3 py-2">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="min-w-0 flex-1 break-all font-mono text-label text-primary-on-surface hover:underline"
        >
          {url}
        </a>
      </div>
    </div>
  );
}

/** 一致的收合區塊：標題列＋chevron；內容保留在 SSG HTML。 */
function Disclosure({
  title,
  meta,
  children,
  defaultOpen = false,
}: {
  title: React.ReactNode;
  meta?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="group" open={defaultOpen}>
      <summary className="flex min-w-0 cursor-pointer list-none items-center gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 break-words font-medium text-text">{title}</span>
        {meta && <span className="shrink-0 text-xs text-text-muted">{meta}</span>}
        <ChevronDown
          className="h-4 w-4 shrink-0 text-text-muted transition-transform fx-disclosure-chevron"
          aria-hidden
        />
      </summary>
      <div className="min-w-0 px-4 pb-4 text-sm leading-relaxed text-text-muted">{children}</div>
    </details>
  );
}

/** 欄位清單：取代寬表格，手機上每列為「欄位 · 型別」與說明兩行。 */
function FieldList({
  label,
  rows,
}: {
  label: string;
  rows: readonly { field: string; type?: string; description: React.ReactNode }[];
}) {
  return (
    <dl aria-label={label} className="divide-y divide-border/60">
      {rows.map((row) => (
        <div key={row.field} className="py-2.5 first:pt-0 last:pb-0">
          <dt className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <code className="break-all font-mono text-label text-primary-on-surface">
              {row.field}
            </code>
            {row.type && <span className="text-xs text-text-muted">{row.type}</span>}
          </dt>
          <dd className="mt-0.5 break-words text-text">{row.description}</dd>
        </div>
      ))}
    </dl>
  );
}

function SectionTitle({ children, desc }: { children: React.ReactNode; desc?: React.ReactNode }) {
  return (
    <div className="mb-3 px-1">
      <h2 className="text-lg font-bold text-text">{children}</h2>
      {desc && <p className="mt-0.5 text-sm text-text-muted">{desc}</p>}
    </div>
  );
}

const GROUP = 'overflow-hidden rounded-2xl bg-surface divide-y divide-border/60';

function TabbedCodeExamples() {
  const [activeId, setActiveId] = useState<string>(CODE_EXAMPLES[0].id);
  const active = CODE_EXAMPLES.find((example) => example.id === activeId) ?? CODE_EXAMPLES[0];

  function switchTab(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = CODE_EXAMPLES.length;
    const next = {
      ArrowLeft: (index + count - 1) % count,
      ArrowRight: (index + 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    const example = CODE_EXAMPLES[next];
    if (!example) return;
    event.preventDefault();
    setActiveId(example.id);
    document.getElementById(`example-tab-${example.id}`)?.focus();
  }

  return (
    <div className="fx-code-samples max-w-full overflow-hidden rounded-2xl bg-surface">
      <div className="grid grid-cols-4 gap-1 p-2" role="tablist" aria-label="程式碼範例">
        {CODE_EXAMPLES.map((ex, index) => (
          <button
            key={ex.id}
            type="button"
            id={`example-tab-${ex.id}`}
            role="tab"
            aria-selected={activeId === ex.id}
            aria-controls={`example-panel-${ex.id}`}
            tabIndex={activeId === ex.id ? 0 : -1}
            onKeyDown={(event) => switchTab(event, index)}
            onClick={() => setActiveId(ex.id)}
            className="min-h-11 rounded-lg text-sm font-semibold text-text-muted transition-colors hover:text-text aria-selected:bg-primary/10 aria-selected:text-primary"
          >
            {ex.label}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 px-3">
        <span className="font-mono text-xs text-text-muted">{active.label}</span>
        <CopyButton key={active.id} text={active.code} className="bg-background" />
      </div>
      {/* 所有 code panel 保留在 DOM，讓 prerender HTML 與輔助工具可讀取完整內容。 */}
      {CODE_EXAMPLES.map((example) => (
        <pre
          key={example.id}
          role="region"
          tabIndex={0}
          id={`example-panel-${example.id}`}
          aria-label={`程式碼範例：${example.label}`}
          hidden={example.id !== activeId}
          className="m-2 max-w-full overflow-x-auto rounded-xl bg-background p-4 text-label leading-relaxed text-text"
        >
          <code>{example.code}</code>
        </pre>
      ))}
    </div>
  );
}

function EndpointRow({ ep }: { ep: (typeof OPEN_DATA_API_ENDPOINTS)[number] }) {
  const isV3 = ep.path === V3_CURRENT_ENDPOINT.path;
  return (
    <Disclosure
      title={
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex min-w-0 items-center gap-2">
            <span className="text-prose">{ep.description}</span>
            {isV3 && (
              <span className="shrink-0 whitespace-nowrap rounded-md bg-primary/10 px-1.5 py-0.5 text-caption font-semibold text-primary-on-surface">
                建議
              </span>
            )}
          </span>
          <code className="break-all font-mono text-xs font-normal text-text-muted">
            {ep.method} {ep.path}
          </code>
        </span>
      }
      meta={ep.badge}
    >
      <p className="mb-3 break-words">{ep.note}</p>
      <div className="space-y-2">
        {isV3 ? (
          <>
            <UrlRow label="Canonical（app.haotool.org）" url={ep.cdnUrl} />
            <UrlRow label="備援（GitHub Raw）" url={ep.rawUrl} />
          </>
        ) : (
          <>
            <UrlRow label="CDN（jsDelivr）" url={ep.cdnUrl} />
            <UrlRow label="備援（GitHub Raw）" url={ep.rawUrl} />
          </>
        )}
      </div>
    </Disclosure>
  );
}

const PIPELINE_STEPS = [
  {
    name: `${FX_PROVIDER_OPEN_DATA_NAMES.bot}／${FX_PROVIDER_OPEN_DATA_NAMES.moneybox}`,
    note: '上游牌告與換錢所報價',
  },
  { name: 'GitHub Actions', note: '約每 5 分鐘檢查，數值有變才寫入' },
  { name: 'data 分支', note: 'v3 current、manifest 與 provider snapshot' },
  { name: 'jsDelivr CDN／GitHub Raw', note: '全球快取讀取' },
  { name: '你的應用', note: 'fetch／curl，驗證 SHA-256 後使用' },
] as const;

const RESOURCES = [
  {
    title: 'OpenAPI 3.1 規格',
    desc: 'Swagger／Scalar 相容 schema',
    href: '/ratewise/openapi.json',
  },
  {
    title: '在 Swagger Editor 開啟',
    desc: '匯入 openapi.json 互動測試',
    href: 'https://editor.swagger.io/?url=https://app.haotool.org/ratewise/openapi.json',
  },
  {
    title: 'API 中繼資料',
    desc: '端點清單、支援幣別與聯絡資訊',
    href: '/ratewise/api/latest.json',
  },
  { title: 'llms.txt', desc: '給 AI Agent 的精簡站點說明', href: '/ratewise/llms.txt' },
  { title: 'llms-full.txt', desc: '含 JSON schema、幣別表與範例', href: '/ratewise/llms-full.txt' },
  { title: 'GitHub 原始碼', desc: 'Actions、Issue 回報與原始碼', href: APP_INFO.github },
] as const;

const USAGE_RULES = [
  { label: 'jsDelivr CDN', value: RATE_LIMIT_ITEMS[0].limit, note: RATE_LIMIT_ITEMS[0].note },
  { label: 'GitHub Raw', value: RATE_LIMIT_ITEMS[1].limit, note: RATE_LIMIT_ITEMS[1].note },
  { label: '建議快取', value: RATE_LIMIT_ITEMS[2].limit, note: RATE_LIMIT_ITEMS[2].note },
] as const;

// ─── 頁面主體 ──────────────────────────────────────────────────────────────────

const OpenData = () => {
  const HOW_TO = OPEN_DATA_PAGE_SEO.howTo;
  const { t } = useTranslation();
  const currentEndpoints = OPEN_DATA_API_ENDPOINTS.filter(
    (ep) => !LEGACY_ENDPOINT_PATHS.has(ep.path),
  );
  const legacyEndpoints = OPEN_DATA_API_ENDPOINTS.filter((ep) =>
    LEGACY_ENDPOINT_PATHS.has(ep.path),
  );

  return (
    <>
      <SEOHelmet
        title={OPEN_DATA_PAGE_SEO.title}
        description={OPEN_DATA_PAGE_SEO.description}
        pathname={OPEN_DATA_PAGE_SEO.pathname}
        breadcrumb={OPEN_DATA_PAGE_SEO.breadcrumb}
        howTo={HOW_TO}
        jsonLd={OPEN_DATA_PAGE_SEO.jsonLd}
        ogType="article"
      />

      <div className="min-h-screen bg-background">
        <div className="fx-reading container mx-auto max-w-3xl px-4 pt-8 pb-10">
          {/* 頁面頂部導航：返回 + 麵包屑（PageNavHeader SSOT 模組）。 */}
          <PageNavHeader
            breadcrumbItems={[
              { label: t('nav.home'), href: '/' },
              { label: t('settings.openDataApi'), href: '/open-data/' },
            ]}
          />

          {/* ── Hero：一句話說明＋三個事實 ── */}
          <header className="mb-8 px-1">
            <h1 className="text-display font-bold leading-tight text-text">開放資料 API</h1>
            <p className="mt-2 text-prose leading-relaxed text-text-muted">
              臺灣銀行牌告與換錢所匯率的公開 JSON，免 API Key、可驗證 SHA-256；資料使用依各 provider
              條款。
            </p>
            <p className="mt-3 text-sm font-medium text-text">
              {SUPPORTED_FOREIGN_CURRENCY_COUNT} 種外幣 + TWD · 台銀每 5 分鐘檢查 · 免 API Key · CDN
              加速
            </p>
          </header>

          {/* ── 快速開始：建議端點＋可複製範例 ── */}
          <section className="mb-10">
            <SectionTitle desc={FX_V3_AVAILABILITY_NOTE}>快速開始</SectionTitle>
            <div className="mb-3 space-y-3 rounded-2xl bg-surface p-4">
              <UrlRow label="API 入口" url={RATES_API.v3Directory} />
              <UrlRow label="查價與試算規格（OpenAPI 3.1）" url={RATES_API.v3AgentOpenApi} />
              <UrlRow label="列出候選報價（rates）" url={RATES_API.v3RatesExample} />
              <UrlRow label="一次試算（convert）" url={RATES_API.v3ConvertExample} />
              <UrlRow label="可驗證入口：v3 current（SHA-256）" url={RATES_API.v3Current} />
            </div>
            <p className="mb-3 text-sm leading-relaxed text-text">
              from 是支付幣別，to 是取得幣別。指定支付金額用 EXACT_IN，指定收款金額用 EXACT_OUT。
              先向 rates 查價，再將所選報價的 convertParams 加上 amount 與 mode 送至 convert。
              若收到 422 ambiguous-quote，請確認業者、地點與交付方式。若收到
              409，請重新查價並確認新報價。 報價時間以 sourcePublishedAt 為準，排程檢查狀態請另查
              status.json。
            </p>
            <TabbedCodeExamples />
          </section>

          {/* ── 端點 ── */}
          <section className="mb-10">
            <SectionTitle desc="HTTP GET，無需認證。點開查看說明與鏡像網址。">端點</SectionTitle>
            <div className={GROUP}>
              {currentEndpoints.map((ep) => (
                <EndpointRow key={ep.path} ep={ep} />
              ))}
            </div>
            {legacyEndpoints.length > 0 && (
              <div className={`${GROUP} mt-3`}>
                <Disclosure title="舊版相容端點（已棄用）" meta={`${FX_V2_SUNSET_DATE} 停止更新`}>
                  <div className="-mx-4 divide-y divide-border/60">
                    {legacyEndpoints.map((ep) => (
                      <EndpointRow key={ep.path} ep={ep} />
                    ))}
                  </div>
                </Disclosure>
              </div>
            )}
            <a
              href="/ratewise/openapi.json"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-between rounded-2xl bg-surface px-4 py-3.5 text-sm font-medium text-text"
            >
              完整 OpenAPI 3.1 規格
              <span className="font-mono text-xs text-text-muted">/ratewise/openapi.json</span>
            </a>
          </section>

          {/* ── 資料格式 ── */}
          <section className="mb-10">
            <SectionTitle desc="回應為 JSON（Content-Type: application/json）。">
              資料格式
            </SectionTitle>
            <div className={GROUP}>
              <Disclosure title="latest.json 欄位" meta={`${SCHEMA_FIELDS.length} 個`}>
                <FieldList label="台銀 latest.json 欄位說明" rows={SCHEMA_FIELDS} />
              </Disclosure>
              <Disclosure title="v2 語意欄位" meta={`${V2_SCHEMA_FIELDS.length} 個`}>
                <FieldList label="API Semantics v2 欄位說明" rows={V2_SCHEMA_FIELDS} />
              </Disclosure>
              <Disclosure title="報價方向：台銀 vs 換錢所">
                <FieldList
                  label="台銀與 MoneyBox quote 語意對照"
                  rows={QUOTE_UNIT_COMPARISON_ROWS.map((row) => ({
                    field: row.quoteUnit,
                    type: row.source,
                    description: (
                      <>
                        {row.sellMeaning}
                        <span className="mt-0.5 block break-all font-mono text-xs text-text-muted">
                          TWD→外幣：{row.twdToForeign}｜v2：{row.v2Field}
                        </span>
                      </>
                    ),
                  }))}
                />
              </Disclosure>
              <Disclosure title="App 匯率模式對照">
                <FieldList
                  label="App 匯率模式欄位對照"
                  rows={RATE_MODE_STRATEGY_ROWS.map((strategy) => ({
                    field: strategy.mode,
                    type: strategy.name,
                    description: (
                      <>
                        {strategy.description}
                        <span className="mt-0.5 block break-all font-mono text-xs text-text-muted">
                          來源 {strategy.from} → 目標 {strategy.to}
                        </span>
                      </>
                    ),
                  }))}
                />
              </Disclosure>
              <Disclosure title="匯率來源 provider" meta={`${PROVIDER_CONTRACT_ROWS.length} 家`}>
                <FieldList
                  label="匯率來源 provider 合約"
                  rows={PROVIDER_CONTRACT_ROWS.map((provider) => ({
                    field: provider.providerId,
                    type: `${provider.sourceKind} · ${provider.name}`,
                    description: (
                      <>
                        {provider.status}
                        <span className="mt-0.5 block break-all font-mono text-xs text-text-muted">
                          {provider.endpoints}
                        </span>
                      </>
                    ),
                  }))}
                />
                <p className="mt-3 break-words">
                  歷史與未來篩選以 sourceKind + providerId 作為穩定資料鍵。現在只有台灣銀行一個 bank
                  provider，因此銀行選單與最佳匯率推薦保持關閉；未來 {BANK_PROVIDER_ACTIVATION_NOTE}{' '}
                  時，才啟用銀行推薦清單，且主匯率只顯示使用者指定或系統推薦的單一 provider。新增
                  provider 時使用 canonical path：{PROVIDER_LATEST_TEMPLATE} 與{' '}
                  {PROVIDER_HISTORY_TEMPLATE}。
                </p>
              </Disclosure>
              <Disclosure
                title="支援幣別"
                meta={`${SUPPORTED_FOREIGN_CURRENCY_COUNT} 種外幣 + TWD`}
              >
                <div className="flex min-w-0 flex-wrap gap-1.5">
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <span key={c.code} className="rounded-lg bg-background px-2.5 py-1 text-label">
                      <span className="font-mono font-semibold text-text">{c.code}</span>
                      <span className="ml-1 text-text-muted">{c.name}</span>
                    </span>
                  ))}
                </div>
              </Disclosure>
            </div>
          </section>

          {/* ── 錯誤碼：RFC 9457 Problem Details，錨點即 Problem.type ── */}
          <section id="api-errors" className="mb-10 scroll-mt-20">
            <SectionTitle desc="v3 錯誤回應為 application/problem+json（RFC 9457），以 code 判斷。">
              錯誤碼
            </SectionTitle>
            <dl aria-label="v3 錯誤碼" className={GROUP}>
              {FX_API_PROBLEMS.map((problem) => (
                <div
                  key={problem.code}
                  id={`api-errors-${problem.code}`}
                  className="scroll-mt-20 px-4 py-3 text-sm"
                >
                  <dt className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                    <code className="font-mono text-label text-primary-on-surface">
                      {problem.code}
                    </code>
                    <span className="text-xs text-text-muted">HTTP {problem.status}</span>
                  </dt>
                  <dd className="mt-0.5 break-words text-text">
                    {problem.title}：{problem.hint}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* ── 使用規範：條款、標示、流量與授權 ── */}
          <section id="api-terms" className="mb-10 scroll-mt-20">
            <SectionTitle desc="公開讀取免費；轉載請標示來源。">使用條款與標示</SectionTitle>
            <div className={GROUP}>
              <div className="space-y-2 px-4 py-4 text-sm leading-relaxed text-text-muted">
                {API_ATTRIBUTION.terms.map((term) => (
                  <p key={term}>{term}</p>
                ))}
                <p>上游來源標示：{API_ATTRIBUTION.upstreamSources.join('、')}</p>
                <p>
                  條款網址：
                  <a
                    className="break-all text-primary-on-surface hover:underline"
                    href={API_ATTRIBUTION.publisher.termsUrl}
                  >
                    {API_ATTRIBUTION.publisher.termsUrl}
                  </a>
                </p>
              </div>
              <Disclosure title="複製標示文字" meta="HTML／Markdown" defaultOpen>
                <p className="mb-3 font-semibold text-text">
                  {API_ATTRIBUTION.publisher.requiredText}
                </p>
                {[
                  { label: 'HTML', code: API_ATTRIBUTION.htmlSnippet },
                  { label: 'Markdown', code: API_ATTRIBUTION.markdownSnippet },
                ].map((snippet) => (
                  <div key={snippet.label} className="mb-2 last:mb-0">
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span>{snippet.label}</span>
                      <CopyButton text={snippet.code} className="bg-background" />
                    </div>
                    <pre
                      tabIndex={0}
                      aria-label={snippet.label}
                      className="overflow-x-auto rounded-xl bg-background p-3 text-label text-text"
                    >
                      <code>{snippet.code}</code>
                    </pre>
                  </div>
                ))}
              </Disclosure>
            </div>
          </section>

          <section className="mb-10">
            <SectionTitle>流量與授權</SectionTitle>
            <div className={GROUP}>
              {USAGE_RULES.map((rule) => (
                <div key={rule.label} className="px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium text-text">{rule.label}</span>
                    <span className="shrink-0 text-sm font-semibold text-text">{rule.value}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-text-muted">{rule.note}</p>
                </div>
              ))}
              <Disclosure title="使用限制與授權聲明">
                <ul className="mb-3 list-disc space-y-1 pl-5">
                  <li>使用或再散布前，請先確認各 provider 的條款與授權範圍。</li>
                  <li>
                    公開頁面要求標示資料來源與 attribution；目前 metadata 未提供 provider 授權保證。
                  </li>
                  <li>
                    商業用途建議聯繫{' '}
                    <MailtoLink
                      email={APP_INFO.email}
                      className="text-primary-on-surface underline"
                    />{' '}
                    說明使用情境。
                  </li>
                  <li>禁止大量爬取歷史資料（對 CDN 或 GitHub 造成異常流量）。</li>
                  <li>禁止宣稱為官方臺灣銀行 API。</li>
                </ul>
                <p className="mb-2">
                  <span className="font-semibold text-text">程式碼</span>：以{' '}
                  <a
                    href={APP_INFO.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-on-surface hover:underline"
                  >
                    {APP_INFO.license}
                  </a>{' '}
                  授權釋出，可自由使用、修改，衍生作品須以相同授權開源。
                </p>
                <p className="mb-2">
                  <span className="font-semibold text-text">資料權利</span>
                  ：臺灣銀行與 MoneyBox 資料的原始權利、使用及再散布條款分別由各 provider
                  決定；本頁與 provider metadata 只提供來源及 attribution，不把 GPL
                  程式碼授權套用到來源資料。使用前請自行確認 provider 規範。
                </p>
                <p>
                  <span className="font-semibold text-text">免責聲明</span>
                  ：本工具與臺灣銀行無隸屬關係。資料可能因網路延遲或同步異常而短暫差異。所有匯率僅供參考，實際交易以金融機構公告為準。
                </p>
              </Disclosure>
            </div>
          </section>

          {/* ── 運作原理：資料管線與時間戳記 ── */}
          <section className="mb-10">
            <SectionTitle>資料如何更新</SectionTitle>
            <ol className={`${GROUP} divide-y-0`}>
              {PIPELINE_STEPS.map((step, index) => (
                <li key={step.name} className="flex items-start gap-3 px-4 py-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary-on-surface">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="break-words font-medium text-text">{step.name}</div>
                    <div className="text-sm text-text-muted">{step.note}</div>
                  </div>
                </li>
              ))}
            </ol>
            <div className={`${GROUP} mt-3`}>
              <Disclosure title="資料來源連結" meta={`${DATA_SOURCES.length} 個`}>
                <ul className="space-y-2">
                  {DATA_SOURCES.map((src) => (
                    <li key={src.label}>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary-on-surface hover:underline"
                      >
                        {src.name}
                      </a>
                      <span className="text-text-muted">
                        （{src.label}）{src.note}
                      </span>
                    </li>
                  ))}
                </ul>
              </Disclosure>
              <Disclosure title="時間戳記：updateTime 與 timestamp">
                <FieldList
                  label="時間戳記欄位說明"
                  rows={[
                    {
                      field: 'updateTime',
                      description:
                        '台銀匯率於本系統最後一次實際變動的時間（台灣時區）。只有偵測到數值與前次不同才更新；台銀未發布新牌告時，即使 Actions 持續執行也不會前進。',
                    },
                    {
                      field: 'timestamp',
                      description: '同上，UTC ISO 8601 格式，與 updateTime 同步更新。',
                    },
                  ]}
                />
                <p className="mt-3">
                  應用介面的「來源」時間對應
                  updateTime，代表台銀牌告上次實際更新的時刻；「刷新」時間則是瀏覽器本次成功取得資料的時刻。非交易時段、例假日或台銀尚未發布新牌告時，兩者相差數小時乃至跨日屬預期行為，並非資料延遲。
                </p>
              </Disclosure>
              <Disclosure title="排程與快取建議">
                <p className="mb-2">
                  Actions 每 5 分鐘抓取台銀 CSV，與前次 rates 比對；完全相同就不寫檔、不
                  commit，只有至少一個幣別變動才寫入新的 latest.json 並更新 updateTime。
                </p>
                <p className="mb-2">
                  排程使用 cron <code className="font-mono text-xs text-text">*/5 * * * *</code>
                  ，受 GitHub Actions 佇列影響可能延遲 1–10
                  分鐘；需要高精度即時匯率請改訂閱台銀官方牌告或金融數據服務商。
                </p>
                <p>
                  瀏覽器端建議依賴 HTTP cache 與 5 分鐘 client 快取；跨域 CDN 請求不要主動附加
                  If-None-Match 等非 safelisted 標頭，以免觸發預檢失敗。
                </p>
              </Disclosure>
            </div>
          </section>

          {/* ── 相關資源 ── */}
          <section className="mb-10">
            <SectionTitle>相關資源</SectionTitle>
            <div className={GROUP}>
              {RESOURCES.map((item) => (
                <a
                  key={item.title}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-0 items-center gap-3 px-4 py-3.5 transition-colors active:bg-background"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-text">{item.title}</span>
                    <span className="block text-sm text-text-muted">{item.desc}</span>
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-text-muted" aria-hidden />
                </a>
              ))}
              <Link
                to="/guide/"
                className="flex min-w-0 items-center gap-3 px-4 py-3.5 transition-colors active:bg-background"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-text">使用指南</span>
                  <span className="block text-sm text-text-muted">網頁介面使用教學</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden />
              </Link>
            </div>
          </section>

          {/* ── FAQ ── */}
          <section className="mb-10">
            <SectionTitle>常見問題</SectionTitle>
            <div className={GROUP}>
              {OPEN_DATA_PAGE_SEO.faqContent?.map((item) => (
                <Disclosure key={item.question} title={item.question}>
                  <p className="break-words">{item.answer}</p>
                </Disclosure>
              ))}
            </div>
          </section>

          <AnswerCapsule items={OPEN_DATA_PAGE_SEO.answerCapsule ?? []} />

          {/* ── CTA ── */}
          <div className="mt-8 rounded-2xl bg-surface p-5 text-center">
            <p className="mb-3 text-sm text-text-muted">
              不想呼叫 API？直接使用換算工具，免安裝、免帳號。
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary-strong px-5 py-2.5 text-sm font-semibold text-white transition-transform active:scale-[0.98]"
            >
              開啟換算工具
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default OpenData;
