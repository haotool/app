// GitHub Actions schedule 在高負載時會延遲或丟棄（5 分鐘 cron 實測每日僅觸發 3–6 次），
// 台銀牌告改由 Cloudflare Cron Trigger 每 5 分鐘呼叫 workflow_dispatch；GitHub 端 cron 降為每小時備援。
// MoneyBox 依上游 max-age=14400 每 4 小時輪詢（049 §18.2），低頻 GitHub cron 已足夠，不經此 Worker。

export const WORKFLOW = 'update-latest-rates.yml';
const DISPATCH_URL = `https://api.github.com/repos/haotool/app/actions/workflows/${WORKFLOW}/dispatches`;

export async function dispatchWorkflow(token, fetchImpl = fetch) {
  const res = await fetchImpl(DISPATCH_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'haotool-fx-scheduler',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ ref: 'main' }),
  });
  if (!res.ok) {
    throw new Error(`workflow_dispatch ${WORKFLOW} failed: ${res.status} ${await res.text()}`);
  }
}

export default {
  async scheduled(_controller, env) {
    if (!env.GITHUB_DISPATCH_TOKEN) throw new Error('GITHUB_DISPATCH_TOKEN secret not configured');
    await dispatchWorkflow(env.GITHUB_DISPATCH_TOKEN);
  },
};
