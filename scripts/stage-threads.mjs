// Install the exact upstream sources in a dedicated local Gno toolchain for testing.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

if (!process.env.GNOROOT) throw new Error('Set GNOROOT to a dedicated Gno v1.8.1 checkout.');
const examples = resolve(process.env.GNOROOT, 'examples');
const lock = JSON.parse(await readFile('docs/evidence/threads-source-hashes.json', 'utf8'));
const verified = [];
for (const [path, hash] of Object.entries(lock)) {
  if (
    !/^gno\.land\/[pr]\/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv\/(?:[a-z0-9_]+\/)+(?:gnomod\.toml|[a-z0-9_]+\.gno)$/.test(
      path,
    )
  ) {
    throw new Error('Unexpected locked dependency path ' + path);
  }
  const response = await fetch('https://rpc.onyx.testnets.gno.land:443', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'abci_query',
      params: {
        path: 'vm/qfile',
        data: Buffer.from(path).toString('base64'),
      },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Onyx returned HTTP ' + response.status);
  const result = (await response.json()).result?.response?.ResponseBase;
  if (!result?.Data || result.Error) throw new Error('Missing upstream file ' + path);
  const data = Buffer.from(result.Data, 'base64');
  if (createHash('sha256').update(data).digest('hex') !== hash)
    throw new Error('Upstream source change: ' + path);
  verified.push([
    path,
    path.endsWith('/gnomod.toml') ? data.toString().split('[addpkg]')[0] : data,
  ]);
}
for (const [path, data] of verified) {
  const destination = join(examples, path);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, data);
}
console.log('Verified and staged ' + verified.length + ' pinned Onyx source files.');
