import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// 公開 repo 守門：本機路徑會洩漏使用者名稱，本機設定檔不得進版控。
const git = (...args: string[]) =>
  execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);
const tracked = git('ls-files');

describe('公開 repo 衛生', () => {
  it('追蹤檔不含本機家目錄絕對路徑', () => {
    let hits: string[] = [];
    try {
      hits = git('grep', '-nE', '/(Users|home)/[A-Za-z0-9._-]+/', '--', '.', ':!pnpm-lock.yaml');
    } catch {
      // git grep 無命中時 exit 1
    }
    expect(hits).toEqual([]);
  });

  it('本機設定與機密檔不進版控', () => {
    // .env.example 為範本；.env.production 只含前端公開的 GA ID
    const allowedEnv = (file: string) =>
      file.endsWith('/.env.example') ||
      file === '.env.example' ||
      file === 'apps/ratewise/.env.production';
    const leaked = tracked.filter(
      (file) =>
        /(^|\/)\.claude\/settings\.local\.json$/.test(file) ||
        /(^|\/)\.dev\.vars/.test(file) ||
        /\.(pem|key|p8|p12)$/.test(file) ||
        (/(^|\/)\.env(\.|$)/.test(file) && !allowedEnv(file)),
    );
    expect(leaked).toEqual([]);
  });
});
