import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { publishFxStatus } from '../publish-fx-status.mjs';

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

describe('fx-status 心跳分支', () => {
  let dir: string;
  let remote: string;
  let work: string;
  const cwd = process.cwd();
  // git hook（如 pre-push）會注入 GIT_DIR 等變數；不清除的話暫存 repo 的 git 指令會作用到真正的 repo。
  const hookEnv = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key.startsWith('GIT_')),
  );

  beforeEach(() => {
    for (const key of Object.keys(hookEnv)) delete process.env[key];
    dir = mkdtempSync(join(tmpdir(), 'fx-status-'));
    remote = join(dir, 'remote.git');
    work = join(dir, 'work');
    execFileSync('git', ['init', '--bare', '--quiet', remote]);
    execFileSync('git', ['init', '--quiet', work]);
    process.chdir(work);
  });
  afterEach(() => {
    process.chdir(cwd);
    Object.assign(process.env, hookEnv);
    rmSync(dir, { recursive: true, force: true });
  });

  it('每次以無 parent 的單一 commit 取代分支，並合併各 provider 心跳', () => {
    publishFxStatus({ providerId: 'moneybox', ok: true, now: '2026-12-09T00:00:00Z', remote });
    publishFxStatus({ providerId: 'bot', ok: true, now: '2026-12-09T00:05:00Z', remote });
    publishFxStatus({ providerId: 'bot', ok: false, now: '2026-12-09T00:10:00Z', remote });

    expect(git(remote, 'rev-list', '--count', 'fx-status')).toBe('1');
    expect(git(remote, 'ls-tree', '--name-only', 'fx-status')).toBe('status.json');
    const status = JSON.parse(git(remote, 'show', 'fx-status:status.json'));
    expect(status.providers).toEqual([
      {
        providerId: 'bot',
        lastAttemptAt: '2026-12-09T00:10:00Z',
        lastCheckStatus: 'failed',
        lastSuccessfulCheckAt: '2026-12-09T00:05:00Z',
      },
      {
        providerId: 'moneybox',
        lastAttemptAt: '2026-12-09T00:00:00Z',
        lastCheckStatus: 'ok',
        lastSuccessfulCheckAt: '2026-12-09T00:00:00Z',
      },
    ]);
  });

  it('拒絕不合法的 provider id', () => {
    expect(() => publishFxStatus({ providerId: '../x', ok: true, remote })).toThrow();
  });
});
