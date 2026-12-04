import { readFile, writeFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const namespace = process.argv[2];
if (!/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(namespace ?? ''))
  throw new Error('Usage: node scripts/configure-namespace.mjs <deployer-address>');
async function visit(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, e.name);
    if (e.isDirectory()) await visit(path);
    else if (/\.(gno|toml)$/.test(path)) {
      let text = await readFile(path, 'utf8');
      text = text.replaceAll(
        /gno\.land\/([pr])\/(?:g1[023456789acdefghjklmnpqrstuvwxyz]{38}\/)?bagley\//g,
        `gno.land/$1/${namespace}/bagley/`,
      );
      await writeFile(path, text);
    }
  }
}
await visit(resolve('contracts'));
const config = JSON.parse(await readFile('public/deployment.json', 'utf8'));
config.realm = `gno.land/r/${namespace}/bagley/coordinator/v1`;
await writeFile('public/deployment.json', JSON.stringify(config, null, 2) + '\n');
console.log(`Configured immutable package paths under ${namespace}/bagley.`);
