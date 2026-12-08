import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import worker, { WORKFLOW, dispatchWorkflow } from '../../fx-scheduler/src/worker.js';

const root = join(__dirname, '../..');

describe('fx-scheduler worker', () => {
  it('目標 workflow 存在且接受 workflow_dispatch', () => {
    const workflow = readFileSync(join(root, '.github/workflows', WORKFLOW), 'utf8');
    expect(workflow).toMatch(/^\s+workflow_dispatch:/m);
  });

  it('以 Bearer token 對 main 發出 dispatch', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    await dispatchWorkflow('t0k', fetchImpl);
    const [url, init] = fetchImpl.mock.calls[0] as [
      string,
      RequestInit & { headers: Record<string, string>; body: string },
    ];
    expect(url).toBe(
      'https://api.github.com/repos/haotool/app/actions/workflows/update-latest-rates.yml/dispatches',
    );
    expect(init.headers['Authorization']).toBe('Bearer t0k');
    expect(JSON.parse(init.body)).toEqual({ ref: 'main' });
  });

  it('GitHub 回應非 2xx 時拋錯（讓 Cron 調用標示失敗）', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('Bad credentials', { status: 401 }));
    await expect(dispatchWorkflow('t', fetchImpl)).rejects.toThrow('401 Bad credentials');
  });

  it('缺 secret 時拋錯，不靜默略過', async () => {
    await expect(worker.scheduled({}, {})).rejects.toThrow('GITHUB_DISPATCH_TOKEN');
  });
});
