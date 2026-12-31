import { execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SCRIPT = resolve(__dirname, '../approve-bot-pr-workflows.sh');

/**
 * 以假 gh／sleep 模擬 pull_request run 陸續出現：run 101 於第 1 次輪詢出現、
 * 102 於第 3 次、103 於第 5 次。回歸 2026-12-09：舊腳本只核准第一批，CI 卡在 action_required。
 */
function setupStubs(failPendingQuery = false) {
  const dir = mkdtempSync(join(tmpdir(), 'approve-stub-'));
  writeFileSync(join(dir, 'polls'), '0');
  writeFileSync(join(dir, 'approved'), '');
  writeFileSync(join(dir, 'sleep'), '#!/usr/bin/env bash\nexit 0\n');
  writeFileSync(
    join(dir, 'gh'),
    `#!/usr/bin/env bash
D="${dir}"
args="$*"
if [[ "$args" == *"/approve"* ]]; then
  id=$(echo "$args" | sed -E 's#.*/runs/([0-9]+)/approve.*#\\1#')
  echo "$id" >> "$D/approved"; exit 0
fi
${failPendingQuery ? 'if [[ "$args" != *"length"* ]]; then echo "HTTP 502" >&2; exit 1; fi' : ''}
polls=$(cat "$D/polls")
appeared=()
[ "$polls" -ge 1 ] && appeared+=(101)
[ "$polls" -ge 3 ] && appeared+=(102)
[ "$polls" -ge 5 ] && appeared+=(103)
if [[ "$args" == *"length"* ]]; then echo "\${#appeared[@]}"; exit 0; fi
echo $((polls + 1)) > "$D/polls"
out=()
for id in "\${appeared[@]}"; do grep -qx "$id" "$D/approved" || out+=("$id"); done
echo "\${out[*]}"
`,
  );
  chmodSync(join(dir, 'gh'), 0o755);
  chmodSync(join(dir, 'sleep'), 0o755);
  return dir;
}

describe('approve-bot-pr-workflows.sh', () => {
  it('觀察窗內持續核准稍後才出現的 run', () => {
    const dir = setupStubs();
    const out = execFileSync('bash', [SCRIPT, 'chore/x', 'abc123', '7'], {
      encoding: 'utf8',
      env: { PATH: `${dir}:${process.env['PATH']}`, GITHUB_REPOSITORY: 'o/r', GH_TOKEN: 't' },
    });
    const approved = readFileSync(join(dir, 'approved'), 'utf8').trim().split('\n');
    expect(approved).toEqual(['101', '102', '103']);
    expect(out).toContain('are active');
  });

  it('待核准 run 查詢失敗時以非零結束，不可回報 are active', () => {
    const dir = setupStubs(true);
    let status = 0;
    let stdout = '';
    try {
      execFileSync('bash', [SCRIPT, 'chore/x', 'abc123', '7'], {
        encoding: 'utf8',
        stdio: 'pipe',
        env: { PATH: `${dir}:${process.env['PATH']}`, GITHUB_REPOSITORY: 'o/r', GH_TOKEN: 't' },
      });
    } catch (error) {
      const e = error as { status: number; stdout: string };
      status = e.status;
      stdout = e.stdout;
    }
    expect(status).toBe(1);
    expect(stdout).toContain('Failed to list pending');
    expect(stdout).not.toContain('are active');
  });
});

describe('機器人 PR 的核准範圍', () => {
  it.each(['before', 'after'])('重新開啟 PR 前後若分支已推進，必須中止 (%s)', (when) => {
    const dir = setupStubs();
    writeFileSync(
      join(dir, 'gh'),
      `#!/usr/bin/env bash
echo "$*" >> "${dir}/calls"
case "$*" in
  "pr view "*)
    if [[ "${when}" == "after" ]] && ! grep -q "^pr reopen" "${dir}/calls"; then
      echo abc123
    else
      echo changed
    fi ;;
  *length*) echo 0 ;;
esac
`,
    );
    expect(() =>
      execFileSync('bash', [SCRIPT, 'chore/x', 'abc123', '7'], {
        encoding: 'utf8',
        stdio: 'pipe',
        env: { PATH: `${dir}:${process.env['PATH']}`, GITHUB_REPOSITORY: 'o/r', GH_TOKEN: 't' },
      }),
    ).toThrow();
    const calls = readFileSync(join(dir, 'calls'), 'utf8');
    expect(calls).toContain('pr view 7');
    if (when === 'before') expect(calls).not.toMatch(/pr close|pr reopen/);
    else expect(calls).toContain('pr reopen 7');
    expect(calls).not.toMatch(/\/approve|changed/);
  });
});
