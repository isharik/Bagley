export const MICRO = 1_000_000n;
export type Status = 'draft' | 'open' | 'ready' | 'executed' | 'cancelled' | 'expired';
export interface Agreement {
  id: string;
  title: string;
  description: string;
  sponsor: string;
  contributor: string;
  projectOwner: string;
  curator: string;
  project: string;
  role: string;
  amount: string;
  deadline: number;
  version: number;
  digest: string;
  createdAt: number;
  approvals: string[];
  funded: boolean;
  executed: boolean;
  cancelled: boolean;
  withdrawn: boolean;
  receiptHeight?: number;
  ready?: boolean;
  roleAuthorized?: boolean;
  publicationAuthorized?: boolean;
  projectVersion?: number;
  curatorEpoch?: number;
}
export interface NetworkConfig {
  chainId: string;
  rpc: string;
  realm: string;
  web: string;
  deployed: boolean;
}
export interface TimelineEvent {
  id: string;
  agreementId: string;
  kind: string;
  detail: string;
  at: number;
  hash?: string;
}
export function participants(a: Agreement) {
  return [...new Set([a.sponsor, a.projectOwner, a.curator])];
}
export function statusOf(a: Agreement, now = Date.now()): Status {
  if (a.executed) return 'executed';
  if (a.cancelled) return 'cancelled';
  if (a.deadline <= now) return 'expired';
  if (a.ready !== undefined) return a.ready ? 'ready' : 'open';
  if (a.funded && participants(a).every((p) => a.approvals.includes(p))) return 'ready';
  return 'open';
}
export function parseGnot(input: string): bigint {
  if (!/^(0|[1-9]\d{0,9})(\.\d{1,6})?$/.test(input))
    throw new Error('Use a positive amount with up to six decimal places.');
  const [whole, part = ''] = input.split('.');
  const value = BigInt(whole) * MICRO + BigInt(part.padEnd(6, '0'));
  if (value <= 0n || value > 1_000_000n * MICRO)
    throw new Error('Amount must be greater than 0 and at most 1,000,000 GNOT.');
  return value;
}
export function formatGnot(micro: string | bigint): string {
  const n = BigInt(micro);
  const tail = (n % MICRO).toString().padStart(6, '0').replace(/0+$/, '');
  return `${(n / MICRO).toLocaleString('en-US')}${tail ? '.' + tail : ''}`;
}
export function shortAddress(s: string) {
  return s.length > 19 ? `${s.slice(0, 9)}…${s.slice(-6)}` : s;
}
export function validAddress(s: string) {
  return /^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(s);
}
export function assertTerms(
  a: Pick<
    Agreement,
    | 'title'
    | 'description'
    | 'sponsor'
    | 'contributor'
    | 'projectOwner'
    | 'curator'
    | 'project'
    | 'role'
    | 'amount'
    | 'deadline'
  >,
  now = Date.now(),
) {
  if (!a.title.trim() || a.title.length > 80)
    throw new Error('Give the agreement a title of 1–80 characters.');
  if (a.description.length > 500) throw new Error('Keep the description within 500 characters.');
  if (!/^[a-z][a-z0-9_-]{2,39}$/.test(a.project))
    throw new Error(
      'Use a project ID of 3–40 lowercase letters, numbers, hyphens, or underscores.',
    );
  if (!['maintainer', 'reviewer', 'member'].includes(a.role))
    throw new Error('Choose a supported project role.');
  if (BigInt(a.amount) <= 0n || BigInt(a.amount) > 1_000_000n * MICRO)
    throw new Error('Amount is outside the supported range.');
  if (!Number.isFinite(a.deadline) || a.deadline <= now || a.deadline > now + 30 * 86400000)
    throw new Error('Expiry must be in the next 30 days.');
  for (const s of [a.sponsor, a.contributor, a.projectOwner, a.curator])
    if (!validAddress(s)) throw new Error('Enter a valid Gno address for every participant.');
  if (new Set([a.sponsor, a.projectOwner, a.curator]).size !== 3)
    throw new Error('Sponsor, project owner, and curator must be different addresses.');
}
export async function digestTerms(a: Agreement) {
  const input = JSON.stringify([
    'bagley/v1',
    a.id,
    a.version,
    a.title,
    a.description,
    a.sponsor,
    a.contributor,
    a.projectOwner,
    a.curator,
    a.project,
    a.role,
    a.amount,
    a.deadline,
  ]);
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return [...new Uint8Array(bytes)].map((n) => n.toString(16).padStart(2, '0')).join('');
}
/** Same byte-length-prefixed manifest as contracts/p/terms and coordinator.hash. */
export async function onchainDigest(
  a: Agreement,
  config: Pick<NetworkConfig, 'chainId' | 'realm'>,
) {
  const fields = [
    'bagley/v1',
    config.chainId,
    config.realm,
    a.id,
    String(a.version),
    a.title,
    a.description,
    a.sponsor,
    a.contributor,
    a.projectOwner,
    a.curator,
    a.project,
    a.role,
    a.amount,
    String(a.deadline),
    String(a.projectVersion),
    String(a.curatorEpoch),
  ];
  const encoder = new TextEncoder();
  const canonical = fields.map((s) => `${encoder.encode(s).length}:${s}`).join('');
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(canonical));
  return [...new Uint8Array(hash)].map((n) => n.toString(16).padStart(2, '0')).join('');
}
export function requireAction(
  a: Agreement,
  actor: string,
  action: 'approve' | 'revoke' | 'fund' | 'execute' | 'cancel' | 'withdraw',
  now = Date.now(),
) {
  const status = statusOf(a, now);
  if (action === 'withdraw') {
    if (actor !== a.sponsor) throw new Error('Only the sponsor can withdraw.');
    if (!a.funded || a.withdrawn || a.executed) throw new Error('There is no refundable deposit.');
    if (status !== 'cancelled' && status !== 'expired')
      throw new Error('Cancel the agreement or wait for expiry before withdrawing.');
    return;
  }
  if (status === 'executed' || status === 'cancelled' || status === 'expired')
    throw new Error(`This agreement is ${status}.`);
  if (action === 'approve' || action === 'revoke') {
    if (!participants(a).includes(actor))
      throw new Error('Only a named participant can change their approval.');
    if (action === 'approve' && a.approvals.includes(actor))
      throw new Error('You have already approved this version.');
    if (action === 'revoke' && !a.approvals.includes(actor))
      throw new Error('You have no approval to revoke.');
  }
  if (action === 'fund' && (actor !== a.sponsor || a.funded))
    throw new Error(
      a.funded
        ? 'The exact deposit is already funded.'
        : 'Only the named sponsor can fund this agreement.',
    );
  if (action === 'cancel' && actor !== a.sponsor)
    throw new Error('Only the sponsor can cancel this agreement.');
  if (action === 'execute' && status !== 'ready')
    throw new Error('All three approvals and the exact deposit are required.');
}
