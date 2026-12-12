import { query, rpc } from '../client';
import {
  canonical,
  fingerprint,
  type PassportCheck,
  type Verification,
} from '../milestones/passport';
import { THREADS_REALM } from '../milestones/model';
import { fetchEvidence } from '../milestones/github';
import { checkNetwork, network, task as readTask } from './client';
import { WORK_REALM, verifyProject, verifyTask, type WorkProject, type WorkTask } from './model';

function pick<T, K extends keyof T>(source: T, keys: readonly K[]): Pick<T, K> {
  return Object.fromEntries(keys.map((key) => [key, source[key]])) as Pick<T, K>;
}
function snapshot(t: WorkTask, p: WorkProject) {
  const policy = pick(p, [
    'ID',
    'Owner',
    'RepositoryID',
    'Repository',
    'Title',
    'Digest',
    'Reviewers',
    'Quorum',
    'Arbiters',
    'ArbiterQuorum',
    'SessionCap',
  ] as const);
  const record = pick(t, [
    'ID',
    'Project',
    'Issue',
    'Title',
    'Deliverable',
    'Digest',
    'Target',
    'Funded',
    'WorkBy',
    'ReviewBy',
    'ResolveBy',
    'Worker',
    'State',
    'PR',
    'Revision',
    'Commit',
    'Evidence',
    'Dispute',
    'Resolution',
    'BasisPoints',
    'Paid',
    'Receipt',
    'ReceiptHeight',
    'Votes',
    'Decisions',
  ] as const);
  return {
    schema: 'bagley/work-passport/v1' as const,
    chainId: network.chainId,
    realm: WORK_REALM,
    threadsRealm: THREADS_REALM,
    project: policy,
    settlement: { ...record, Backers: t.Backers.map(({ Who, Amount }) => ({ Who, Amount })) },
  };
}
export type WorkPassport = ReturnType<typeof snapshot> & { fingerprint: string };
export async function createWorkPassport(t: WorkTask, p: WorkProject): Promise<WorkPassport> {
  await verifyProject(p);
  await verifyTask(t, p);
  if (t.State !== 'settled')
    throw Error('A passport requires a completed settlement on the selected network.');
  const data = snapshot(t, p);
  return { ...data, fingerprint: await fingerprint(data) };
}
export async function parseWorkPassport(source: string): Promise<WorkPassport> {
  if (new TextEncoder().encode(source).length > 65536) throw Error('The passport exceeds 64 KiB.');
  let raw: WorkPassport;
  try {
    raw = JSON.parse(source);
  } catch {
    throw Error('Choose a JSON contribution passport.');
  }
  if (
    !raw ||
    raw.schema !== 'bagley/work-passport/v1' ||
    raw.chainId !== network.chainId ||
    raw.realm !== WORK_REALM ||
    raw.threadsRealm !== THREADS_REALM
  )
    throw Error(
      'This passport belongs to a different network or unsupported Bagley deployment. Select its network before importing.',
    );
  const p = await verifyProject({ ...raw.project, Tasks: [] });
  if (!Array.isArray(raw.settlement?.Backers)) throw Error('Missing backing ledger.');
  const t = await verifyTask(
    {
      ...raw.settlement,
      Applications: [],
      Backers: raw.settlement.Backers.map((b) => ({ ...b, Claimed: false })),
      OwnerCancel: false,
      WorkerCancel: false,
      Rating: 0,
      RatingNote: '',
      Refunded: '0',
    },
    p,
  );
  const checked = await createWorkPassport(t, p);
  if (canonical(checked) !== canonical(raw))
    throw Error('Passport fingerprint or schema mismatch. The file may have changed.');
  return checked;
}
interface Event {
  '@type': string;
  type?: string;
  pkg_path?: string;
  attrs?: { key: string; value: string }[];
  from?: string;
  to?: string;
  coins?: string;
}
function attrs(e: Event, values: Record<string, string>) {
  return (
    Array.isArray(e.attrs) &&
    new Set(e.attrs.map((a) => a.key)).size === e.attrs.length &&
    Object.entries(values).every(([k, v]) => e.attrs!.some((a) => a.key === k && a.value === v))
  );
}
export function atomicWorkMatches(
  raw: unknown,
  passport: Pick<WorkPassport, 'project' | 'settlement'>,
) {
  const t = passport.settlement,
    b = raw as {
      height?: string;
      results?: {
        deliver_tx?: { ResponseBase?: { Error?: unknown; Events?: Event[] }; code?: number }[];
      };
    };
  return (
    b?.height === String(t.ReceiptHeight) &&
    Array.isArray(b.results?.deliver_tx) &&
    b.results.deliver_tx.some((tx) => {
      const events = tx.ResponseBase?.Events;
      if (tx.ResponseBase?.Error || tx.code || !Array.isArray(events)) return false;
      const settled = events.some(
        (e) =>
          e['@type'] === '/tm.Event' &&
          e.type === 'WorkSettled' &&
          e.pkg_path === WORK_REALM &&
          attrs(e, {
            id: String(t.ID),
            digest: t.Digest,
            evidence: t.Evidence,
            receipt: String(t.Receipt),
            paid: t.Paid,
            bps: String(t.BasisPoints),
          }),
      );
      const posts = events.filter(
        (e) =>
          e['@type'] === '/tm.Event' &&
          e.type === 'Post' &&
          e.pkg_path === THREADS_REALM &&
          attrs(e, { id: String(t.Receipt), page: WORK_REALM + '/' + t.ID }),
      );
      return (
        settled &&
        posts.some(
          (post) =>
            t.Paid === '0' ||
            events.some(
              (payment) =>
                payment['@type'] === '/bank.TransferEvent' &&
                payment.to === t.Worker &&
                payment.coins === t.Paid + 'ugnot' &&
                attrs(post, { author: payment.from ?? '' }),
            ),
        )
      );
    })
  );
}
export function workReceiptMatches(
  rendered: string,
  p: Pick<WorkPassport, 'project' | 'settlement'>,
) {
  const t = p.settlement,
    body = `Bagley work ${t.ID}. Commit: https://github.com/${p.project.Repository}/commit/${t.Commit}. Payout: ${t.Paid}ugnot. Outcome: ${t.BasisPoints}bps.`;
  const original = rendered.split(/\r?\n/).find((line) => line.startsWith('> '));
  return (
    rendered.startsWith(`# Thread #${t.Receipt}\n`) &&
    original?.slice(2).replace(/\\([\\`*_{}\[\]()#+\-.!>|~])/g, '$1') === body
  );
}
export async function verifyWorkPassport(p: WorkPassport): Promise<Verification> {
  await parseWorkPassport(JSON.stringify(p));
  const checks: PassportCheck[] = [];
  const names = ['Funded project terms', 'Revision and decision quorum', 'Completed settlement'];
  let matches = false;
  try {
    await checkNetwork();
    const live = await readTask(p.settlement.ID),
      current = await createWorkPassport(live.task, live.project);
    matches = current.fingerprint === p.fingerprint;
    for (const name of names)
      checks.push({
        name,
        state: matches ? 'verified' : 'mismatch',
        detail: matches
          ? 'The immutable project policy, funding shares, exact revision and completed allocation match the public record.'
          : 'The bundle disagrees with the public settlement record.',
      });
  } catch {
    for (const name of names)
      checks.push({
        name,
        state: 'unavailable',
        detail:
          'Could not validate the current record on the selected network. No success is assumed.',
      });
  }
  if (matches) {
    const [block, receipt] = await Promise.allSettled([
      rpc(network, 'block_results', { height: String(p.settlement.ReceiptHeight) }),
      query(network, `${THREADS_REALM}.Render("thread/${p.settlement.Receipt}")`),
    ]);
    checks.push({
      name: 'Atomic payout and publication',
      state:
        block.status === 'rejected'
          ? 'unavailable'
          : atomicWorkMatches(block.value, p)
            ? 'verified'
            : 'mismatch',
      detail:
        block.status === 'rejected'
          ? 'Historical transaction results are unavailable.'
          : 'Checks the declared allocation, exact transfer when nonzero, external Post and WorkSettled event in one successful transaction.',
    });
    checks.push({
      name: 'Independent Threads receipt',
      state:
        receipt.status === 'rejected'
          ? 'unavailable'
          : workReceiptMatches(receipt.value, p)
            ? 'verified'
            : 'mismatch',
      detail:
        receipt.status === 'rejected'
          ? 'Could not read the original external post.'
          : 'The original post names the expected commit, payout and allocation. Replies cannot substitute for it.',
    });
  } else
    for (const name of ['Atomic payout and publication', 'Independent Threads receipt'])
      checks.push({
        name,
        state: checks[0].state === 'mismatch' ? 'mismatch' : 'unavailable',
        detail: 'Requires a matching live settlement before checking imported references.',
      });
  try {
    const current = await fetchEvidence(
      `https://github.com/${p.project.Repository}/pull/${p.settlement.PR}`,
      'pull',
      true,
    );
    checks.push({
      name: 'GitHub now',
      state: 'observed',
      detail: `PR ${current.state}. ${current.repositoryID === p.project.RepositoryID && current.commit === p.settlement.Commit ? 'Repository identity and current head match.' : 'Current metadata differs from the historical revision.'} This observation does not rewrite the settlement.`,
    });
  } catch {
    checks.push({
      name: 'GitHub now',
      state: 'unavailable',
      detail: 'Current GitHub metadata could not be read. Historical checks remain separate.',
    });
  }
  return { checkedAt: new Date().toISOString(), checks };
}
