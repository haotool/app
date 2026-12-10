// worker.js 型別宣告：實作以 .js 為 SSOT，本檔僅描述既有 export 形狀。
export interface FxSchedulerEnv {
  GITHUB_APP_ID?: string;
  GITHUB_APP_PRIVATE_KEY?: string;
}
export const REPO: string;
export const WORKFLOW: string;
export const SEO_SNAPSHOT_CRON: string;
export const SEO_SNAPSHOT_WORKFLOW: string;
export const MONEYBOX_CRON: string;
export const MONEYBOX_WORKFLOW: string;
export function workflowForCron(cron: string | undefined): string;
export function pemToPkcs8(pem: string): Uint8Array;
export function createAppJwt(
  appId: string,
  privateKeyPem: string,
  nowSeconds?: number,
): Promise<string>;
export function dispatchWorkflow(
  env: FxSchedulerEnv,
  fetchImpl?: typeof fetch,
  workflow?: string,
): Promise<void>;
declare const worker: {
  scheduled(controller: { cron?: string }, env: FxSchedulerEnv): Promise<void>;
};
export default worker;
