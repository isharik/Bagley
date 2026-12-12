import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mainnetSource,
  deploymentArgs,
  MAINNET_RPC,
  MAINNET_THREADS,
  ONYX_THREADS,
  rpc,
} from './mainnet-lib.mjs';

const module = {
  dir: 'r/work',
  path: 'gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1',
  gasWanted: 100000000,
  gasFeeUgnot: '100000',
  maxDepositUgnot: '12000000',
};
test('mainnet transformation changes the external dependency and frontend route only', () => {
  const source = `import "${ONYX_THREADS}"\nconst link = "https://bagley-ebon.vercel.app/#/work"\nconst policy = "unchanged"`;
  assert.equal(
    mainnetSource(source),
    `import "${MAINNET_THREADS}"\nconst link = "https://bagley-ebon.vercel.app/?network=mainnet#/work"\nconst policy = "unchanged"`,
  );
});
test('commands simulate by default with fixed mainnet and explicit gas/storage ceilings', () => {
  const args = deploymentArgs(module);
  assert.equal(args[args.indexOf('-remote') + 1], MAINNET_RPC);
  assert.equal(args[args.indexOf('-chainid') + 1], 'gnoland-1');
  assert.equal(args[args.indexOf('-simulate') + 1], 'only');
  assert.equal(args[args.indexOf('-max-deposit') + 1], '12000000ugnot');
  assert.ok(!args.includes('-insecure-password-stdin'));
  assert.equal(deploymentArgs(module, { simulate: false })[args.indexOf('-simulate') + 1], 'test');
});
test('command generation rejects namespace, key and funding envelope injection', () => {
  assert.throws(() => deploymentArgs({ ...module, path: 'gno.land/r/attacker/work' }));
  assert.throws(() => deploymentArgs(module, { key: 'key; send funds' }));
  assert.throws(() => deploymentArgs({ ...module, gasFeeUgnot: '1' }));
  assert.throws(() => deploymentArgs({ ...module, maxDepositUgnot: '-1' }));
  assert.throws(() => deploymentArgs({ ...module, gasWanted: Infinity }));
});
test('the preparation RPC client cannot broadcast or use arbitrary destinations', async () => {
  await assert.rejects(rpc(MAINNET_RPC, 'broadcast_tx_commit', {}), /read-only/);
  await assert.rejects(rpc('https://attacker.example', 'status'), /Unapproved/);
});
