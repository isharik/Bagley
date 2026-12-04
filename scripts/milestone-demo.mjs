import { readFile, writeFile } from 'node:fs/promises';
import { call, chainId, evidence, json, query } from './chain.mjs';

const realm = 'gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/milestones/v1';
const contributor =
  process.env.BAGLEY_CURATOR_ADDRESS ?? 'g159xvrqxrcd5umkj48u02d60k3ngjepha7ll8lq';
const sponsor = process.env.BAGLEY_SPONSOR ?? 'bagley-sponsor';
const reviewer = process.env.BAGLEY_OWNER ?? 'bagley-owner';
const worker = process.env.BAGLEY_CURATOR ?? 'bagley-curator';
const amount = '100000';
const events = [];

async function tx(fn, args, signer, options) {
  const result = await call(realm, fn, args, signer, options);
  const receipt = evidence(result);
  if (!receipt.hash || !receipt.height) throw new Error('Transaction missing a confirmed receipt.');
  events.push({ fn, ...receipt });
  console.log(fn, receipt.height);
  return result;
}

async function readInteger(expression) {
  const result = await query(realm + '.' + expression);
  const value = result.stdout.match(/data: \((\d+) /)?.[1];
  if (value === undefined) throw new Error('Missing integer from realm.');
  return value;
}

async function external(path) {
  const res = await fetch('https://api.github.com/repos/gnolang/gno/' + path, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error('GitHub evidence could not be read.');
  return res.json();
}

async function records() {
  if (process.env.BAGLEY_DEMO_USE_SNAPSHOT === '1' && chainId === 'dev') {
    const snap = JSON.parse(await readFile('docs/evidence/milestone-dev-demo.json', 'utf8'));
    return [
      { number: snap.milestone.Issue, html_url: snap.issue },
      {
        number: snap.milestone.PR,
        html_url: snap.pull,
        head: { sha: snap.commit },
        base: { repo: { id: snap.project.RepositoryID, full_name: snap.project.Repository } },
      },
    ];
  }
  return Promise.all([external('issues/6570'), external('pulls/6569')]);
}
async function mustReject(fn, args, actor, message, options) {
  try {
    await call(realm, fn, args, actor, options);
  } catch (error) {
    if (!String(error).includes(message)) throw error;
    events.push({ check: fn + ' rejected: ' + message });
    return;
  }
  throw new Error(fn + ' unexpectedly succeeded.');
}

const [issue, pr] = await records();
const prior = await json(realm + '.ProjectsJSON()');
const project = String(Math.max(0, ...Object.keys(prior).map(Number)) + 1);
await tx('RegisterProject', [String(pr.base.repo.id), pr.base.repo.full_name], reviewer);
const next = String(Number(await readInteger('Count()')) + 1);
const deadline = Date.now();
const day = 86400000;
const createArgs = [
  project,
  issue.number,
  'Documentation review walkthrough',
  'Testnet walkthrough using real public GitHub records as sample evidence. No repository affiliation or assignment is implied.',
  contributor,
  amount,
  deadline + day,
  deadline + 2 * day,
  deadline + 3 * day,
  deadline + 4 * day,
];
await tx('Create', createArgs, sponsor);
const fetchMilestone = () => json(realm + '.GetJSON(' + next + ')');
let m = await fetchMilestone();
if (m.Contributor !== contributor || m.Project !== Number(project))
  throw new Error('Unexpected milestone ID.');
const digest = m.Digest;
await mustReject('Fund', [next, digest], reviewer, 'funding is unavailable', {
  send: amount + 'ugnot',
});
await mustReject('Fund', [next, digest], sponsor, 'send the exact deposit', { send: '1ugnot' });
await tx('Fund', [next, digest], sponsor, { send: amount + 'ugnot' });
await tx('Accept', [next, digest], worker);
await tx('Submit', [next, digest, pr.number, pr.head.sha], worker);
m = await fetchMilestone();
const previousEvidence = m.Evidence;
await mustReject(
  'Review',
  [next, digest, previousEvidence, 'true', ''],
  sponsor,
  'review is unavailable',
);
await tx(
  'Review',
  [next, digest, previousEvidence, 'false', 'Please resubmit the reviewed snapshot for this test.'],
  reviewer,
);
await tx('Submit', [next, digest, pr.number, pr.head.sha], worker);
m = await fetchMilestone();
try {
  await tx('Review', [next, digest, previousEvidence, 'true', ''], reviewer);
  throw new Error('Stale evidence was accepted.');
} catch (error) {
  if (!String(error).includes('evidence changed')) throw error;
  events.push({ check: 'stale evidence rejected' });
}
await tx(
  'Review',
  [next, digest, m.Evidence, 'true', 'Accepted for this testnet walkthrough.'],
  reviewer,
);
const before = await readInteger('Balance(address(' + JSON.stringify(contributor) + '))');
await tx('Settle', [next, digest, m.Evidence], sponsor);
const after = await readInteger('Balance(address(' + JSON.stringify(contributor) + '))');
m = await fetchMilestone();
if (
  BigInt(after) - BigInt(before) !== BigInt(amount) ||
  m.Receipt <= 0 ||
  (await readInteger('DiscussionCount(' + next + ')')) !== '1'
)
  throw new Error('Settlement postconditions failed.');
try {
  await tx('Settle', [next, digest, m.Evidence], sponsor);
  throw new Error('Replay succeeded.');
} catch (error) {
  if (!String(error).includes('milestone is closed')) throw error;
  events.push({ check: 'replay rejected' });
}
if (chainId === 'dev') {
  const refundId = String(Number(await readInteger('Count()')) + 1);
  await tx(
    'Create',
    [...createArgs.slice(0, 2), 'Mutual cancellation test', ...createArgs.slice(3)],
    sponsor,
  );
  const getRefund = () => json(realm + '.GetJSON(' + refundId + ')');
  const refund = await getRefund();
  const args = [refundId, refund.Digest];
  await tx('Fund', args, sponsor, { send: amount + 'ugnot' });
  await tx('Accept', args, worker);
  await tx('Cancel', [...args, 'true'], sponsor);
  await mustReject('Refund', args, sponsor, 'refund is unavailable');
  await tx('Cancel', [...args, 'true'], worker);
  await tx('Refund', args, sponsor);
  if (!(await getRefund()).Refunded) throw new Error('Mutual cancellation did not refund.');
  await mustReject('Refund', args, sponsor, 'refund is unavailable');
}
if (process.env.BAGLEY_DEMO_NO_WRITE !== '1')
  await writeFile(
    'docs/evidence/milestone-' + chainId + '-demo.json',
    JSON.stringify(
      {
        chainId,
        realm,
        project: await json(realm + '.ProjectJSON(' + project + ')'),
        issue: issue.html_url,
        pull: pr.html_url,
        commit: pr.head.sha,
        before,
        after,
        milestone: m,
        events,
      },
      null,
      2,
    ) + '\n',
  );
