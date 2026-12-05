import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
export const bin = process.env.GNOKEY_BIN ?? 'gnokey';
export const keyHome = process.env.BAGLEY_KEY_HOME;
export const remote = process.env.BAGLEY_RPC ?? 'http://127.0.0.1:26657';
export const chainId = process.env.BAGLEY_CHAIN_ID ?? 'dev';
if (!keyHome) throw new Error('Set BAGLEY_KEY_HOME to a dedicated testnet keybase.');
if (!['dev', 'onyx-1'].includes(chainId))
  throw new Error('This script only signs on local dev or Onyx testnet.');
export async function key(args, input = '') {
  return new Promise((done, reject) => {
    const child = spawn(bin, [...args, '-home', resolve(keyHome)], {
      windowsHide: true,
      env: process.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '',
      stderr = '';
    child.stdout.on('data', (b) => (stdout += b));
    child.stderr.on('data', (b) => (stderr += b));
    child.on('error', reject);
    child.on('exit', (code) =>
      code === 0
        ? done({ stdout, stderr })
        : reject(new Error((stderr + '\n' + stdout).slice(-14000))),
    );
    child.stdin.end(input);
  });
}
export async function call(path, func, args, signer, options = {}) {
  const flags = [
    'maketx',
    'call',
    '-remote',
    remote,
    '-chainid',
    chainId,
    '-pkgpath',
    path,
    '-func',
    func,
    '-gas-wanted',
    String(options.gas ?? 150000000),
    '-gas-fee',
    options.fee ?? '150000ugnot',
    '-broadcast',
    '-insecure-password-stdin',
  ];
  if (options.skipSimulation) flags.push('-simulate', 'skip');
  if (options.master) flags.push('-master', options.master);
  for (const arg of args) flags.push('-args', String(arg));
  if (options.send) flags.push('-send', options.send);
  flags.push(signer);
  return key(flags, (process.env.BAGLEY_TEST_PASSWORD ?? '') + '\n');
}
export async function query(expression) {
  return key(['query', 'vm/qeval', '-remote', remote, '-data', expression]);
}
export function parseString(output) {
  const match = output.trim().match(/\(("(?:[^"\\]|\\.)*") string\)/s);
  if (!match) throw new Error('Unexpected Gno string: ' + output.slice(0, 500));
  return JSON.parse(match[1]);
}
export async function json(expression) {
  return JSON.parse(parseString((await query(expression)).stdout));
}
export function evidence(output) {
  const s = output.stdout + '\n' + output.stderr;
  return {
    hash: s.match(/TX HASH:\s*(\S+)/)?.[1] ?? null,
    height: s.match(/HEIGHT:\s*(\d+)/)?.[1] ?? null,
    gasUsed: s.match(/GAS USED:\s*(\d+)/)?.[1] ?? null,
  };
}
