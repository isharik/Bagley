/** Isolated real-node test: three fresh identities, no external service or funds. */
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cp, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { basename, resolve, join, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
const exec = promisify(execFile);
const artifactRoot = resolve(process.env.BAGLEY_TEST_ARTIFACT_ROOT ?? '.bagley');
await mkdir(artifactRoot, { recursive: true });
const temporary = await mkdtemp(join(artifactRoot, 'chain-'));
const home = join(temporary, 'keys');
const password = randomBytes(24).toString('hex');
const bin = process.env.GNOKEY_BIN ?? 'gnokey';
const nodeBin = process.env.GNODEV_BIN ?? 'gnodev';
const env = {
  ...process.env,
  BAGLEY_KEY_HOME: home,
  BAGLEY_TEST_PASSWORD: password,
  BAGLEY_CHAIN_ID: 'dev',
  BAGLEY_RPC: 'http://127.0.0.1:26661',
};
const addresses = [];
async function createKey(name) {
  return new Promise((done, reject) => {
    const child = spawn(
      bin,
      ['add', '-home', home, '-nobackup', '-insecure-password-stdin', name],
      { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env },
    );
    let output = '',
      errors = '';
    child.stdout.on('data', (b) => (output += b));
    child.stderr.on('data', (b) => (errors += b));
    child.on('error', reject);
    child.on('exit', (code) => {
      const address = output.match(/addr:\s*(g1[a-z0-9]+)/)?.[1];
      if (code || !address) reject(new Error(errors));
      else done(address);
    });
    child.stdin.end(`${password}\n${password}\n`);
  });
}
let node;
try {
  for (const role of ['sponsor', 'owner', 'curator']) {
    const name = `bagley-${role}`;
    const address = await createKey(name);
    addresses.push(address);
    env[`BAGLEY_${role.toUpperCase()}`] = name;
    env[`BAGLEY_${role.toUpperCase()}_ADDRESS`] = address;
  }
  await cp(resolve('contracts'), join(temporary, 'contracts'), {
    recursive: true,
    filter: (source) => basename(source) !== 'gnowork.toml',
  });
  await writeFile(join(temporary, 'gnowork.toml'), '# Isolated test workspace\n');
  const args = [
    'local',
    '-no-watch',
    '-no-web',
    '-home',
    home,
    '-node-rpc-listener',
    '127.0.0.1:26661',
  ];
  for (const address of addresses) args.push('-add-account', address + '=1000000000000ugnot');
  args.push('./contracts');
  node = spawn(nodeBin, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    cwd: temporary,
    windowsHide: true,
    env,
  });
  let log = '';
  node.stdout.on('data', (b) => (log += b));
  node.stderr.on('data', (b) => (log += b));
  node.on('error', (e) => (log += e.message));
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (node.exitCode !== null) throw new Error('Local node exited: ' + log.slice(-2000));
    try {
      const r = await fetch(env.BAGLEY_RPC + '/status', { signal: AbortSignal.timeout(800) });
      if (r.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!ready) throw new Error('Local node did not become ready: ' + log.slice(-2000));
  console.log('Isolated local chain ready. Running signed multi-party scenario.');
  const result = await exec(process.execPath, ['scripts/demo.mjs'], {
    env: { ...env, BAGLEY_DEMO_NO_WRITE: '1' },
    windowsHide: true,
    maxBuffer: 1024 * 1024,
  });
  console.log(result.stdout);
  const milestone = await exec(process.execPath, ['scripts/milestone-demo.mjs'], {
    env: { ...env, BAGLEY_DEMO_USE_SNAPSHOT: '1', BAGLEY_DEMO_NO_WRITE: '1' },
    windowsHide: true,
    maxBuffer: 1024 * 1024,
  });
  console.log(milestone.stdout);
} finally {
  node?.kill();
  // Only remove the fresh child directory after verifying its resolved boundary.
  const actualRoot = await realpath(artifactRoot);
  const actualTemporary = await realpath(temporary);
  if (actualTemporary.startsWith(actualRoot + sep) && actualTemporary !== actualRoot) {
    try {
      await rm(actualTemporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
    } catch {
      console.warn(
        'Test key directory remains encrypted under the ignored test artifact directory.',
      );
    }
  }
}
