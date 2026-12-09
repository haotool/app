import { validateCurrentRelease, validateReleaseManifest } from './validators.js';
import { validateQuoteSnapshot, validateProviderSnapshot } from './index.ts';
import { FX_V3_CANONICAL_BASE_URL, FX_V3_RAW_BASE_URL } from './publisher-metadata.mjs';
import type { ObjectReference, CurrentRelease, ReleaseManifest, ProviderSnapshot } from './types';

/** canonical 優先、raw 備援；SSOT 見 publisher-metadata.mjs。 */
export const FX_BASE_URLS = [FX_V3_CANONICAL_BASE_URL, FX_V3_RAW_BASE_URL] as const;
export const ACTIVE_RELEASE_KEY = 'ratewise.fx.v3.active';
export type FxReleaseErrorKind = 'unpublished' | 'transport' | 'integrity';
// 不用 TS 參數屬性，維持可被 Node 型別剝除直接執行（scripts/verify-fx-v3-canonical.mjs）。
export class FxReleaseError extends Error {
  readonly kind: FxReleaseErrorKind;
  constructor(kind: FxReleaseErrorKind, message: string) {
    super(message);
    this.name = 'FxReleaseError';
    this.kind = kind;
  }
}
export async function hashBytes(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
export async function fetchVerifiedText(
  ref: ObjectReference,
  bases: readonly string[] = FX_BASE_URLS,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  if (
    !/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.json$/.test(ref.path) ||
    !/^[a-f0-9]{64}$/.test(ref.sha256)
  )
    throw new Error('Invalid object reference');
  for (const base of bases) {
    try {
      const response = await fetcher(new URL(ref.path, base), {
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) continue;
      const text = await response.text();
      if ((await hashBytes(text)) !== ref.sha256) continue;
      JSON.parse(text);
      return text;
    } catch {
      /* 一次 canonical、一次同路徑 raw；不推進未驗證快照。 */
    }
  }
  throw new Error(`Unavailable verified object: ${ref.path}`);
}
export async function fetchVerifiedObject(
  ref: ObjectReference,
  bases: readonly string[] = FX_BASE_URLS,
  fetcher: typeof fetch = fetch,
): Promise<unknown> {
  return JSON.parse(await fetchVerifiedText(ref, bases, fetcher)) as unknown;
}
export interface ActiveRelease {
  current: CurrentRelease;
  /** Base selected for the live pointer. Restored releases have no network provenance. */
  pointerBase?: string;
  manifest: ReleaseManifest;
  snapshots: ProviderSnapshot[];
  manifestBytes: string;
  snapshotBytes: string[];
}
export function validManifest(value: unknown): value is ReleaseManifest {
  return (
    validateReleaseManifest(value) &&
    value.providers.length > 0 &&
    new Set(value.providers.map((p) => p.providerId)).size === value.providers.length &&
    new Set(value.history.map((h) => `${h.providerId}:${h.date}`)).size === value.history.length
  );
}
/** provider snapshot 須通過契約驗證，且每筆報價都屬於 manifest 指定的 provider。 */
export function validSnapshotFor(providerId: string, value: unknown): value is ProviderSnapshot {
  return (
    validateProviderSnapshot(value) &&
    value.providerId === providerId &&
    value.quotes.every((quote) => quote.providerId === providerId && validateQuoteSnapshot(quote))
  );
}
function validCurrentPointer(value: unknown): value is CurrentRelease {
  return (
    validateCurrentRelease(value) &&
    value.manifest.path === `releases/${value.releaseId}.json` &&
    value.manifest.sha256 === value.releaseId
  );
}
/** Rebuild from verified bytes instead of trusting cached parsed objects from another release. */
export async function restoreRelease(value: unknown): Promise<ActiveRelease | null> {
  try {
    if (!value || typeof value !== 'object') return null;
    const data = value as ActiveRelease;
    if (
      !validCurrentPointer(data.current) ||
      typeof data.manifestBytes !== 'string' ||
      (await hashBytes(data.manifestBytes)) !== data.current.manifest.sha256
    )
      return null;
    const manifest: unknown = JSON.parse(data.manifestBytes);
    if (
      !validManifest(manifest) ||
      !Array.isArray(data.snapshotBytes) ||
      data.snapshotBytes.length !== manifest.providers.length
    )
      return null;
    const snapshots: ProviderSnapshot[] = [];
    for (const [i, provider] of manifest.providers.entries()) {
      const bytes = data.snapshotBytes[i];
      if (typeof bytes !== 'string' || (await hashBytes(bytes)) !== provider.snapshot.sha256)
        return null;
      const snapshot: unknown = JSON.parse(bytes);
      if (!validateProviderSnapshot(snapshot) || snapshot.providerId !== provider.providerId)
        return null;
      snapshots.push(snapshot);
    }
    return {
      current: data.current,
      manifest,
      snapshots,
      manifestBytes: data.manifestBytes,
      snapshotBytes: data.snapshotBytes,
    };
  } catch {
    return null;
  }
}
export async function loadRelease(
  bases: readonly string[] = FX_BASE_URLS,
  fetcher: typeof fetch = fetch,
  { currentPointerBases = bases }: { currentPointerBases?: readonly string[] } = {},
): Promise<ActiveRelease> {
  let selected: { current: CurrentRelease; pointerBase: string } | undefined;
  let onlyNotFound = true;
  let invalidPointer = false;
  for (const base of currentPointerBases) {
    try {
      const response = await fetcher(new URL('current.json', base), {
        signal: AbortSignal.timeout(8000),
        cache: 'no-cache',
      });
      if (response.status === 404) continue;
      onlyNotFound = false;
      if (!response.ok) continue;
      let value: unknown;
      try {
        value = await response.json();
      } catch {
        invalidPointer = true;
        continue;
      }
      if (validCurrentPointer(value)) {
        selected = { current: value, pointerBase: base };
        break;
      }
      invalidPointer = true;
    } catch {
      onlyNotFound = false;
    }
  }
  if (!selected) {
    if (onlyNotFound) throw new FxReleaseError('unpublished', 'Unavailable v3 release pointer');
    if (invalidPointer) throw new FxReleaseError('integrity', 'Invalid v3 release pointer');
    throw new FxReleaseError('transport', 'Unavailable v3 release pointer');
  }
  const { current } = selected;
  try {
    const manifestBytes = await fetchVerifiedText(current.manifest, bases, fetcher);
    const manifest: unknown = JSON.parse(manifestBytes);
    if (!validManifest(manifest)) throw new Error('Unsupported or invalid v3 manifest');
    const snapshotBytes = await Promise.all(
      manifest.providers.map((provider) => fetchVerifiedText(provider.snapshot, bases, fetcher)),
    );
    const snapshots = manifest.providers.map((provider, i) => {
      const data: unknown = JSON.parse(snapshotBytes[i] ?? 'null');
      if (!validSnapshotFor(provider.providerId, data))
        throw new Error('Invalid provider snapshot');
      return data;
    });
    return { ...selected, manifest, snapshots, manifestBytes, snapshotBytes };
  } catch (error) {
    if (error instanceof FxReleaseError) throw error;
    throw new FxReleaseError(
      'integrity',
      error instanceof Error ? error.message : 'Invalid v3 release objects',
    );
  }
}
