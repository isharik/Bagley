// Controlled, explicitly labeled public testnet records for inspection.
import { call, query, json, evidence, chainId } from './chain.mjs';
import { writeFile } from 'node:fs/promises';
const realm = 'gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1';
if (chainId !== 'onyx-1') throw Error('Onyx testnet only');
const count = Number((await query(realm + '.Count()')).stdout.match(/\((\d+) int64\)/)?.[1]);
if (count < 3 || count > 6)
  throw Error('Expected the controlled verification baseline; refusing unrelated records.');
const owner = process.env.BAGLEY_SPONSOR,
  worker = process.env.BAGLEY_CURATOR,
  backer = process.env.BAGLEY_BACKER2,
  reviewer = process.env.BAGLEY_OWNER;
const events = [];
const tx = async (fn, args, signer = owner, options = {}) => {
  const r = evidence(await call(realm, fn, args, signer, options));
  if (!r.hash || !r.height) throw Error('Missing transaction');
  events.push({ fn, ...r });
  console.log(fn, r.height);
};
const gh = await (
  await fetch('https://api.github.com/repos/gnolang/gno/pulls/6569', {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(15000),
  })
).json();
if (!/^[a-f0-9]{40}$/.test(gh.head?.sha ?? '')) throw Error('No public PR evidence');
const read = (id) => json(realm + '.GetJSON(' + id + ')');
const now = Date.now();
for (const [id, title] of [
  [4, 'Open funding · protocol verification'],
  [5, 'Review pending · exact-commit verification'],
  [6, 'Arbitration pending · split-allocation verification'],
]) {
  if (id > count)
    await tx('CreateMilestone', [
      1,
      6570,
      title,
      'Controlled testnet workflow example using public GitHub metadata. These are protocol verification records, not a commissioned GitHub task or independent adoption.',
      100000,
      now + 30 * 86400000,
      now + 35 * 86400000,
      now + 40 * 86400000,
    ]);
  let t = await read(id),
    a = [id, t.Digest];
  if (t.Title !== title || t.Project !== 1) throw Error('Unexpected showcase record');
  if (!t.Backers.some((b) => b.Who === process.env.BAGLEY_SPONSOR_ADDRESS))
    await tx('Fund', [...a, 60000], owner, { send: '60000ugnot' });
  if (id !== 4 && !t.Backers.some((b) => b.Who === process.env.BAGLEY_BACKER2_ADDRESS))
    await tx('Fund', [...a, 40000], backer, { send: '40000ugnot' });
  if (!t.Applications.some((a) => a.Who === process.env.BAGLEY_CURATOR_ADDRESS))
    await tx(
      'Apply',
      [...a, 'Controlled verification: I consent to the published fixed policy and criteria.'],
      worker,
    );
  if (id !== 4) {
    if (!t.Worker) await tx('Assign', [...a, process.env.BAGLEY_CURATOR_ADDRESS]);
    t = await read(id);
    if (!t.PR) await tx('Submit', [...a, 6569, gh.head.sha], worker);
    t = await read(id);
  }
  if (id === 5 && !t.Votes.length)
    await tx(
      'Review',
      [...a, t.Evidence, true, 'First of two required reviewer decisions.'],
      reviewer,
    );
  if (id === 6) {
    if (t.State !== 'disputed')
      await tx(
        'Dispute',
        [...a, 'Controlled partial-delivery dispute; waiting for matching council votes.'],
        worker,
      );
    t = await read(id);
    if (!t.Decisions.length)
      await tx(
        'Resolve',
        [...a, 5000, 'Controlled 50% proposed allocation; another matching vote is required.'],
        process.env.BAGLEY_ARBITER,
      );
  }
}
await writeFile(
  'docs/evidence/work-showcase.json',
  JSON.stringify(
    {
      chainId,
      controlled: true,
      events,
      tasks: await Promise.all([4, 5, 6].map(read)),
      accounting: await json(realm + '.AccountingJSON()'),
    },
    null,
    2,
  ) + '\n',
);
