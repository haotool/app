#!/usr/bin/env node
/**
 * 匯率來源心跳：每次排程檢查（不論 release 是否變動）都寫入 fx-status 分支的 status.json。
 *
 * fx-status 為單一 commit 的孤兒分支，每次 force push 取代，git 歷史不會累積；
 * 讀寫由 publish-fx-v3.yml 的 concurrency group 串行，read-modify-write 不會互相覆蓋。
 * Worker 的 status.json 以此心跳與 current manifest 合併計算健康度（apps/shared/fx/health.mjs）。
 *
 * env：FX_PROVIDER（必填）、FX_CHECK_OK（true／false）、GIT_PUSH_TOKEN（CI 推送用，選填）。
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { isValidHeartbeat, nextHeartbeat } from '../apps/shared/fx/health.mjs';

export const FX_STATUS_BRANCH = 'fx-status';
const FILE = 'status.json';

const token = process.env.GIT_PUSH_TOKEN;
const auth = token ? Buffer.from(`x-access-token:${token}`).toString('base64') : null;
// 錯誤訊息會帶出完整命令列；先遮罩 base64 憑證，避免寫進 Actions log。
if (auth && process.env.GITHUB_ACTIONS) console.log(`::add-mask::${auth}`);

function gitArgs(args) {
  if (!auth) return args;
  return ['-c', `http.https://github.com/.extraheader=AUTHORIZATION: basic ${auth}`, ...args];
}

const git = (args, options = {}) =>
  execFileSync('git', gitArgs(args), { encoding: 'utf8', ...options }).trim();

function readPrevious(remote) {
  try {
    git(['fetch', '--quiet', '--depth=1', remote, FX_STATUS_BRANCH], { stdio: 'pipe' });
    return JSON.parse(git(['show', `FETCH_HEAD:${FILE}`], { stdio: 'pipe' }));
  } catch {
    // 首次執行或分支遭刪除：從空白心跳開始。
    return null;
  }
}

export function publishFxStatus({
  providerId,
  ok,
  now = new Date().toISOString(),
  remote = 'origin',
}) {
  if (!/^[a-z0-9-]{1,64}$/.test(providerId ?? '')) throw new Error('FX_PROVIDER is required');
  const status = nextHeartbeat(readPrevious(remote), { providerId, now, ok });
  if (!isValidHeartbeat(status)) throw new Error('Invalid heartbeat');
  const blob = git(['hash-object', '-w', '--stdin'], {
    input: `${JSON.stringify(status, null, 2)}\n`,
  });
  const tree = git(['mktree'], { input: `100644 blob ${blob}\t${FILE}\n` });
  const commit = git(['commit-tree', tree, '-m', `chore(rates): ${providerId} heartbeat ${now}`], {
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'github-actions[bot]',
      GIT_AUTHOR_EMAIL: 'github-actions[bot]@users.noreply.github.com',
      GIT_COMMITTER_NAME: 'github-actions[bot]',
      GIT_COMMITTER_EMAIL: 'github-actions[bot]@users.noreply.github.com',
    },
  });
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      git(['push', '--quiet', '--force', remote, `${commit}:refs/heads/${FX_STATUS_BRANCH}`], {
        stdio: 'pipe',
      });
      return status;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error('fx-status push failed after 3 attempts', { cause: lastError });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const status = publishFxStatus({
    providerId: process.env.FX_PROVIDER,
    ok: process.env.FX_CHECK_OK === 'true',
  });
  console.log(`✅ fx-status heartbeat: ${JSON.stringify(status)}`);
}
