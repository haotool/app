// 匯率 API v3 讀取視圖：latest.json／rates／convert 皆由同一個已驗證 release 即時投影，
// 不另存資料、不另寫公式——選價與試算一律呼叫 FX Core（apps/shared/fx）。
import {
	FX_CALCULATION_RULE,
	FX_PUBLISHER,
	FX_QUOTE_AVAILABILITY,
	estimate,
	freshness,
	isQuoteApplicable,
	isValidAmount,
} from '../../apps/shared/fx/index.ts';
import { FX_V3_CANONICAL_BASE_URL, FX_V3_DISCOVERY_LINKS } from '../../apps/shared/fx/publisher-metadata.mjs';
import { FX_API_PROBLEMS, fxProblemType } from '../../apps/shared/fx/api-problems.mjs';
import { overallHealth, providerHealth } from '../../apps/shared/fx/health.mjs';

export const FX_V3_QUERY_PATHS = new Set(['latest.json', 'summary.json', 'rates', 'convert', 'status.json']);

const CURRENCY = /^[A-Za-z]{3}$/;
const ENUMS = {
	deliveryMethod: ['cash', 'account'],
	channel: ['branch', 'online', 'atm', 'unknown'],
	mode: ['EXACT_IN', 'EXACT_OUT'],
};
const FILTERS = ['provider', 'deliveryMethod', 'channel', 'country', 'branchId', 'quoteId', 'expectedReleaseId'];
const ALLOWED_PARAMS = {
	'latest.json': [],
	'summary.json': [],
	'status.json': [],
	rates: ['from', 'to', ...FILTERS],
	convert: ['from', 'to', 'amount', 'mode', ...FILTERS],
};
const REQUIRED_PARAMS = { rates: ['from', 'to'], convert: ['from', 'to', 'amount'] };

export const FX_DIRECTORY = {
	schemaVersion: '3.0',
	baseUrl: FX_V3_CANONICAL_BASE_URL,
	links: {
		...FX_V3_DISCOVERY_LINKS,
		agentOpenapi: { href: FX_V3_CANONICAL_BASE_URL + 'openapi.json', purpose: '只含 v3 查價、試算與健康度的 OpenAPI 3.1' },
	},
	operations: Object.fromEntries(
		Object.entries(ALLOWED_PARAMS).map(([path, parameters]) => [
			path,
			{ method: 'GET', href: FX_V3_CANONICAL_BASE_URL + path, required: REQUIRED_PARAMS[path] ?? [], parameters },
		]),
	),
	guidance: [
		'from pays, to receives. EXACT_IN fixes fromAmount. EXACT_OUT fixes toAmount. Send decimal strings.',
		'Choose a rates candidate by provider and channel, never by index. Pass convertParams plus amount and mode to convert.',
		'On 422 ambiguous-quote, ask which candidate to use. On 409 release-changed, fetch rates again and confirm the new price.',
		'Report sourcePublishedAt, freshness, providerCheckStatus, lastKnownGood and feeStatus separately. Check status.json for live health. Prices are indicative.',
	],
};

/** RFC 9457 Problem Details；type 指向開放資料頁的錯誤碼說明。 */
const PROBLEMS = new Map(FX_API_PROBLEMS.map((problem) => [problem.code, problem]));

/** RFC 9457 Problem Details；title 取自錯誤碼 SSOT，type 指向開放資料頁說明。 */
export function fxProblem(code, detail, extra = {}) {
	const problem = PROBLEMS.get(code);
	if (!problem) throw new Error(`Unknown FX problem code: ${code}`);
	const { status, title } = problem;
	return { status, body: { type: fxProblemType(code), title, status, detail, code, nextAction: problem.nextAction, ...extra } };
}

function parseQuery(view, searchParams) {
	const invalidParams = [];
	const query = {};
	for (const [name, raw] of searchParams) {
		if (!ALLOWED_PARAMS[view].includes(name)) {
			invalidParams.push({ name, code: 'unsupported', reason: `不支援的參數；可用：${ALLOWED_PARAMS[view].join(', ') || '無'}` });
			continue;
		}
		if (name in query) {
			invalidParams.push({ name, code: 'duplicate', reason: '參數重複' });
			continue;
		}
		const value = raw.trim();
		if (name === 'from' || name === 'to') {
			if (!CURRENCY.test(value)) invalidParams.push({ name, code: 'invalid_value', reason: '須為 ISO 4217 三碼幣別' });
			query[name] = value.toUpperCase();
		} else if (name === 'expectedReleaseId' || name === 'quoteId') {
			const valid =
				name === 'expectedReleaseId' ? /^[a-f0-9]{64}$/.test(value) : value.length <= 256 && /^fx3:[^@\s]+@[0-9T:.+Z-]+$/.test(value);
			if (!valid) invalidParams.push({ name, code: 'invalid_value', reason: '請使用 rates 回傳的完整識別值' });
			query[name] = value;
		} else if (name === 'country') {
			if (!/^[A-Za-z]{2}$/.test(value)) invalidParams.push({ name, code: 'invalid_value', reason: '須為 ISO 3166-1 alpha-2 國碼' });
			query[name] = value.toUpperCase();
		} else if (name === 'amount') {
			if (!isValidAmount(value))
				invalidParams.push({ name, code: 'invalid_value', reason: '須為非負十進位字串，最多 8 位小數及 25 字元，上限 9007199254740991' });
			query[name] = value;
		} else if (ENUMS[name]) {
			if (!ENUMS[name].includes(value)) invalidParams.push({ name, code: 'invalid_value', reason: `須為 ${ENUMS[name].join(' | ')}` });
			query[name] = value;
		} else {
			if (!/^[a-z0-9-]{1,64}$/.test(value)) invalidParams.push({ name, code: 'invalid_value', reason: '須為小寫英數與連字號' });
			query[name] = value;
		}
	}
	for (const name of REQUIRED_PARAMS[view] ?? []) {
		if (!(name in query)) invalidParams.push({ name, code: 'required', reason: '必填' });
	}
	return { query, invalidParams };
}

function matchesFilters(quote, query) {
	const row = quote.sourceQuote;
	return (
		quote.fromCurrency === query.from &&
		quote.toCurrency === query.to &&
		(!query.quoteId || quote.quoteId === query.quoteId) &&
		(!query.provider || quote.providerId === query.provider) &&
		(!query.deliveryMethod || row.deliveryMethod === query.deliveryMethod) &&
		(!query.channel || row.channel === query.channel) &&
		(!query.country || row.serviceCountry === query.country) &&
		(!query.branchId || row.branchId === query.branchId)
	);
}

function releaseLink(release) {
	return {
		releaseId: release.releaseId,
		generatedAt: release.manifest.generatedAt,
		manifest: { url: `${FX_V3_CANONICAL_BASE_URL}releases/${release.releaseId}.json`, sha256: release.releaseId },
	};
}

function seriesSummary(quote) {
	const row = quote.sourceQuote;
	return {
		quoteSeriesId: quote.quoteSeriesId,
		providerId: quote.providerId,
		deliveryMethod: row.deliveryMethod,
		channel: row.channel,
		country: row.serviceCountry,
		branchId: row.branchId ?? null,
	};
}

/** release 內全部報價（依 manifest provider 順序攤平）。 */
function allQuotes(release) {
	return release.manifest.providers.flatMap(({ providerId }) => release.snapshots.get(providerId)?.quotes ?? []);
}

function latestView(release) {
	return {
		status: 200,
		body: {
			schemaVersion: '3.0',
			...releaseLink(release),
			publisher: release.manifest.publisher,
			calculationRule: release.manifest.calculationRule,
			quoteAvailability: release.manifest.quoteAvailability,
			providers: release.manifest.providers.map((provider) => ({
				providerId: provider.providerId,
				name: provider.name,
				checkStatus: provider.checkStatus,
				lastSuccessfulCheckAt: provider.lastSuccessfulCheckAt,
				redistributionStatus: provider.redistributionStatus,
				attribution: provider.attribution,
				snapshot: { url: `${FX_V3_CANONICAL_BASE_URL}${provider.snapshot.path}`, sha256: provider.snapshot.sha256 },
			})),
			quotes: allQuotes(release),
		},
		etag: `"latest-${release.releaseId}"`,
	};
}

/**
 * 精簡牌告表：每列為一組業者／交付方式／通路／分行，rates 以外幣代碼列出業者牌告原值（不換算、不四捨五入）。
 * 給摘要型 AI 工具與快速串接；完整欄位與雜湊驗證見 latest.json 與 current.json。
 */
function summaryView(release) {
	const boards = new Map();
	for (const quote of allQuotes(release)) {
		const row = quote.sourceQuote;
		const key = [quote.providerId, row.deliveryMethod, row.channel, row.serviceCountry, row.branchId ?? '', row.priceCurrency].join('|');
		const board = boards.get(key) ?? {
			providerId: quote.providerId,
			deliveryMethod: row.deliveryMethod,
			channel: row.channel,
			country: row.serviceCountry,
			branchId: row.branchId ?? null,
			priceCurrency: row.priceCurrency,
			sourcePublishedAt: row.sourcePublishedAt,
			rates: {},
		};
		if (row.sourcePublishedAt > board.sourcePublishedAt) board.sourcePublishedAt = row.sourcePublishedAt;
		board.rates[row.subjectCurrency] ??= {
			unit: row.unitAmount,
			buy: row.providerBuyPrice ?? null,
			sell: row.providerSellPrice ?? null,
		};
		boards.set(key, board);
	}
	return {
		status: 200,
		body: {
			schemaVersion: '3.0',
			...releaseLink(release),
			howToRead:
				'rates[幣別] 為每 unit 外幣兌 priceCurrency 的業者牌告：buy＝業者買入（你賣外幣可得），sell＝業者賣出（你買外幣須付）。null 表示該業者不提供。',
			publisher: release.manifest.publisher,
			providers: release.manifest.providers.map(({ providerId, name, checkStatus, attribution }) => ({
				providerId,
				name,
				checkStatus,
				attribution,
			})),
			boards: [...boards.values()],
			links: FX_V3_DISCOVERY_LINKS,
		},
		etag: `"summary-${release.releaseId}"`,
	};
}

function quoteEvidence(quote, release, now) {
	const row = quote.sourceQuote;
	return {
		quoteId: quote.quoteId,
		...seriesSummary(quote),
		rate: quote.rate,
		priceSide: quote.fromCurrency === row.subjectCurrency ? 'providerBuyPrice' : 'providerSellPrice',
		sourcePublishedAt: row.sourcePublishedAt,
		freshness: freshness(quote, now),
		providerCheckStatus: release.manifest.providers.find((p) => p.providerId === quote.providerId)?.checkStatus ?? 'unknown',
	};
}

function candidate(quote, release, now, query) {
	const row = quote.sourceQuote;
	const convertParams = {
		from: quote.fromCurrency,
		to: quote.toCurrency,
		quoteId: quote.quoteId,
		expectedReleaseId: release.releaseId,
		...(/^[a-z0-9-]{1,64}$/.test(quote.providerId) ? { provider: quote.providerId } : {}),
		deliveryMethod: row.deliveryMethod,
		channel: row.channel,
		country: row.serviceCountry,
		...(row.branchId && /^[a-z0-9-]{1,64}$/.test(row.branchId) ? { branchId: row.branchId } : {}),
		...(query.amount !== undefined ? { amount: query.amount, mode: query.mode ?? 'EXACT_IN' } : {}),
	};
	return { ...quoteEvidence(quote, release, now), feeStatus: row.feeStatus ?? 'unknown', convertParams };
}

function ratesView(release, query, now) {
	const quotes = allQuotes(release).filter((quote) => matchesFilters(quote, query));
	const candidates = quotes.filter((q) => q.status === 'available').map((q) => candidate(q, release, now, query));
	return { status: 200, body: { schemaVersion: '3.0', ...releaseLink(release), query, quotes, candidates } };
}

function convertView(release, query, now) {
	const mode = query.mode ?? 'EXACT_IN';
	const candidates = allQuotes(release).filter((quote) => quote.status === 'available' && matchesFilters(quote, query));
	if (!candidates.length) {
		return fxProblem(
			'no-matching-quote',
			`目前沒有 ${query.from}→${query.to} 且符合篩選條件的可用報價；可先呼叫 rates 查看可選組合。`,
			releaseLink(release),
		);
	}
	if (candidates.length > 1) {
		return fxProblem('ambiguous-quote', '請確認業者、地點與交付方式後，使用所選候選的 convertParams 重試。', {
			...releaseLink(release),
			candidates: candidates.map((quote) => candidate(quote, release, now, query)),
		});
	}
	const [quote] = candidates;
	const row = quote.sourceQuote;
	const request = { fromCurrency: query.from, toCurrency: query.to, amount: query.amount, mode };
	const context = {
		now,
		country: row.serviceCountry,
		deliveryMethod: row.deliveryMethod,
		channel: row.channel,
		...(row.branchId ? { branchId: row.branchId } : {}),
	};
	const result = estimate(quote, request);
	if (result.status !== 'available' || !isQuoteApplicable(quote, request, context)) {
		return fxProblem(
			'quote-not-applicable',
			`報價 ${quote.quoteSeriesId} 不適用：${result.reason ?? '金額超出業者範圍或需指定面額／資格'}。`,
			{
				...releaseLink(release),
				candidates: [candidate(quote, release, now, query)],
			},
		);
	}
	return {
		status: 200,
		body: {
			schemaVersion: '3.0',
			fromCurrency: query.from,
			toCurrency: query.to,
			fromAmount: result.fromAmount,
			toAmount: result.toAmount,
			mode,
			feeStatus: result.feeStatus,
			quoteAvailability: FX_QUOTE_AVAILABILITY,
			...quoteEvidence(quote, release, now),
			fetchedAt: row.fetchedAt,
			calculationRule: FX_CALCULATION_RULE,
			...releaseLink(release),
			publisher: FX_PUBLISHER,
		},
	};
}

/** 先驗參數（不需上游），通過才載入 release。回傳 { problem } 或 { query }。 */
export function validateFxV3Query(view, searchParams) {
	const { query, invalidParams } = parseQuery(view, searchParams);
	if (invalidParams.length) {
		return { problem: fxProblem('invalid-parameter', '請修正 invalidParams 列出的參數。', { invalidParams }) };
	}
	return { query };
}

/** @param release {{ releaseId: string, manifest: object, snapshots: Map<string, object> }} */
export function renderFxV3View(view, release, query, now = new Date().toISOString()) {
	if (view === 'latest.json') return latestView(release);
	if (view === 'summary.json') return summaryView(release);
	if (query.expectedReleaseId && query.expectedReleaseId !== release.releaseId) {
		return fxProblem('release-changed', '請重新查詢 rates 後確認報價。', {
			...releaseLink(release),
			expectedReleaseId: query.expectedReleaseId,
		});
	}
	if (view === 'rates') return ratesView(release, query, now);
	return convertView(release, query, now);
}

/**
 * 資料來源健康度：合併 release（報價是否可用）與心跳（是否仍在正常檢查）。
 * 任一來源取不到仍回 200，以 state 表達；release 取不到時整體為 unavailable。
 */
export function renderFxV3Status(release, heartbeat, now = new Date().toISOString(), lastKnownGood = false) {
	const manifestProviders = release?.manifest.providers ?? [];
	const beats = heartbeat?.providers ?? [];
	const ids = [...new Set([...manifestProviders, ...beats].map((entry) => entry.providerId))].sort();
	const providers = ids.map((providerId) =>
		providerHealth({
			providerId,
			manifestProvider: manifestProviders.find((entry) => entry.providerId === providerId),
			heartbeat: beats.find((entry) => entry.providerId === providerId),
			now,
		}),
	);
	return {
		status: 200,
		body: {
			schemaVersion: '1',
			// 上游取不到而改用最後有效 release 時，整體至少為 degraded。
			state: release
				? overallHealth([...providers.map((provider) => provider.state), ...(lastKnownGood ? ['degraded'] : [])])
				: 'unavailable',
			lastKnownGood,
			servedAt: now,
			heartbeatAvailable: Boolean(heartbeat),
			release: release ? releaseLink(release) : null,
			providers,
		},
	};
}
