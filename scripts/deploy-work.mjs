import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { key, chainId, remote, evidence } from './chain.mjs';
if (chainId !== 'onyx-1' || remote !== 'https://rpc.onyx.testnets.gno.land:443')
  throw Error('This deployment requires the pinned Onyx testnet RPC.');
const signer = process.env.BAGLEY_SPONSOR ?? 'bagley-sponsor';
async function rpc(method, params) {
  const r = await fetch(remote, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw Error('Onyx unavailable');
  const b = await r.json();
  if (b.error) throw Error(b.error.message);
  return b.result;
}
const status = await rpc('status', {});
if (status.node_info?.network !== 'onyx-1') throw Error('Unexpected chain.');
const previous = await readFile('docs/evidence/work-deployment.json', 'utf8')
  .then(JSON.parse)
  .catch(() => ({ modules: [] }));
const report = { chainId, at: new Date().toISOString(), modules: [] };
for (const dir of ['p/workrules', 'r/work']) {
  const path = (await readFile('contracts/' + dir + '/gnomod.toml', 'utf8')).match(
    /module\s*=\s*"([^"]+)"/,
  )[1];
  const existing = (
    await rpc('abci_query', {
      path: 'vm/qfile',
      data: Buffer.from(path + '/' + (dir === 'p/workrules' ? 'rules.gno' : 'work.gno')).toString(
        'base64',
      ),
    })
  ).response?.ResponseBase;
  let receipt = previous.modules.find((m) => m.path === path) ?? {};
  if (existing?.Error || !existing?.Data) {
    const result = await key(
      [
        'maketx',
        'addpkg',
        '-pkgpath',
        path,
        '-pkgdir',
        resolve('contracts/' + dir),
        '-remote',
        remote,
        '-chainid',
        chainId,
        '-gas-wanted',
        '500000000',
        '-gas-fee',
        '500000ugnot',
        '-broadcast',
        '-insecure-password-stdin',
        signer,
      ],
      (process.env.BAGLEY_TEST_PASSWORD ?? '') + '\n',
    );
    receipt = evidence(result);
    if (!receipt.hash || !receipt.height) throw Error('Missing deployment evidence.');
  }
  report.modules.push({ path, ...receipt });
  await writeFile('docs/evidence/work-deployment.json', JSON.stringify(report, null, 2) + '\n');
  const files = [];
  for (const name of await readdir('contracts/' + dir)) {
    if (!name.endsWith('.gno') || name.endsWith('_test.gno')) continue;
    let response;
    for (let attempt = 0; attempt < 8; attempt++) {
      response = (
        await rpc('abci_query', {
          path: 'vm/qfile',
          data: Buffer.from(path + '/' + name).toString('base64'),
        })
      ).response?.ResponseBase;
      if (!response?.Error && response?.Data) break;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    const local = await readFile('contracts/' + dir + '/' + name),
      source = Buffer.from(response?.Data ?? '', 'base64');
    if (response?.Error || !source.equals(local))
      throw Error('Deployed source differs: ' + path + '/' + name);
    files.push({ name, sha256: createHash('sha256').update(local).digest('hex') });
  }
  report.modules[report.modules.length - 1] = { path, ...receipt, files };
  await writeFile('docs/evidence/work-deployment.json', JSON.stringify(report, null, 2) + '\n');
  console.log('Verified deployment: ' + path);
}
await writeFile(
  'public/work-deployment.json',
  JSON.stringify(
    {
      chainId: 'onyx-1',
      realm: report.modules[1].path,
      deployed: true,
      version: '0.3.0',
      deployedAt: report.at,
    },
    null,
    2,
  ) + '\n',
);
