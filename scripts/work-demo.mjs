import { writeFile, readFile } from 'node:fs/promises';
import { call, chainId, evidence, json, query, key, remote, parseString } from './chain.mjs';
const realm = 'gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1';
const role = (name) => ({
  key: process.env['BAGLEY_' + name.toUpperCase()] ?? 'bagley-' + name,
  address: process.env['BAGLEY_' + name.toUpperCase() + '_ADDRESS'],
});
const owner = role('sponsor'),
  reviewer = role('owner'),
  worker = role('curator'),
  reviewer2 = role('reviewer2'),
  arbiter = role('arbiter'),
  arbiter2 = role('arbiter2'),
  backer = role('backer2');
const events = [];
const publicPR =
  chainId === 'onyx-1'
    ? await (async () => {
        const r = await fetch('https://api.github.com/repos/gnolang/gno/pulls/6569', {
          headers: { Accept: 'application/vnd.github+json' },
          signal: AbortSignal.timeout(15000),
        });
        if (!r.ok) throw Error('Public GitHub evidence unavailable');
        return r.json();
      })()
    : undefined;
const repositoryID = String(publicPR?.base?.repo?.id ?? '1'),
  repositoryName = publicPR?.base?.repo?.full_name ?? 'isharik/Bagley';
const issueNumber = publicPR ? 6570 : 1,
  prNumber = publicPR?.number ?? 1,
  firstCommit = publicPR?.head?.sha ?? 'a'.repeat(40),
  secondCommit = publicPR?.head?.sha ?? 'b'.repeat(40);
function assert(ok, message) {
  if (!ok) throw Error(message);
}
async function tx(fn, args, who = owner, options = {}) {
  const r = await call(realm, fn, args, who.key, options);
  const e = evidence(r);
  assert(e.hash && e.height, 'Missing transaction evidence');
  events.push({ fn, ...e });
  console.log(fn, e.height);
  return e;
}
async function reject(fn, args, who, message, options = {}) {
  try {
    await call(realm, fn, args, who.key, options);
  } catch (e) {
    assert(String(e).includes(message), String(e));
    events.push({ rejected: fn, reason: message });
    return;
  }
  throw Error(fn + ' should have failed');
}
async function integer(expression) {
  return (await query(realm + '.' + expression)).stdout.match(/data: \((\d+) /)?.[1];
}
async function read(id) {
  return json(realm + '.GetJSON(' + id + ')');
}
async function balance(who) {
  return BigInt(await integer('Balance(address(' + JSON.stringify(who.address) + '))'));
}
async function nextTask(target, title) {
  const id = Number(await integer('Count()')) + 1,
    now = Date.now();
  await tx('CreateMilestone', [
    project,
    issueNumber,
    title,
    'Implement the agreed change and submit a relevant public PR. This record is a controlled protocol verification, not independent adoption.',
    target,
    now + 86400000,
    now + 172800000,
    now + 259200000,
  ]);
  return read(id);
}
async function prepare(t, first, second) {
  const a = [t.ID, t.Digest];
  await tx('Fund', [...a, first], owner, { send: first + 'ugnot' });
  if (second) await tx('Fund', [...a, second], backer, { send: second + 'ugnot' });
  await tx('Apply', [...a, 'I accept the terms and will deliver the pinned revision.'], worker);
  await tx('Assign', [...a, worker.address]);
  await tx('Submit', [...a, prNumber, firstCommit], worker);
  return read(t.ID);
}
const project = Number(await integer('ProjectCount()')) + 1;
await reject(
  'CreateProject',
  ['1', 'a/b', 'invalid policy', reviewer.address, 1, owner.address, 1, 0],
  owner,
  'name distinct, separate arbiters',
);
await reject(
  'CreateProject',
  ['1', 'a/b', 'invalid quorum', reviewer.address, 2, arbiter.address, 1, 0],
  owner,
  'choose one to five reviewers',
);
await reject('SetProfile', ['test', ''], owner, 'this action accepts no coins', { send: '1ugnot' });
await tx('CreateProject', [
  repositoryID,
  repositoryName,
  'Bagley protocol verification',
  reviewer.address + ',' + reviewer2.address,
  2,
  arbiter.address + ',' + arbiter2.address,
  2,
  10000,
]);
await tx(
  'SetProfile',
  [
    'Protocol contributor',
    'Controlled testnet scenario; profile statistics represent signed test transactions.',
  ],
  worker,
);
let t = await nextTask(100000, 'Two-backer milestone with revision review');
await reject('Fund', [t.ID, t.Digest, 100000], owner, 'send the exact ugnot contribution', {
  send: '1ugnot',
});
t = await prepare(t, 60000, 40000);
await reject('Fund', [t.ID, t.Digest, 1], backer, 'funding is closed', { send: '1ugnot' });
await reject(
  'Review',
  [t.ID, t.Digest, t.Evidence, true, 'Unauthorized'],
  worker,
  'review unavailable',
);
const stale = t.Evidence;
await tx(
  'Review',
  [t.ID, t.Digest, t.Evidence, false, 'Please revise the submitted implementation.'],
  reviewer,
);
await tx('Submit', [t.ID, t.Digest, prNumber, secondCommit], worker);
t = await read(t.ID);
await reject('Review', [t.ID, t.Digest, stale, true, 'Old evidence'], reviewer, 'revision changed');
await tx('Review', [t.ID, t.Digest, t.Evidence, true, 'Accepted the exact revision.'], reviewer);
await reject('Settle', [t.ID, t.Digest, t.Evidence], owner, 'settlement unavailable');
await reject(
  'Review',
  [t.ID, t.Digest, t.Evidence, true, 'Duplicate'],
  reviewer,
  'already reviewed',
);
await tx('Review', [t.ID, t.Digest, t.Evidence, true, 'Second review accepted.'], reviewer2);
const before = await balance(worker);
if (chainId === 'dev') {
  try {
    await call(realm, 'Settle', [t.ID, t.Digest, t.Evidence], owner.key, {
      gas: 100000,
      fee: '1ugnot',
      skipSimulation: true,
    });
  } catch {}
  assert(
    (await read(t.ID)).State === 'approved' && (await balance(worker)) === before,
    'Failed settlement changed application state',
  );
  events.push({ check: 'failed broadcast preserves funds, approval and absent receipt' });
}
await tx('Settle', [t.ID, t.Digest, t.Evidence]);
assert((await balance(worker)) - before === 100000n, 'Full payout mismatch');
await tx('Rate', [t.ID, t.Digest, 5, 'Delivered the reviewed revision.']);
const settled = await read(t.ID);
assert(settled.Receipt > 0, 'No independent receipt');
await reject('Settle', [t.ID, t.Digest, t.Evidence], owner, 'settlement unavailable');
t = await prepare(await nextTask(100003, 'Dispute split with exact backer refunds'), 60001, 40002);
await tx(
  'Dispute',
  [t.ID, t.Digest, 'The delivered scope is disputed; requesting the declared arbiter.'],
  worker,
);
await reject(
  'Resolve',
  [t.ID, t.Digest, 10000, 'Unauthorized override'],
  owner,
  'only a named arbiter',
);
await tx(
  'Resolve',
  [
    t.ID,
    t.Digest,
    3333,
    'Partial delivery: 33.33% allocated to the contributor, remainder returned to each backer.',
  ],
  arbiter,
);
await reject('Settle', [t.ID, t.Digest, t.Evidence], owner, 'settlement unavailable');
await tx(
  'Resolve',
  [t.ID, t.Digest, 3333, 'Agree with the partial-delivery allocation.'],
  arbiter2,
);
const splitBefore = await balance(worker);
await tx('Settle', [t.ID, t.Digest, t.Evidence]);
assert((await balance(worker)) - splitBefore === 33330n, 'Rounded split mismatch');
await tx('Refund', [t.ID, t.Digest], owner);
await tx('Refund', [t.ID, t.Digest], backer);
await reject('Refund', [t.ID, t.Digest], owner, 'already claimed');
const split = await read(t.ID);
assert(split.Paid === '33330' && split.Refunded === '66673', 'Conservation failed');
t = await nextTask(50000, 'Cancelled funding campaign');
await tx('Fund', [t.ID, t.Digest, 12345], backer, { send: '12345ugnot' });
await reject('Cancel', [t.ID, t.Digest, true], backer, 'cancellation unavailable');
await tx('Cancel', [t.ID, t.Digest, true]);
await tx('Refund', [t.ID, t.Digest], backer);
if (chainId === 'dev') {
  const session = role('session');
  await key(
    [
      'maketx',
      'session',
      'create',
      '-remote',
      remote,
      '-chainid',
      'dev',
      '-pubkey',
      process.env.BAGLEY_SESSION_PUBKEY,
      '-expires-at',
      '1h',
      '-allow-paths',
      'vm/exec:' + realm,
      '-spend-limit',
      '5000000ugnot',
      '-gas-wanted',
      '150000000',
      '-gas-fee',
      '150000ugnot',
      '-broadcast',
      '-insecure-password-stdin',
      owner.key,
    ],
    process.env.BAGLEY_TEST_PASSWORD + '\n',
  );
  const delegated = await nextTask(20000, 'Delegated funding budget verification');
  await tx('Fund', [delegated.ID, delegated.Digest, 6000], session, {
    send: '6000ugnot',
    master: owner.address,
  });
  await tx('Fund', [delegated.ID, delegated.Digest, 4000], session, {
    send: '4000ugnot',
    master: owner.address,
  });
  await reject(
    'Fund',
    [delegated.ID, delegated.Digest, 1],
    session,
    'delegated funding cap exceeded',
    { send: '1ugnot', master: owner.address },
  );
  await reject(
    'SetProfile',
    ['Unauthorized delegated edit', ''],
    session,
    'session keys cannot perform privileged actions',
    { master: owner.address },
  );
  await tx('Cancel', [delegated.ID, delegated.Digest, true]);
  await tx('Refund', [delegated.ID, delegated.Digest]);
  const expireID = Number(await integer('Count()')) + 1,
    deadline = Number(await integer('Clock()')) + 10000;
  await tx('CreateMilestone', [
    project,
    1,
    'Expiry recovery verification',
    'Explicit deadline recovery test.',
    100,
    deadline,
    deadline + 10000,
    deadline + 20000,
  ]);
  const expireTask = await read(expireID);
  await reject('Expire', [expireID, expireTask.Digest], owner, 'deadline has not elapsed');
  for (let attempt = 0; attempt < 32 && Number(await integer('Clock()')) < deadline; attempt++) {
    await tx('SetProfile', ['Clock advancement verification', 'Controlled local expiry check.']);
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
  assert(
    Number(await integer('Clock()')) >= deadline,
    'Local block time did not advance to deadline',
  );
  await tx('Expire', [expireID, expireTask.Digest]);
  assert((await read(expireID)).State === 'cancelled', 'Expiry did not close work');
  events.push({
    check:
      'native delegated credential budget and privileged-action restrictions, signed expiry recovery',
  });
}
const accounting = await json(realm + '.AccountingJSON()');
assert(
  accounting.Liability === '0' &&
    BigInt(accounting.Deposited) === BigInt(accounting.Paid) + BigInt(accounting.Refunded),
  'Global escrow conservation failed',
);
const profile = await json(realm + '.ProfileJSON(address(' + JSON.stringify(worker.address) + '))');
assert(profile.Contributions === 2 && profile.Earned === '133330', 'Contributor history mismatch');
const result = {
  chainId,
  realm,
  project: await json(realm + '.ProjectJSON(' + project + ')'),
  settled,
  split,
  accounting,
  profile,
  events,
  receipt: parseString(
    (
      await query(
        (process.env.BAGLEY_MAINNET_REHEARSAL === '1'
          ? 'gno.land/r/moul/x/social/threads/v0'
          : 'gno.land/r/g1magld5ptgzaktqcexxq0pgq5lmdf0kz6re8hlv/x/social/threads/v0') +
          '.Render("thread/' +
          settled.Receipt +
          '")',
      )
    ).stdout,
  ),
  block: await (async () => {
    const r = await fetch(remote, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'block_results',
        params: { height: String(settled.ReceiptHeight) },
      }),
    });
    const value = await r.json();
    if (value.error) throw Error('Missing historical result');
    return value.result;
  })(),
};
if (process.env.BAGLEY_MAINNET_REHEARSAL === '1') {
  if (chainId !== 'dev' || remote !== 'http://127.0.0.1:26661')
    throw Error('Mainnet source rehearsal must remain local.');
  const { createHash } = await import('node:crypto');
  const manifest = await readFile('.bagley/mainnet/manifest.json');
  await writeFile(
    '.bagley/mainnet/rehearsal.json',
    JSON.stringify(
      {
        ...result,
        scope:
          'Isolated dev chain using the prepared mainnet source bundle and pinned mainnet Threads dependencies. No mainnet transactions.',
        mainnetTransactions: false,
        sourceManifestSHA256: createHash('sha256').update(manifest).digest('hex'),
        checks: events.length,
      },
      null,
      2,
    ) + '\n',
  );
}
if (process.env.BAGLEY_DEMO_NO_WRITE !== '1')
  await writeFile(
    'docs/evidence/work-' + chainId + '-demo.json',
    JSON.stringify(result, null, 2) + '\n',
  );
console.log(
  JSON.stringify({
    chainId,
    checks: events.length,
    settled: settled.ID,
    split: split.ID,
    accounting,
  }),
);
