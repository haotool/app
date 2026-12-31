import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

interface EnsurePrerenderDistOptions {
  projectRoot: string;
  distRoot: string;
  requiredPaths?: string[];
}

interface LockOwner {
  pid: number;
  token: string;
  createdAt: number;
}

interface FileSnapshot {
  dev: number;
  ino: number;
  mtimeMs: number;
}

interface LockSnapshot {
  directory: FileSnapshot;
  owner: LockOwner | null;
}

const LOCK_STALE_MS = 10 * 60 * 1000;
const LOCK_WAIT_TIMEOUT_MS = 5 * 60 * 1000;
const LOCK_WAIT_INTERVAL_MS = 500;
const SSG_HASH_PATTERN = /window\.__VITE_REACT_SSG_HASH__\s*=\s*['"]([\w-]+)['"]/;
const SSG_SOURCE_PATHS = [
  'vite.config.ts',
  'src/pages/SeoTech.tsx',
  'src/pages/OpenData.tsx',
  'src/config/seo-build-pipeline.ts',
  'src/config/seo-paths.ts',
  'src/config/seo-schema-registry.ts',
  'src/config/seo-metadata/core.ts',
  'src/components/CurrencyLandingPage.tsx',
  'src/components/HomepageSEOSection.tsx',
  'src/components/ExchangeRateApiAttribution.tsx',
  'src/config/fxBuildSnapshot.ts',
  'src/config/generated/fx-build-snapshot.json',
];
const isMissingFile = (error: unknown): boolean =>
  (error as NodeJS.ErrnoException).code === 'ENOENT';

const hasArtifacts = (paths: string[]): boolean => paths.every((path) => existsSync(path));

const newestMtimeMs = (paths: string[]): number =>
  paths.reduce((latest, path) => {
    if (!existsSync(path)) return latest;
    return Math.max(latest, statSync(path).mtimeMs);
  }, 0);

const isArtifactStale = (artifactPath: string, sourcePaths: string[]): boolean => {
  if (!existsSync(artifactPath)) return true;
  if (sourcePaths.length === 0) return false;

  return statSync(artifactPath).mtimeMs < newestMtimeMs(sourcePaths);
};

const hasSsgManifest = (distRoot: string): boolean => {
  try {
    const html = readFileSync(resolve(distRoot, 'index.html'), 'utf8');
    const hash = SSG_HASH_PATTERN.exec(html)?.[1];
    if (!hash) return false;

    const manifest = JSON.parse(
      readFileSync(resolve(distRoot, `static-loader-data-manifest-${hash}.json`), 'utf8'),
    ) as unknown;
    return (
      typeof manifest === 'object' &&
      manifest !== null &&
      !Array.isArray(manifest) &&
      Object.hasOwn(manifest, '/')
    );
  } catch (error) {
    if (!(error instanceof SyntaxError) && !isMissingFile(error)) throw error;
    return false;
  }
};

const readLockSnapshot = (lockDir: string): LockSnapshot | null => {
  let directory: FileSnapshot;
  try {
    const { dev, ino, mtimeMs } = statSync(lockDir);
    directory = { dev, ino, mtimeMs };
  } catch (error) {
    if (!isMissingFile(error)) throw error;
    return null;
  }

  let owner: LockOwner | null = null;
  try {
    const parsed = JSON.parse(readFileSync(resolve(lockDir, 'owner.json'), 'utf8')) as unknown;
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      const value = parsed as Partial<LockOwner>;
      if (
        typeof value.pid === 'number' &&
        Number.isSafeInteger(value.pid) &&
        value.pid > 0 &&
        typeof value.token === 'string' &&
        typeof value.createdAt === 'number' &&
        Number.isFinite(value.createdAt)
      ) {
        owner = { pid: value.pid, token: value.token, createdAt: value.createdAt };
      }
    }
  } catch (error) {
    if (!(error instanceof SyntaxError) && !isMissingFile(error)) throw error;
  }

  return { directory, owner };
};

const isProcessAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
};

const isStaleLock = (snapshot: LockSnapshot): boolean => {
  if (snapshot.owner) {
    return (
      Date.now() - snapshot.owner.createdAt > LOCK_STALE_MS && !isProcessAlive(snapshot.owner.pid)
    );
  }

  return Date.now() - snapshot.directory.mtimeMs > LOCK_STALE_MS;
};

const sameStaleLock = (observed: LockSnapshot, current: LockSnapshot): boolean => {
  if (observed.owner) return current.owner?.token === observed.owner.token;
  return (
    current.owner === null &&
    observed.directory.dev === current.directory.dev &&
    observed.directory.ino === current.directory.ino &&
    observed.directory.mtimeMs === current.directory.mtimeMs
  );
};

const lockGeneration = (snapshot: LockSnapshot): string => {
  if (snapshot.owner) return snapshot.owner.token;
  return [snapshot.directory.dev, snapshot.directory.ino, snapshot.directory.mtimeMs].join('-');
};

const tryReapStaleLock = (lockDir: string, observed: LockSnapshot): boolean => {
  const reaperDir = `${lockDir}.reaper-${lockGeneration(observed)}`;
  try {
    mkdirSync(reaperDir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw error;
  }

  try {
    const current = readLockSnapshot(lockDir);
    if (!current || !sameStaleLock(observed, current) || !isStaleLock(current)) return false;

    rmSync(lockDir, { recursive: true, force: true });
    return true;
  } finally {
    rmSync(reaperDir, { recursive: true, force: true });
  }
};

const releaseBuildLock = (lockDir: string, ownerToken: string): void => {
  const lock = readLockSnapshot(lockDir);
  if (lock?.owner?.token === ownerToken) {
    rmSync(lockDir, { recursive: true, force: true });
  }
};

const acquireBuildLock = async (lockDir: string): Promise<string | null> => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < LOCK_WAIT_TIMEOUT_MS) {
    try {
      mkdirSync(lockDir);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      const snapshot = readLockSnapshot(lockDir);
      if (snapshot && isStaleLock(snapshot) && tryReapStaleLock(lockDir, snapshot)) continue;
      await delay(LOCK_WAIT_INTERVAL_MS);
      continue;
    }

    const token = randomUUID();
    try {
      writeFileSync(
        resolve(lockDir, 'owner.json'),
        JSON.stringify({ pid: process.pid, token, createdAt: Date.now() }),
      );
    } catch (error) {
      rmSync(lockDir, { recursive: true, force: true });
      throw error;
    }

    return token;
  }

  return null;
};

export const ensurePrerenderDist = async ({
  projectRoot,
  distRoot,
  requiredPaths = [],
}: EnsurePrerenderDistOptions): Promise<void> => {
  const entryHtml = resolve(distRoot, 'index.html');
  const requiredArtifacts = [entryHtml, ...requiredPaths];
  const sourcePaths = SSG_SOURCE_PATHS.map((path) => resolve(projectRoot, path));
  const tmpRoot = resolve(projectRoot, '.tmp');
  const lockDir = resolve(tmpRoot, 'prerender-dist-test.lock');
  const incompleteMarker = resolve(tmpRoot, 'prerender-dist-test.incomplete');
  mkdirSync(tmpRoot, { recursive: true });

  const ownerToken = await acquireBuildLock(lockDir);
  if (!ownerToken) {
    throw new Error(`timed out waiting for prerender dist build lock: ${lockDir}`);
  }

  try {
    let hasManifest = hasSsgManifest(distRoot);
    const needsBuild =
      existsSync(incompleteMarker) ||
      !hasManifest ||
      !hasArtifacts(requiredArtifacts) ||
      isArtifactStale(entryHtml, sourcePaths);

    if (needsBuild) {
      writeFileSync(incompleteMarker, JSON.stringify({ pid: process.pid, token: ownerToken }));
      const result = spawnSync('pnpm', ['build'], {
        cwd: projectRoot,
        stdio: 'inherit',
        shell: true,
      });

      if (result.status !== 0) {
        throw new Error(`pnpm build failed with exit code ${result.status ?? 'unknown'}`);
      }
      hasManifest = hasSsgManifest(distRoot);
    }

    if (
      !hasManifest ||
      !hasArtifacts(requiredArtifacts) ||
      isArtifactStale(entryHtml, sourcePaths)
    ) {
      throw new Error(
        `prerender artifacts are stale or missing after build: ${requiredArtifacts.join(', ')}`,
      );
    }

    if (existsSync(incompleteMarker)) {
      rmSync(incompleteMarker, { force: true });
    }
  } finally {
    releaseBuildLock(lockDir, ownerToken);
  }
};
