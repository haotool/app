// worker.js 型別宣告：實作以 .js 為 SSOT，本檔僅描述既有 export 形狀。
export const WORKFLOW: string;
export function dispatchWorkflow(token: string, fetchImpl?: typeof fetch): Promise<void>;
declare const worker: {
  scheduled(controller: unknown, env: { GITHUB_DISPATCH_TOKEN?: string }): Promise<void>;
};
export default worker;
