import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, copyFile, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const basedir = fileURLToPath(new URL('../game/', import.meta.url));
const output = fileURLToPath(new URL('../public/revuelto-drive/', import.meta.url));
const read = (path) => readFile(join(basedir, path), 'utf8');
const write = (path, content) => writeFile(join(output, path), content);
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 16);
const bundle = async (entry, options = {}) => {
  const { outputFiles } = await build({
    absWorkingDir: basedir,
    entryPoints: [entry],
    bundle: true,
    format: 'iife',
    target: 'es2021',
    minify: true,
    write: false,
    legalComments: 'inline',
    ...options,
  });
  return outputFiles[0].text;
};
// Only generated assets live under art. The separate time trial remains source controlled.
await rm(join(output, 'art'), { recursive: true, force: true });
await mkdir(join(output, 'art'), { recursive: true });
const assets = [];
for (const file of await readdir(output)) {
  if (/^(drive|tour)-[a-f0-9]{16}\.(js|css)$/.test(file)) await rm(join(output, file));
}
const rootFiles = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
for (const folder of ['art', 'src']) {
  for (const file of (await readdir(join(basedir, folder))).sort()) {
    if (folder === 'src' && !file.endsWith('.webp')) continue;
    const name = rootFiles.includes(file) ? file : 'art/' + file;
    await copyFile(join(basedir, folder, file), join(output, name));
    if (!rootFiles.includes(name)) assets.push(name);
  }
}
const js = await bundle('src/main.js');
const css = await bundle('src/layout.css', { external: ['*.webp', '*.woff2'], outdir: '.' });
const styles = css.replace(
  /url\((['"]?)(?:\.\.?\/)*(?:art\/|src\/)?([\w.-]+\.(?:webp|woff2))\1\)/g,
  (_, quote, file) => {
    if (!assets.includes('art/' + file)) throw Error('Missing game asset ' + file);
    return 'url(./art/' + file + ')';
  },
);
const script = 'drive-' + hash(js) + '.js',
  sheet = 'tour-' + hash(styles) + '.css';
await write(script, js);
await write(sheet, styles);
const html = (await read('index.html'))
  .replace('./drive.js', './' + script)
  .replace('./tour.css', './' + sheet);
await write('index.html', html);
await write('NOTICE.txt', await read('NOTICE.txt'));
const template = await read('sw-template.js');
const digest = createHash('sha256').update(html).update(template);
for (const file of [...assets, ...rootFiles])
  digest.update(file).update(await readFile(join(output, file)));
const revision = digest.digest('hex').slice(0, 16);
const precache = JSON.stringify([script, sheet, ...assets]);
await write(
  'sw.js',
  template
    .replace('__REV__', revision)
    .replace('const assets = [];', 'const assets = ' + precache + ';'),
);
