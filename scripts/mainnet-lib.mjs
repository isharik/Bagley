import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';

export const DEPLOYER = 'g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz';
export const MAINNET_RPC = 'https://rpc.gno.land:443';
export const ONYX_RPC = 'https://rpc.onyx.testnets.gno.land:443';
export const MAINNET_THREADS = 'gno.land/r/moul/x/social/threads/v0';
export const ONYX_THREADS =
  'gno.land/r/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv/x/social/threads/v0';
export const MODULES = [
  'p/terms',
  'r/escrow',
  'r/roles',
  'r/publications',
  'r/coordinator',
  'r/milestones',
  'p/workrules',
  'r/work',
];
export const BUNDLE = resolve('.bagley/mainnet');
export const hash = (data) => createHash('sha256').update(data).digest('hex');
export async function rpc(endpoint, method, params = {}) {
  if (![MAINNET_RPC, ONYX_RPC].includes(endpoint)) throw Error('Unapproved RPC destination.');
  if (!['status', 'abci_query', 'block_results', 'tx', 'block'].includes(method))
    throw Error('Only read-only RPC methods are allowed.');
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        redirect: 'error',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw Error('RPC HTTP ' + response.status);
      const body = await response.json();
      if (body.error) throw Error(body.error.message);
      return body.result;
    } catch (error) {
      if (attempt === 2)
        throw new Error(`${endpoint} ${method} ${params.path ?? ''}: ${error.message}`, {
          cause: error,
        });
      await new Promise((done) => setTimeout(done, 500 * (attempt + 1)));
    }
  }
}
export async function query(endpoint, path, data = '') {
  const result = await rpc(endpoint, 'abci_query', {
    path,
    data: Buffer.from(data).toString('base64'),
  });
  const base = result.response?.ResponseBase;
  if (!base || base.Error || !base.Data) throw Error(base?.Log || 'Missing query result: ' + path);
  return Buffer.from(base.Data, 'base64').toString();
}
export async function metadata(endpoint, path) {
  const meta = JSON.parse(await query(endpoint, 'vm/qpkgmeta_json', path));
  if (meta.path !== path || !['live', 'inert', 'absent'].includes(meta.status))
    throw Error('Invalid package metadata.');
  return meta;
}
export function mainnetSource(source) {
  return source
    .replaceAll(ONYX_THREADS, MAINNET_THREADS)
    .replaceAll(
      'https://bagley-ebon.vercel.app/#',
      'https://bagley-ebon.vercel.app/?network=mainnet#',
    );
}
export async function prepareBundle() {
  const modules = [];
  for (const dir of [...MODULES, 'testsupport']) {
    const destination = join(BUNDLE, 'contracts', dir);
    await mkdir(destination, { recursive: true });
    const files = [];
    for (const name of await readdir('contracts/' + dir)) {
      if (!/^(?:gnomod\.toml|[a-zA-Z0-9_]+\.gno)$/.test(name)) continue;
      const original = await readFile('contracts/' + dir + '/' + name, 'utf8');
      const source = mainnetSource(original);
      await writeFile(join(destination, name), source);
      if (!name.endsWith('_test.gno'))
        files.push({
          name,
          bytes: Buffer.byteLength(source),
          sha256: hash(source),
          originalSHA256: hash(original),
        });
    }
    if (dir === 'testsupport') continue;
    const module = await readFile(join(destination, 'gnomod.toml'), 'utf8');
    const path = module.match(/module\s*=\s*"([^"]+)"/)?.[1];
    if (!path?.startsWith('gno.land/' + dir[0] + '/' + DEPLOYER + '/bagley/'))
      throw Error('Unexpected deployment namespace.');
    const bytes = files.reduce((n, f) => n + f.bytes, 0);
    // Explicit per-message ceiling, not a claim about actual storage charged.
    const maxDepositUgnot = String(Math.max(1000000, bytes * 300 + 1000000));
    modules.push({
      dir,
      path,
      files,
      gasWanted: 100000000,
      gasFeeUgnot: '100000',
      maxDepositUgnot,
    });
  }
  const manifest = {
    chainId: 'gnoland-1',
    rpc: MAINNET_RPC,
    deployer: DEPLOYER,
    threadsRealm: MAINNET_THREADS,
    modules,
  };
  await writeFile(join(BUNDLE, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}
export async function verifyBundle(manifest) {
  if (
    manifest.chainId !== 'gnoland-1' ||
    manifest.rpc !== MAINNET_RPC ||
    manifest.deployer !== DEPLOYER ||
    manifest.threadsRealm !== MAINNET_THREADS ||
    manifest.modules.length !== MODULES.length
  )
    throw Error('Invalid mainnet manifest.');
  for (const [i, module] of manifest.modules.entries()) {
    if (module.dir !== MODULES[i]) throw Error('Deployment order changed.');
    const expectedPath = (await readFile('contracts/' + module.dir + '/gnomod.toml', 'utf8')).match(
      /module\s*=\s*"([^"]+)"/,
    )[1];
    if (module.path !== expectedPath) throw Error('Package path changed.');
    const expectedNames = (await readdir('contracts/' + module.dir))
      .filter(
        (n) => n === 'gnomod.toml' || (/^[a-zA-Z0-9_]+\.gno$/.test(n) && !n.endsWith('_test.gno')),
      )
      .sort();
    if (
      module.files
        .map((f) => f.name)
        .sort()
        .join(',') !== expectedNames.join(',')
    )
      throw Error('Manifest source set changed.');
    deploymentArgs(module);
    for (const file of module.files) {
      if (!/^(?:gnomod\.toml|[a-zA-Z0-9_]+\.gno)$/.test(file.name))
        throw Error('Invalid source filename.');
      const original = await readFile('contracts/' + module.dir + '/' + file.name, 'utf8');
      const source = await readFile(join(BUNDLE, 'contracts', module.dir, file.name));
      if (
        hash(original) !== file.originalSHA256 ||
        hash(mainnetSource(original)) !== file.sha256 ||
        hash(source) !== file.sha256
      )
        throw Error('Source or bundle changed: prepare again and retest.');
    }
  }
}
export function deploymentArgs(module, { simulate = true, home, key = 'bagley-sponsor' } = {}) {
  if (
    !MODULES.includes(module.dir) ||
    !/^gno\.land\/[pr]\/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz\/bagley\/[a-z]+\/v[1-9]\d*$/.test(
      module.path,
    )
  )
    throw Error('Unapproved deployment package.');
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(key)) throw Error('Invalid key name.');
  if (
    !Number.isSafeInteger(module.gasWanted) ||
    module.gasWanted < 1 ||
    module.gasWanted > 500000000 ||
    !/^[1-9]\d{0,8}$/.test(module.gasFeeUgnot) ||
    BigInt(module.gasFeeUgnot) < (BigInt(module.gasWanted) + 999n) / 1000n ||
    !/^[1-9]\d{0,9}$/.test(module.maxDepositUgnot)
  )
    throw Error('Invalid gas, fee or deposit ceiling.');
  return [
    'maketx',
    'addpkg',
    '-pkgpath',
    module.path,
    '-pkgdir',
    join(BUNDLE, 'contracts', module.dir),
    '-remote',
    MAINNET_RPC,
    '-chainid',
    'gnoland-1',
    '-gas-wanted',
    String(module.gasWanted),
    '-gas-fee',
    module.gasFeeUgnot + 'ugnot',
    '-max-deposit',
    module.maxDepositUgnot + 'ugnot',
    '-simulate',
    simulate ? 'only' : 'test',
    ...(home ? ['-home', resolve(home)] : []),
    key,
  ];
}
