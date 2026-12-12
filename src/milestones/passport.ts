import { selectedNetwork } from '../networks';
import { query, rpc } from '../client';
import type { NetworkConfig } from '../domain';
import { fetchEvidence } from './github';
import {
  MILESTONE_REALM,
  THREADS_REALM,
  projectFrom,
  verifyMilestone,
  type Milestone,
  type Project,
} from './model';

export const PASSPORT_SCHEMA = 'bagley/settlement-passport/v1';
export const MAX_PASSPORT_BYTES = 65536;
export const PASSPORT_NETWORK: NetworkConfig = {
  ...selectedNetwork,
  realm: MILESTONE_REALM,
  deployed: true,
};
export interface Passport {
  schema: typeof PASSPORT_SCHEMA;
  chainId: string;
  realm: typeof MILESTONE_REALM;
  threadsRealm: typeof THREADS_REALM;
  project: Project;
  milestone: Milestone;
  fingerprint: string;
}
export type CheckState = 'verified' | 'mismatch' | 'unavailable' | 'observed';
export interface PassportCheck {
  name: string;
  state: CheckState;
  detail: string;
}
export interface Verification {
  checkedAt: string;
  checks: PassportCheck[];
}

export function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  const object = value as Record<string, unknown>;
  return (
    '{' +
    Object.keys(object)
      .sort()
      .map((key) => JSON.stringify(key) + ':' + canonical(object[key]))
      .join(',') +
    '}'
  );
}
export async function fingerprint(value: unknown) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(value)));
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('');
}
function exactKeys(value: unknown, keys: string[]) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).sort().join(',') !== [...keys].sort().join(',')
  )
    throw new Error('Unsupported passport fields. Use a Bagley v1 settlement passport.');
}
const milestoneKeys = [
  'ID',
  'Project',
  'Issue',
  'Title',
  'Deliverable',
  'Sponsor',
  'Contributor',
  'Amount',
  'AcceptBy',
  'SubmitBy',
  'ReviewBy',
  'SettleBy',
  'Digest',
  'Funded',
  'Accepted',
  'PR',
  'Commit',
  'Evidence',
  'Revision',
  'Review',
  'ReviewNote',
  'SponsorCancel',
  'ContributorCancel',
  'Cancelled',
  'Refunded',
  'Receipt',
  'ReceiptHeight',
];
function requireSettlement(m: Milestone) {
  if (
    !m.Funded ||
    !m.Accepted ||
    m.Review !== 'accepted' ||
    !m.PR ||
    !m.Revision ||
    !m.Receipt ||
    !m.ReceiptHeight ||
    m.Cancelled ||
    m.Refunded ||
    !/^[1-9]\d{0,14}$/.test(String(m.ID))
  )
    throw new Error(
      'Only completed, approved settlements on the selected network can have a passport.',
    );
}
export async function createPassport(milestone: Milestone, project: Project): Promise<Passport> {
  exactKeys(project, ['RepositoryID', 'Repository', 'Reviewer']);
  exactKeys(milestone, milestoneKeys);
  projectFrom(project);
  await verifyMilestone(milestone, project);
  requireSettlement(milestone);
  const payload: Omit<Passport, 'fingerprint'> = {
    schema: PASSPORT_SCHEMA,
    chainId: selectedNetwork.chainId,
    realm: MILESTONE_REALM,
    threadsRealm: THREADS_REALM,
    project: { ...project },
    milestone: { ...milestone },
  };
  return { ...payload, fingerprint: await fingerprint(payload) };
}
export async function parsePassport(text: string): Promise<Passport> {
  if (new TextEncoder().encode(text).length > MAX_PASSPORT_BYTES)
    throw new Error('Passport exceeds the 64 KiB limit.');
  let value: Passport;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Choose a valid JSON settlement passport.');
  }
  exactKeys(value, [
    'schema',
    'chainId',
    'realm',
    'threadsRealm',
    'project',
    'milestone',
    'fingerprint',
  ]);
  if (
    value.schema !== PASSPORT_SCHEMA ||
    value.chainId !== selectedNetwork.chainId ||
    value.realm !== MILESTONE_REALM ||
    value.threadsRealm !== THREADS_REALM
  )
    throw new Error('This passport is not for the selected Bagley network and deployment.');
  const checked = await createPassport(value.milestone, value.project);
  if (value.fingerprint !== checked.fingerprint)
    throw new Error('Passport fingerprint mismatch. The file has changed.');
  return checked;
}
export async function loadPassport(id: number, signal?: AbortSignal): Promise<Passport> {
  if (!Number.isSafeInteger(id) || !/^[1-9]\d{0,14}$/.test(String(id)))
    throw new Error('Invalid milestone number.');
  const status = await rpc(PASSPORT_NETWORK, 'status', {}, signal);
  if (status.node_info?.network !== selectedNetwork.chainId)
    throw new Error('The public RPC returned a different network.');
  const m = JSON.parse(await query(PASSPORT_NETWORK, `${MILESTONE_REALM}.GetJSON(${id})`, signal));
  if (m?.ID !== id || !Number.isSafeInteger(m.Project) || m.Project < 1)
    throw new Error('Unexpected milestone identity.');
  const p = projectFrom(
    JSON.parse(
      await query(PASSPORT_NETWORK, `${MILESTONE_REALM}.ProjectJSON(${m.Project})`, signal),
    ),
  );
  return createPassport(m, p);
}

interface ChainEvent {
  '@type': string;
  type?: string;
  pkg_path?: string;
  attrs?: { key: string; value: string }[];
  from?: string;
  to?: string;
  coins?: string;
}
function attributes(event: ChainEvent, expected: Record<string, string>) {
  if (
    !Array.isArray(event.attrs) ||
    new Set(event.attrs.map((a) => a.key)).size !== event.attrs.length
  )
    return false;
  return Object.entries(expected).every(([key, value]) =>
    event.attrs!.some((a) => a.key === key && a.value === value),
  );
}
// All three events must belong to the SAME successful transaction result.
export function settlementMatches(result: unknown, passport: Passport): boolean {
  const block = result as {
    height?: string;
    results?: {
      deliver_tx?: { ResponseBase?: { Error?: unknown; Events?: ChainEvent[] }; code?: number }[];
    };
  };
  const m = passport.milestone;
  if (block?.height !== String(m.ReceiptHeight) || !Array.isArray(block.results?.deliver_tx))
    return false;
  return block.results.deliver_tx.some((tx) => {
    if (
      !tx.ResponseBase ||
      tx.ResponseBase.Error ||
      tx.code ||
      !Array.isArray(tx.ResponseBase.Events)
    )
      return false;
    const events = tx.ResponseBase.Events;
    const settled = events.some(
      (e) =>
        e['@type'] === '/tm.Event' &&
        e.type === 'MilestoneSettled' &&
        e.pkg_path === MILESTONE_REALM &&
        attributes(e, {
          id: String(m.ID),
          digest: m.Digest,
          evidence: m.Evidence,
          receipt: String(m.Receipt),
        }),
    );
    return (
      settled &&
      events.some(
        (payment) =>
          payment['@type'] === '/bank.TransferEvent' &&
          payment.to === m.Contributor &&
          payment.coins === `${m.Amount}ugnot` &&
          events.some(
            (e) =>
              e['@type'] === '/tm.Event' &&
              e.type === 'Post' &&
              e.pkg_path === THREADS_REALM &&
              attributes(e, {
                id: String(m.Receipt),
                page: `${MILESTONE_REALM}/${m.ID}`,
                author: payment.from ?? '',
              }),
          ),
      )
    );
  });
}
export function receiptMatches(rendered: string, passport: Passport) {
  const m = passport.milestone;
  const body = `Bagley settled milestone ${m.ID}. Evidence: https://github.com/${passport.project.Repository}/pull/${m.PR} at ${m.Commit}`;
  // Only the original post body is inspected; a later reply cannot supply a match.
  const original = rendered.split(/\r?\n/).find((line) => line.startsWith('> '));
  return (
    rendered.startsWith(`# Thread #${m.Receipt}\n`) &&
    original?.slice(2).replace(/\\([\\`*_{}\[\]()#+\-.!>|~])/g, '$1') === body
  );
}
export async function verifyPassport(
  passport: Passport,
  signal?: AbortSignal,
): Promise<Verification> {
  // Revalidate even when called directly rather than through the file importer.
  await parsePassport(JSON.stringify(passport));
  const m = passport.milestone;
  const checks: PassportCheck[] = [];
  let live: Passport | undefined;
  try {
    live = await loadPassport(m.ID, signal);
    const sameTerms =
      live.milestone.Digest === m.Digest && canonical(live.project) === canonical(passport.project);
    checks.push({
      name: 'Funded terms',
      state: sameTerms ? 'verified' : 'mismatch',
      detail: sameTerms
        ? 'Repository, participants, deliverable, amount and deadlines match the live terms digest.'
        : 'The imported terms or reviewer differ from the live milestone.',
    });
    const sameRevision =
      live.milestone.Evidence === m.Evidence && live.milestone.Review === 'accepted';
    checks.push({
      name: 'Approved revision',
      state: sameRevision ? 'verified' : 'mismatch',
      detail: sameRevision
        ? `Reviewer acceptance matches submission revision ${m.Revision} and commit ${m.Commit}.`
        : 'The submitted revision differs from the accepted chain record.',
    });
    checks.push({
      name: 'Settlement record',
      state: canonical(live.milestone) === canonical(m) ? 'verified' : 'mismatch',
      detail:
        canonical(live.milestone) === canonical(m)
          ? `The completed milestone, recipient, amount, receipt and block ${m.ReceiptHeight} match.`
          : 'The imported milestone differs from the live settlement record.',
    });
  } catch {
    for (const name of ['Funded terms', 'Approved revision', 'Settlement record'])
      checks.push({
        name,
        state: 'unavailable',
        detail:
          'Could not validate the live record on the selected network. No verification is assumed.',
      });
  }
  // Do not trust block heights or receipt IDs supplied only by an imported file.
  if (live && live.fingerprint === passport.fingerprint) {
    const results = await Promise.allSettled([
      rpc(PASSPORT_NETWORK, 'block_results', { height: String(m.ReceiptHeight) }, signal),
      query(PASSPORT_NETWORK, `${THREADS_REALM}.Render("thread/${m.Receipt}")`, signal),
    ]);
    const [block, receipt] = results;
    checks.push({
      name: 'Atomic payout and publication',
      state:
        block.status === 'rejected'
          ? 'unavailable'
          : settlementMatches(block.value, passport)
            ? 'verified'
            : 'mismatch',
      detail:
        block.status === 'rejected'
          ? 'Historical block results are unavailable from the public RPC.'
          : 'Checks the exact ugnot transfer, Threads Post and MilestoneSettled events within one successful transaction.',
    });
    checks.push({
      name: 'Independent Threads receipt',
      state:
        receipt.status === 'rejected'
          ? 'unavailable'
          : receiptMatches(receipt.value, passport)
            ? 'verified'
            : 'mismatch',
      detail:
        receipt.status === 'rejected'
          ? 'The external Threads realm could not be read.'
          : 'Checks the original external post against the approved repository, PR and exact commit.',
    });
  } else {
    for (const name of ['Atomic payout and publication', 'Independent Threads receipt'])
      checks.push({
        name,
        state: live ? 'mismatch' : 'unavailable',
        detail:
          'Requires a passport that matches the live settlement before checking external evidence.',
      });
  }
  try {
    const current = await fetchEvidence(
      `https://github.com/${passport.project.Repository}/pull/${m.PR}`,
      'pull',
      true,
    );
    checks.push({
      name: 'GitHub now',
      state: 'observed',
      detail: `PR is ${current.state}. ${current.commit === m.Commit ? 'The current head matches the approved commit.' : 'The current head differs from the approved commit; the historical approval is unchanged.'} This is current metadata, not a chain verdict on code quality.`,
    });
  } catch {
    checks.push({
      name: 'GitHub now',
      state: 'unavailable',
      detail:
        'Current GitHub metadata is unavailable or rate-limited. Historical settlement checks remain separate.',
    });
  }
  return { checkedAt: new Date().toISOString(), checks };
}

export function passportUrl(id: number) {
  const url = new URL(location.href);
  url.search = '';
  url.searchParams.set('network', selectedNetwork.chainId === 'gnoland-1' ? 'mainnet' : 'onyx');
  url.hash = `/passport/${id}`;
  return url.href;
}
