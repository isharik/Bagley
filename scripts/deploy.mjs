import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { key, evidence, chainId, remote } from './chain.mjs';
if (chainId !== 'onyx-1') throw new Error('Deployment requires BAGLEY_CHAIN_ID=onyx-1.');
const config = JSON.parse(await readFile('public/deployment.json', 'utf8'));
const signer = process.env.BAGLEY_SPONSOR ?? 'bagley-sponsor';
const transactions = [];
for (const dir of ['p/terms', 'r/escrow', 'r/roles', 'r/publications', 'r/coordinator']) {
  const mod = await readFile(`contracts/${dir}/gnomod.toml`, 'utf8');
  const path = mod.match(/module\s*=\s*"([^"]+)"/)[1];
  const receipt = await key(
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
  const info = evidence(receipt);
  transactions.push({ path, ...info });
  console.log(`Deployed ${path}: ${info.hash}`);
  // Persist after each successful transaction so a later failure has recoverable evidence.
  await mkdir('docs/evidence', { recursive: true });
  await writeFile(
    'docs/evidence/deployment-transactions.json',
    JSON.stringify({ network: chainId, at: new Date().toISOString(), transactions }, null, 2) +
      '\n',
  );
}
config.deployed = true;
config.deployedAt = new Date().toISOString();
config.toolchain = 'v1.8.1';
config.rpc = remote;
await writeFile('public/deployment.json', JSON.stringify(config, null, 2) + '\n');
console.log('Onyx deployment complete.');
