// Builds distributable extension folders and archives:
//   npm run pack          -> dist/chromium/ (unchanged manifest)
//   npm run pack:firefox  -> dist/firefox/ + dist/vaultmarks-<version>.xpi
// The repo root stays loadable-unpacked for Chromium development.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromiumManifest, firefoxManifest } from './manifest.mjs';
import { makeZip } from './zip.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const dist = join(root, 'dist');
// [source relative to the repo root, path inside the built extension]
const COPY = [
  ['extension/src', 'src'],
  ['extension/icons', 'icons'],
  ['obsidian', 'obsidian'],
  ['LICENSE', 'LICENSE'],
  ['README.md', 'README.md'],
];

async function collect(dir, base, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await collect(full, base, out);
    else out.push({ name: relative(base, full).split(sep).join('/'), path: full });
  }
  return out;
}

async function build(name, manifest, base) {
  const target = join(dist, name);
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  for (const [from, to] of COPY) {
    await cp(join(root, from), join(target, to), { recursive: true });
  }
  await writeFile(join(target, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  const files = await collect(target, target);
  const archive = [];
  for (const file of files) {
    archive.push({ name: file.name, data: await readFile(file.path) });
  }
  const zip = makeZip(archive);
  const version = manifest.version;
  await writeFile(join(dist, `vaultmarks-${name}-${version}.xpi`), zip);
  await writeFile(join(dist, `vaultmarks-${name}-${version}.zip`), zip);
  return target;
}

export async function packCli(which) {
  const base = JSON.parse(await readFile(join(root, 'extension', 'manifest.json'), 'utf8'));
  const targets = which ? [which] : ['chromium', 'firefox'];
  for (const target of targets) {
    if (target === 'chromium') {
      const dir = await build('chromium', chromiumManifest(base), base);
      console.log(`chromium -> ${dir}`);
    } else if (target === 'firefox') {
      const dir = await build('firefox', firefoxManifest(base), base);
      console.log(`firefox  -> ${dir} (+ vaultmarks-firefox-${base.version}.xpi)`);
    } else {
      throw new Error(`unknown target: ${target}`);
    }
  }
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  await packCli(process.argv[2]);
}