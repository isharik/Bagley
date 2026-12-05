import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const config = JSON.parse(await readFile('public/deployment.json', 'utf8'));
if (!config.deployed) throw new Error('Deployment is not configured.');
async function rpc(method, params) {
  const r = await fetch(config.rpc, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const body = await r.json();
  if (body.error) throw new Error(body.error.message);
  return body.result;
}
const status = await rpc('status', {});
if (status.node_info.network !== config.chainId) throw new Error('Chain ID mismatch');
const files = [];
for (const dir of [
  'p/terms',
  'r/escrow',
  'r/roles',
  'r/publications',
  'r/coordinator',
  'r/milestones',
  'p/workrules',
  'r/work',
]) {
  const mod = await readFile(`contracts/${dir}/gnomod.toml`, 'utf8');
  const path = mod.match(/module\s*=\s*"([^"]+)"/)[1];
  for (const file of await readdir(`contracts/${dir}`)) {
    if (!file.endsWith('.gno') || file.endsWith('_test.gno')) continue;
    const result = await rpc('abci_query', {
      path: 'vm/qfile',
      data: Buffer.from(path + '/' + file).toString('base64'),
    });
    const base = result.response?.ResponseBase;
    if (base?.Error) throw new Error('Cannot read ' + path + '/' + file + ': ' + base.Log);
    const remote = Buffer.from(base?.Data ?? result.response?.data ?? '', 'base64');
    const local = await readFile(`contracts/${dir}/${file}`);
    if (!remote.equals(local)) throw new Error(`Deployed source differs: ${path}/${file}`);
    files.push({
      path: path + '/' + file,
      sha256: createHash('sha256').update(local).digest('hex'),
      bytes: local.length,
    });
  }
}
const report = {
  verifiedAt: new Date().toISOString(),
  chainId: config.chainId,
  block: status.sync_info.latest_block_height,
  toolchain: status.build_version,
  allSourcesMatch: true,
  files,
};
await mkdir('docs/evidence', { recursive: true });
await writeFile('docs/evidence/source-verification.json', JSON.stringify(report, null, 2) + '\n');
console.log(
  `Verified ${files.length} source files byte-for-byte on ${config.chainId}, block ${report.block}.`,
);
