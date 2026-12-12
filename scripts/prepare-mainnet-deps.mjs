// Download and hash actual live mainnet dependencies; never publish or sign.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dependencyFile, removePinnedFlatFiletest } from './dependency-layout.mjs';
import { resolve, join, dirname } from 'node:path';
import { MAINNET_RPC, MAINNET_THREADS, BUNDLE, query, metadata, hash } from './mainnet-lib.mjs';

const lockPath = 'docs/evidence/mainnet-threads-source-hashes.json';
const previous = await readFile(lockPath, 'utf8')
  .then(JSON.parse)
  .catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  });
const files = {},
  seen = new Set();
let total = 0;
async function download(path) {
  if (seen.has(path)) return;
  if (!/^gno\.land\/[pr]\/[a-zA-Z0-9_]+(?:\/[a-zA-Z0-9_]+)+$/.test(path))
    throw Error('Invalid dependency path.');
  seen.add(path);
  if (seen.size > 128) throw Error('Dependency traversal limit.');
  const meta = await metadata(MAINNET_RPC, path);
  if (meta.status !== 'live' || meta.pending)
    throw Error('Dependency is not unambiguously live: ' + path);
  const names = (await query(MAINNET_RPC, 'vm/qfile', path))
    .trim()
    .split('\n')
    .filter(
      (name) =>
        name === 'gnomod.toml' ||
        (/^[a-zA-Z0-9_]+\.gno$/.test(name) && !name.endsWith('_test.gno')),
    );
  if (!names.includes('gnomod.toml')) throw Error('Missing module declaration.');
  const imports = new Set();
  for (const name of names) {
    const source = await query(MAINNET_RPC, 'vm/qfile', path + '/' + name);
    total += Buffer.byteLength(source);
    if (total > 8 * 1024 * 1024 || Object.keys(files).length > 1024)
      throw Error('Dependency byte/file limit.');
    const key = path + '/' + name;
    const digest = hash(source);
    if (previous && previous[key] !== digest)
      throw Error('Pinned mainnet dependency changed: ' + key);
    files[key] = digest;
    // Gno serializes filetests flat on chain but expects them under filetests/
    // on disk. A flat copy alongside an upstream filetests/ directory collides.
    const relativeName = dependencyFile(name);
    const target = join(BUNDLE, 'dependencies', path, relativeName);
    await removePinnedFlatFiletest(join(BUNDLE, 'dependencies', path), name, digest);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, name === 'gnomod.toml' ? source.split('[addpkg]')[0] : source);
    if (process.argv.includes('--stage')) {
      if (!process.env.GNOROOT) throw Error('Set GNOROOT to the dedicated pinned toolchain.');
      const pkgDir = join(resolve(process.env.GNOROOT), 'examples', path);
      const local = join(pkgDir, relativeName);
      await removePinnedFlatFiletest(pkgDir, name, digest);
      await mkdir(dirname(local), { recursive: true });
      await writeFile(local, name === 'gnomod.toml' ? source.split('[addpkg]')[0] : source);
    }
    if (name.endsWith('.gno')) {
      for (const block of source.matchAll(/^import\s+(?:\(([\s\S]*?)\)|("[^"]+"))/gm))
        for (const item of (block[1] ?? block[2]).matchAll(/"(gno\.land\/[^"\s]+)"/g))
          imports.add(item[1]);
    }
  }
  for (const dependency of imports) await download(dependency);
}
await download(MAINNET_THREADS);
if (previous && Object.keys(previous).sort().join('\n') !== Object.keys(files).sort().join('\n'))
  throw Error('Dependency graph changed.');
if (!previous) await writeFile(lockPath, JSON.stringify(files, null, 2) + '\n');
console.log(
  `Verified ${seen.size} live mainnet dependencies, ${Object.keys(files).length} pinned source files (${total} bytes).`,
);
