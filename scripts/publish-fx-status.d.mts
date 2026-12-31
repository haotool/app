import type { FxHeartbeat } from '../apps/shared/fx/health.mjs';
export declare const FX_STATUS_BRANCH: string;
export declare function publishFxStatus(input: {
  providerId: string | undefined;
  ok: boolean;
  observedAt?: string;
  now?: string;
  remote?: string;
}): FxHeartbeat;
