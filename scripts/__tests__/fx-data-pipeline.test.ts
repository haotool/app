import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  rmdirSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { publishProviderRelease, publishRelease } from '../publish-fx-release.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const workflow = (name: string) => readFileSync(join(ROOT, '.github/workflows', name), 'utf8');
const job = (text: string, name: string) => {
  const start = text.indexOf(`\n  ${name}:\n`);
  const next = text.slice(start + 1).search(/\n {2}[a-z][\w-]*:\n/);
  return next === -1 ? text.slice(start) : text.slice(start, start + 1 + next);
};

const dirs: string[] = [];
const tempDir = () => {
  const root = join(ROOT, '.tmp');
  mkdirSync(root, { recursive: true });
  const dir = mkdtempSync(join(root, 'fx-pipeline-'));
  dirs.push(dir);
  return dir;
};
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  try {
    rmdirSync(join(ROOT, '.tmp'));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== 'ENOENT' && code !== 'ENOTEMPTY') throw error;
  }
});

// 比照 verify-002-log.test.ts：hook 的 GIT_* 不得把暫存 repo 指向父 repo。
const GIT_ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
};
const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8', stdio: 'pipe' }).trim();
const configureGit = (cwd: string) => {
  git(cwd, 'config', 'user.name', 'FX pipeline test');
  git(cwd, 'config', 'user.email', 'fx-pipeline-test@example.invalid');
};

describe('data workflow contract', () => {
  it('台銀只以官網下載作為排程來源，非主線只驗證、不發布，推送失敗不會記成功', () => {
    const text = workflow('update-latest-rates.yml');
    const cycle = text.slice(0, text.indexOf('\njobs:'));
    expect(cycle).toContain('group: fx-taiwan-bank-cycle-${{ github.ref }}');
    expect(cycle).toContain('cancel-in-progress: false');
    const update = job(text, 'update-latest');
    expect(update).toContain("if: github.ref == 'refs/heads/main'");
    expect(job(text, 'check-download')).toContain('contents: read');
    expect(job(text, 'check-download')).toContain("github.ref != 'refs/heads/main'");
    expect(update).toContain('steps.persist.outcome');
    expect(update).toContain('steps.git-check.outcome');
    expect(update).not.toContain('steps.fetch-browser.outcome');
    expect(update).toContain('fetch-bank-board.sh');
    expect(job(text, 'check-download')).toContain('fetch-bank-board.sh');
    expect(job(text, 'publish-v3')).toContain("github.ref == 'refs/heads/main'");
    const browser = readFileSync(join(ROOT, 'scripts/fetch-taiwan-bank-rates-browser.mjs'), 'utf8');
    expect(browser).toContain("waitForEvent('download'");
    expect(browser).toContain('suggestedFilename()');
    expect(browser).not.toContain('page.evaluate(');
  });

  it('用最後成功檢查時間計算持續中斷，過期牌價本身不等於中斷，時間損毀則拒絕', () => {
    const file = join(tempDir(), 'previous.json');
    const age = (iso: string | null) => {
      writeFileSync(
        file,
        JSON.stringify({
          schemaVersion: '1',
          providers: [
            {
              providerId: 'bot',
              lastCheckStatus: 'failed',
              lastAttemptAt: new Date().toISOString(),
              lastSuccessfulCheckAt: iso,
            },
          ],
        }),
      );
      return execFileSync(process.execPath, [join(ROOT, 'scripts/bank-outage-age.mjs'), file], {
        encoding: 'utf8',
        stdio: 'pipe',
      }).trim();
    };
    expect(age(new Date(Date.now() - 5 * 60000).toISOString())).toBe('0');
    expect(age(new Date(Date.now() - 365 * 60000).toISOString())).toBe('6');
    expect(() => age(null)).toThrow();
    expect(() => age('2026-99-99T00:00:00Z')).toThrow();
    expect(() => age(new Date(Date.now() + 5 * 60000).toISOString())).toThrow();
  });

  it('ignores Git repository variables inherited from hooks', () => {
    const workspace = tempDir();
    const foreign = tempDir();
    git(workspace, 'init');
    git(foreign, 'init');
    vi.stubEnv('GIT_DIR', join(foreign, '.git'));
    vi.stubEnv('GIT_WORK_TREE', foreign);
    vi.stubEnv('GIT_INDEX_FILE', join(foreign, '.git/index'));
    try {
      expect(git(workspace, 'rev-parse', '--absolute-git-dir')).toBe(join(workspace, '.git'));
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it('tracks the runs dispatched by the activation runbook and requires provider-level coverage', () => {
    const runbook = readFileSync(
      join(ROOT, 'docs/dev/052_exchange_rate_api_v3_implementation.md'),
      'utf8',
    );
    expect(runbook).toContain('gh run list --workflow "$workflow" --event workflow_dispatch');
    expect(runbook).toContain('wait_for_dispatched_run update-latest-rates.yml');
    expect(runbook).toContain('wait_for_dispatched_run update-moneybox-rates.yml');
    expect(runbook).toContain('createdAt >=');
    expect(runbook).toContain('gh run watch "$LATEST_RUN_ID" --exit-status');
    expect(runbook).toContain('gh run watch "$MONEYBOX_RUN_ID" --exit-status');
    expect(runbook).toContain('for attempt in {1..12}; do');
    expect(runbook).toContain('sleep 5');
    expect(runbook).toContain('Unable to find dispatched workflow run');
    expect(runbook).not.toContain('--limit 1');
    expect(runbook).toContain('"providers":{"bot":{"history":30},"moneybox":{"history":30}}');
  });

  it('passes an absolute MoneyBox fetch snapshot path shared by fetch and history steps', () => {
    const text = workflow('update-moneybox-rates.yml');
    expect(text).toMatch(
      /MONEYBOX_FETCH_OUTPUT_FILE: \$\{\{ github\.workspace \}\}\/\.moneybox-current-fetch\.json/,
    );
    // history step 在 data checkout 執行：腳本必須取自 _fx-code，不可取 data 分支的舊副本。
    expect(text).not.toMatch(/import\('\.\/scripts\//);
    expect(text).toContain("import('./_fx-code/scripts/fetch-moneybox-rates.js')");
  });

  it('uses the configured MoneyBox feed in outage reports and requires v2 data before recovery', () => {
    const text = workflow('update-moneybox-rates.yml');
    expect(text).toContain('import { MONEYBOX_API_URL }');
    expect(text).not.toContain('cems.moneybox.or.kr');
    expect(text.indexOf('name: Close outage tracking issue on recovery')).toBeGreaterThan(
      text.indexOf('name: Fail run when aggregate failed'),
    );
    expect(text).toContain("latest_available: ${{ steps.push-data.outcome == 'success'");
    expect(text).toContain("needs.update-moneybox.outputs.latest_available != 'true'");
  });

  it.each([
    ['update-latest-rates.yml', 'update-latest'],
    ['update-moneybox-rates.yml', 'update-moneybox'],
  ])('%s keeps v2 fetch/commit/purge independent of installs and v3 publish', (file, v2) => {
    const text = workflow(file);
    const v2Job = job(text, v2);
    expect(v2Job).not.toMatch(/pnpm install|generate:fx|publish-fx-release/);
    expect(v2Job).not.toContain('public/rates/v3');
    const commitStep = text.slice(
      text.indexOf('      - name: Commit and push changes'),
      text.indexOf('      - name: Purge jsDelivr CDN cache'),
    );
    expect(commitStep).not.toMatch(/--amend|--force/);
    expect(commitStep).toContain('git pull --rebase origin data');
    expect(commitStep).toContain('git rebase --abort');
    expect(commitStep).toContain('Rebase failed after 3 attempts');
    expect(commitStep).toMatch(/if ! git pull --rebase origin data; then\n\s+git rebase --abort/);
    expect(commitStep).toContain('for i in 1 2 3; do');
    if (file === 'update-latest-rates.yml') {
      expect(commitStep.indexOf('for i in 1 2 3; do')).toBeLessThan(
        commitStep.indexOf('git pull --rebase origin data'),
      );
    }
    // v2 鎖維持 job 層級，避免 v3 發布耗時改變既有更新節奏。
    expect(v2Job).toMatch(/concurrency:\n\s+group: data-branch-push/);
    const v3Job = job(text, 'publish-v3');
    // v3 發布常駐執行，不再受 repository variable gate 控制；MoneyBox 另受備援去重 gate 控制。
    if (file === 'update-moneybox-rates.yml') {
      expect(v3Job).toContain(`needs: [freshness-gate, ${v2}]`);
      expect(v3Job).toContain(
        "if: ${{ !cancelled() && needs.freshness-gate.outputs.run == 'true' }}",
      );
    } else {
      expect(v3Job).toContain(`needs: ${v2}`);
      expect(v3Job).toContain("if: ${{ !cancelled() && github.ref == 'refs/heads/main' }}");
    }
    expect(text).not.toContain('RATEWISE_FX_V3_ENABLED');
    expect(v3Job).toContain('uses: ./.github/workflows/publish-fx-v3.yml');
    expect(v3Job).toContain('!cancelled()');
    expect(v3Job).not.toContain('always()');
    // v3 失敗必須讓 job 標紅，不得以 continue-on-error 假綠。
    expect(v3Job).not.toContain('continue-on-error');
  });

  it.each(['update-latest-rates.yml', 'update-moneybox-rates.yml', 'update-historical-rates.yml'])(
    '%s serializes the whole data workflow and cannot force-overwrite data',
    (file) => {
      const text = workflow(file);
      const lock =
        file === 'update-historical-rates.yml'
          ? text
          : job(text, file === 'update-latest-rates.yml' ? 'update-latest' : 'update-moneybox');
      expect(lock).toMatch(
        /concurrency:\n\s+group: data-branch-push\n\s+cancel-in-progress: false/,
      );
      expect(text).toMatch(/timeout-minutes: \d+/);
      expect(text).not.toMatch(/git pull --rebase[^\n]*\|\| true|git push --force-with-lease/);
      expect(text).toContain('persist-credentials: false');
    },
  );

  it('liveness gate reads the update-latest v2 job conclusion through the jobs API', () => {
    const text = workflow('update-historical-rates.yml');
    const gate = text.slice(
      text.indexOf('- name: Upstream pipeline liveness gate'),
      text.indexOf('- name: Save historical snapshot'),
    );
    expect(gate).toContain('actions/runs/${RUN_ID}/jobs');
    expect(gate).toContain('select(.name == "update-latest" and .conclusion == "success")');
    expect(gate).not.toContain('--json conclusion');
  });

  it('runs the shared v3 publisher isolated from the v2 lock and without persisted credentials', () => {
    const text = workflow('publish-fx-v3.yml');
    expect(text).toContain('workflow_call:');
    expect(text).toMatch(/timeout-minutes: \d+/);
    expect(text).toMatch(/concurrency:\n\s+group: fx-v3-publish/);
    expect(text).not.toMatch(/group: data-branch-push/);
    expect(text).not.toMatch(/continue-on-error:/);
    expect(text).toContain('publish-fx-release.mjs');
    const checkouts = text.split('uses: actions/checkout@').slice(1);
    expect(checkouts).toHaveLength(2);
    for (const step of checkouts) expect(step).toMatch(/persist-credentials: false/);
    // token 只注入兩個 push 步驟：release commit 與心跳。
    expect(text.match(/github\.token/g)).toHaveLength(2);
    const heartbeat = text.indexOf('- name: Record provider check heartbeat');
    expect(heartbeat).toBeGreaterThan(text.indexOf('- name: Commit, push and purge v3 pointer'));
    expect(text.slice(heartbeat)).toContain('if: ${{ !cancelled() }}');
    expect(text.slice(heartbeat)).toContain('publish-fx-status.mjs');
    const commit = text.indexOf('- name: Commit, push and purge v3 pointer');
    const verify = text.indexOf('- name: Verify published v3 release');
    expect(verify).toBeGreaterThan(text.indexOf('- name: Publish verified v3 release'));
    expect(commit).toBeGreaterThan(verify);
    expect(text.slice(commit, text.indexOf('\n      - name:', commit)).trim()).toContain(
      'if: success()',
    );
    expect(text.slice(verify, commit)).toContain('--require-providers "$FX_REQUIRED_PROVIDERS"');
    expect(text.slice(verify)).toContain('verify-fx-v3-release.mjs');
    expect(text).toContain('Capture previously published providers');
    expect(text).toContain('manifest?.providers ?? []');
    expect(text).toContain('process.env.FX_PROVIDER');
  });

  it.each(['update-latest-rates.yml', 'update-moneybox-rates.yml', 'update-historical-rates.yml'])(
    '%s is not triggered by shared FX code or lockfile pushes',
    (file) => {
      const paths = workflow(file).split('\njobs:')[0];
      expect(paths).not.toMatch(/pnpm-lock\.yaml|apps\/shared\/fx|scripts\/lib|publish-fx-release/);
    },
  );

  it.each([
    ['update-historical-rates.yml', 'generate-aggregate', 'Commit and push snapshot'],
    ['update-moneybox-rates.yml', 'moneybox-aggregate', 'Commit and push changes'],
  ])(
    '%s commits snapshots even when the aggregate fails, then fails visibly',
    (file, id, commit) => {
      const text = workflow(file);
      const step = (name: string) => {
        const start = text.indexOf(`- name: ${name}`);
        const next = text.indexOf('\n      - name:', start + 1);
        return text.slice(start, next === -1 ? undefined : next);
      };
      const aggregate = text.slice(text.lastIndexOf('\n      - name:', text.indexOf(`id: ${id}`)));
      expect(aggregate.split('\n      - name:')[1]).toContain('continue-on-error: true');
      expect(step(commit)).not.toContain(id);
      const failStep = step('Fail run when aggregate failed');
      expect(failStep).toContain(`steps.${id}.outcome == 'failure'`);
      expect(failStep).toContain('exit 1');
    },
  );

  it('rebases a new same-kind rates commit over concurrent data-branch history without losing either commit', () => {
    const root = tempDir();
    const remote = join(root, 'remote.git');
    const update = join(root, 'update');
    const concurrent = join(root, 'concurrent');
    git(root, 'init', '--bare', '--initial-branch=data', remote);
    git(root, 'clone', remote, update);
    configureGit(update);
    git(update, 'switch', '-c', 'data');

    const ratesPath = join(update, 'public/rates/latest.json');
    mkdirSync(join(update, 'public/rates'), { recursive: true });
    writeFileSync(ratesPath, '{"updateTime":"previous"}\n');
    git(update, 'add', 'public/rates/latest.json');
    git(update, 'commit', '-m', 'chore(rates): update latest rates - previous');
    git(update, 'push', '-u', 'origin', 'data');

    writeFileSync(ratesPath, '{"updateTime":"new"}\n');
    git(update, 'add', 'public/rates/latest.json');
    git(update, 'commit', '-m', 'chore(rates): update latest rates - new');

    git(root, 'clone', '--branch', 'data', remote, concurrent);
    configureGit(concurrent);
    mkdirSync(join(concurrent, 'public/rates/v3'), { recursive: true });
    writeFileSync(join(concurrent, 'public/rates/v3/current.json'), '{"releaseId":"v3"}\n');
    git(concurrent, 'add', 'public/rates/v3/current.json');
    git(concurrent, 'commit', '-m', 'chore(rates): publish concurrent v3 release');
    git(concurrent, 'push', 'origin', 'data');

    git(update, 'pull', '--rebase', 'origin', 'data');
    git(update, 'push', 'origin', 'data');
    const commits = git(update, 'log', '--format=%s', 'origin/data');
    expect(commits).toContain('chore(rates): update latest rates - previous');
    expect(commits).toContain('chore(rates): update latest rates - new');
    expect(commits).toContain('chore(rates): publish concurrent v3 release');
    expect(readFileSync(join(update, 'public/rates/v3/current.json'), 'utf8')).toContain('v3');
  });

  it('同一日兩次未變動的原生發布在 git checkout 中保持乾淨', async () => {
    const root = tempDir();
    const dataRoot = join(root, 'public/rates');
    mkdirSync(dataRoot, { recursive: true });
    writeFileSync(
      join(dataRoot, 'latest.json'),
      JSON.stringify({
        timestamp: '2026-09-21T01:00:00Z',
        sourcePublishedAt: '2026-09-21T01:00:00Z',
        details: { USD: { cash: { buy: '31', sell: '32' } } },
      }),
    );
    git(root, 'init', '--initial-branch=data');
    configureGit(root);
    const first = await publishProviderRelease(dataRoot, 'bot', {
      now: new Date('2026-09-21T01:00:00Z'),
    });
    expect(first.unchanged).toBeUndefined();
    git(root, 'add', 'public/rates');
    git(root, 'commit', '-m', 'chore(rates): publish first v3 release');

    const second = await publishProviderRelease(dataRoot, 'bot', {
      now: new Date('2026-09-21T01:05:00Z'),
    });
    expect(second.unchanged).toBe(true);
    expect(git(root, 'status', '--porcelain', '--', 'public/rates')).toBe('');
  });
});

it('keeps MoneyBox publishedAt monotonic across runs and leaves unchanged state clean', async () => {
  const root = tempDir();
  const v3 = join(root, 'public/rates/v3');
  const fetchedAt = '2026-09-21T10:15:00Z';
  const input = (publishedAt: string) => ({
    timestamp: fetchedAt,
    fetchedAt,
    sourcePublishedAt: publishedAt,
    rates: { TWD: { buy: '46', sell: '45' } },
  });
  const publishedAt = (release: Awaited<ReturnType<typeof publishRelease>>) => {
    const snapshot = release.snapshots.get('moneybox') as
      | { quotes: { sourceQuote: { sourcePublishedAt: string | null } }[] }
      | undefined;
    return snapshot?.quotes[0]?.sourceQuote.sourcePublishedAt;
  };
  try {
    git(root, 'init');
    configureGit(root);
    expect(
      publishedAt(await publishRelease(v3, { moneybox: input('2026-09-21T10:00:00Z') }, fetchedAt)),
    ).toBe('2026-09-21T10:00:00.000Z');
    for (const run of [1, 2]) {
      expect(
        publishedAt(
          await publishRelease(
            v3,
            { moneybox: input('2026-09-21T09:00:00Z') },
            `2026-09-21T10:${20 + run * 5}:00Z`,
          ),
        ),
      ).toBeNull();
    }
    expect(
      publishedAt(await publishRelease(v3, { moneybox: input('2026-09-21T10:05:00Z') }, fetchedAt)),
    ).toBe('2026-09-21T10:05:00.000Z');
    git(root, 'add', '.');
    git(root, 'commit', '-m', 'initial');
    await publishRelease(v3, { moneybox: input('2026-09-21T10:05:00Z') }, '2026-09-21T10:30:00Z');
    expect(git(root, 'status', '--short')).toBe('');
    expect(readFileSync(join(v3, 'state/moneybox-watermark.json'), 'utf8')).toBe(
      '{"publishedAt":"2026-09-21T10:05:00.000Z"}\n',
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('fetch scripts', () => {
  const moneyboxPreload = (sell: string) =>
    `data:text/javascript,globalThis.fetch=async()=>new Response(${encodeURIComponent(
      JSON.stringify(
        JSON.stringify({
          success: true,
          data: {
            code: 'myeongdong-main',
            exchangeRates: ['TWD', 'USD', 'JPY', 'EUR', 'HKD', 'CNY'].map(
              (currencyCode, index) => ({
                currencyCode,
                buyRate: currencyCode === 'TWD' ? sell : String(1000 + index),
                sellRate: currencyCode === 'TWD' ? '42.3' : String(1010 + index),
              }),
            ),
          },
        }),
      ),
    )}, {headers:{'content-type':'application/json'}});`;
  const runMoneybox = (dataRoot: string, output: string, cwd: string) =>
    execFileSync(
      process.execPath,
      [
        '--no-warnings',
        '--import',
        moneyboxPreload('41.5'),
        join(ROOT, 'scripts/fetch-moneybox-rates.js'),
      ],
      { cwd, env: { ...GIT_ENV, FX_DATA_ROOT: dataRoot, MONEYBOX_FETCH_OUTPUT_FILE: output } },
    );

  it('writes the MoneyBox fetch snapshot to the absolute path under the data root', () => {
    const workspace = tempDir();
    const output = join(workspace, '.moneybox-current-fetch.json');
    runMoneybox(join(workspace, 'public/rates'), output, tempDir());
    expect(existsSync(output)).toBe(true);
    expect(existsSync(join(ROOT, '.moneybox-current-fetch.json'))).toBe(false);
  });

  it('does not rewrite MoneyBox latest.json when rates are unchanged', () => {
    const workspace = tempDir();
    const dataRoot = join(workspace, 'public/rates');
    const latest = join(dataRoot, 'providers/moneybox/latest.json');
    runMoneybox(dataRoot, join(workspace, 'fetch.json'), workspace);
    const before = readFileSync(latest, 'utf8');
    runMoneybox(dataRoot, join(workspace, 'fetch.json'), workspace);
    expect(readFileSync(latest, 'utf8')).toBe(before);
  });

  it('does not rewrite Taiwan Bank latest.json when rates are unchanged', () => {
    const workspace = tempDir();
    const codes = ['USD', 'HKD', 'GBP', 'AUD', 'CAD', 'SGD', 'CHF', 'JPY', 'ZAR', 'SEK'];
    const rows = [...codes, 'NZD', 'THB', 'PHP', 'IDR', 'EUR', 'KRW', 'VND', 'MYR', 'CNY'].map(
      (code, index) => {
        const columns = Array<string>(14).fill('-');
        columns[0] = code;
        columns[2] = String(10 + index);
        columns[3] = String(10.5 + index);
        columns[12] = String(11 + index);
        columns[13] = String(11.2 + index);
        return columns.join(',');
      },
    );
    const csv = join(workspace, 'bank.csv');
    writeFileSync(csv, `header\n${rows.join('\n')}`);
    const run = () =>
      execFileSync(
        process.execPath,
        ['--no-warnings', join(ROOT, 'scripts/fetch-taiwan-bank-rates.js')],
        {
          cwd: workspace,
          env: { ...GIT_ENV, FX_DATA_ROOT: workspace, CSV_INPUT_FILE: csv },
        },
      );
    run();
    const before = readFileSync(join(workspace, 'latest.json'), 'utf8');
    run();
    expect(readFileSync(join(workspace, 'latest.json'), 'utf8')).toBe(before);
  });
});
