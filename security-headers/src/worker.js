/* global HTMLRewriter, performance, AbortSignal, TextDecoder */

// apps/shared/fx/publisher-metadata.mjs is a deploy dependency of this Worker.
import {
	FX_PUBLISHER,
	FX_V3_CANONICAL_BASE_URL,
	FX_V3_DISCOVERY_LINKS,
	FX_V3_RAW_BASE_URL,
} from '../../apps/shared/fx/publisher-metadata.mjs';
import { FX_DIRECTORY, FX_V3_QUERY_PATHS, fxProblem, renderFxV3Status, renderFxV3View, validateFxV3Query } from './fx-query.js';
import { validManifest, validSnapshotFor } from '../../apps/shared/fx/release.ts';
import { FX_STATUS_HEARTBEAT_URL, isValidHeartbeat } from '../../apps/shared/fx/health.mjs';

/**
 * 安全標頭 Worker v7.4
 *
 * 處理 Cloudflare 無法以固定規則精準表達的安全邏輯。
 * 固定站點級政策由 Cloudflare Edge 管理，Worker 專注於路由分層 CSP、
 * CSP report、分享圖 CORS 與 ratewise 跨域隔離。
 *
 * 變更記錄：
 * - v7.4: 匯率 API v3 入口與選價參數、版本一致性檢查及錯誤復原指引
 * - v7.3: 匯率 API v3 summary.json 精簡牌告表與 RFC 8631 探索 Link 標頭（alternate／service-desc／service-doc）
 * - v7.2: status.json 資料來源健康度（合併 fx-status 心跳與 release）與 pointer Last Known Good（X-FX-Last-Known-Good、no-store）
 * - v7.1: 匯率 API v3 查詢層（latest.json／rates／convert 由同一 release 投影、FX Core 試算）與 RFC 9457 problem+json 錯誤
 * - v7.0: 匯率 API v3 canonical 交付（/ratewise/api/v3/ 代理 data 分支、edge 快取、sha256 驗證與 ETag）
 * - v6.9: RateWise API 與 OpenAPI 回應附加 terms-of-service Link
 * - v6.8: 移除已淘汰的 VERCEL_ORIGIN 回退，靜態 origin 僅由 STATIC_ORIGIN（Cloudflare Pages）決定
 * - v6.7: 新增 a320-flight-deck CSP profile（Google Fonts），Permissions-Policy 允許同源 accelerometer/gyroscope 供手機傾斜操控
 * - v6.6: Cloudflare Web Analytics beacon 上傳 origin 納入所有 HTML profile 的 connect-src
 * - v6.5: Pages 由 Cloudflare Web Analytics 自動注入 beacon，移除失效的 Vercel Analytics CSP 依賴
 * - v6.4: 支援以 STATIC_ORIGIN 切換至 Cloudflare Pages，並保留 VERCEL_ORIGIN 作為回退
 * - v6.3: 上游若將 apex 308 到 www.haotool.org，改寫回 apex，避免與 Worker www→apex 規則互撞
 * - v6.2: 全站 HTML profile connect-src 曾允許 Vercel Analytics（已由 v6.5 移除）
 * - v6.1: 將 Vercel origin 產生的同源 redirect 改寫回公開 host，避免 canonical URL 暴露 Vercel alias
 * - v6.0: 支援以 VERCEL_ORIGIN 將靜態 origin 切換至 Vercel，並移除 upstream Host routing header
 * - v5.9: haotool 根站 img-src 允許 app.haotool.org，修復 canonical 站工具卡圖示被 CSP 擋下
 * - v5.8: papertrade CSP 移除未使用的 Google Fonts style/font 白名單，收斂攻擊面
 * - v5.7: 新增 papertrade CSP profile，connect-src 允許 Bybit 公開行情 WS 與 REST
 * - v5.6: haotool 根站 v2 同步：HTML 路徑改 /tools/、discovery skill 更新為 5 工具工具站敘事、LLM 文件清單補根站 llms.txt
 * - v5.5: split-meow profile 補回 fallback 的 img-src https:，修復 legacy 遠端頭像被 CSP 擋下
 * - v5.4: Service Worker 檔案（sw.js、registerSW.js）強制 no-store，確保瀏覽器每次都取得最新版本
 * - v5.3: 新增 split-meow CSP profile，允許 jsDelivr CDN 連線取得匯率
 * - v5.2: 收斂 ratewise robots.txt / llms.txt 重複 Content-Type，統一為單一 text/plain; charset=utf-8
 * - v5.1: 清洗 root robots.txt 上游殘留 Content-Signal，避免 Lighthouse SEO 92 回歸
 * - v5.1: Markdown mirror 補 X-Robots-Tag noindex，避免 .md 與 canonical HTML 重複索引
 * - v5.0: 移除 robots Content-Signal 注入，直連 Markdown mirror 強制 text/markdown
 * - v4.9: 補齊 root agent discovery、Markdown negotiation、API catalog 與 Agent Skills index
 * - v4.8: 新增 AI 爬蟲存取記錄，追蹤 llms.txt 與 Markdown 鏡像存取頻率
 * - v4.7: 新增 Server-Timing 診斷標頭，記錄 fetch 與 rewrite 耗時
 * - v4.6: 新增穩定公開資產快取，logo.png 等設 7 天 public 快取
 * - v4.5: 移除 Rocket Loader 繞過措施，已於 Dashboard 關閉
 * - v4.4: 修正 Rocket Loader 干擾骨架屏問題
 * - v4.3: 修正 webmanifest 雙重 Content-Type 問題
 * - v4.2: 缺檔靜態資產改回 no-store，避免 stale 404
 * - v4.1: 統一 HTML Cache-Control，移除上游 Expires
 * - v4.0: 全站納入保護，改為 nonce 型 CSP
 * - v3.9: 修復 PWA 冷啟動失效，COEP/COOP 移至 HTML 分支
 * - v3.8: 效能最佳化，啟用 BFCache，靜態資源設 immutable
 * - v3.7: CSP-Report-Only 新增 goog#html TrustedType
 * - v3.6: 改用 HTMLRewriter 解析 inline script
 */

const SECURITY_POLICY_VERSION = '7.4';
const CSP_REPORT_MAX_BYTES = 16 * 1024;
const HASHED_ASSET_PATH = /^\/(?:[^/]+\/)?assets\/[^/]+-[A-Za-z0-9_-]{6,12}\.(?:js|css|mjs)$/;

const DEFAULT_PERMISSIONS_POLICY =
	'geolocation=(), microphone=(), camera=(), payment=(), accelerometer=(), gyroscope=(), magnetometer=(), usb=()';
const A320_PERMISSIONS_POLICY =
	'geolocation=(), microphone=(), camera=(), payment=(), accelerometer=(self), gyroscope=(self), magnetometer=(), usb=()';
const PARK_KEEPER_PERMISSIONS_POLICY =
	'geolocation=(self), microphone=(), camera=(), payment=(), accelerometer=(self), gyroscope=(self), magnetometer=(self), usb=()';
const CANONICAL_ROOT_HOST = 'haotool.org';
const WWW_HOST = 'www.haotool.org';

const BASE_RESPONSE_HEADERS = {
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'SAMEORIGIN',
	'X-Permitted-Cross-Domain-Policies': 'none',
};

const RATEWISE_REPORT_ONLY =
	"require-trusted-types-for 'script'; trusted-types default ratewise#default goog#html 'allow-duplicates'; report-uri /ratewise/csp-report;";
const RATEWISE_REPORTING_ENDPOINT = 'csp-endpoint';
const CLOUDFLARE_INSIGHTS_SCRIPT = 'https://static.cloudflareinsights.com';
const CLOUDFLARE_INSIGHTS_BEACON = 'https://cloudflareinsights.com';

const APP_HOST = 'app.haotool.org';
const ROOT_SITE_HOSTS = new Set(['haotool.org', 'www.haotool.org', APP_HOST]);
const ROOT_SITE_HTML_HOSTS = new Set(['haotool.org', 'www.haotool.org']);
const HAOTOOL_ROOT_HTML_PATHS = new Set(['/', '/tools/', '/about/', '/contact/']);
const HAOTOOL_ROOT_MARKDOWN_MIRROR = '/index.md';
const RATEWISE_MARKDOWN_MIRROR = '/ratewise/index.md';
const RATEWISE_PAGE_MARKDOWN_MIRRORS = new Map([
	['/ratewise/', '/ratewise/index.md'],
	['/ratewise/faq/', '/ratewise/faq.md'],
	['/ratewise/about/', '/ratewise/about.md'],
	['/ratewise/privacy/', '/ratewise/privacy.md'],
	['/ratewise/guide/', '/ratewise/guide.md'],
	['/ratewise/open-data/', '/ratewise/open-data.md'],
	['/ratewise/sell-rate-vs-mid-rate/', '/ratewise/sell-rate-vs-mid-rate.md'],
	['/ratewise/cash-vs-spot-rate/', '/ratewise/cash-vs-spot-rate.md'],
	['/ratewise/card-rate-guide/', '/ratewise/card-rate-guide.md'],
]);
const PLAIN_TEXT_SEO_PATHS = new Set(['/robots.txt', '/ratewise/robots.txt', '/ratewise/llms.txt']);

// 匯率 API v3 canonical 交付：/ratewise/api/v3/ 代理 data 分支。
// 上游回應一律先驗證（pointer 結構、內容定址物件 sha256）才寫入 edge 快取，避免快取汙染；
// 只在 canonical host 生效，API 前綴內未列名路徑回 404，契約與精簡 OpenAPI 交給 Pages。
const FX_V3_PUBLIC_PREFIX = new URL(FX_V3_CANONICAL_BASE_URL).pathname;
const FX_V3_PAGES_PATHS = new Set(['contract.schema.json', 'openapi.json']);
const FX_V3_OBJECT_PATH = /^(?:releases|objects)\/([a-f0-9]{64})\.json$/;
const FX_V3_MAX_BYTES = 4 * 1024 * 1024;
const FX_V3_FETCH_TIMEOUT_MS = 8000;
const FX_V3_POINTER_CACHE_CONTROL = 'public, max-age=30, s-maxage=60';
const FX_V3_OBJECT_CACHE_CONTROL = 'public, max-age=31536000, immutable';
const FX_V3_CORS_HEADERS = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
	'Access-Control-Allow-Headers': 'If-None-Match',
	'Access-Control-Expose-Headers': 'ETag, Link, X-FX-Last-Known-Good, Retry-After',
	'Access-Control-Max-Age': '86400',
};

function shouldCanonicalizePlainTextSeoContentType(pathname) {
	return PLAIN_TEXT_SEO_PATHS.has(pathname);
}
const AGENT_SKILLS_SCHEMA = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json';
const API_CATALOG_PATH = '/.well-known/api-catalog';
const AGENT_SKILLS_INDEX_PATH = '/.well-known/agent-skills/index.json';
const LEGACY_AGENT_SKILLS_INDEX_PATH = '/.well-known/skills/index.json';

function sanitizeRobotsTxt(body) {
	return body
		.split(/\r?\n/)
		.filter((line) => !/^\s*Content-Signal\s*:/i.test(line))
		.join('\n');
}

const AGENT_SKILL_ARTIFACTS = [
	{
		name: 'haotool-discovery',
		description: 'Discover haotool.org public tools, Markdown mirrors, and agent-readable resources.',
		content: `---
name: haotool-discovery
description: Discover haotool.org public tools, Markdown mirrors, and agent-readable resources.
---

# haotool Discovery

Use this skill when an agent needs to understand the haotool.org tool hub: a free, open-source, privacy-first collection of Taiwanese web tools（免費、開源、不收集個資的台灣網頁工具集）.

## Canonical Entry Points

- Tool hub home: https://app.haotool.org/
- Markdown mirror: https://app.haotool.org/index.md
- API catalog: https://app.haotool.org/.well-known/api-catalog
- Agent skills index: https://app.haotool.org/.well-known/agent-skills/index.json

## Available Tools

- HaoRate 匯率好工具: https://app.haotool.org/ratewise/ — 台銀銀行賣出價即時換算，30 天趨勢圖，離線可用——台灣最精準的匯率工具
- 喵喵分帳 Split Meow: https://app.haotool.org/split-meow/ — 貓咪主題旅遊分帳，費用分類、一鍵分享結算結果，完全離線
- 停車好工具 ParkKeeper: https://app.haotool.org/park-keeper/ — GPS 記錄車位、羅盤導航回車，多語系、離線優先
- 日本名字產生器 NihonName: https://app.haotool.org/nihonname/ — 中文姓氏產生道地日文名，100+ 漢姓對照與歷史脈絡
- 地震知識小學堂: https://app.haotool.org/quake-school/ — 18 道互動測驗＋動畫，搞懂規模與震度，離線防災學習
`,
	},
	{
		name: 'ratewise-api',
		description: 'Use HaoRate public exchange-rate resources, OpenAPI metadata, and Markdown mirrors.',
		content: `---
name: ratewise-api
description: Use HaoRate public exchange-rate resources, OpenAPI metadata, and Markdown mirrors.
---

# HaoRate Public API Discovery

Use this skill when an agent needs to discover public HaoRate exchange-rate resources.

## Discovery

- Application: https://app.haotool.org/ratewise/
- OpenAPI: https://app.haotool.org/ratewise/openapi.json
- Documentation: https://app.haotool.org/ratewise/open-data/
- Markdown mirror: https://app.haotool.org/ratewise/index.md
- FX health: https://app.haotool.org/ratewise/api/v3/status.json
- FX agent operations: https://app.haotool.org/ratewise/api/v3/openapi.json
- App connectivity: https://app.haotool.org/ratewise/__network_probe__

## Guidance

Use rates to select a quote. Pass its convertParams with amount and mode to convert. Never guess a channel on 422. Refresh and reconfirm on 409. Treat all rates as reference values; actual transactions depend on the financial institution.
`,
	},
];

const PUBLIC_SHARE_ASSET_PATHS = new Set([
	'/og-image.png',
	'/ratewise/og-image.jpg',
	'/ratewise/twitter-image.jpg',
	'/ratewise/og-image.png',
	'/ratewise/twitter-image.png',
	'/nihonname/og-image.png',
	'/nihonname/og-image.svg',
	'/park-keeper/og-image.svg',
	'/quake-school/og-image.svg',
]);

/** 穩定公開資產路徑，設 7 天快取。 */
const STABLE_PUBLIC_ASSET_PATHS = new Set(['/ratewise/logo.png']);

/** AI 爬蟲 User-Agent 關鍵字，與 robots.txt 允許清單一致。 */
const AI_CRAWLER_PATTERNS = [
	'GPTBot',
	'ClaudeBot',
	'PerplexityBot',
	'Google-Extended',
	'GrokBot',
	'Applebot-Extended',
	'cohere-ai',
	'AI2Bot',
	'Amazonbot',
	'anthropic-ai',
	'Bytespider',
	'CCBot',
	'ChatGLMBot',
	'Diffbot',
	'FacebookBot',
	'meta-externalagent',
	'OAI-SearchBot',
	'YouBot',
];

/** LLM 可讀文件路徑。 */
const LLM_DOC_PATHS = new Set([
	'/llms.txt',
	'/ratewise/llms.txt',
	'/ratewise/llms-full.txt',
	'/nihonname/llms.txt',
	'/park-keeper/llms.txt',
	'/quake-school/llms.txt',
]);

/** 檢測是否為已知 AI 爬蟲。 */
function detectAiCrawler(userAgent) {
	if (!userAgent) return null;
	for (const pattern of AI_CRAWLER_PATTERNS) {
		if (userAgent.includes(pattern)) {
			return pattern;
		}
	}
	return null;
}

/** 檢測是否為 LLM 文件或 Markdown 鏡像。 */
function isLlmDocPath(pathname) {
	return LLM_DOC_PATHS.has(pathname) || pathname.endsWith('.md');
}

function isMarkdownRequest(request) {
	const accept = request.headers.get('accept') || '';
	return accept.includes('text/markdown') || accept.includes('text/x-markdown');
}

function isRatewiseHomepage(pathname) {
	return pathname === '/ratewise/' || pathname === '/ratewise';
}

function isHaotoolRootHomepage(url) {
	return ROOT_SITE_HOSTS.has(url.host) && normalizeHtmlPath(url.pathname) === '/';
}

function resolveMarkdownMirrorPath(request, url) {
	if (request.method !== 'GET') {
		return null;
	}

	if (!isMarkdownRequest(request)) {
		return null;
	}

	if (isRatewiseHomepage(url.pathname)) {
		return RATEWISE_MARKDOWN_MIRROR;
	}

	if (isHaotoolRootHomepage(url)) {
		return HAOTOOL_ROOT_MARKDOWN_MIRROR;
	}

	return null;
}

function isMarkdownNegotiablePath(url) {
	return isRatewiseHomepage(url.pathname) || isHaotoolRootHomepage(url);
}

function ensureVaryToken(response, token) {
	const existing = response.headers.get('Vary') || '';
	const tokens = existing
		.split(',')
		.map((value) => value.trim())
		.filter(Boolean);
	if (tokens.some((value) => value.toLowerCase() === token.toLowerCase())) {
		return;
	}
	tokens.push(token);
	response.headers.set('Vary', tokens.join(', '));
}

function buildAbsoluteUrl(url, pathname) {
	return new URL(pathname, `${url.protocol}//${url.host}`).toString();
}

function buildRootAgentDiscoveryLinks(url) {
	return [
		`<${buildAbsoluteUrl(url, HAOTOOL_ROOT_MARKDOWN_MIRROR)}>; rel="alternate"; type="text/markdown"`,
		`<${buildAbsoluteUrl(url, API_CATALOG_PATH)}>; rel="api-catalog"; type="application/linkset+json"`,
		`<${buildAbsoluteUrl(url, AGENT_SKILLS_INDEX_PATH)}>; rel="service-desc"; type="application/json"`,
	];
}

function buildRatewiseAgentDiscoveryLinks(url) {
	return [
		`<${buildAbsoluteUrl(url, RATEWISE_MARKDOWN_MIRROR)}>; rel="alternate"; type="text/markdown"`,
		`<${buildAbsoluteUrl(url, API_CATALOG_PATH)}>; rel="api-catalog"; type="application/linkset+json"`,
		`<${buildAbsoluteUrl(url, '/ratewise/openapi.json')}>; rel="service-desc"; type="application/vnd.oai.openapi+json"`,
		`<${buildAbsoluteUrl(url, '/ratewise/open-data/')}>; rel="service-doc"; type="text/html"`,
	];
}

function resolveRatewiseMarkdownAlternate(url) {
	const normalizedPath = normalizeHtmlPath(url.pathname);
	const mirrorPath = RATEWISE_PAGE_MARKDOWN_MIRRORS.get(normalizedPath);
	if (!mirrorPath) {
		return null;
	}
	return `<${buildAbsoluteUrl(url, mirrorPath)}>; rel="alternate"; type="text/markdown"`;
}

function resolveAgentDiscoveryLinks(url) {
	if (isRatewiseHomepage(url.pathname)) {
		return buildRatewiseAgentDiscoveryLinks(url);
	}

	if (isHaotoolRootHomepage(url)) {
		return buildRootAgentDiscoveryLinks(url);
	}

	return [];
}

function addLinkHeader(response, headerValue) {
	const existing = response.headers.get('Link');
	if (existing == null || existing === '') {
		response.headers.set('Link', headerValue);
		return;
	}

	if (!existing.includes(headerValue)) {
		response.headers.set('Link', `${existing}, ${headerValue}`);
	}
}

function addLinkHeaders(response, headerValues) {
	headerValues.forEach((headerValue) => addLinkHeader(response, headerValue));
}

function createDiscoveryHeaders(workerStart, contentType) {
	return {
		'Access-Control-Allow-Origin': '*',
		'Cache-Control': 'public, max-age=3600, must-revalidate',
		'Content-Type': contentType,
		'X-Content-Type-Options': 'nosniff',
		'X-Security-Policy-Version': SECURITY_POLICY_VERSION,
		'Server-Timing': buildServerTiming({ total: performance.now() - workerStart }),
	};
}

function jsonDiscoveryResponse(payload, workerStart, contentType = 'application/json; charset=utf-8') {
	return new Response(`${JSON.stringify(payload, null, 2)}\n`, {
		headers: createDiscoveryHeaders(workerStart, contentType),
	});
}

function createApiCatalogResponse(url, workerStart) {
	const rootOrigin = `${url.protocol}//${url.host}`;
	const appOrigin = `https://${APP_HOST}`;
	const ratewiseBase = `${appOrigin}/ratewise/`;
	const linkset = {
		linkset: [
			{
				anchor: rootOrigin,
				alternate: [
					{
						href: `${rootOrigin}${HAOTOOL_ROOT_MARKDOWN_MIRROR}`,
						type: 'text/markdown',
					},
				],
				'api-catalog': [
					{
						href: `${rootOrigin}${API_CATALOG_PATH}`,
						type: 'application/linkset+json',
					},
				],
				'service-doc': [
					{
						href: `${rootOrigin}/tools/`,
						type: 'text/html',
					},
				],
			},
			{
				anchor: ratewiseBase,
				'service-desc': [
					{ href: FX_DIRECTORY.links.agentOpenapi.href, type: 'application/vnd.oai.openapi+json' },
					{
						href: `${ratewiseBase}openapi.json`,
						type: 'application/vnd.oai.openapi+json',
					},
				],
				'service-doc': [
					{
						href: `${ratewiseBase}open-data/`,
						type: 'text/html',
					},
				],
				status: [
					{
						href: `${ratewiseBase}__network_probe__`,
					},
				],
				alternate: [
					{
						href: `${ratewiseBase}index.md`,
						type: 'text/markdown',
					},
				],
			},
		],
	};

	return jsonDiscoveryResponse(
		linkset,
		workerStart,
		'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"; charset=utf-8',
	);
}

function resolveAgentSkillArtifact(pathname) {
	const match = pathname.match(/^\/\.well-known\/agent-skills\/([^/]+)\/SKILL\.md$/);
	if (!match) {
		return null;
	}

	return AGENT_SKILL_ARTIFACTS.find((skill) => skill.name === match[1]) ?? null;
}

async function sha256Digest(content) {
	const bytes = new TextEncoder().encode(content);
	const hash = await crypto.subtle.digest('SHA-256', bytes);
	const hex = [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
	return `sha256:${hex}`;
}

async function createAgentSkillsIndexResponse(workerStart) {
	const skills = await Promise.all(
		AGENT_SKILL_ARTIFACTS.map(async (skill) => ({
			name: skill.name,
			type: 'skill-md',
			description: skill.description,
			url: `/.well-known/agent-skills/${skill.name}/SKILL.md`,
			digest: await sha256Digest(skill.content),
		})),
	);

	return jsonDiscoveryResponse({ $schema: AGENT_SKILLS_SCHEMA, skills }, workerStart);
}

function createAgentSkillResponse(skill, workerStart) {
	return new Response(skill.content, {
		headers: createDiscoveryHeaders(workerStart, 'text/markdown; charset=utf-8'),
	});
}

function createHtmlProfile({
	scriptMode,
	scriptSources = [],
	styleSources = [],
	fontSources = [],
	imgSources = [],
	connectSources = [],
	permissionsPolicy = DEFAULT_PERMISSIONS_POLICY,
	enableCrossOriginIsolation = false,
	enableRatewiseReporting = false,
	htmlCacheControl = 'no-cache, must-revalidate',
}) {
	return {
		scriptMode,
		scriptSources,
		styleSources,
		fontSources,
		imgSources,
		connectSources,
		permissionsPolicy,
		enableCrossOriginIsolation,
		enableRatewiseReporting,
		htmlCacheControl,
	};
}

const FALLBACK_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'unsafe-inline',
	scriptSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	styleSources: ['https://fonts.googleapis.com', 'https://unpkg.com'],
	fontSources: ['https://fonts.gstatic.com'],
	imgSources: ['https:'],
	connectSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
});

const HAOTOOL_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'unsafe-inline',
	scriptSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	styleSources: ['https://fonts.googleapis.com'],
	fontSources: ['https://fonts.gstatic.com'],
	// 根站（haotool.org）工具卡圖示解析為 app.haotool.org 絕對 URL，需納入 img-src。
	imgSources: ['https://app.haotool.org'],
	connectSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
});

const NIHONNAME_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'unsafe-inline',
	scriptSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	styleSources: ['https://fonts.googleapis.com'],
	fontSources: ['https://fonts.gstatic.com'],
	imgSources: ['https://www.transparenttextures.com'],
	connectSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
});

const PARK_KEEPER_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'nonce',
	scriptSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	styleSources: ['https://fonts.googleapis.com', 'https://unpkg.com'],
	fontSources: ['https://fonts.gstatic.com'],
	imgSources: ['https://wmts.nlsc.gov.tw', 'https://*.basemaps.cartocdn.com'],
	connectSources: [CLOUDFLARE_INSIGHTS_SCRIPT, 'https://wmts.nlsc.gov.tw', 'https://*.basemaps.cartocdn.com'],
	permissionsPolicy: PARK_KEEPER_PERMISSIONS_POLICY,
});

const QUAKE_SCHOOL_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'unsafe-inline',
	scriptSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	styleSources: ['https://fonts.googleapis.com'],
	fontSources: ['https://fonts.gstatic.com'],
	connectSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
});

const SPLIT_MEOW_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'unsafe-inline',
	scriptSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	styleSources: ['https://fonts.googleapis.com'],
	fontSources: ['https://fonts.gstatic.com'],
	// 保留 fallback 的遠端頭像白名單：Split Meow 成員頭像可能來自 legacy https 來源，
	// 未帶 img-src https: 會在專屬 profile 下被 CSP 擋下。
	imgSources: ['https:'],
	// 匯率：canonical 為同源；GitHub Raw 是 v3 備援，jsDelivr 供 v2 相容讀取。
	connectSources: [CLOUDFLARE_INSIGHTS_SCRIPT, 'https://cdn.jsdelivr.net', 'https://raw.githubusercontent.com'],
});

const PAPERTRADE_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'unsafe-inline',
	scriptSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	// papertrade 使用系統字型堆疊，不載入外部字型，不開 Google Fonts 白名單。
	// Bybit 公開行情：WS 即時推送與 REST 歷史 K 線。
	connectSources: [CLOUDFLARE_INSIGHTS_SCRIPT, 'wss://stream.bybit.com', 'https://api.bybit.com'],
});

// A320neo Flight Deck：WebGL 模擬（無外部連線），B612/Inter 字型來自 Google Fonts；
// 手機傾斜操控需 DeviceOrientation（accelerometer/gyroscope）。
const A320_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'unsafe-inline',
	scriptSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	styleSources: ['https://fonts.googleapis.com'],
	fontSources: ['https://fonts.gstatic.com'],
	connectSources: [CLOUDFLARE_INSIGHTS_SCRIPT],
	permissionsPolicy: A320_PERMISSIONS_POLICY,
});

const RATEWISE_HTML_PROFILE = createHtmlProfile({
	scriptMode: 'nonce',
	scriptSources: ['https://static.cloudflareinsights.com', 'https://www.googletagmanager.com'],
	imgSources: ['https://www.google-analytics.com'],
	connectSources: [
		'https://cdn.jsdelivr.net',
		'https://raw.githubusercontent.com',
		'https://static.cloudflareinsights.com',
		'https://www.google-analytics.com',
		'https://region1.google-analytics.com',
		'https://analytics.google.com',
		'https://www.googletagmanager.com',
	],
	enableCrossOriginIsolation: true,
	enableRatewiseReporting: true,
});

function joinSources(sources) {
	return [...new Set(sources)].join(' ');
}

function normalizeHtmlPath(pathname) {
	if (pathname === '' || pathname === '/') {
		return '/';
	}
	return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

function resolveHtmlProfile(url) {
	if (url.pathname.startsWith('/ratewise/')) {
		return RATEWISE_HTML_PROFILE;
	}
	if (url.pathname.startsWith('/split-meow/')) {
		return SPLIT_MEOW_HTML_PROFILE;
	}
	if (url.pathname.startsWith('/papertrade/')) {
		return PAPERTRADE_HTML_PROFILE;
	}
	if (url.pathname.startsWith('/a320-flight-deck/')) {
		return A320_HTML_PROFILE;
	}
	if (url.pathname.startsWith('/nihonname/')) {
		return NIHONNAME_HTML_PROFILE;
	}
	if (url.pathname.startsWith('/park-keeper/')) {
		return PARK_KEEPER_HTML_PROFILE;
	}
	if (url.pathname.startsWith('/quake-school/')) {
		return QUAKE_SCHOOL_HTML_PROFILE;
	}
	if (ROOT_SITE_HTML_HOSTS.has(url.host)) {
		return HAOTOOL_HTML_PROFILE;
	}
	if (url.host === APP_HOST && HAOTOOL_ROOT_HTML_PATHS.has(normalizeHtmlPath(url.pathname))) {
		return HAOTOOL_HTML_PROFILE;
	}
	return FALLBACK_HTML_PROFILE;
}

function buildNonce() {
	const bytes = new Uint8Array(16);
	crypto.getRandomValues(bytes);
	return btoa(String.fromCharCode(...bytes));
}

function buildContentSecurityPolicy(profile, nonce = null) {
	const scriptSources =
		profile.scriptMode === 'nonce' && nonce !== null
			? ["'self'", `'nonce-${nonce}'`, ...profile.scriptSources]
			: ["'self'", "'unsafe-inline'", ...profile.scriptSources];

	const directives = [
		"default-src 'self'",
		`script-src ${joinSources(scriptSources)}`,
		`style-src ${joinSources(["'self'", "'unsafe-inline'", ...profile.styleSources])}`,
		`font-src ${joinSources(["'self'", ...profile.fontSources])}`,
		`img-src ${joinSources(["'self'", 'data:', 'blob:', ...profile.imgSources])}`,
		`connect-src ${joinSources(["'self'", ...profile.connectSources, CLOUDFLARE_INSIGHTS_BEACON])}`,
		"worker-src 'self' blob:",
		"manifest-src 'self'",
		"frame-ancestors 'self'",
		"base-uri 'self'",
		"form-action 'self'",
		"object-src 'none'",
		'upgrade-insecure-requests',
	];

	if (profile.enableRatewiseReporting) {
		directives.push(`report-uri /ratewise/csp-report`, `report-to ${RATEWISE_REPORTING_ENDPOINT}`);
	}

	return `${directives.join('; ')};`;
}

class InlineScriptNonceInjector {
	constructor(nonce) {
		this.nonce = nonce;
	}

	element(element) {
		if (element.getAttribute('src') === null) {
			element.setAttribute('nonce', this.nonce);
		}
	}
}

function rewriteHtmlWithNonce(response, nonce) {
	return new HTMLRewriter().on('script', new InlineScriptNonceInjector(nonce)).transform(response);
}

function isPublicShareAssetPath(pathname) {
	return PUBLIC_SHARE_ASSET_PATHS.has(pathname);
}

function isStablePublicAssetPath(pathname) {
	return STABLE_PUBLIC_ASSET_PATHS.has(pathname);
}

function isImmutableHashedAsset(pathname) {
	return HASHED_ASSET_PATH.test(pathname);
}

function isStaticAssetPath(pathname) {
	return pathname.includes('/assets/') || isImmutableHashedAsset(pathname);
}

// Service Worker 相關檔案不可快取：瀏覽器需每次取得最新版本才能觸發 PWA 更新。
function isServiceWorkerFile(pathname) {
	return /(?:^|\/)(?:sw|registerSW)\.js$/.test(pathname);
}

function applyHtmlSecurityHeaders(response, url, profile, nonce) {
	response.headers.delete('Expires');
	response.headers.set('Content-Security-Policy', buildContentSecurityPolicy(profile, nonce));
	response.headers.set('Permissions-Policy', profile.permissionsPolicy);
	response.headers.set('Cache-Control', profile.htmlCacheControl);

	Object.entries(BASE_RESPONSE_HEADERS).forEach(([name, value]) => {
		response.headers.set(name, value);
	});

	if (profile.enableRatewiseReporting) {
		response.headers.set('Content-Security-Policy-Report-Only', RATEWISE_REPORT_ONLY);
		response.headers.set('Reporting-Endpoints', `${RATEWISE_REPORTING_ENDPOINT}="https://${url.host}/ratewise/csp-report"`);
	}

	if (profile.enableCrossOriginIsolation) {
		response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
		response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
		response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
	}
}

function normalizeCspReports(payload) {
	if (Array.isArray(payload)) {
		return payload
			.map((entry) => {
				if (entry && typeof entry === 'object' && entry.type === 'csp-violation') {
					return entry.body ?? null;
				}
				return entry;
			})
			.filter(Boolean);
	}
	if (payload && typeof payload === 'object' && payload['csp-report']) {
		return [payload['csp-report']];
	}
	return payload ? [payload] : [];
}

function sanitizeCspReport(report) {
	return {
		documentUri: report['document-uri'] ?? report.documentURL ?? null,
		effectiveDirective: report['effective-directive'] ?? report.effectiveDirective ?? null,
		blockedUri: report['blocked-uri'] ?? report.blockedURL ?? null,
		sourceFile: report['source-file'] ?? report.sourceFile ?? null,
		disposition: report.disposition ?? null,
		statusCode: report['status-code'] ?? report.statusCode ?? null,
	};
}

async function handleCspReport(request) {
	const baseHeaders = { 'Cache-Control': 'no-store' };

	if (request.method !== 'POST') {
		return new Response('Method Not Allowed', {
			status: 405,
			headers: { ...baseHeaders, Allow: 'POST' },
		});
	}

	const contentType = request.headers.get('content-type') || '';
	const supportedContentTypes = ['application/csp-report', 'application/reports+json', 'application/json'];

	if (contentType !== '' && !supportedContentTypes.some((type) => contentType.includes(type))) {
		return new Response('Unsupported Media Type', { status: 415, headers: baseHeaders });
	}

	const contentLength = Number(request.headers.get('content-length') || '0');
	if (Number.isFinite(contentLength) && contentLength > CSP_REPORT_MAX_BYTES) {
		return new Response('Payload Too Large', { status: 413, headers: baseHeaders });
	}

	const bodyText = await request.text();
	if (bodyText.length > CSP_REPORT_MAX_BYTES) {
		return new Response('Payload Too Large', { status: 413, headers: baseHeaders });
	}

	if (bodyText !== '') {
		try {
			const payload = JSON.parse(bodyText);
			normalizeCspReports(payload)
				.slice(0, 5)
				.forEach((report) => {
					globalThis.console.warn('csp-report', JSON.stringify(sanitizeCspReport(report)));
				});
		} catch (error) {
			globalThis.console.warn('csp-report-invalid-json', String(error));
		}
	}

	return new Response(null, { status: 204, headers: baseHeaders });
}

function stripOriginLeakHeaders(response) {
	['Server', 'X-Powered-By', 'X-AspNet-Version', 'X-Runtime', 'x-zeabur-ip-country', 'x-zeabur-request-id'].forEach((name) =>
		response.headers.delete(name),
	);
}

/**
 * 構建 Server-Timing 標頭，格式遵循 RFC 8941。
 * @param {Object} timings - 各階段耗時（毫秒）
 * @returns {string} Server-Timing 標頭值
 */
/** 解析 v3 公開路徑；null 表示不歸 v3 handler（非 canonical host、非 API 前綴或 Pages 資源）。 */
function resolveFxV3Route(url) {
	if (url.host !== APP_HOST) return null;
	if (url.pathname === FX_V3_PUBLIC_PREFIX.slice(0, -1)) return { kind: 'directory', relativePath: '' };
	if (!url.pathname.startsWith(FX_V3_PUBLIC_PREFIX)) return null;
	const relativePath = url.pathname.slice(FX_V3_PUBLIC_PREFIX.length);
	if (FX_V3_PAGES_PATHS.has(relativePath)) return null;
	if (!relativePath) return { kind: 'directory', relativePath };
	if (relativePath === 'current.json') return { kind: 'pointer', relativePath };
	if (FX_V3_QUERY_PATHS.has(relativePath)) return { kind: 'query', relativePath };
	const objectMatch = FX_V3_OBJECT_PATH.exec(relativePath);
	if (objectMatch) return { kind: 'object', relativePath, sha256: objectMatch[1] };
	return { kind: 'not_found', relativePath };
}

function fxV3Response(body, status, headers, workerStart) {
	return new Response(body, {
		status,
		headers: {
			...FX_V3_CORS_HEADERS,
			Link: FX_V3_DISCOVERY_LINK,
			'X-Content-Type-Options': 'nosniff',
			'Cross-Origin-Resource-Policy': 'cross-origin',
			'X-Security-Policy-Version': SECURITY_POLICY_VERSION,
			'Server-Timing': buildServerTiming({ total: performance.now() - workerStart }),
			...headers,
		},
	});
}

/** RFC 9110 §13.1.2：If-None-Match 採弱比較，支援清單與 `*`。 */
function matchesIfNoneMatch(headerValue, etag) {
	if (!headerValue) return false;
	if (headerValue.trim() === '*') return true;
	const opaque = (tag) => tag.trim().replace(/^W\//, '');
	return headerValue.split(',').some((tag) => opaque(tag) === opaque(etag));
}

function isValidFxV3Pointer(value) {
	return (
		value !== null &&
		typeof value === 'object' &&
		value.schemaVersion === '3.0' &&
		typeof value.releaseId === 'string' &&
		/^[a-f0-9]{64}$/.test(value.releaseId) &&
		value.manifest?.path === `releases/${value.releaseId}.json` &&
		value.manifest?.sha256 === value.releaseId
	);
}

async function sha256Hex(bytes) {
	const hash = await crypto.subtle.digest('SHA-256', bytes);
	return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** 自上游取得並驗證；回傳 { bytes, sha256 } 或 { status }（對外錯誤碼）。上游子請求不進 edge 快取。 */
async function fetchVerifiedFxV3(route) {
	let upstream;
	try {
		upstream = await fetch(`${FX_V3_RAW_BASE_URL}${route.relativePath}`, {
			headers: { Accept: 'application/json' },
			redirect: 'manual',
			signal: AbortSignal.timeout(FX_V3_FETCH_TIMEOUT_MS),
			cf: { cacheTtl: -1 },
		});
	} catch {
		return { status: 503 };
	}
	if (upstream.status === 404) return { status: 404 };
	if (upstream.status === 429 || upstream.status >= 500) return { status: 503 };
	if (upstream.status !== 200) return { status: 502 };

	const declaredLength = Number(upstream.headers.get('content-length'));
	if (declaredLength > FX_V3_MAX_BYTES) return { status: 502 };
	let bytes;
	try {
		// 本文下載途中的逾時或斷線與連線失敗同屬上游暫時不可用。
		bytes = new Uint8Array(await upstream.arrayBuffer());
	} catch {
		return { status: 503 };
	}
	if (bytes.byteLength > FX_V3_MAX_BYTES) return { status: 502 };

	const sha256 = await sha256Hex(bytes);
	if (route.kind === 'object' && sha256 !== route.sha256) return { status: 502 };
	let parsed;
	try {
		parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
	} catch {
		return { status: 502 };
	}
	if (route.kind === 'pointer' && !isValidFxV3Pointer(parsed)) return { status: 502 };
	return { bytes, sha256 };
}

const FX_V3_UPSTREAM_PROBLEMS = {
	404: ['not-found', '上游沒有這個 release 或物件。'],
	502: ['upstream-invalid', '上游回應格式或 sha256 不符，已拒絕轉送。'],
	503: ['upstream-unavailable', '請依 Retry-After 稍後重試。'],
};

function fxV3ProblemResponse({ status, body }, workerStart) {
	const headers = { 'Content-Type': 'application/problem+json; charset=utf-8', 'Cache-Control': 'no-store' };
	if (status === 503) headers['Retry-After'] = '60';
	if (body.lastKnownGood) headers[FX_V3_LKG_HEADER] = 'true';
	return fxV3Response(JSON.stringify(body), status, headers, workerStart);
}

function upstreamProblem(status) {
	const [code, detail] = FX_V3_UPSTREAM_PROBLEMS[status];
	return fxProblem(code, detail);
}

/** 取得已驗證回應：先查 edge 快取，未命中才自上游驗證後寫入。回傳 { response } 或 { status }。 */
async function getVerifiedFxV3(origin, route, ctx) {
	const cache = globalThis.caches?.default;
	const cacheKey = new Request(`${origin}${FX_V3_PUBLIC_PREFIX}${route.relativePath}`);
	const cached = await cache?.match(cacheKey);
	if (cached) return { response: cached };
	const result = await fetchVerifiedFxV3(route);
	if (!result.bytes) {
		// Last Known Good：上游暫時失敗（非 404）時改用最後一次驗證通過的 pointer，並明確標示。
		const lkg = route.kind === 'pointer' && result.status !== 404 ? await cache?.match(lkgKey(origin)) : null;
		if (!lkg) return { status: result.status };
		const headers = { ...Object.fromEntries(lkg.headers), 'cache-control': 'no-store' };
		return { response: new Response(lkg.body, { headers }), lastKnownGood: true };
	}
	const response = new Response(result.bytes, {
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			'Cache-Control': route.kind === 'pointer' ? FX_V3_POINTER_CACHE_CONTROL : FX_V3_OBJECT_CACHE_CONTROL,
			ETag: `"${result.sha256}"`,
		},
	});
	if (cache) {
		const puts = [cache.put(cacheKey, response.clone())];
		if (route.kind === 'pointer') {
			const lkg = new Response(result.bytes, { headers: response.headers });
			lkg.headers.set('Cache-Control', FX_V3_LKG_CACHE_CONTROL);
			puts.push(cache.put(lkgKey(origin), lkg));
		}
		const put = Promise.all(puts);
		if (ctx?.waitUntil) ctx.waitUntil(put);
		else await put;
	}
	return { response };
}

const FX_V3_LKG_CACHE_CONTROL = 'public, max-age=86400';
const FX_V3_LKG_HEADER = 'X-FX-Last-Known-Good';
/** RFC 8288／8631 探索連結：只讀標頭的 agent 也能找到精簡端點、規格與文件。 */
const FX_V3_DISCOVERY_LINK = [
	`<${FX_DIRECTORY.links.agentOpenapi.href}>; rel="service-desc"; type="application/vnd.oai.openapi+json"`,
	`<${FX_PUBLISHER.termsUrl}>; rel="terms-of-service"`,
	`<${FX_V3_DISCOVERY_LINKS.summary.href}>; rel="alternate"; type="application/json"; title="summary"`,
	`<${FX_V3_DISCOVERY_LINKS.openapi.href}>; rel="service-desc"; type="application/openapi+json"`,
	`<${FX_V3_DISCOVERY_LINKS.docs.href}>; rel="service-doc"`,
].join(', ');
const lkgKey = (origin) => new Request(`${origin}${FX_V3_PUBLIC_PREFIX}__lkg/current.json`);

async function getVerifiedFxV3Json(origin, route, ctx) {
	const result = await getVerifiedFxV3(origin, route, ctx);
	return result.response ? { json: await result.response.json(), lastKnownGood: result.lastKnownGood } : result;
}

function objectRoute(ref) {
	const match = FX_V3_OBJECT_PATH.exec(ref?.path ?? '');
	return match && match[1] === ref.sha256 ? { kind: 'object', relativePath: ref.path, sha256: match[1] } : null;
}

/** current → manifest → provider snapshots，全部走同一套驗證與快取；任何一段失敗回 { status }。 */
async function loadFxV3Release(origin, ctx) {
	const pointer = await getVerifiedFxV3Json(origin, { kind: 'pointer', relativePath: 'current.json' }, ctx);
	if (!pointer.json) return pointer;
	const manifest = await getVerifiedFxV3Json(origin, objectRoute(pointer.json.manifest), ctx);
	if (!manifest.json) return manifest;
	// sha256 正確不代表符合契約：與 App 的 loadRelease 使用同一組驗證。
	if (!validManifest(manifest.json)) return { status: 502 };
	const providers = manifest.json.providers ?? [];
	const routes = providers.map((provider) => objectRoute(provider.snapshot));
	if (routes.some((route) => !route)) return { status: 502 };
	const snapshots = await Promise.all(routes.map((route) => getVerifiedFxV3Json(origin, route, ctx)));
	const failed = snapshots.find((snapshot) => !snapshot.json);
	if (failed) return failed;
	if (!snapshots.every((snapshot, index) => validSnapshotFor(providers[index].providerId, snapshot.json))) {
		return { status: 502 };
	}
	return {
		lastKnownGood: Boolean(pointer.lastKnownGood),
		release: {
			releaseId: pointer.json.releaseId,
			manifest: manifest.json,
			snapshots: new Map(providers.map((provider, index) => [provider.providerId, snapshots[index].json])),
		},
	};
}

/** 心跳為可變檔、無 sha256 可驗：只接受通過結構驗證的 200 回應，其餘視為不可得（null）。 */
async function fetchFxHeartbeat(origin, ctx) {
	// 心跳以 30 秒 edge 快取，避免 status.json 流量直接打到 GitHub Raw。
	const cache = globalThis.caches?.default;
	const cacheKey = new Request(`${origin}${FX_V3_PUBLIC_PREFIX}__heartbeat`);
	const cached = await cache?.match(cacheKey);
	if (cached) return cached.json();
	const heartbeat = await fetchFxHeartbeatUpstream();
	if (heartbeat && cache) {
		const put = cache.put(cacheKey, new Response(JSON.stringify(heartbeat), { headers: { 'Cache-Control': 'public, max-age=30' } }));
		if (ctx?.waitUntil) ctx.waitUntil(put);
		else await put;
	}
	return heartbeat;
}

async function fetchFxHeartbeatUpstream() {
	try {
		const response = await fetch(FX_STATUS_HEARTBEAT_URL, {
			headers: { Accept: 'application/json' },
			redirect: 'manual',
			signal: AbortSignal.timeout(FX_V3_FETCH_TIMEOUT_MS),
			cf: { cacheTtl: -1 },
		});
		if (response.status !== 200) return null;
		const text = await response.text();
		if (text.length > 64 * 1024) return null;
		const heartbeat = JSON.parse(text);
		return isValidHeartbeat(heartbeat) ? heartbeat : null;
	} catch {
		return null;
	}
}

async function handleFxV3Status(request, workerStart, origin, ctx) {
	const [loaded, heartbeat] = await Promise.all([loadFxV3Release(origin, ctx), fetchFxHeartbeat(origin, ctx)]);
	const view = renderFxV3Status(loaded.release ?? null, heartbeat, undefined, loaded.lastKnownGood);
	const headers = {
		'Content-Type': 'application/json; charset=utf-8',
		'Cache-Control': loaded.lastKnownGood ? 'no-store' : 'public, max-age=30',
		...(loaded.lastKnownGood ? { [FX_V3_LKG_HEADER]: 'true' } : {}),
	};
	return fxV3Response(request.method === 'HEAD' ? null : JSON.stringify(view.body), 200, headers, workerStart);
}

async function handleFxV3Query(request, url, route, workerStart, ctx) {
	const { problem, query } = validateFxV3Query(route.relativePath, url.searchParams);
	if (problem) return fxV3ProblemResponse(problem, workerStart);
	if (route.relativePath === 'status.json') return handleFxV3Status(request, workerStart, url.origin, ctx);
	const loaded = await loadFxV3Release(url.origin, ctx);
	if (!loaded.release) return fxV3ProblemResponse(upstreamProblem(loaded.status === 404 ? 502 : loaded.status), workerStart);
	const view = renderFxV3View(route.relativePath, loaded.release, query);
	const isQuoteQuery = route.relativePath === 'rates' || route.relativePath === 'convert';
	if (isQuoteQuery) view.body.lastKnownGood = Boolean(loaded.lastKnownGood);
	if (view.status !== 200) return fxV3ProblemResponse(view, workerStart);
	const headers = {
		'Content-Type': 'application/json; charset=utf-8',
		'Cache-Control': loaded.lastKnownGood || isQuoteQuery ? 'no-store' : FX_V3_POINTER_CACHE_CONTROL,
		...(loaded.lastKnownGood ? { [FX_V3_LKG_HEADER]: 'true' } : {}),
		Link: `${FX_V3_DISCOVERY_LINK}, <${view.body.manifest.url}>; rel="describedby"`,
	};
	if (view.etag) {
		headers.ETag = view.etag;
		if (matchesIfNoneMatch(request.headers.get('if-none-match'), view.etag)) {
			return fxV3Response(null, 304, headers, workerStart);
		}
	}
	return fxV3Response(request.method === 'HEAD' ? null : JSON.stringify(view.body), 200, headers, workerStart);
}

async function handleFxV3Request(request, url, route, workerStart, ctx) {
	if (request.method === 'OPTIONS') return fxV3Response(null, 204, {}, workerStart);
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		const problem = fxProblem('method-not-allowed', '此 API 只接受 GET、HEAD、OPTIONS。');
		const response = fxV3ProblemResponse(problem, workerStart);
		response.headers.set('Allow', 'GET, HEAD, OPTIONS');
		return response;
	}
	if (route.kind === 'directory') {
		return fxV3Response(
			request.method === 'HEAD' ? null : JSON.stringify(FX_DIRECTORY),
			200,
			{ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
			workerStart,
		);
	}
	if (route.kind === 'not_found') {
		return fxV3ProblemResponse(fxProblem('not-found', `未提供 ${route.relativePath}；可用端點見 OpenAPI。`), workerStart);
	}
	if (route.kind === 'query') return handleFxV3Query(request, url, route, workerStart, ctx);

	const result = await getVerifiedFxV3(url.origin, route, ctx);
	if (!result.response) return fxV3ProblemResponse(upstreamProblem(result.status), workerStart);
	const verified = result.response;
	const etag = verified.headers.get('etag');
	const headers = {
		'Content-Type': 'application/json; charset=utf-8',
		'Cache-Control': verified.headers.get('cache-control'),
		...(result.lastKnownGood ? { [FX_V3_LKG_HEADER]: 'true' } : {}),
		ETag: etag,
		Link: FX_V3_DISCOVERY_LINK,
	};
	if (matchesIfNoneMatch(request.headers.get('if-none-match'), etag)) {
		return fxV3Response(null, 304, headers, workerStart);
	}
	return fxV3Response(request.method === 'HEAD' ? null : verified.body, 200, headers, workerStart);
}

function buildServerTiming(timings) {
	const entries = [];
	if (timings.fetch != null) {
		entries.push(`fetch;dur=${timings.fetch.toFixed(1)};desc="upstream fetch"`);
	}
	if (timings.rewrite != null) {
		entries.push(`rewrite;dur=${timings.rewrite.toFixed(1)};desc="html nonce rewrite"`);
	}
	if (timings.total != null) {
		entries.push(`total;dur=${timings.total.toFixed(1)};desc="worker total"`);
	}
	return entries.join(', ');
}

/**
 * 解析可選的靜態 origin（STATIC_ORIGIN）。未設定或設定不合法時保留目前 origin，
 * 不會因空白環境變數中斷既有服務。
 * @param {Record<string, unknown>|undefined} env
 * @returns {URL|null}
 */
function resolveStaticOrigin(env) {
	const configuredOrigin = typeof env?.STATIC_ORIGIN === 'string' ? env.STATIC_ORIGIN.trim() : '';
	if (configuredOrigin === '') {
		return null;
	}

	try {
		const origin = new URL(configuredOrigin);
		if (origin.protocol !== 'https:' || origin.username !== '' || origin.password !== '' || !['', '/'].includes(origin.pathname)) {
			throw new Error('STATIC_ORIGIN must be an https origin without credentials or a path');
		}
		origin.pathname = '/';
		origin.search = '';
		origin.hash = '';
		return origin;
	} catch (error) {
		globalThis.console.warn('invalid-static_origin', String(error));
		return null;
	}
}

/**
 * 將公開請求路徑套用到設定好的靜態 origin；未設定時沿用舊 origin。
 * @param {URL} requestedUrl
 * @param {URL|null} staticOrigin
 * @returns {URL}
 */
function resolveUpstreamUrl(requestedUrl, staticOrigin) {
	if (staticOrigin === null) {
		return requestedUrl;
	}

	const upstreamUrl = new URL(staticOrigin);
	upstreamUrl.pathname = requestedUrl.pathname;
	upstreamUrl.search = requestedUrl.search;
	return upstreamUrl;
}

/**
 * 將靜態 origin 發出的同源 redirect 改寫回目前公開 host。
 * 否則上游會把 /ratewise 等 canonical redirect 指向 Pages alias，
 * 使公開網址脫離 Cloudflare Worker 的安全與路由邊界。
 * @param {Response} response
 * @param {URL} requestedUrl
 * @param {URL|null} staticOrigin
 * @returns {Response}
 */
function rewriteOriginRedirect(response, requestedUrl, staticOrigin) {
	if (response.status < 300 || response.status >= 400) {
		return response;
	}

	const location = response.headers.get('Location');
	if (location === null) {
		return response;
	}

	try {
		const redirectUrl = new URL(location, requestedUrl);

		// 上游若將 apex 308 到 www，改寫回 apex；公開 canonical 為 apex（Worker 亦將 www→apex）。
		if (redirectUrl.host === WWW_HOST && requestedUrl.host === CANONICAL_ROOT_HOST) {
			redirectUrl.protocol = requestedUrl.protocol;
			redirectUrl.host = CANONICAL_ROOT_HOST;
			const rewrittenResponse = new Response(response.body, response);
			rewrittenResponse.headers.set('Location', redirectUrl.toString());
			return rewrittenResponse;
		}

		if (staticOrigin === null) {
			return response;
		}

		const redirectUrlFromOrigin = new URL(location, staticOrigin);
		if (redirectUrlFromOrigin.origin !== staticOrigin.origin) {
			return response;
		}

		redirectUrlFromOrigin.protocol = requestedUrl.protocol;
		redirectUrlFromOrigin.host = requestedUrl.host;
		const rewrittenResponse = new Response(response.body, response);
		rewrittenResponse.headers.set('Location', redirectUrlFromOrigin.toString());
		return rewrittenResponse;
	} catch (error) {
		globalThis.console.warn('invalid-upstream-redirect', String(error));
		return response;
	}
}

export default {
	async fetch(request, env, ctx) {
		const workerStart = performance.now();
		const url = new URL(request.url);
		const isRatewisePath = url.pathname.startsWith('/ratewise/');
		const isRootSiteHost = ROOT_SITE_HOSTS.has(url.host);
		const isStaticAsset = isStaticAssetPath(url.pathname);
		const markdownMirrorPath = resolveMarkdownMirrorPath(request, url);
		const isMarkdownNegotiation = markdownMirrorPath !== null;
		const requestedUpstreamUrl = isMarkdownNegotiation ? new URL(markdownMirrorPath, request.url) : url;
		const staticOrigin = resolveStaticOrigin(env);
		const upstreamUrl = resolveUpstreamUrl(requestedUpstreamUrl, staticOrigin);

		if (url.host === WWW_HOST) {
			url.host = CANONICAL_ROOT_HOST;
			return Response.redirect(url.toString(), 308);
		}

		if (isRootSiteHost && url.pathname === API_CATALOG_PATH) {
			return createApiCatalogResponse(url, workerStart);
		}

		if (isRootSiteHost && [AGENT_SKILLS_INDEX_PATH, LEGACY_AGENT_SKILLS_INDEX_PATH].includes(url.pathname)) {
			return createAgentSkillsIndexResponse(workerStart);
		}

		const agentSkill = isRootSiteHost ? resolveAgentSkillArtifact(url.pathname) : null;
		if (agentSkill !== null) {
			return createAgentSkillResponse(agentSkill, workerStart);
		}

		if (url.pathname === '/ratewise/__network_probe__') {
			return new Response(null, {
				status: 204,
				headers: {
					'Cache-Control': 'no-store',
					'X-Security-Policy-Version': SECURITY_POLICY_VERSION,
					'Server-Timing': buildServerTiming({ total: performance.now() - workerStart }),
				},
			});
		}

		if (url.pathname === '/ratewise/csp-report') {
			return handleCspReport(request);
		}

		const fxV3Route = resolveFxV3Route(url);
		if (fxV3Route !== null) {
			const response = await handleFxV3Request(request, url, fxV3Route, workerStart, ctx);
			return request.method === 'HEAD' && response.body ? new Response(null, response) : response;
		}

		const fetchStart = performance.now();
		const shouldRewriteRobotsTxt = isRootSiteHost && url.pathname === '/robots.txt';
		const upstreamHeaders = new globalThis.Headers(request.headers);
		if (staticOrigin !== null) {
			// Let fetch derive Host from the static origin; forwarding the public host
			// would route the request back to the Cloudflare edge or fail origin host validation.
			upstreamHeaders.delete('host');
			upstreamHeaders.delete('x-forwarded-host');
		}
		if (shouldRewriteRobotsTxt) {
			upstreamHeaders.delete('if-none-match');
			upstreamHeaders.delete('if-modified-since');
		}
		const upstreamRequestInit = {
			method: request.method,
			headers: upstreamHeaders,
			redirect: request.redirect,
		};

		if (request.method !== 'GET' && request.method !== 'HEAD' && request.body != null) {
			upstreamRequestInit.body = request.body;
		}

		let upstreamResponse = await fetch(upstreamUrl.toString(), upstreamRequestInit);
		upstreamResponse = rewriteOriginRedirect(upstreamResponse, url, staticOrigin);
		const fetchDuration = performance.now() - fetchStart;

		const contentType = upstreamResponse.headers.get('content-type') || '';
		const isHTML = contentType.startsWith('text/html') && !isStaticAsset;
		const isPublicShareAsset = isPublicShareAssetPath(url.pathname);
		const isStablePublicAsset = isStablePublicAssetPath(url.pathname);

		let response;
		let rewriteDuration = null;

		if (isHTML) {
			const profile = resolveHtmlProfile(url);
			const nonce = profile.scriptMode === 'nonce' ? buildNonce() : null;
			const htmlResponse = new Response(upstreamResponse.body, upstreamResponse);

			let rewrittenResponse;
			if (profile.scriptMode === 'nonce' && nonce !== null && request.method !== 'HEAD') {
				const rewriteStart = performance.now();
				rewrittenResponse = rewriteHtmlWithNonce(htmlResponse, nonce);
				rewriteDuration = performance.now() - rewriteStart;
			} else {
				rewrittenResponse = htmlResponse;
			}

			response = new Response(rewrittenResponse.body, rewrittenResponse);
			response.headers.delete('Content-Length');
			applyHtmlSecurityHeaders(response, url, profile, nonce);
		} else {
			if (shouldRewriteRobotsTxt) {
				const robotsBody = request.method === 'HEAD' ? null : sanitizeRobotsTxt(await upstreamResponse.text());
				response = new Response(robotsBody, {
					status: upstreamResponse.status,
					headers: upstreamResponse.headers,
				});
				response.headers.delete('Content-Type');
				response.headers.set('Content-Type', 'text/plain; charset=utf-8');
				response.headers.delete('Content-Length');
				response.headers.delete('ETag');
				response.headers.delete('Last-Modified');
			} else {
				response = new Response(upstreamResponse.body, upstreamResponse);
			}

			if (shouldCanonicalizePlainTextSeoContentType(url.pathname)) {
				response.headers.delete('Content-Type');
				response.headers.set('Content-Type', 'text/plain; charset=utf-8');
			}

			if (isMarkdownNegotiation || url.pathname.endsWith('.md')) {
				response.headers.set('Content-Type', 'text/markdown; charset=utf-8');
			}

			if (isMarkdownNegotiation) {
				response.headers.delete('X-Robots-Tag');
			}

			if (url.pathname.endsWith('.md')) {
				response.headers.set('X-Robots-Tag', 'noindex');
			}

			if (isImmutableHashedAsset(url.pathname)) {
				response.headers.set('Cache-Control', 'max-age=31536000, public, immutable');
			} else if (isServiceWorkerFile(url.pathname)) {
				// SW 檔案必須 no-store：確保 navigator.serviceWorker.register() 每次都取得最新 SW，
				// 讓瀏覽器能正確偵測版本變更並觸發更新流程。
				response.headers.set('Cache-Control', 'no-store');
			} else if (url.pathname.endsWith('.webmanifest')) {
				response.headers.set('Content-Type', 'application/manifest+json');
			}
		}

		// 對 markdown-negotiable 路徑（root `/` 與 `/ratewise/`）一律 `Vary: Accept`，
		// 確保瀏覽器/CDN 不會以 `Accept` 之外的維度共用 HTML 與 Markdown 變體。
		if (isMarkdownNegotiablePath(url)) {
			ensureVaryToken(response, 'Accept');
		}

		response.headers.set('X-Security-Policy-Version', SECURITY_POLICY_VERSION);

		const timings = {
			fetch: fetchDuration,
			rewrite: rewriteDuration,
			total: performance.now() - workerStart,
		};
		response.headers.set('Server-Timing', buildServerTiming(timings));

		if (isPublicShareAsset) {
			response.headers.set('Cache-Control', 'max-age=86400, public');
			response.headers.set('Access-Control-Allow-Origin', '*');
			response.headers.set('Cross-Origin-Embedder-Policy', 'unsafe-none');
			response.headers.set('Cross-Origin-Opener-Policy', 'unsafe-none');
			response.headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
		} else if (isStablePublicAsset) {
			response.headers.set('Cache-Control', 'max-age=604800, public');
			response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
		} else if (isStaticAsset && upstreamResponse.status >= 400) {
			response.headers.delete('Expires');
			response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
			response.headers.set('CDN-Cache-Control', 'no-store');
			response.headers.set('Cloudflare-CDN-Cache-Control', 'no-store');
			response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
		} else if (isRatewisePath && !isHTML) {
			response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
		}

		if (isHTML) {
			addLinkHeaders(response, resolveAgentDiscoveryLinks(url));
			const markdownAlternate = resolveRatewiseMarkdownAlternate(url);
			if (markdownAlternate !== null) {
				addLinkHeader(response, markdownAlternate);
			}
		}

		if (url.pathname.startsWith('/ratewise/api/') || url.pathname === '/ratewise/openapi.json') {
			addLinkHeader(response, `<${FX_PUBLISHER.termsUrl}>; rel="terms-of-service"`);
		}

		stripOriginLeakHeaders(response);

		const userAgent = request.headers.get('user-agent') || '';
		const aiCrawler = detectAiCrawler(userAgent);
		if (aiCrawler && isLlmDocPath(url.pathname)) {
			globalThis.console.log(
				JSON.stringify({
					type: 'ai-crawler-access',
					crawler: aiCrawler,
					path: url.pathname,
					status: response.status,
					timestamp: new Date().toISOString(),
				}),
			);
		}

		return response;
	},
};
