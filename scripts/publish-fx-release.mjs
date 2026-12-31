import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { HISTORY_WINDOW_DAYS } from '../apps/shared/fx/history.mjs';
import { bytesHash, writeObject } from './lib/fx-release-objects.mjs';
import {
  FX_V2_DEPRECATION_ANNOUNCED_AT,
  fxV2SunsetAt,
  FX_V3_DISCOVERY_LINKS,
} from '../apps/shared/fx/publisher-metadata.mjs';
export { bytesHash, writeObject } from './lib/fx-release-objects.mjs';
import { extractSeoulSnapshotDate, guardPublishedAt } from './fetch-moneybox-rates.js';
import {
  normalizeBankSnapshot,
  normalizeMoneyboxSnapshot,
  validateReleaseManifest,
  validateCurrentRelease,
  validateProviderSnapshot,
  exportLegacyRates,
  buildProviderSnapshot,
  buildReleaseManifest,
} from '../apps/shared/fx/index.ts';
import {
  validateProducerProviderSnapshot,
  validateProducerReleaseManifest,
} from '../apps/shared/fx/producer-validators.js';

const PROVIDER_NORMALIZERS = {
  bot: normalizeBankSnapshot,
  moneybox: normalizeMoneyboxSnapshot,
};
export const FX_PROVIDERS = Object.freeze(Object.keys(PROVIDER_NORMALIZERS));
/** 各 provider 的掛牌日曆時區。 */
const PROVIDER_TIME_ZONES = { bot: 'Asia/Taipei', moneybox: 'Asia/Seoul' };
/** v2 latest.json 路徑（相對 data root）。 */
const LEGACY_LATEST_PATHS = { bot: 'latest.json', moneybox: 'providers/moneybox/latest.json' };
const localDate = (providerId, time) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: PROVIDER_TIME_ZONES[providerId] }).format(
    new Date(time),
  );

export { fxV2SunsetAt as sunsetAt } from '../apps/shared/fx/publisher-metadata.mjs';
function readPrevious(root) {
  if (!existsSync(resolve(root, 'current.json'))) return null;
  const current = JSON.parse(readFileSync(resolve(root, 'current.json'), 'utf8'));
  if (
    !validateCurrentRelease(current) ||
    current.releaseId !== current.manifest.sha256 ||
    current.manifest.path !== `releases/${current.releaseId}.json`
  )
    throw new Error('Invalid previous pointer');
  const manifest = readVerifiedObject(root, current.manifest);
  if (!validManifest(manifest)) throw new Error('Invalid previous manifest');
  validateManifestReferences(root, manifest);
  return manifest;
}

export function verifyRelease(root) {
  const manifest = readPrevious(resolve(root));
  if (!manifest) throw new Error('Missing v3/current.json');
  return manifest;
}

function readVerifiedObject(root, reference) {
  if (
    !reference ||
    !/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.json$/.test(reference.path) ||
    !/^[a-f0-9]{64}$/.test(reference.sha256)
  ) {
    throw new Error('Invalid release object reference');
  }
  const bytes = readFileSync(resolve(root, reference.path));
  if (bytesHash(bytes) !== reference.sha256)
    throw new Error(`Invalid object hash: ${reference.path}`);
  return JSON.parse(bytes.toString('utf8'));
}

function validManifest(value) {
  return (
    validateReleaseManifest(value) &&
    value.providers.length > 0 &&
    new Set(value.providers.map((provider) => provider.providerId)).size ===
      value.providers.length &&
    new Set(value.history.map((entry) => `${entry.providerId}:${entry.date}`)).size ===
      value.history.length
  );
}

function validateManifestReferences(root, manifest) {
  for (const provider of manifest.providers) {
    const snapshot = readVerifiedObject(root, provider.snapshot);
    if (
      !validateProviderSnapshot(snapshot) ||
      snapshot.providerId !== provider.providerId ||
      snapshot.quotes.length === 0
    ) {
      throw new Error(`Invalid provider snapshot: ${provider.providerId}`);
    }
  }
  for (const entry of manifest.history) {
    const snapshot = readVerifiedObject(root, entry.snapshot);
    if (
      !validateProviderSnapshot(snapshot) ||
      snapshot.providerId !== entry.providerId ||
      snapshot.quotes.length === 0
    ) {
      throw new Error(`Invalid history snapshot: ${entry.providerId}/${entry.date}`);
    }
    if (!validHistoryDate(snapshot, entry.date, manifest.generatedAt))
      throw new Error(`History date mismatch: ${entry.providerId}/${entry.date}`);
  }
}

/** 歷史日期規則：來源日 ≤ 條目日 ≤ 發布日，且延用前值不超過 14 日。 */
function validHistoryDate(snapshot, date, generatedAt) {
  // ponytail: 14-day carry-forward ceiling covers known market holidays; use an
  // explicit storedAt/provider calendar when a provider exposes one.
  const maxCarryForwardDays = 14;
  const dateNumber = (value) => Date.parse(`${value}T00:00:00Z`);
  if (!PROVIDER_TIME_ZONES[snapshot.providerId])
    throw new Error(`Unknown history provider timezone: ${snapshot.providerId}`);
  const declaredDates = new Set(
    snapshot.quotes.flatMap((quote) =>
      [
        quote.sourceQuote.sourcePublishedAt,
        quote.sourceQuote.fetchedAt,
        quote.sourceQuote.lastSuccessfulCheckAt,
      ]
        .filter((value) => value !== null)
        .map((value) => localDate(snapshot.providerId, value)),
    ),
  );
  const sourceDate = [...declaredDates].sort().at(-1);
  // History date is the calendar day on which the snapshot was stored. A
  // weekend/holiday snapshot may carry the previous published board date.
  return !(
    declaredDates.size === 0 ||
    !sourceDate ||
    (dateNumber(date) < dateNumber(sourceDate) &&
      (snapshot.providerId !== 'moneybox' ||
        (dateNumber(sourceDate) - dateNumber(date)) / 86400000 > 1)) ||
    (dateNumber(date) - dateNumber(sourceDate)) / 86400000 > maxCarryForwardDays ||
    date > localDate(snapshot.providerId, generatedAt)
  );
}

function readHistoryIndex(root) {
  const path = resolve(root, 'history-index.json');
  if (!existsSync(path)) return [];
  const index = JSON.parse(readFileSync(path, 'utf8'));
  if (!Array.isArray(index)) throw new Error('Invalid history index');
  return index;
}

/**
 * 寫入單日歷史條目：僅最新日期可被取代（保留當日最後快照＝收盤），
 * 過去日期不可變，早於該 provider 最新日期的條目一律略過。
 */
function upsertHistoryEntry(index, entry) {
  const latest = index
    .filter(({ providerId }) => providerId === entry.providerId)
    .map(({ date }) => date)
    .sort()
    .at(-1);
  if (latest && entry.date < latest) return index;
  const at = index.findIndex(
    ({ providerId, date }) => providerId === entry.providerId && date === entry.date,
  );
  return at < 0 ? [...index, entry] : index.with(at, entry);
}

export function retainedHistory(
  dataRoot,
  now = new Date(),
  entries = readHistoryIndex(resolve(dataRoot, 'v3')),
) {
  const todayByProvider = Object.fromEntries(
    FX_PROVIDERS.map((providerId) => [providerId, localDate(providerId, now)]),
  );
  const earliest = new Date(`${todayByProvider.bot}T00:00:00Z`);
  earliest.setUTCDate(earliest.getUTCDate() - HISTORY_WINDOW_DAYS);
  const minDate = earliest.toISOString().slice(0, 10);
  const bankEntries = entries.filter(
    (entry) => entry.providerId === 'bot' && entry.date >= minDate,
  );
  const pastBank = bankEntries.filter((entry) => entry.date < todayByProvider.bot);
  // 台銀當日條目待收盤後才進窗口；窗口全空（首次發布或停發逾 30 日）時以當日條目引導，避免驗證永遠失敗。
  const bank = pastBank.length
    ? pastBank
    : bankEntries.filter((entry) => entry.date === todayByProvider.bot);
  const moneybox = entries
    .filter((entry) => entry.providerId === 'moneybox' && entry.date <= todayByProvider.moneybox)
    .sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0))
    .slice(0, HISTORY_WINDOW_DAYS);
  return [...bank, ...moneybox].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : a.providerId.localeCompare(b.providerId),
  );
}
/**
 * nativeHistory：由 publisher 直接維護 history-index.json 並以 30 日窗口產生 manifest.history；
 * 未啟用時沿用呼叫端提供的 history（或前一版 manifest）。
 */
export async function publishRelease(
  root,
  inputs,
  now = new Date().toISOString(),
  history,
  { nativeHistory = false } = {},
) {
  const previous = readPrevious(root);
  let historyIndex = nativeHistory ? readHistoryIndex(root) : null;
  if (nativeHistory) history = retainedHistory(dirname(root), new Date(now), historyIndex);
  const watermarkPath = resolve(root, 'state/moneybox-watermark.json');
  let moneyboxWatermark = null;
  if (Object.hasOwn(inputs, 'moneybox') && existsSync(watermarkPath)) {
    try {
      moneyboxWatermark = JSON.parse(readFileSync(watermarkPath, 'utf8')).publishedAt;
    } catch (error) {
      throw new Error('Invalid MoneyBox publishedAt watermark', { cause: error });
    }
    if (typeof moneyboxWatermark !== 'string' || !Number.isFinite(Date.parse(moneyboxWatermark)))
      throw new Error('Invalid MoneyBox publishedAt watermark');
  }
  let acceptedMoneyboxPublishedAt = null;
  // 每個 provider 保留自身最後一次檢查結果；本輪未執行的 provider 不改寫狀態。
  const status = ({ providerId, snapshot, checkStatus, lastSuccessfulCheckAt }) => ({
    providerId,
    snapshot,
    checkStatus,
    lastSuccessfulCheckAt,
  });
  const providers = new Map((previous?.providers ?? []).map((p) => [p.providerId, status(p)]));
  const snapshots = new Map();
  for (const [providerId, input] of Object.entries(inputs)) {
    if (input === null) {
      const prior = providers.get(providerId);
      if (prior) providers.set(providerId, { ...prior, checkStatus: 'failed' });
      continue;
    }
    const normalizer = PROVIDER_NORMALIZERS[providerId];
    if (!normalizer) throw new Error(`Unknown provider adapter: ${providerId}`);
    const prior = providers.get(providerId);
    if (providerId === 'bot' && prior) {
      const previous = readVerifiedObject(root, prior.snapshot);
      const last = Math.max(
        ...previous.quotes
          .map((q) => Date.parse(q.sourceQuote.sourcePublishedAt))
          .filter(Number.isFinite),
      );
      const incoming = Date.parse(input.sourcePublishedAt);
      if (Number.isFinite(last) && (!Number.isFinite(incoming) || incoming < last)) {
        throw new Error('Missing or regressed Taiwan Bank publication time');
      }
    }
    let normalizedInput = input;
    if (providerId === 'moneybox') {
      const previousSnapshot = prior ? readVerifiedObject(root, prior.snapshot) : null;
      const priorHistoryEntry = history
        ?.filter((entry) => entry.providerId === 'moneybox')
        .sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0))[0];
      const historicalSnapshot = priorHistoryEntry
        ? readVerifiedObject(root, priorHistoryEntry.snapshot)
        : null;
      const previousPublishedAt = [
        moneyboxWatermark,
        ...(previousSnapshot?.quotes ?? []).map((quote) => quote.sourceQuote.sourcePublishedAt),
        ...(historicalSnapshot?.quotes ?? []).map((quote) => quote.sourceQuote.sourcePublishedAt),
      ]
        .filter(Boolean)
        .sort()
        .at(-1);
      const checkedPublishedAt = guardPublishedAt(
        input.sourcePublishedAt,
        input.fetchedAt ?? input.timestamp,
        previousPublishedAt ?? null,
      );
      normalizedInput = {
        ...input,
        sourcePublishedAt:
          checkedPublishedAt.value &&
          previousPublishedAt &&
          Date.parse(checkedPublishedAt.value) < Date.parse(previousPublishedAt)
            ? null
            : checkedPublishedAt.value,
      };
      acceptedMoneyboxPublishedAt = normalizedInput.sourcePublishedAt;
    }
    const quotes = normalizer(normalizedInput);
    if (!quotes.length) throw new Error('Empty or invalid provider snapshot');
    if (!quotes.some((quote) => quote.status === 'available'))
      throw new Error('Provider snapshot has no available quotes');
    const data = buildProviderSnapshot(providerId, quotes);
    // producer 嚴格模式：未知或拼錯欄位不得進入公開物件（consumer 則為 tolerant reader）。
    if (!validateProducerProviderSnapshot(data) || !validateProviderSnapshot(data))
      throw new Error('Empty or invalid provider snapshot');
    const snapshot = writeObject(root, data);
    if (nativeHistory) {
      // 歷史日期：台銀取發布當下台北日（儲存日，延用前值）；MoneyBox 取首爾掛牌日。
      const date =
        (providerId === 'moneybox' && extractSeoulSnapshotDate(input)) ||
        localDate(providerId, now);
      if (validHistoryDate(data, date, now))
        historyIndex = upsertHistoryEntry(historyIndex, { providerId, date, snapshot });
    }
    // 內容與狀態皆未變時沿用既有條目，避免每輪產生新 release 造成 commit／purge churn。
    if (prior?.checkStatus === 'ok' && prior.snapshot.sha256 === snapshot.sha256) {
      snapshots.set(providerId, data);
      continue;
    }
    providers.set(providerId, {
      providerId,
      snapshot,
      checkStatus: 'ok',
      lastSuccessfulCheckAt: now,
    });
    snapshots.set(providerId, data);
  }
  if (!providers.size) throw new Error('No verified provider snapshot');
  const nextProviders = [...providers.values()].sort((a, b) =>
    a.providerId < b.providerId ? -1 : a.providerId > b.providerId ? 1 : 0,
  );
  const nextHistory = nativeHistory
    ? retainedHistory(dirname(root), new Date(now), historyIndex)
    : (history ?? previous?.history ?? []);
  // 已公告的棄用時間不得回改；首次公告以 SSOT 常數為準。
  const activatedAt = previous?.deprecation.activatedAt ?? FX_V2_DEPRECATION_ANNOUNCED_AT;
  const deprecation = {
    activatedAt,
    sunsetAt: fxV2SunsetAt(activatedAt),
    replacement: 'https://app.haotool.org/ratewise/open-data/',
  };
  if (
    previous &&
    JSON.stringify(nextProviders) === JSON.stringify(previous.providers.map(status)) &&
    JSON.stringify(nextHistory) === JSON.stringify(previous.history) &&
    JSON.stringify(deprecation) === JSON.stringify(previous.deprecation)
  ) {
    const current = JSON.parse(readFileSync(resolve(root, 'current.json'), 'utf8'));
    persistHistoryIndex();
    persistMoneyboxWatermark();
    return { current, manifest: previous, snapshots, unchanged: true };
  }
  const manifest = buildReleaseManifest({
    generatedAt: now,
    providers: nextProviders,
    history: nextHistory,
    deprecation,
  });
  if (!validateProducerReleaseManifest(manifest) || !validManifest(manifest))
    throw new Error('Invalid release manifest');
  validateManifestReferences(root, manifest);
  const ref = writeObject(root, manifest, 'releases');
  // generatedAt 與 links 為附加欄位：驗證只依 releaseId／manifest，讓 agent 不必先讀 manifest 就知道新鮮度與可用端點。
  const current = {
    schemaVersion: '3.0',
    releaseId: ref.sha256,
    manifest: ref,
    generatedAt: manifest.generatedAt,
    links: FX_V3_DISCOVERY_LINKS,
  };
  // Only this mutable pointer is replaced; failures above leave last-known-good intact.
  writeFileSync(resolve(root, 'current.json.tmp'), JSON.stringify(current) + '\n');
  renameSync(resolve(root, 'current.json.tmp'), resolve(root, 'current.json'));
  persistHistoryIndex();
  persistMoneyboxWatermark();
  return { current, manifest, snapshots };

  function persistHistoryIndex() {
    if (!historyIndex) return;
    const path = resolve(root, 'history-index.json');
    const text = JSON.stringify(historyIndex) + '\n';
    if (!existsSync(path) || readFileSync(path, 'utf8') !== text) writeFileSync(path, text);
  }

  function persistMoneyboxWatermark() {
    if (!acceptedMoneyboxPublishedAt) return;
    const state = JSON.stringify({ publishedAt: acceptedMoneyboxPublishedAt }) + '\n';
    mkdirSync(resolve(root, 'state'), { recursive: true });
    if (!existsSync(watermarkPath) || readFileSync(watermarkPath, 'utf8') !== state)
      writeFileSync(watermarkPath, state);
  }
}
/** v2 prices are projected from original source fields, never a reciprocal of rounded v3 rates. */
export function legacyPayload(snapshot, original) {
  const mapped = exportLegacyRates(snapshot.quotes, snapshot.providerId);
  if (snapshot.providerId === 'moneybox')
    return {
      ...original,
      deprecated: true,
      replacement: 'public/rates/v3/current.json',
      rates: Object.fromEntries(
        Object.entries(mapped).map(([code, row]) => [
          code,
          {
            ...original.rates?.[code],
            buy: row.buy === null ? null : Number(row.buy),
            sell: row.sell === null ? null : Number(row.sell),
          },
        ]),
      ),
    };
  const details = Object.fromEntries(
    Object.entries(mapped).map(([code, row]) => [
      code,
      {
        ...(original.details?.[code] ?? {}),
        cash: {
          ...(original.details?.[code]?.cash ?? {}),
          buy: row.cashBuy == null ? null : Number(row.cashBuy),
          sell: row.cashSell == null ? null : Number(row.cashSell),
        },
        spot: {
          ...(original.details?.[code]?.spot ?? {}),
          buy: row.spotBuy == null ? null : Number(row.spotBuy),
          sell: row.spotSell == null ? null : Number(row.spotSell),
        },
      },
    ]),
  );
  return {
    ...original,
    deprecated: true,
    replacement: 'public/rates/v3/current.json',
    details,
    rates: Object.fromEntries(
      Object.entries(details).flatMap(([code, row]) =>
        row.cash.sell === null ? [] : [[code, row.cash.sell]],
      ),
    ),
  };
}
/** 以 v2 latest.json 為輸入發布單一 provider 的 v3 release（排程工作流入口）。 */
export async function publishProviderRelease(
  dataRoot,
  provider,
  { fetchFailed = false, now = new Date() } = {},
) {
  if (!FX_PROVIDERS.includes(provider)) throw new Error('FX_PROVIDER must be bot or moneybox');
  const path = resolve(dataRoot, LEGACY_LATEST_PATHS[provider]);
  const input = fetchFailed ? null : JSON.parse(readFileSync(path, 'utf8'));
  return publishRelease(
    resolve(dataRoot, 'v3'),
    { [provider]: input },
    now.toISOString(),
    undefined,
    { nativeHistory: true },
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await publishProviderRelease(
    resolve(process.env.FX_DATA_ROOT ?? 'public/rates'),
    process.env.FX_PROVIDER,
    { fetchFailed: process.env.FX_FETCH_FAILED === '1' },
  );
  console.log(result.unchanged ? 'v3 release unchanged' : `v3 release ${result.current.releaseId}`);
}
