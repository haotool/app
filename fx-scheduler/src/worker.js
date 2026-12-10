// GitHub Actions schedule 在高負載時會延遲或丟棄（5 分鐘 cron 實測每日僅觸發 3–6 次），
// 台銀牌告改由 Cloudflare Cron Trigger 每 5 分鐘呼叫 workflow_dispatch；GitHub 端 cron 降為每小時備援。
// 授權採 GitHub App（金鑰不過期、不綁個人），每次以 App JWT 換取只含 actions:write 的短效 installation token。
// MoneyBox 依上游 max-age=14400 每 4 小時輪詢（049 §18.2）；低頻 GitHub cron 同樣會丟單（實測連丟兩輪、間隔 12 小時），亦由此 Worker 主觸發。

export const REPO = 'haotool/app';
export const WORKFLOW = 'update-latest-rates.yml';
/**
 * SEO 預渲染牌告快照：臺銀約 09:00 開始掛牌，於台北 09:30／16:30（週一至五）各觸發一次；Cloudflare 週幾 1＝週日，故用 MON-FRI 避免歧義。
 * GitHub schedule 實測延遲 8–12 小時，導致預渲染頁落後一個營業日；GitHub 端 cron 保留為備援。
 */
export const SEO_SNAPSHOT_CRON = '30 1,8 * * MON-FRI';
export const SEO_SNAPSHOT_WORKFLOW = 'update-seo-rate-examples.yml';

/** MoneyBox 每 4 小時（UTC :47，避開整點與台銀備援）；update-moneybox-rates.yml 備援錯開 2 小時並以 freshness-gate 去重。 */
export const MONEYBOX_CRON = '47 */4 * * *';
export const MONEYBOX_WORKFLOW = 'update-moneybox-rates.yml';

const CRON_WORKFLOWS = {
  [SEO_SNAPSHOT_CRON]: SEO_SNAPSHOT_WORKFLOW,
  [MONEYBOX_CRON]: MONEYBOX_WORKFLOW,
};

/** 依觸發的 Cron 表達式決定要派發的 workflow；未列出者為台銀 5 分鐘牌告更新。 */
export const workflowForCron = (cron) => CRON_WORKFLOWS[cron] ?? WORKFLOW;
const API = 'https://api.github.com';
const HEADERS = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'haotool-fx-scheduler',
  'X-GitHub-Api-Version': '2022-11-28',
};

const base64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const derLength = (n) => (n < 0x80 ? [n] : n < 0x100 ? [0x81, n] : [0x82, n >> 8, n & 0xff]);

/** GitHub 下載的私鑰為 PKCS#1；WebCrypto 只收 PKCS#8，故包上 rsaEncryption AlgorithmIdentifier。 */
export function pemToPkcs8(pem) {
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  if (pem.includes('BEGIN PRIVATE KEY')) return der;
  const algorithm = [
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
  ];
  const body = [0x02, 0x01, 0x00, ...algorithm, 0x04, ...derLength(der.length), ...der];
  return new Uint8Array([0x30, ...derLength(body.length), ...body]);
}

export async function createAppJwt(
  appId,
  privateKeyPem,
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToPkcs8(privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const encode = (obj) => base64url(new TextEncoder().encode(JSON.stringify(obj)));
  // iat 回推 60 秒容忍時鐘偏差；exp 上限 10 分鐘（GitHub 規定）。
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iat: nowSeconds - 60, exp: nowSeconds + 540, iss: String(appId) })}`;
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned),
  );
  return `${unsigned}.${base64url(signature)}`;
}

async function github(fetchImpl, path, token, init = {}) {
  const res = await fetchImpl(`${API}${path}`, {
    ...init,
    headers: { ...HEADERS, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok)
    throw new Error(
      `GitHub ${init.method ?? 'GET'} ${path} failed: ${res.status} ${await res.text()}`,
    );
  return res.status === 204 ? null : res.json();
}

export async function dispatchWorkflow(env, fetchImpl = fetch, workflow = WORKFLOW) {
  const jwt = await createAppJwt(env.GITHUB_APP_ID, env.GITHUB_APP_PRIVATE_KEY);
  const { id } = await github(fetchImpl, `/repos/${REPO}/installation`, jwt);
  const { token } = await github(fetchImpl, `/app/installations/${id}/access_tokens`, jwt, {
    method: 'POST',
    body: JSON.stringify({ repositories: [REPO.split('/')[1]], permissions: { actions: 'write' } }),
  });
  await github(fetchImpl, `/repos/${REPO}/actions/workflows/${workflow}/dispatches`, token, {
    method: 'POST',
    body: JSON.stringify({ ref: 'main' }),
  });
}

export default {
  async scheduled(controller, env) {
    if (!env.GITHUB_APP_ID || !env.GITHUB_APP_PRIVATE_KEY) {
      throw new Error('GITHUB_APP_ID / GITHUB_APP_PRIVATE_KEY secrets not configured');
    }
    await dispatchWorkflow(env, fetch, workflowForCron(controller?.cron));
  },
};
