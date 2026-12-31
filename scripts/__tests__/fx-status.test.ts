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

  it('台銀同價更新的觀測時間在失敗與較舊的檢查完成後仍保留', () => {
    const observedAt = '2026-12-31T14:06:00.000Z';
    let attempt = Date.parse('2026-12-31T14:15:00.000Z');
    const publish = (ok: boolean, observedAt?: string) =>
      publishFxStatus({
        providerId: 'bot',
        remote,
        ok,
        observedAt,
        now: new Date((attempt += 300000)).toISOString(),
      }).providers[0]?.lastObservedPublishedAt;
    expect(publish(true, observedAt)).toBe(observedAt);
    expect(publish(false, '2026-12-31T14:10:00.000Z')).toBe(observedAt);
    expect(publish(true, '2026-12-31T13:56:00.000Z')).toBe(observedAt);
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

  it('讀取失敗或心跳損毀時中止，不以空白覆寫遠端既有心跳', () => {
    publishFxStatus({ providerId: 'moneybox', ok: true, now: '2026-12-09T00:00:00Z', remote });
    const before = git(remote, 'rev-parse', 'fx-status');

    expect(() =>
      publishFxStatus({ providerId: 'bot', ok: true, remote: join(dir, 'unreachable.git') }),
    ).toThrow('fx-status read failed');

    const schemaInvalid = JSON.stringify({
      schemaVersion: '1',
      providers: [
        {
          providerId: 'bot',
          lastAttemptAt: 'not-a-date',
          lastCheckStatus: 'ok',
          lastSuccessfulCheckAt: '2026-12-09T00:00:00Z',
        },
        {
          providerId: 'moneybox',
          lastAttemptAt: '2026-12-09T00:00:00Z',
          lastCheckStatus: 'ok',
          lastSuccessfulCheckAt: '2026-12-09T00:00:00Z',
        },
      ],
    });
    for (const body of ['{broken', schemaInvalid]) {
      const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], { input: body })
        .toString()
        .trim();
      const tree = execFileSync('git', ['mktree'], { input: `100644 blob ${blob}\tstatus.json\n` })
        .toString()
        .trim();
      const corrupt = git(
        work,
        '-c',
        'user.name=t',
        '-c',
        'user.email=t@example.com',
        'commit-tree',
        tree,
        '-m',
        'corrupt',
      );
      git(work, 'push', '--quiet', '--force', remote, `${corrupt}:refs/heads/fx-status`);
      expect(() => publishFxStatus({ providerId: 'bot', ok: true, remote })).toThrow();
      expect(git(remote, 'rev-parse', 'fx-status')).toBe(corrupt);
      expect(before).not.toBe(corrupt);
    }
  });

  it('拒絕不合法的 provider id', () => {
    expect(() => publishFxStatus({ providerId: '../x', ok: true, remote })).toThrow();
  });
});
