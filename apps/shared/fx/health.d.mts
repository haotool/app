export type FxHealthState = 'healthy' | 'delayed' | 'degraded' | 'unavailable' | 'unknown';
export interface FxHeartbeatEntry {
  providerId: string;
  lastAttemptAt: string;
  lastObservedPublishedAt?: string;
  lastCheckStatus: 'ok' | 'failed';
  lastSuccessfulCheckAt: string | null;
}
export interface FxHeartbeat {
  schemaVersion: '1';
  providers: FxHeartbeatEntry[];
}
export declare const FX_PROVIDER_CHECK_POLICY: Readonly<
  Record<string, { intervalMinutes: number; delayedAfterMinutes: number }>
>;
export declare const FX_STATUS_HEARTBEAT_URL: string;
export declare const FX_HEALTH_STATES: readonly FxHealthState[];
export declare function isValidHeartbeat(value: unknown): value is FxHeartbeat;
export declare function nextHeartbeat(
  previous: unknown,
  input: { providerId: string; now: string; ok: boolean; observedAt?: string },
): FxHeartbeat;
export declare function providerHealth(input: {
  providerId: string;
  manifestProvider?: { checkStatus: string; lastSuccessfulCheckAt: string };
  heartbeat?: FxHeartbeatEntry;
  now: string;
}): {
  providerId: string;
  state: FxHealthState;
  expectedCheckIntervalMinutes: number;
  delayedAfterMinutes: number;
  checkStatus: string | null;
  lastChangedAt: string | null;
  lastAttemptAt: string | null;
  lastSuccessfulCheckAt: string | null;
};
export declare function overallHealth(states: readonly FxHealthState[]): FxHealthState;
