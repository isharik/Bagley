// Repeatable end-to-end demo. Only dedicated dev/Onyx keys are accepted by chain.mjs.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { call, query, json, evidence, parseString, chainId } from './chain.mjs';
const config = JSON.parse(await readFile('public/deployment.json', 'utf8'));
const realm = config.realm;
const path = (name) => realm.replace(/\/coordinator\/(v\d+)$/, `/${name}/$1`);
const identities = {
  sponsor: process.env.BAGLEY_SPONSOR ?? 'bagley-sponsor',
  owner: process.env.BAGLEY_OWNER ?? 'bagley-owner',
  curator: process.env.BAGLEY_CURATOR ?? 'bagley-curator',
};
const addresses = {
  sponsor: process.env.BAGLEY_SPONSOR_ADDRESS ?? 'g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz',
  owner: process.env.BAGLEY_OWNER_ADDRESS ?? 'g1nxvp3cc6cly9d8xj6a0ukgn8lf86pa2sszzczp',
  curator: process.env.BAGLEY_CURATOR_ADDRESS ?? 'g159xvrqxrcd5umkj48u02d60k3ngjepha7ll8lq',
};
const events = [];
async function tx(app, func, args, who, options) {
  const result = await call(app, func, args, identities[who], options);
  const receipt = evidence(result);
  events.push({ step: func, ...receipt });
  console.log(`${func}: ${receipt.hash ?? 'confirmed'}`);
  return result;
}
const suffix = Date.now().toString(36);
const project = 'commons-' + suffix;
const deadline = Date.now() + 7 * 86400000;
await tx(path('roles'), 'RegisterProject', [project], 'owner');
await tx(
  realm,
  'Create',
  [
    'A shared home for open-source builders',
    'Release funding, grant maintainer access, and publish the collaboration together.',
    addresses.owner,
    addresses.owner,
    addresses.curator,
    project,
    'maintainer',
    '1000000',
    deadline,
  ],
  'sponsor',
);
const id = (await query(`${realm}.Count()`)).stdout.match(/\((\d+) int64\)/)?.[1];
if (!id) throw new Error('Could not read created agreement ID.');
let a = await json(`${realm}.GetJSON(${JSON.stringify(id)})`);
await tx(
  path('escrow'),
  'Deposit',
  [a.digest, a.contributor, a.amount, a.deadline, realm],
  'sponsor',
  { send: a.amount + 'ugnot' },
);
for (const who of ['sponsor', 'owner', 'curator']) await tx(realm, 'Approve', [id, a.digest], who);
await tx(
  path('roles'),
  'Authorize',
  [a.digest, a.project, a.contributor, a.role, a.deadline, a.projectVersion],
  'owner',
);
await tx(
  path('publications'),
  'Authorize',
  [a.digest, a.project, a.title, a.deadline, a.curatorEpoch],
  'curator',
);
a = await json(`${realm}.GetJSON(${JSON.stringify(id)})`);
if (!a.ready) throw new Error('Agreement failed to become ready.');
await tx(realm, 'Revoke', [id], 'curator');
try {
  await tx(realm, 'Execute', [id, a.digest], 'sponsor');
  throw new Error('Revoked agreement executed unexpectedly');
} catch (e) {
  if (!String(e).includes('not ready')) throw e;
  console.log('Verified: revoked consent blocks execution.');
  events.push({ step: 'revocation-blocks-execution', passed: true });
}
await tx(realm, 'Approve', [id, a.digest], 'curator');
if (chainId === 'dev') {
  const before = await json(`${realm}.GetJSON(${JSON.stringify(id)})`);
  const roleBefore = (
    await query(
      `${path('roles')}.RoleOf(${JSON.stringify(project)},address(${JSON.stringify(addresses.owner)}))`,
    )
  ).stdout;
  try {
    await tx(realm, 'Execute', [id, a.digest], 'sponsor', { gas: 9800000, skipSimulation: true });
    throw new Error('Expected an out-of-gas transaction');
  } catch (e) {
    if (!/out of gas|out-of-gas|OutOfGas|gasWanted/i.test(String(e))) throw e;
    const after = await json(`${realm}.GetJSON(${JSON.stringify(id)})`);
    const roleAfter = (
      await query(
        `${path('roles')}.RoleOf(${JSON.stringify(project)},address(${JSON.stringify(addresses.owner)}))`,
      )
    ).stdout;
    const publication = (await query(`${path('publications')}.Exists(${JSON.stringify(a.digest)})`))
      .stdout;
    if (
      after.executed ||
      !after.funded ||
      roleBefore.replace(/height: \d+/, '') !== roleAfter.replace(/height: \d+/, '') ||
      publication.includes('(true bool)')
    )
      throw new Error('Failed execution committed partial state');
    events.push({
      step: 'broadcast-out-of-gas-rolls-back',
      passed: true,
      gasWanted: 9800000,
      before: { funded: before.funded, executed: before.executed },
      after: { funded: after.funded, executed: after.executed },
      failure: String(e).slice(-5000),
    });
    console.log('Verified: a broadcast transaction ran out of gas without committing its effects.');
  }
}
await tx(realm, 'Execute', [id, a.digest], 'sponsor');
a = await json(`${realm}.GetJSON(${JSON.stringify(id)})`);
if (!a.executed) throw new Error('No execution receipt');
const role = parseString(
  (
    await query(
      `${path('roles')}.RoleOf(${JSON.stringify(project)},address(${JSON.stringify(addresses.owner)}))`,
    )
  ).stdout,
);
if (role !== 'maintainer') throw new Error('Permission effect missing');
const published = (
  await query(`${path('publications')}.Exists(${JSON.stringify(a.digest)})`)
).stdout.includes('(true bool)');
if (!published) throw new Error('Publication effect missing');
try {
  await tx(realm, 'Execute', [id, a.digest], 'sponsor');
  throw new Error('Replay was accepted');
} catch (e) {
  if (!String(e).includes('closed')) throw e;
  events.push({ step: 'execution-replay-rejected', passed: true });
}
const report = {
  network: chainId,
  at: new Date().toISOString(),
  realm,
  project,
  agreement: a,
  effects: { permission: role, publication: published },
  events,
};
if (process.env.BAGLEY_DEMO_NO_WRITE !== '1') {
  await mkdir('docs/evidence', { recursive: true });
  await writeFile(`docs/evidence/${chainId}-demo.json`, JSON.stringify(report, null, 2) + '\n');
}
console.log(
  'Verified funding, permission, publication, consent revocation, and replay protection.',
);
