export interface ObjectReference {
  path: string;
  sha256: string;
}

export interface ReleaseProvider {
  providerId: string;
  snapshot: ObjectReference;
  checkStatus: 'ok' | 'failed' | 'carried_forward';
  lastSuccessfulCheckAt: string;
}

export interface ReleaseManifest {
  providers: ReleaseProvider[];
  history: Array<{ providerId: string; date: string; snapshot: ObjectReference }>;
  deprecation: { activatedAt: string | null; sunsetAt: string | null; replacement: string };
}

export interface PublicationResult {
  current: { releaseId: string; manifest: ObjectReference };
  manifest: ReleaseManifest;
  snapshots: Map<string, unknown>;
  /** 內容與 provider 狀態皆未變時為 true，且不寫入新 release。 */
  unchanged?: boolean;
}

export const FX_PROVIDERS: readonly ('bot' | 'moneybox')[];
export function publishRelease(
  root: string,
  inputs: Record<string, unknown | null>,
  now?: string,
  history?: ReleaseManifest['history'],
  options?: { nativeHistory?: boolean },
): Promise<PublicationResult>;

export function publishProviderRelease(
  dataRoot: string,
  provider: 'bot' | 'moneybox',
  options?: { fetchFailed?: boolean; now?: Date },
): Promise<PublicationResult>;

export function sunsetAt(activatedAt: string | null): string | null;
export function bytesHash(bytes: string | Uint8Array): string;
export function retainedHistory(
  dataRoot: string,
  now?: Date,
  entries?: ReleaseManifest['history'],
): ReleaseManifest['history'];
export function verifyRelease(root: string): ReleaseManifest;

export function legacyPayload(
  snapshot: unknown,
  original: { details: Record<string, { name?: string }> },
): { details: Record<string, { name?: string }> };
