// worker.js 型別宣告：實作以 .js 為 SSOT，本檔僅描述既有 export 形狀。
export interface FxSchedulerEnv {
  GITHUB_APP_ID?: string;
  GITHUB_APP_PRIVATE_KEY?: string;
}
export const REPO: string;
export const WORKFLOW: string;
export function pemToPkcs8(pem: string): Uint8Array;
export function createAppJwt(
  appId: string,
  privateKeyPem: string,
  nowSeconds?: number,
): Promise<string>;
export function dispatchWorkflow(env: FxSchedulerEnv, fetchImpl?: typeof fetch): Promise<void>;
declare const worker: {
  scheduled(controller: unknown, env: FxSchedulerEnv): Promise<void>;
};
export default worker;
