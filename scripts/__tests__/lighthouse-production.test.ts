import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  compareDirection,
  DRIFT_ABSOLUTE_TOLERANCE,
  isHardThresholdBreached,
  readLighthouseTbt,
} from '../lighthouse-drift.mjs';

const ROOT_DIR = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const SCRIPT_PATH = join(ROOT_DIR, 'scripts/lighthouse-production.mjs');
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir: string = mkdtempSync(join(tmpdir(), 'ratewise-lighthouse-production-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('lighthouse-production SSOT controls', () => {
  it('rejects non-positive LH_MAX_ATTEMPTS before running Lighthouse', () => {
    const workDir = makeTempDir();
    const result = spawnSync(process.execPath, [SCRIPT_PATH], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      env: {
        ...process.env,
        LH_BASELINE_PATH: join(workDir, 'baseline.json'),
        LH_OUTPUT_DIR: join(workDir, 'reports'),
        LH_MAX_ATTEMPTS: '0',
        LH_OUTPUT_ONLY: '1',
        LH_RUNS: '1',
      },
    });

    expect(result.status).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain('Invalid LH_MAX_ATTEMPTS: 0');
  });

  it('keeps refreshed summary fields after spreading an existing baseline', () => {
    const source = readFileSync(SCRIPT_PATH, 'utf8');
    const existingBaselineWrite =
      /JSON\.stringify\(\s*\{\s*\.\.\.baseline[\s\S]*?paths: summary\.paths,[\s\S]*?\}\s*,\s*null,\s*2,\s*\)/.exec(
        source,
      );

    expect(existingBaselineWrite).not.toBeNull();
    const existingBaselineWriteBlock = existingBaselineWrite?.[0];
    if (!existingBaselineWriteBlock) {
      throw new Error('Existing baseline write block not found.');
    }

    const baselineSpreadIndex: number = existingBaselineWriteBlock.indexOf('...baseline');
    const refreshedPathsIndex: number = existingBaselineWriteBlock.indexOf('paths: summary.paths');

    expect(baselineSpreadIndex).toBeLessThan(refreshedPathsIndex);
  });

  it('guards production baseline drift with relative and absolute tolerance', () => {
    const productionSource = readFileSync(SCRIPT_PATH, 'utf8');
    const driftSource = readFileSync(join(ROOT_DIR, 'scripts/lighthouse-drift.mjs'), 'utf8');

    expect(productionSource).toContain("from './lighthouse-drift.mjs'");
    expect(productionSource).toContain('driftAbsoluteTolerance: DRIFT_ABSOLUTE_TOLERANCE.tbtMs');
    expect(productionSource).toContain('actual: current');
    expect(driftSource).toContain('absoluteChanged > absoluteTolerance');
    expect(driftSource).toContain('tbtMs: 30');
  });
});

describe('compareDirection behavioral drift checks', () => {
  const tbtTolerance = DRIFT_ABSOLUTE_TOLERANCE.tbtMs;

  it('passes TBT variability within 30ms absolute tolerance (34→60)', () => {
    const result = compareDirection(60, 34, 'lowerBetter', tbtTolerance);
    expect(result.absoluteChanged).toBe(26);
    expect(result.exceed).toBe(false);
  });

  it('fails TBT drift when absolute change exceeds 30ms (34→66)', () => {
    const result = compareDirection(66, 34, 'lowerBetter', tbtTolerance);
    expect(result.absoluteChanged).toBe(32);
    expect(result.exceed).toBe(true);
  });

  it('uses the absolute drift limit when desktop TBT starts at zero', () => {
    expect(
      compareDirection(30, 0, 'lowerBetter', tbtTolerance, 5, { compareZeroBaseline: true }),
    ).toEqual({
      changed: null,
      absoluteChanged: 30,
      exceed: false,
    });
    expect(
      compareDirection(31, 0, 'lowerBetter', tbtTolerance, 5, { compareZeroBaseline: true }),
    ).toEqual({
      changed: null,
      absoluteChanged: 31,
      exceed: true,
    });
  });

  it('preserves the default rule for other metrics when their baselines are zero', () => {
    expect(compareDirection(0.02, 0, 'lowerBetter', DRIFT_ABSOLUTE_TOLERANCE.cls).exceed).toBe(
      false,
    );
  });

  it('flags TBT drift and a desktop hard threshold breach (34→151)', () => {
    const drift = compareDirection(151, 34, 'lowerBetter', tbtTolerance);
    expect(drift.exceed).toBe(true);
    expect(isHardThresholdBreached(151, { direction: 'lowerBetter', threshold: 150 })).toBe(true);
  });
});

describe('Lighthouse 導覽量測的 TBT', () => {
  it('takes real zero TBT even when the same report has other timing audits', () => {
    expect(
      readLighthouseTbt({
        audits: {
          'total-blocking-time': { numericValue: 0 },
          'max-potential-fid': { numericValue: 50 },
          'interaction-to-next-paint': { numericValue: 200 },
        },
      }),
    ).toBe(0);
  });

  it('rejects reports missing a valid TBT instead of substituting FID or INP', () => {
    expect(
      readLighthouseTbt({
        audits: {
          'max-potential-fid': { numericValue: 50 },
          'experimental-interaction-to-next-paint': { numericValue: 200 },
        },
      }),
    ).toBeNull();
    expect(
      readLighthouseTbt({
        audits: {
          'total-blocking-time': { numericValue: -1 },
        },
      }),
    ).toBeNull();
  });
});

describe('Lighthouse CI 觸發判定（ci.yml lighthouse-changes）', () => {
  const workflow = readFileSync(join(ROOT_DIR, '.github/workflows/ci.yml'), 'utf-8');
  const filterLine = workflow
    .split('\n')
    .find(
      (line) => line.includes('git diff --name-only') && line.includes('lighthouse-production'),
    );

  it('存在 lighthouse 觸發判定行', () => {
    expect(filterLine).toBeDefined();
  });

  // two-dot 比較兩個 commit 的端點狀態，會把「PR 開啟後 main 前進」的變更算成差異。
  // 本 repo 每日匯差 PR 寫入 apps/ratewise/，實測 PR #1023 因此誤觸發 Lighthouse CI。
  it('使用 three-dot（merge-base）而非 two-dot，避免 main 前進造成誤觸發', () => {
    expect(filterLine).toContain('"$BASE...$HEAD"');
    expect(filterLine).not.toMatch(/"\$BASE"\s+"\$HEAD"/);
  });

  // pull_request.base.sha 在 PR 合入新 main 後可能過期，merge-base 退回舊點仍會誤觸發。
  it('BASE 取現行 base 分支頭，不用可能過期的 pull_request.base.sha', () => {
    expect(workflow).toContain('BASE="origin/$BASE_REF"');
    expect(workflow).not.toContain('BASE="${{ github.event.pull_request.base.sha }}"');
  });

  it('觸發樣式涵蓋依賴變更，且根檔案以 $ 錨定避免誤中其他 app', () => {
    expect(filterLine).toContain('package\\.json$');
    expect(filterLine).toContain('pnpm-lock\\.yaml$');
    expect(filterLine).toContain('^(apps/ratewise/');
  });
});
