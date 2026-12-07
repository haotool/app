import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_CONFIG, RAW_DATA_BASE, CDN_DATA_BASE } from '../seo-paths.config.mjs';
import { APP_INFO } from '../src/config/app-info.ts';
import { FX_BANK_SOURCE_URL, FX_PROVIDER_METADATA } from '../../shared/fx/provider-metadata.mjs';
import { API_SEMANTICS_DOC, API_SEMANTICS_SCHEMA_VERSION } from '../src/config/api-semantics-v2.ts';
import { FX_V3_PUBLIC, PROVIDER_RATES_PATH } from '../src/config/api-endpoints.ts';
import { buildPublicRateProviderMetadata } from '../src/config/rateProviderPublicMetadata.ts';
import { FX_PUBLISHER, FX_V2_SUNSET_DATE } from '../../shared/fx/publisher-metadata.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf-8'));
const APP_VERSION = pkg.version;

// FX_V3_PUBLIC=false 時維持 v2 公開契約版本，v3 schema 不被宣告為主要入口。
const API_VERSION = FX_V3_PUBLIC ? '3.0.0' : '2.1.0';

const FX_V3_CONTRACT = JSON.parse(readFileSync(resolve(ROOT, '../shared/fx/schema.json'), 'utf-8'));
const FX_V3_SCHEMAS = Object.fromEntries(
  Object.entries(FX_V3_CONTRACT.$defs).map(([name, schema]) => [
    name,
    JSON.parse(JSON.stringify(schema).replaceAll('#/$defs/', '#/components/schemas/')),
  ]),
);

const constantsPath = resolve(ROOT, 'src/features/ratewise/constants.ts');
const constantsContent = readFileSync(constantsPath, 'utf-8');
const currencyKeys = [...constantsContent.matchAll(/^\s+([A-Z]{3}):\s*\{/gm)].map((m) => m[1]);

const SUPPORTED_CURRENCIES =
  currencyKeys.length > 0
    ? currencyKeys
    : [
        'USD',
        'HKD',
        'GBP',
        'AUD',
        'CAD',
        'SGD',
        'CHF',
        'JPY',
        'NZD',
        'THB',
        'PHP',
        'IDR',
        'EUR',
        'KRW',
        'VND',
        'MYR',
        'CNY',
      ];

const rateModeStrategies = JSON.parse(
  readFileSync(resolve(ROOT, 'src/config/rate-mode-strategies.json'), 'utf-8'),
);
const publisherSchema = {
  type: 'object',
  description:
    'RateWise API 發布者與使用條款；必須顯示 requiredText，連結可自行加 rel="nofollow"、rel="sponsored" 或 rel="ugc"。',
  properties: {
    name: { type: 'string', example: FX_PUBLISHER.name },
    url: { type: 'string', format: 'uri', example: FX_PUBLISHER.url },
    termsUrl: { type: 'string', format: 'uri', example: FX_PUBLISHER.termsUrl },
    requiredText: { type: 'string', example: FX_PUBLISHER.requiredText },
  },
  required: ['name', 'url', 'termsUrl', 'requiredText'],
  example: { ...FX_PUBLISHER },
};

const publicProviderMetadata = buildPublicRateProviderMetadata({
  dataBaseUrl: '/public/rates',
  supportedCurrencies: SUPPORTED_CURRENCIES,
  historyDateToken: '{date}',
});
const exchangeShopProvider = publicProviderMetadata.providers.find(
  (provider) => provider.sourceKind === 'exchange-shop',
);
const EXCHANGE_SHOP_PROVIDER_IDS = publicProviderMetadata.providers
  .filter((provider) => provider.sourceKind === 'exchange-shop')
  .map((provider) => provider.providerId);
const EXCHANGE_SHOP_LATEST_PATH = PROVIDER_RATES_PATH.latest('{providerId}');
const EXCHANGE_SHOP_HISTORY_PATH = PROVIDER_RATES_PATH.history('{providerId}', '{date}');

const providerIdPathParameter = {
  name: 'providerId',
  in: 'path',
  required: true,
  description: '匯率來源 providerId。目前換錢所 provider 為 moneybox。',
  schema: {
    type: 'string',
    enum: EXCHANGE_SHOP_PROVIDER_IDS,
    example: exchangeShopProvider?.providerId ?? 'moneybox',
  },
};

const cdnResponseHeaders = {
  ETag: {
    description: '資源版本標識符，用於後續 If-None-Match 條件式請求（可節省約 5 KB／次）',
    schema: { type: 'string', example: '"a1b2c3d4e5f6"' },
  },
  'Cache-Control': {
    description: 'CDN 快取控制；資料更新後 jsDelivr 自動 Purge，實際新鮮度約 5 分鐘',
    schema: { type: 'string', example: 'max-age=300, public' },
  },
};

const response304 = {
  description:
    '資料未變更（ETag 條件式請求命中，零 body，僅 CDN 端點支援）。' +
    '請求時帶入 If-None-Match: <ETag 值> 即可觸發。',
  headers: {
    ETag: {
      description: '與前次回應相同的 ETag 值',
      schema: { type: 'string' },
    },
  },
};

const response404 = {
  description:
    '指定日期無歷史資料。常見原因：日期為國定假日（台銀未開市）、' +
    '早於資料收集起始日，或格式不符 YYYY-MM-DD 正則。',
};

const response429 = {
  description:
    '請求超過速率限制（僅 GitHub Raw 端點；未認證 IP 限 60 req/hr）。' +
    '建議改用 CDN 端點（jsDelivr）以避免觸發此限制。',
  headers: {
    'Retry-After': {
      description: '建議等待秒數後重試',
      schema: { type: 'integer', example: 3600 },
    },
  },
};

const semanticRateTypeBlockSchema = {
  type: 'object',
  description: 'v2 語意化匯率區塊（additive；legacy buy/sell 仍保留）',
  properties: {
    buy: {
      type: ['number', 'null'],
      description: `@deprecated ${FX_V2_SUNSET_DATE} — 銀行視角買入價；請改用 customerSellForeignRate（客戶賣外幣回 TWD）`,
      example: 32.015,
    },
    sell: {
      type: ['number', 'null'],
      description: `@deprecated ${FX_V2_SUNSET_DATE} — 銀行視角賣出價；請改用 customerBuyForeignRate（客戶用 TWD 買外幣）`,
      example: 32.085,
    },
    customerBuyForeignRate: {
      type: ['number', 'null'],
      description: '客戶用 TWD 買外幣（銀行賣出）；對應 legacy sell',
      example: 32.085,
    },
    customerSellForeignRate: {
      type: ['number', 'null'],
      description: '客戶用外幣賣回 TWD（銀行買入）；對應 legacy buy',
      example: 32.015,
    },
    midMarketRate: {
      type: ['number', 'null'],
      description: '參考中間價：(buy + sell) / 2',
      example: 32.05,
    },
    bankSellTwdPerUnit: {
      type: ['number', 'null'],
      description: '每 1 單位外幣的 TWD 賣價（1 / sell）',
      example: 0.03117,
    },
    rateType: {
      type: 'string',
      enum: ['cash', 'spot'],
      example: 'cash',
    },
    currency: {
      type: 'string',
      description: 'ISO 4217 幣別代碼',
      example: 'USD',
    },
  },
  required: [
    'buy',
    'sell',
    'customerBuyForeignRate',
    'customerSellForeignRate',
    'midMarketRate',
    'rateType',
    'currency',
  ],
};

const currencyRateDetailSchema = {
  type: 'object',
  description: '單一幣別的完整四種報價（即期與現金的買入/賣出）',
  properties: {
    spot: {
      type: 'object',
      description: '即期匯率（電匯/帳戶轉帳適用）',
      properties: {
        buy: {
          type: 'number',
          description: `@deprecated ${FX_V2_SUNSET_DATE} — 即期買入匯率（銀行視角）；請改用 customerSellForeignRate`,
          example: 32.015,
        },
        sell: {
          type: 'number',
          description: `@deprecated ${FX_V2_SUNSET_DATE} — 即期賣出匯率（銀行視角）；請改用 customerBuyForeignRate`,
          example: 32.085,
        },
        customerBuyForeignRate: {
          type: 'number',
          description: '客戶用 TWD 買外幣（即期）；對應 legacy sell',
          example: 32.085,
        },
        customerSellForeignRate: {
          type: 'number',
          description: '客戶用外幣賣回 TWD（即期）；對應 legacy buy',
          example: 32.015,
        },
        midMarketRate: { type: 'number', example: 32.05 },
        bankSellTwdPerUnit: { type: 'number', example: 0.03117 },
        rateType: { type: 'string', enum: ['spot'], example: 'spot' },
        currency: { type: 'string', example: 'USD' },
      },
      required: ['buy', 'sell'],
    },
    cash: {
      type: 'object',
      description: '現金匯率（臨櫃換鈔適用）',
      properties: {
        buy: {
          type: 'number',
          description: `@deprecated ${FX_V2_SUNSET_DATE} — 現金買入匯率（銀行視角）；請改用 customerSellForeignRate`,
          example: 31.73,
        },
        sell: {
          type: 'number',
          description: `@deprecated ${FX_V2_SUNSET_DATE} — 現金賣出匯率（銀行視角）；請改用 customerBuyForeignRate`,
          example: 32.385,
        },
        customerBuyForeignRate: {
          type: 'number',
          description: '客戶用 TWD 買外幣（現金）；對應 legacy sell',
          example: 32.385,
        },
        customerSellForeignRate: {
          type: 'number',
          description: '客戶用外幣賣回 TWD（現金）；對應 legacy buy',
          example: 31.73,
        },
        midMarketRate: { type: 'number', example: 32.0575 },
        bankSellTwdPerUnit: { type: 'number', example: 0.03087 },
        rateType: { type: 'string', enum: ['cash'], example: 'cash' },
        currency: { type: 'string', example: 'USD' },
      },
      required: ['buy', 'sell'],
    },
  },
  required: ['spot', 'cash'],
};

const currencyRateV2Schema = {
  type: 'object',
  description: `v2 語意化匯率物件（customer-centric additive 欄位；spec §二十一）。legacy buy/sell 仍保留至 ${FX_V2_SUNSET_DATE} 文件 sunset。`,
  properties: {
    name: { type: 'string', example: '美金' },
    spot: semanticRateTypeBlockSchema,
    cash: semanticRateTypeBlockSchema,
  },
  required: ['spot', 'cash'],
};

const ratesResponseSchema = {
  type: 'object',
  description: '匯率資料回應（每 5 分鐘由 GitHub Actions 自動同步）',
  properties: {
    schemaVersion: {
      type: 'string',
      description: 'API 語意版本（有別於 App semver）',
      example: API_SEMANTICS_SCHEMA_VERSION,
    },
    asOf: {
      type: 'string',
      format: 'date-time',
      description: '牌告生效時間（通常對應 timestamp 或 updateTime）',
      example: '2026-06-27T04:00:00.000Z',
    },
    timestamp: {
      type: 'string',
      format: 'date-time',
      description: '資料抓取時間（ISO 8601 字串，UTC）',
      example: '2026-05-07T17:25:48.209Z',
    },
    updateTime: {
      type: 'string',
      description: '台灣銀行牌告顯示時間（台灣時間 UTC+8）',
      example: '2026/05/08 01:25:48',
    },
    source: {
      type: 'string',
      description: '匯率資料來源名稱',
      example: '臺灣銀行牌告匯率',
    },
    rates: {
      type: 'object',
      description:
        '各幣別簡化參考匯率（相容舊版欄位）。若要對齊 App 的 auto / sell / mid 匯率模式，請使用 details 搭配 x-rate-mode-strategies。',
      additionalProperties: {
        type: 'number',
        description: '該幣別對 TWD 的簡化參考匯率',
      },
      example: { USD: 32.085, JPY: 0.2088, EUR: 35.12 },
    },
    details: {
      type: 'object',
      description:
        '各幣別完整四種報價資料（以幣別代碼為 key）；v2 欄位見 CurrencyRateV2 / CurrencyRateDetail',
      additionalProperties: { $ref: '#/components/schemas/CurrencyRateDetail' },
      example: {
        USD: { spot: { buy: 32.015, sell: 32.085 }, cash: { buy: 31.73, sell: 32.385 } },
        JPY: { spot: { buy: 0.2078, sell: 0.2088 }, cash: { buy: 0.2041, sell: 0.2119 } },
      },
    },
  },
  required: ['timestamp', 'updateTime', 'source', 'rates', 'details'],
};

const exchangeShopRateBlockSchema = {
  type: 'object',
  description: '換錢所單一幣別報價（legacy + v2 additive）',
  properties: {
    currency: { type: 'string', example: 'TWD' },
    base: { type: ['number', 'null'], example: 44.9 },
    buy: {
      type: ['number', 'null'],
      description: `@deprecated ${FX_V2_SUNSET_DATE} — 換錢所買入價；請改用 customerSellForeignRate`,
      example: 45.1,
    },
    sell: {
      type: ['number', 'null'],
      description: `@deprecated ${FX_V2_SUNSET_DATE} — 換錢所賣出價；請改用 customerBuyForeignRate`,
      example: 44.9,
    },
    spbuy: { type: ['number', 'null'], example: 45.2 },
    spsell: { type: ['number', 'null'], example: 44.8 },
    customerBuyForeignRate: {
      type: ['number', 'null'],
      description: '客戶用 TWD 買外幣（換錢所賣出）；MoneyBox TWD 對應 rates.TWD.sell（KRW/TWD）',
      example: 46.5,
    },
    customerSellForeignRate: {
      type: ['number', 'null'],
      description: '客戶用外幣賣回 TWD（換錢所買入）；對應 legacy buy',
      example: 46.0,
    },
    midMarketRate: {
      type: ['number', 'null'],
      description: '參考中間價：(buy + sell) / 2',
      example: 46.25,
    },
    quoteUnit: {
      type: 'string',
      enum: ['TWD_PER_FOREIGN', 'KRW_PER_TWD'],
      description: '報價單位；MoneyBox TWD 為 KRW_PER_TWD（與台銀 TWD_PER_FOREIGN 相反）',
      example: 'KRW_PER_TWD',
    },
    quotePerBaseUnit: {
      type: ['number', 'null'],
      description: '每 1 TWD 可換 KRW（KRW_PER_TWD 時等同 sell；台銀語意為 1/sell）',
      example: 46.5,
    },
  },
  required: ['currency', 'base', 'buy', 'sell', 'spbuy', 'spsell'],
};

const exchangeShopRatesResponseSchema = {
  type: 'object',
  description:
    '換錢所匯率資料回應。MoneyBox 以 KRW 為基準；TWD rate 表示 1 TWD 可換多少 KRW（sell 直接乘算）。',
  properties: {
    schemaVersion: {
      type: 'string',
      description: 'API 語意版本（有別於 App semver）',
      example: API_SEMANTICS_SCHEMA_VERSION,
    },
    asOf: {
      type: 'string',
      format: 'date-time',
      description: '資料生效時間（通常對應 timestamp）',
      example: '2026-06-27T04:00:00.000Z',
    },
    semanticFieldMapping: {
      type: 'object',
      description: 'v2 語意欄位對照（見 open-data / latest.json metadata）',
    },
    quoteUnit: {
      type: 'string',
      enum: ['KRW_PER_TWD'],
      description: 'MoneyBox TWD 報價單位（與台銀 details 語意不同）',
      example: 'KRW_PER_TWD',
    },
    timestamp: {
      type: 'string',
      format: 'date-time',
      description: '資料抓取時間（ISO 8601 字串，UTC）',
      example: '2026-05-07T17:25:48.209Z',
    },
    updateTime: {
      type: 'string',
      description: 'MoneyBox 資料更新時間（首爾時間 UTC+9）',
      example: '2026/05/08 02:25:48',
    },
    source: {
      type: 'string',
      example: 'MoneyBox (明洞換匯所聯盟)',
    },
    sourceUrl: {
      type: 'string',
      format: 'uri',
      example: FX_PROVIDER_METADATA.moneybox.sourceUrl.replace(/\/$/, ''),
    },
    base: {
      type: 'string',
      example: 'KRW',
    },
    rates: {
      type: 'object',
      additionalProperties: {
        $ref: '#/components/schemas/ExchangeShopRateV2',
      },
    },
  },
  required: ['timestamp', 'updateTime', 'source', 'sourceUrl', 'base', 'rates'],
};

const rateProviderSchema = {
  type: 'object',
  description: '匯率來源 provider metadata。分類使用 sourceKind，實際來源使用 providerId。',
  properties: {
    providerId: { type: 'string', examples: ['bot', 'moneybox'] },
    sourceKind: { type: 'string', enum: ['bank', 'exchange-shop'] },
    name: { type: 'string', examples: ['臺灣銀行', 'MoneyBox (明洞換匯所聯盟)'] },
    sourceUrl: { type: 'string', format: 'uri' },
    supportedCurrencies: {
      type: 'array',
      description: `該 provider 在 App 與舊端點覆蓋的幣別清單（例如臺灣銀行含 TWD 基準幣與 ${SUPPORTED_CURRENCIES.filter((code) => code !== 'TWD').length} 種外幣）。v3 的實際報價能力以 provider snapshot 的 quotes（fromCurrency／toCurrency）為準，可包含非 TWD 的雙向報價，請勿僅依此清單篩選。`,
      items: { type: 'string' },
    },
    supportedRateTypes: {
      type: 'array',
      items: { type: 'string', enum: ['cash', 'spot'] },
    },
    currentEndpoint: { type: 'string' },
    historyEndpoint: { type: 'string' },
    termsUrl: { type: ['string', 'null'], format: 'uri' },
    redistributionStatus: { type: 'string', enum: ['verified', 'unknown', 'restricted'] },
    attribution: { type: 'string' },
  },
  required: [
    'providerId',
    'sourceKind',
    'name',
    'sourceUrl',
    'supportedCurrencies',
    'supportedRateTypes',
    'currentEndpoint',
    'historyEndpoint',
    'termsUrl',
    'redistributionStatus',
    'attribution',
  ],
};

const pairInfoSchema = {
  type: 'object',
  description: '幣對靜態資訊（指向即時匯率 CDN 的入口）',
  properties: {
    publisher: { $ref: '#/components/schemas/Publisher', example: { ...FX_PUBLISHER } },
    pair: { type: 'string', example: 'USD/TWD' },
    from: { type: 'string', example: 'USD' },
    to: { type: 'string', example: 'TWD' },
    slug: { type: 'string', example: 'usd-twd' },
    pageUrl: {
      type: 'string',
      format: 'uri',
      example: `${SITE_CONFIG.url}usd-twd/`,
    },
    liveRateUrl: {
      type: 'string',
      format: 'uri',
      description: '臺灣銀行牌告 latest.json，提供 v2 buy/sell 相容欄位。',
      example: `${RAW_DATA_BASE}/public/rates/latest.json`,
    },
    rateFieldPath: {
      type: 'string',
      description: '在 legacy liveRateUrl 回應中定位此幣別的 details 路徑。',
      example: 'details.USD',
    },
    ...(FX_V3_PUBLIC
      ? {
          legacyRateUrl: {
            type: 'string',
            format: 'uri',
            description: 'v2 相容報價 JSON，與 liveRateUrl 指向同一端點。',
          },
          v3CurrentUrl: {
            type: 'string',
            format: 'uri',
            description: 'v3 atomic current pointer；使用前須驗證 manifest 與 objects 的 SHA-256。',
          },
          v3ContractUrl: { type: 'string', format: 'uri' },
          canonicalFields: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
        }
      : {}),
    rateModes: {
      type: 'object',
      description: 'v2 相容匯率模式欄位對照，適用於 legacy buy/sell/mid。',
      example: rateModeStrategies,
    },
    source: { type: 'string', example: '臺灣銀行牌告匯率' },
  },
  required: [
    'pair',
    'from',
    'to',
    'slug',
    'pageUrl',
    'liveRateUrl',
    'rateFieldPath',
    ...(FX_V3_PUBLIC ? ['v3CurrentUrl', 'v3ContractUrl', 'canonicalFields'] : []),
    'rateModes',
    'source',
  ],
};

const deprecateLegacy = (schemas) =>
  FX_V3_PUBLIC
    ? Object.fromEntries(
        Object.entries(schemas).map(([name, schema]) => [name, { ...schema, deprecated: true }]),
      )
    : schemas;

const FX_V3_PATHS = {
  '/ratewise/api/v3/current.json': {
    get: {
      summary: '取得 v3 已驗證發布指標',
      description:
        '回傳不可變 v3 manifest 的內容位址。用戶端必須先驗證 manifest 與 provider snapshot 的 SHA-256，再使用 canonical rate 試算。',
      operationId: 'getFxV3CurrentRelease',
      tags: ['FX API v3'],
      servers: [
        {
          url: 'https://app.haotool.org',
          description:
            'Canonical（edge 快取）；備援為 GitHub Raw data 分支同名路徑 public/rates/v3/。',
        },
      ],
      responses: {
        200: {
          description: 'v3 current release pointer',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/CurrentRelease' } },
          },
        },
        404: {
          description:
            'v3 data branch gate is not enabled or no current release has been published',
        },
      },
    },
  },
  '/ratewise/api/v3/releases/{releaseId}.json': {
    get: {
      summary: '取得 v3 不可變 release manifest',
      operationId: 'getFxV3ReleaseManifest',
      tags: ['FX API v3'],
      servers: [
        {
          url: 'https://app.haotool.org',
          description:
            'Canonical（edge 快取）；備援為 GitHub Raw data 分支同名路徑 public/rates/v3/。',
        },
      ],
      parameters: [
        {
          name: 'releaseId',
          in: 'path',
          required: true,
          schema: { type: 'string', pattern: '^[a-f0-9]{64}$' },
        },
      ],
      responses: {
        200: {
          description: 'v3 release manifest',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ReleaseManifest' } },
          },
        },
        404: { description: 'Release 不存在' },
      },
    },
  },
  '/ratewise/api/v3/objects/{objectId}.json': {
    get: {
      summary: '取得 v3 內容定址資料物件',
      operationId: 'getFxV3Object',
      tags: ['FX API v3'],
      servers: [
        {
          url: 'https://app.haotool.org',
          description:
            'Canonical（edge 快取）；備援為 GitHub Raw data 分支同名路徑 public/rates/v3/。',
        },
      ],
      parameters: [
        {
          name: 'objectId',
          in: 'path',
          required: true,
          schema: { type: 'string', pattern: '^[a-f0-9]{64}$' },
        },
      ],
      responses: {
        200: {
          description:
            'v3 provider snapshot or history object; response bytes must match manifest sha256',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/ProviderSnapshot' } },
          },
        },
        404: { description: 'Object 不存在' },
      },
    },
  },
};

const FX_V3_CONTRACT_SUMMARY = {
  schemaVersion: '3.0',
  schemaUrl: FX_V3_CONTRACT.$id,
  canonicalRate: FX_V3_CONTRACT.$defs.QuoteSnapshot.properties.rate.description,
  estimateModes: ['EXACT_IN', 'EXACT_OUT'],
  releasePointer: 'https://app.haotool.org/ratewise/api/v3/current.json',
  hashAlgorithm: 'SHA-256 over final UTF-8 bytes',
};

const openApiSpec = {
  openapi: '3.1.0',
  jsonSchemaDialect: 'https://json-schema.org/draft/2020-12/schema',
  info: {
    title: `${APP_INFO.shortName} 匯率 API`,
    version: API_VERSION,
    description: [
      FX_V3_PUBLIC
        ? '方向明確的匯率 v3 靜態 JSON API，以不可變 release manifest、SHA-256 content-addressed objects 與 provider snapshot 為 canonical contract；legacy latest/history 端點僅作相容投影。'
        : '臺灣銀行牌告匯率靜態 JSON API，每 5 分鐘由 GitHub Actions 自動同步。',
      '',
      '**匯率類型說明：**',
      '- `cash_buy`（現金買入）：銀行以此價收購外幣現鈔（你拿外幣換台幣）',
      '- `cash_sell`（現金賣出）：銀行以此價賣出外幣現鈔（你拿台幣換外幣現金）',
      '- `spot_buy`（即期買入）：電匯/帳戶轉入匯率（你匯款回台灣）',
      '- `spot_sell`（即期賣出）：電匯/帳戶轉出匯率（你從台灣匯款出去）',
      '',
      ...(FX_V3_PUBLIC
        ? [
            `**v3 核心規則：** ${FX_V3_CONTRACT.$defs.ReleaseManifest.properties.calculationRule.const}。`,
          ]
        : [
            '**重要提示：** 賣出（sell）= 銀行賣給你外幣的價格 = 你拿台幣換外幣看此價；',
            '買入（buy）= 銀行收你外幣的價格 = 你拿外幣換台幣看此價。',
          ]),
      '',
      `**v2 相容匯率模式對應（已棄用，${FX_V2_SUNSET_DATE} 臺北時間停止更新）：**`,
      '- `auto`：來源外幣用 `{rateType}.buy`，目標外幣用 `{rateType}.sell`；TWD 視為 1。',
      '- `sell`：來源與目標皆用 `{rateType}.sell`。',
      '- `mid`：來源與目標皆用 `({rateType}.buy + {rateType}.sell) / 2`。',
      '',
      '匯率僅供參考，實際交易請以金融機構公告為準。',
    ].join('\n'),
    contact: {
      name: 'haotool',
      email: pkg.author?.email || 'haotool.org@gmail.com',
      url: pkg.author?.url || 'https://haotool.org',
    },
    license: {
      name: 'GPL-3.0',
      url: 'https://www.gnu.org/licenses/gpl-3.0.html',
    },
    'x-source': '臺灣銀行牌告匯率',
    'x-source-url': FX_BANK_SOURCE_URL,
    'x-update-frequency': 'every 5 minutes',
    'x-base-currency': 'TWD',
    'x-rate-modes': ['auto', 'sell', 'mid'],
    'x-rate-mode-strategies': rateModeStrategies,
    'x-rate-providers': publicProviderMetadata,
    'x-supported-currencies': SUPPORTED_CURRENCIES,
    'x-webapp': SITE_CONFIG.url,
    'x-publisher': { ...FX_PUBLISHER },
    'x-documentation': `${SITE_CONFIG.url}open-data/`,
    'x-app-version': APP_VERSION,
    ...(FX_V3_PUBLIC
      ? { 'x-schema-version': '3.0', 'x-legacy-schema-version': API_SEMANTICS_SCHEMA_VERSION }
      : { 'x-schema-version': API_SEMANTICS_SCHEMA_VERSION }),
    'x-semantics-doc': API_SEMANTICS_DOC.publicUrl,
    'x-code-license': 'GPL-3.0',
    'x-data-license-note':
      'Provider data terms and redistribution rights are separate from the repository code license.',
    'x-data-providers': publicProviderMetadata.providers.map((provider) => ({
      providerId: provider.providerId,
      termsUrl: provider.termsUrl,
      redistributionStatus: provider.redistributionStatus,
      attribution: provider.attribution,
    })),
  },
  'x-changelog': {
    '2.1.0': {
      date: '2026-06-27',
      summary:
        '換錢所 provider JSON 新增 schemaVersion、quoteUnit、semanticFieldMapping 與 ExchangeShopRateV2 語意欄位。',
      'app-version': APP_VERSION,
    },
    '2.0.0': {
      date: '2026-06-27',
      summary:
        '新增 customer-centric v2 語意欄位（customerBuyForeignRate 等）與 schemaVersion；legacy buy/sell 保留。',
      'app-version': APP_VERSION,
    },
    '1.2.0': {
      date: '2026-05-09',
      summary: '新增 MoneyBox 換錢所 current/history 端點與 provider metadata 合約。',
      'app-version': APP_VERSION,
    },
    '1.1.0': {
      date: '2026-05-08',
      summary: '新增 App 匯率模式欄位對照與幣對 rateModes 規格，並對齊資料端時間欄位格式。',
      'app-version': APP_VERSION,
    },
    '1.0.0': {
      date: '2026-03-21',
      summary: '初始 API 版本。包含最新匯率、歷史匯率、幣對資訊三個端點。',
      'app-version': APP_VERSION,
    },
  },
  servers: [
    {
      url: CDN_DATA_BASE,
      description:
        'CDN（jsDelivr）— 建議端點，全球 PoP 節點加速。' +
        '排程約每 5 分鐘檢查臺灣銀行；資料新鮮度取決於上游發布、排程執行與 CDN 快取。請檢查來源時間及 provider 狀態。',
    },
    {
      url: RAW_DATA_BASE,
      description:
        'GitHub Raw — data 分支的替代來源，仍可能命中快取。需核對資料版本時，請核對 v3 pointer、manifest 與 object 的雜湊。',
    },
  ],
  paths: {
    ...(FX_V3_PUBLIC ? FX_V3_PATHS : {}),
    [EXCHANGE_SHOP_LATEST_PATH]: {
      get: {
        summary: '取得指定 provider 最新換錢所匯率',
        description: [
          '取得指定 provider 的最新換錢所匯率資料。',
          '目前 App 只在 KRW 相關換算啟用 MoneyBox，且換錢所來源固定視為現金匯率。',
          'CDN 端點支援 ETag 條件式請求（If-None-Match）。',
        ].join(' '),
        operationId: 'getExchangeShopProviderRates',
        tags: ['匯率資料', '匯率來源'],
        parameters: [
          providerIdPathParameter,
          {
            name: 'If-None-Match',
            in: 'header',
            required: false,
            description: 'ETag 條件式請求標頭；帶入前次回應的 ETag 值，資料未變時可節省傳輸。',
            schema: { type: 'string', example: '"a1b2c3d4e5f6"' },
          },
        ],
        responses: {
          200: {
            description: '成功取得指定 provider 最新換錢所匯率',
            headers: cdnResponseHeaders,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ExchangeShopRatesResponse' },
              },
            },
          },
          304: response304,
          429: response429,
        },
      },
    },
    [EXCHANGE_SHOP_HISTORY_PATH]: {
      get: {
        summary: '取得指定 provider 指定日期換錢所歷史匯率',
        description: [
          '取得指定 provider 與指定日期的換錢所歷史匯率快照。',
          '資料路徑與台銀 history 分離，避免銀行與換錢所歷史資料語意混用。',
        ].join(' '),
        operationId: 'getExchangeShopProviderHistoryRates',
        tags: ['匯率資料', '匯率來源'],
        parameters: [
          providerIdPathParameter,
          {
            name: 'date',
            in: 'path',
            required: true,
            description: '查詢日期，格式 YYYY-MM-DD。',
            schema: {
              type: 'string',
              pattern: '^\\d{4}-\\d{2}-\\d{2}$',
              example: '2026-05-09',
            },
          },
          {
            name: 'If-None-Match',
            in: 'header',
            required: false,
            description: 'ETag 條件式請求標頭；帶入前次回應的 ETag 值，資料未變時可節省傳輸。',
            schema: { type: 'string', example: '"a1b2c3d4e5f6"' },
          },
        ],
        responses: {
          200: {
            description: '成功取得指定 provider 歷史換錢所匯率',
            headers: cdnResponseHeaders,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ExchangeShopRatesResponse' },
              },
            },
          },
          304: response304,
          404: response404,
          429: response429,
        },
      },
    },
    '/ratewise/api/pairs/{pair}.json': {
      get: {
        summary: '取得指定幣對資訊',
        description: [
          '取得指定幣對（如 usd-twd）的靜態資訊，包含幣對代碼、即時匯率 CDN 端點、',
          '匯率欄位路徑與對應落地頁 URL。適合搜尋系統與 AI agent 查詢特定幣對。',
        ].join(''),
        operationId: 'getPairInfo',
        tags: ['幣對資訊'],
        parameters: [
          {
            name: 'pair',
            in: 'path',
            required: true,
            description: '幣對代碼，格式 {from}-twd（例如 usd-twd、jpy-twd）',
            schema: {
              type: 'string',
              enum: [
                'usd-twd',
                'jpy-twd',
                'eur-twd',
                'gbp-twd',
                'cny-twd',
                'krw-twd',
                'hkd-twd',
                'aud-twd',
                'cad-twd',
                'sgd-twd',
                'thb-twd',
                'nzd-twd',
                'chf-twd',
                'vnd-twd',
                'php-twd',
                'idr-twd',
                'myr-twd',
              ],
              example: 'usd-twd',
            },
          },
        ],
        servers: [
          { url: 'https://app.haotool.org', description: `${APP_INFO.shortName} 應用程式伺服器` },
        ],
        responses: {
          200: {
            description: '成功取得幣對資訊',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/PairInfo' },
              },
            },
          },
        },
      },
    },
    '/public/rates/latest.json': {
      get: {
        summary: '取得最新匯率',
        description: [
          '取得臺灣銀行最新牌告匯率資料。',
          '資料每 5 分鐘由 GitHub Actions 自動同步。',
          '包含各幣別的現金買入、現金賣出、即期買入、即期賣出四種報價。',
          'CDN 端點支援 ETag 條件式請求（If-None-Match），資料未變時回傳 304（零 body）。',
        ].join(' '),
        operationId: 'getLatestRates',
        tags: ['匯率資料'],
        parameters: [
          {
            name: 'If-None-Match',
            in: 'header',
            required: false,
            description: 'ETag 條件式請求標頭；帶入前次回應的 ETag 值，資料未變時可節省傳輸。',
            schema: { type: 'string', example: '"a1b2c3d4e5f6"' },
          },
        ],
        responses: {
          200: {
            description: '成功取得最新匯率資料',
            headers: cdnResponseHeaders,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RatesResponse' },
              },
            },
          },
          304: response304,
          429: response429,
        },
      },
    },
    '/public/rates/history/{date}.json': {
      get: {
        summary: '取得指定日期歷史匯率',
        description: [
          '取得指定日期的臺灣銀行牌告匯率歷史資料。',
          '可查詢日期自資料收集起始日起（約 2025-02 至今）；',
          '國定假日（台銀未開市）或收集前日期均無資料，回傳 404。',
          'CDN 端點支援 ETag 條件式請求（If-None-Match），資料未變時回傳 304（零 body）。',
        ].join(''),
        operationId: 'getHistoryRates',
        tags: ['匯率資料'],
        parameters: [
          {
            name: 'date',
            in: 'path',
            required: true,
            description:
              '查詢日期，格式 YYYY-MM-DD。' + '可查詢範圍自 2025-02 起；假日或格式不符回傳 404。',
            schema: {
              type: 'string',
              pattern: '^\\d{4}-\\d{2}-\\d{2}$',
              example: '2025-02-20',
            },
          },
          {
            name: 'If-None-Match',
            in: 'header',
            required: false,
            description: 'ETag 條件式請求標頭；帶入前次回應的 ETag 值，資料未變時可節省傳輸。',
            schema: { type: 'string', example: '"a1b2c3d4e5f6"' },
          },
        ],
        responses: {
          200: {
            description: '成功取得歷史匯率資料',
            headers: cdnResponseHeaders,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RatesResponse' },
              },
            },
          },
          304: response304,
          404: response404,
          429: response429,
        },
      },
    },
  },
  components: {
    schemas: {
      Publisher: publisherSchema,
      ...(FX_V3_PUBLIC ? FX_V3_SCHEMAS : {}),
      // B3 #10：v3 公開後 v2 legacy schema 一律標 deprecated（expand–contract；公開前維持 main 語意）。
      ...deprecateLegacy({
        CurrencyRateDetail: currencyRateDetailSchema,
        CurrencyRateV2: currencyRateV2Schema,
        SemanticRateTypeBlock: semanticRateTypeBlockSchema,
        ExchangeShopRateV2: exchangeShopRateBlockSchema,
        ExchangeShopRatesResponse: exchangeShopRatesResponseSchema,
        RatesResponse: ratesResponseSchema,
      }),
      PairInfo: pairInfoSchema,
      RateProvider: rateProviderSchema,
    },
  },
  tags: [
    {
      name: '匯率資料',
      description: '臺灣銀行牌告匯率相關端點（最新 / 歷史）',
      'x-displayName': '匯率資料',
    },
    {
      name: '幣對資訊',
      description: '幣對靜態資訊端點（幣對代碼、CDN 端點、落地頁 URL）',
      'x-displayName': '幣對資訊',
    },
    {
      name: '匯率來源',
      description: 'provider metadata 與換錢所資料端點',
      'x-displayName': '匯率來源',
    },
  ],
  'x-rate-providers': {
    ...publicProviderMetadata,
  },
  ...(FX_V3_PUBLIC ? { 'x-fx-v3-contract': FX_V3_CONTRACT_SUMMARY } : {}),
  'x-pair-endpoints': {
    description: '各幣對靜態 JSON 端點（供搜尋系統與 AI agent 查詢特定幣對匯率資訊）',
    template: `${SITE_CONFIG.url}api/pairs/{PAIR}.json`,
    example: `${SITE_CONFIG.url}api/pairs/usd-twd.json`,
  },
  'x-deep-link': {
    description: '公開可索引的幣對金額頁與首頁互動 deep-link 模板。',
    preferredLandingPageTemplate: `${SITE_CONFIG.url}{pair}/{amount}/`,
    preferredLandingPageDescription:
      '優先提供公開可索引的 path-based landing page，適合搜尋引擎與 AI agent 引用。',
    interactiveDeepLinkTemplate: `${SITE_CONFIG.url}?amount={AMOUNT}&from={FROM}&to={TO}`,
    interactiveDeepLinkDescription:
      '僅在需要同時指定三個自由變數時使用，作為首頁換算器的互動狀態 URL。',
  },
};

const openapiOutputPath = resolve(ROOT, 'public/openapi.json');
writeFileSync(openapiOutputPath, JSON.stringify(openApiSpec, null, 2) + '\n');
console.log(
  `✅ openapi.json generated: API v${API_VERSION} (app v${APP_VERSION}), OpenAPI 3.1, ${SUPPORTED_CURRENCIES.length} currencies`,
);
