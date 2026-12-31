import {
  chmodSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ensurePrerenderDist } from './ensurePrerenderDist';

const temporaryRoots: string[] = [];
const SSG_HASH = 'test-hash';

afterEach(() => {
  vi.unstubAllEnvs();
  for (const root of temporaryRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

const makeFixture = () => {
  const projectRoot = mkdtempSync(resolve(tmpdir(), 'ratewise-prerender-readiness-'));
  temporaryRoots.push(projectRoot);
  const distRoot = resolve(projectRoot, 'dist');
  const tmpRoot = resolve(projectRoot, '.tmp');
  const entryHtml = resolve(distRoot, 'index.html');
  const aboutHtml = resolve(distRoot, 'about/index.html');
  const manifestPath = resolve(distRoot, `static-loader-data-manifest-${SSG_HASH}.json`);
  const markerPath = resolve(tmpRoot, 'prerender-dist-test.incomplete');
  const lockDir = resolve(tmpRoot, 'prerender-dist-test.lock');
  mkdirSync(resolve(distRoot, 'about'), { recursive: true });
  mkdirSync(tmpRoot, { recursive: true });
  return { projectRoot, distRoot, entryHtml, aboutHtml, manifestPath, markerPath, lockDir };
};

const writeSsgIndex = (path: string) =>
  writeFileSync(path, `<script>window.__VITE_REACT_SSG_HASH__ = '${SSG_HASH}'</script>`);

const writeSsgManifest = (path: string) => writeFileSync(path, JSON.stringify({ '/': {} }));

const stubPnpm = (projectRoot: string, script: string) => {
  const binRoot = resolve(projectRoot, 'bin');
  const pnpmPath = resolve(binRoot, 'pnpm');
  mkdirSync(binRoot, { recursive: true });
  writeFileSync(pnpmPath, `#!/bin/sh\n${script}\n`);
  chmodSync(pnpmPath, 0o755);
  vi.stubEnv('PATH', `${binRoot}${delimiter}${process.env['PATH'] ?? ''}`);
};

describe('ensurePrerenderDist concurrent SSG readiness', () => {
  it('waits for the exact loader manifest when route HTML is already present under an active lock', async () => {
    const { projectRoot, distRoot, entryHtml, aboutHtml, manifestPath, lockDir } = makeFixture();
    writeSsgIndex(entryHtml);
    writeFileSync(aboutHtml, '<html>SSG page</html>');
    mkdirSync(lockDir);
    writeFileSync(
      resolve(lockDir, 'owner.json'),
      JSON.stringify({
        pid: process.pid,
        token: 'active-build',
        createdAt: Date.now() - 60 * 60 * 1000,
      }),
    );
    const staleTime = new Date(Date.now() - 60 * 60 * 1000);
    utimesSync(lockDir, staleTime, staleTime);

    let finished = false;
    const ensurePromise = ensurePrerenderDist({ projectRoot, distRoot }).then(() => {
      finished = true;
    });

    await new Promise((resolveDelay) => setTimeout(resolveDelay, 40));
    expect(finished).toBe(false);
    expect(existsSync(lockDir)).toBe(true);

    writeSsgManifest(manifestPath);
    rmSync(lockDir, { recursive: true, force: true });
    await ensurePromise;

    expect(finished).toBe(true);
  });

  it('keeps caller output intact and leaves the invalid marker after a failed child build', async () => {
    const { projectRoot, distRoot, entryHtml, aboutHtml, markerPath } = makeFixture();
    writeSsgIndex(entryHtml);
    writeFileSync(aboutHtml, '<html>existing route</html>');
    stubPnpm(projectRoot, 'exit 17');
    const originalIndex = readFileSync(entryHtml, 'utf8');
    const originalAbout = readFileSync(aboutHtml, 'utf8');

    await expect(ensurePrerenderDist({ projectRoot, distRoot })).rejects.toThrow(
      /pnpm build failed with exit code 17/,
    );

    expect(readFileSync(entryHtml, 'utf8')).toBe(originalIndex);
    expect(readFileSync(aboutHtml, 'utf8')).toBe(originalAbout);
    expect(existsSync(markerPath)).toBe(true);
  });

  it.each(['src/pages/OpenData.tsx', 'vite.config.ts'])(
    'invalidates a warm manifest when %s is newer than the entry HTML',
    async (source) => {
      const { projectRoot, distRoot, entryHtml, aboutHtml, manifestPath, markerPath } =
        makeFixture();
      writeSsgIndex(entryHtml);
      writeFileSync(aboutHtml, '<html>SSG page</html>');
      writeSsgManifest(manifestPath);
      const sourcePath = resolve(projectRoot, source);
      mkdirSync(resolve(projectRoot, 'src/pages'), { recursive: true });
      writeFileSync(sourcePath, 'updated SEO source');
      const future = new Date(Date.now() + 60 * 60 * 1000);
      utimesSync(sourcePath, future, future);
      stubPnpm(projectRoot, 'exit 17');

      await expect(ensurePrerenderDist({ projectRoot, distRoot })).rejects.toThrow(
        /pnpm build failed with exit code 17/,
      );

      expect(existsSync(markerPath)).toBe(true);
    },
  );

  it('accepts prebuilt output only with a valid loader manifest matching the index hash', async () => {
    const { projectRoot, distRoot, entryHtml, aboutHtml, manifestPath, markerPath } = makeFixture();
    writeSsgIndex(entryHtml);
    writeFileSync(aboutHtml, '<html>SSG page</html>');
    writeSsgManifest(manifestPath);
    stubPnpm(projectRoot, 'exit 17');

    await expect(ensurePrerenderDist({ projectRoot, distRoot })).resolves.toBeUndefined();
    expect(existsSync(markerPath)).toBe(false);

    rmSync(manifestPath);
    writeSsgManifest(resolve(distRoot, 'static-loader-data-manifest-other-hash.json'));
    await expect(ensurePrerenderDist({ projectRoot, distRoot })).rejects.toThrow(
      /pnpm build failed with exit code 17/,
    );
    expect(existsSync(markerPath)).toBe(true);
  });

  it.each([
    ['ownerless', null],
    ['malformed owner', '{'],
  ])(
    'reaps a stale %s lock and clears the marker only after a verified build',
    async (_, ownerContent) => {
      const { projectRoot, distRoot, entryHtml, aboutHtml, manifestPath, markerPath, lockDir } =
        makeFixture();
      writeFileSync(entryHtml, '<html>CSR shell</html>');
      mkdirSync(lockDir);
      const ownerPath = resolve(lockDir, 'owner.json');
      if (ownerContent !== null) writeFileSync(ownerPath, ownerContent);
      const staleTime = new Date(Date.now() - 60 * 60 * 1000);
      utimesSync(lockDir, staleTime, staleTime);
      if (ownerContent !== null) utimesSync(ownerPath, staleTime, staleTime);
      stubPnpm(
        projectRoot,
        [
          'mkdir -p dist/about',
          `printf "<script>window.__VITE_REACT_SSG_HASH__ = '${SSG_HASH}'</script>" > dist/index.html`,
          `printf '{"/":{}}' > dist/static-loader-data-manifest-${SSG_HASH}.json`,
          "printf '<html>SSG page</html>' > dist/about/index.html",
        ].join('\n'),
      );

      await ensurePrerenderDist({ projectRoot, distRoot });

      expect(existsSync(resolve(lockDir, 'owner.json'))).toBe(false);
      expect(existsSync(aboutHtml)).toBe(true);
      expect(existsSync(manifestPath)).toBe(true);
      expect(existsSync(markerPath)).toBe(false);
      expect(readFileSync(entryHtml, 'utf8')).toContain(SSG_HASH);
    },
  );
});
