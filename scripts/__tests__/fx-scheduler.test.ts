import { createVerify, generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import worker, {
  MONEYBOX_CRON,
  MONEYBOX_WORKFLOW,
  SEO_SNAPSHOT_CRON,
  SEO_SNAPSHOT_WORKFLOW,
  WORKFLOW,
  createAppJwt,
  dispatchWorkflow,
  workflowForCron,
} from '../../fx-scheduler/src/worker.js';

const root = join(__dirname, '../..');
const pair = (type: 'pkcs1' | 'pkcs8') =>
  generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type, format: 'pem' },
  });

const decode = (part: string) =>
  JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>;

describe('fx-scheduler worker', () => {
  it.each([WORKFLOW, SEO_SNAPSHOT_WORKFLOW, MONEYBOX_WORKFLOW])(
    '目標 workflow %s 存在且接受 workflow_dispatch',
    (name) => {
      const workflow = readFileSync(join(root, '.github/workflows', name), 'utf8');
      expect(workflow).toMatch(/^\s+workflow_dispatch:/m);
    },
  );

  it('SEO 快照 Cron 已註冊於 wrangler 並派發 SEO workflow，其餘 Cron 派發牌告更新', () => {
    const config = readFileSync(join(root, 'fx-scheduler/wrangler.jsonc'), 'utf8');
    expect(config).toContain(`"${SEO_SNAPSHOT_CRON}"`);
    expect(workflowForCron(SEO_SNAPSHOT_CRON)).toBe(SEO_SNAPSHOT_WORKFLOW);
    expect(workflowForCron('*/5 * * * *')).toBe(WORKFLOW);
    expect(workflowForCron(undefined)).toBe(WORKFLOW);
  });

  it('MoneyBox 4 小時 Cron 已註冊於 wrangler 並派發 MoneyBox workflow（GitHub cron 曾連丟兩輪致 delayed）', () => {
    const config = readFileSync(join(root, 'fx-scheduler/wrangler.jsonc'), 'utf8');
    expect(config).toContain(`"${MONEYBOX_CRON}"`);
    expect(workflowForCron(MONEYBOX_CRON)).toBe(MONEYBOX_WORKFLOW);
    // GitHub 備援錯開 2 小時，且 schedule 觸發先經 freshness-gate；跳過時 fetch 與 v3 發布都不執行。
    const workflow = readFileSync(join(root, '.github/workflows', MONEYBOX_WORKFLOW), 'utf8');
    expect(workflow).not.toContain(`cron: '${MONEYBOX_CRON}'`);
    expect(workflow).toContain("cron: '47 2-23/4 * * *'");
    expect(workflow).toMatch(
      /update-moneybox:\n\s+needs: freshness-gate\n\s+if: \$\{\{ needs\.freshness-gate\.outputs\.run == 'true' \}\}/,
    );
    expect(workflow).toContain('needs: [freshness-gate, update-moneybox]');
    expect(workflow).toContain("!cancelled() && needs.freshness-gate.outputs.run == 'true'");
  });

  it.each(['pkcs1', 'pkcs8'] as const)('以 %s 私鑰簽出可驗證的 RS256 App JWT', async (type) => {
    const { publicKey, privateKey } = pair(type);
    const jwt = await createAppJwt('123', privateKey, 1_000_000);
    const [header, payload, signature] = jwt.split('.') as [string, string, string];
    expect(decode(header)).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(decode(payload)).toEqual({ iat: 999_940, exp: 1_000_540, iss: '123' });
    const verifier = createVerify('RSA-SHA256').update(`${header}.${payload}`);
    expect(verifier.verify(publicKey, Buffer.from(signature, 'base64url'))).toBe(true);
  });

  it('App JWT → installation token（僅 actions:write）→ dispatch main', async () => {
    const { privateKey } = pair('pkcs1');
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ id: 42 }))
      .mockResolvedValueOnce(Response.json({ token: 'ghs_x' }, { status: 201 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    await dispatchWorkflow({ GITHUB_APP_ID: '123', GITHUB_APP_PRIVATE_KEY: privateKey }, fetchImpl);

    const calls = fetchImpl.mock.calls as [
      string,
      RequestInit & { headers: Record<string, string> },
    ][];
    expect(calls.map(([url]) => url)).toEqual([
      'https://api.github.com/repos/haotool/app/installation',
      'https://api.github.com/app/installations/42/access_tokens',
      'https://api.github.com/repos/haotool/app/actions/workflows/update-latest-rates.yml/dispatches',
    ]);
    expect(JSON.parse(calls[1]![1].body as string)).toEqual({
      repositories: ['app'],
      permissions: { actions: 'write' },
    });
    expect(calls[2]![1].headers['Authorization']).toBe('Bearer ghs_x');
    expect(JSON.parse(calls[2]![1].body as string)).toEqual({ ref: 'main' });
  });

  it('GitHub 回應非 2xx 時拋錯（讓 Cron 調用標示失敗）', async () => {
    const { privateKey } = pair('pkcs1');
    const fetchImpl = vi.fn().mockResolvedValue(new Response('Not Found', { status: 404 }));
    await expect(
      dispatchWorkflow({ GITHUB_APP_ID: '1', GITHUB_APP_PRIVATE_KEY: privateKey }, fetchImpl),
    ).rejects.toThrow('404 Not Found');
  });

  it('缺 secret 時拋錯，不靜默略過', async () => {
    await expect(worker.scheduled({}, {})).rejects.toThrow('GITHUB_APP_ID');
  });
});
