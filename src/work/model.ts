import { selectedNetwork } from '../networks';
import { validAddress } from '../domain';
import { digest, repoPattern, commitPattern } from '../milestones/model';
export const WORK_REALM = 'gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1';
export interface WorkProject {
  ID: number;
  Owner: string;
  RepositoryID: string;
  Repository: string;
  Title: string;
  Digest: string;
  Reviewers: string[];
  Quorum: number;
  Arbiters: string[];
  ArbiterQuorum: number;
  SessionCap: string;
  Tasks: number[];
}
export interface Application {
  Who: string;
  Pitch: string;
}
export interface Backing {
  Who: string;
  Amount: string;
  Claimed: boolean;
}
export interface Vote {
  Who: string;
  Accept: boolean;
  Note: string;
}
export interface Decision {
  Who: string;
  BasisPoints: number;
  Note: string;
}
export interface WorkTask {
  ID: number;
  Project: number;
  Issue: number;
  Title: string;
  Deliverable: string;
  Digest: string;
  Target: string;
  Funded: string;
  WorkBy: number;
  ReviewBy: number;
  ResolveBy: number;
  Worker: string;
  Applications: Application[];
  Backers: Backing[];
  Votes: Vote[];
  Decisions: Decision[];
  State:
    | 'open'
    | 'assigned'
    | 'submitted'
    | 'changes'
    | 'approved'
    | 'disputed'
    | 'resolved'
    | 'settled'
    | 'cancelled';
  PR: number;
  Revision: number;
  Commit: string;
  Evidence: string;
  Dispute: string;
  Resolution: string;
  BasisPoints: number;
  Paid: string;
  Refunded: string;
  Receipt: number;
  ReceiptHeight: number;
  OwnerCancel: boolean;
  WorkerCancel: boolean;
  Rating: number;
  RatingNote: string;
}
export interface WorkProfile {
  Address: string;
  Name: string;
  Bio: string;
  Earned: string;
  Contributions: number;
  Funded: string;
  Refunds: string;
  RatingTotal: number;
  RatingCount: number;
  Recent: number[];
}
const bytes = (s: string) => new TextEncoder().encode(s).length;
export const integer = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
const text = (v: unknown, limit: number): v is string => typeof v === 'string' && bytes(v) <= limit;
const coins = (v: unknown, limit = 1_000_000_000_000n): v is string =>
  typeof v === 'string' && /^(0|[1-9]\d{0,15})$/.test(v) && BigInt(v) <= limit;
const hash = (v: unknown): v is string => typeof v === 'string' && /^[a-f\d]{64}$/.test(v);
const addresses = (v: unknown): v is string[] =>
  Array.isArray(v) &&
  v.length > 0 &&
  v.length <= 5 &&
  v.every((a) => typeof a === 'string' && validAddress(a)) &&
  new Set(v).size === v.length;
function requireValue(ok: unknown, message = 'The public record is invalid.'): asserts ok {
  if (!ok) throw Error(message);
}
export async function verifyProject(
  raw: unknown,
  chainId = selectedNetwork.chainId,
): Promise<WorkProject> {
  const p = raw as WorkProject;
  requireValue(
    p &&
      integer(p.ID) &&
      p.ID > 0 &&
      typeof p.Owner === 'string' &&
      validAddress(p.Owner) &&
      text(p.Repository, 140) &&
      repoPattern.test(p.Repository) &&
      !p.Repository.split('/').some((s) => s === '.' || s === '..') &&
      typeof p.RepositoryID === 'string' &&
      /^[1-9]\d{0,19}$/.test(p.RepositoryID) &&
      text(p.Title, 100) &&
      p.Title.trim() &&
      addresses(p.Reviewers) &&
      addresses(p.Arbiters) &&
      p.Arbiters.every((a) => a !== p.Owner && !p.Reviewers.includes(a)) &&
      integer(p.Quorum) &&
      p.Quorum > 0 &&
      p.Quorum <= p.Reviewers.length &&
      integer(p.ArbiterQuorum) &&
      p.ArbiterQuorum > 0 &&
      p.ArbiterQuorum <= p.Arbiters.length &&
      coins(p.SessionCap) &&
      Array.isArray(p.Tasks) &&
      p.Tasks.length <= 20 &&
      p.Tasks.every((id) => integer(id) && id > 0) &&
      new Set(p.Tasks).size === p.Tasks.length,
  );
  requireValue(
    hash(p.Digest) &&
      p.Digest ===
        (await digest([
          'bagley/work/project/v1',
          chainId,
          WORK_REALM,
          p.ID,
          p.Owner,
          p.RepositoryID,
          p.Repository,
          p.Title,
          p.Reviewers.join(','),
          p.Quorum,
          p.Arbiters.join(','),
          p.ArbiterQuorum,
          p.SessionCap,
        ])),
    'Project policy does not match its on-chain digest.',
  );
  return p;
}
export async function verifyTask(
  raw: unknown,
  p: WorkProject,
  chainId = selectedNetwork.chainId,
): Promise<WorkTask> {
  const t = raw as WorkTask;
  requireValue(
    t &&
      [
        t.ID,
        t.Project,
        t.Issue,
        t.WorkBy,
        t.ReviewBy,
        t.ResolveBy,
        t.PR,
        t.Revision,
        t.BasisPoints,
        t.Receipt,
        t.ReceiptHeight,
        t.Rating,
      ].every(integer) &&
      t.ID > 0 &&
      t.Project === p.ID &&
      t.Issue > 0 &&
      t.Issue <= 9_999_999_999 &&
      text(t.Title, 100) &&
      text(t.Deliverable, 800) &&
      text(t.Dispute, 600) &&
      text(t.Resolution, 600) &&
      text(t.RatingNote, 400) &&
      coins(t.Target) &&
      BigInt(t.Target) > 0n &&
      coins(t.Funded) &&
      BigInt(t.Funded) <= BigInt(t.Target) &&
      coins(t.Paid) &&
      coins(t.Refunded) &&
      t.BasisPoints <= 10000 &&
      t.Rating <= 5 &&
      typeof t.OwnerCancel === 'boolean' &&
      typeof t.WorkerCancel === 'boolean' &&
      typeof t.Worker === 'string' &&
      (!t.Worker || validAddress(t.Worker)) &&
      [
        'open',
        'assigned',
        'submitted',
        'changes',
        'approved',
        'disputed',
        'resolved',
        'settled',
        'cancelled',
      ].includes(t.State) &&
      t.WorkBy < t.ReviewBy &&
      t.ReviewBy < t.ResolveBy,
  );
  requireValue(
    Array.isArray(t.Applications) &&
      t.Applications.length <= 16 &&
      t.Applications.every(
        (a) => typeof a.Who === 'string' && validAddress(a.Who) && text(a.Pitch, 400),
      ) &&
      new Set(t.Applications.map((a) => a.Who)).size === t.Applications.length,
  );
  requireValue(
    Array.isArray(t.Backers) &&
      t.Backers.length <= 16 &&
      t.Backers.every(
        (b) =>
          typeof b.Who === 'string' &&
          validAddress(b.Who) &&
          coins(b.Amount) &&
          BigInt(b.Amount) > 0n &&
          typeof b.Claimed === 'boolean',
      ) &&
      new Set(t.Backers.map((b) => b.Who)).size === t.Backers.length,
  );
  requireValue(
    Array.isArray(t.Votes) &&
      t.Votes.length <= p.Reviewers.length &&
      t.Votes.every(
        (v) => p.Reviewers.includes(v.Who) && typeof v.Accept === 'boolean' && text(v.Note, 400),
      ) &&
      new Set(t.Votes.map((v) => v.Who)).size === t.Votes.length,
  );
  requireValue(
    Array.isArray(t.Decisions) &&
      t.Decisions.length <= p.Arbiters.length &&
      t.Decisions.every(
        (d) =>
          p.Arbiters.includes(d.Who) &&
          integer(d.BasisPoints) &&
          d.BasisPoints <= 10000 &&
          text(d.Note, 600),
      ) &&
      new Set(t.Decisions.map((d) => d.Who)).size === t.Decisions.length,
  );
  requireValue(
    t.Backers.reduce((n, b) => n + BigInt(b.Amount), 0n) === BigInt(t.Funded),
    'Backing ledger does not match the funded total.',
  );
  requireValue(
    hash(t.Digest) &&
      t.Digest ===
        (await digest([
          'bagley/work/terms/v1',
          chainId,
          WORK_REALM,
          t.ID,
          p.Digest,
          t.Issue,
          t.Title,
          t.Deliverable,
          t.Target,
          t.WorkBy,
          t.ReviewBy,
          t.ResolveBy,
        ])),
    'Milestone terms do not match their on-chain digest.',
  );
  requireValue(
    !t.PR ||
      (commitPattern.test(t.Commit) &&
        t.Revision > 0 &&
        t.PR <= 9_999_999_999 &&
        t.Evidence ===
          (await digest(['bagley/work/evidence/v1', t.Digest, t.Revision, t.PR, t.Commit]))),
    'Submitted evidence does not match its revision.',
  );
  if (t.State === 'settled') {
    const expected = t.Backers.reduce(
      (n, b) => n + (BigInt(b.Amount) * BigInt(t.BasisPoints)) / 10000n,
      0n,
    );
    requireValue(
      t.Receipt > 0 && t.ReceiptHeight > 0 && t.PR > 0 && expected === BigInt(t.Paid),
      'Settlement allocation is inconsistent.',
    );
    requireValue(
      (t.Votes.filter((v) => v.Accept).length >= p.Quorum && t.BasisPoints === 10000) ||
        t.Decisions.filter((d) => d.BasisPoints === t.BasisPoints).length >= p.ArbiterQuorum,
      'Settlement lacks its recorded approval or arbitration quorum.',
    );
  }
  return t;
}
export function profileFrom(raw: unknown): WorkProfile {
  const p = raw as WorkProfile;
  requireValue(
    p &&
      typeof p.Address === 'string' &&
      validAddress(p.Address) &&
      text(p.Name, 60) &&
      text(p.Bio, 300) &&
      coins(p.Earned, 10n ** 15n) &&
      coins(p.Funded, 10n ** 15n) &&
      coins(p.Refunds, 10n ** 15n) &&
      [p.Contributions, p.RatingCount, p.RatingTotal].every(integer) &&
      Array.isArray(p.Recent) &&
      p.Recent.length <= 20 &&
      p.Recent.every((id) => integer(id) && id > 0),
  );
  return p;
}
export function expired(t: WorkTask, now = Date.now()) {
  return (
    !['cancelled', 'settled'].includes(t.State) &&
    (now >= t.ResolveBy ||
      (['open', 'assigned'].includes(t.State) && now >= t.WorkBy) ||
      (['submitted', 'changes'].includes(t.State) && now >= t.ReviewBy))
  );
}
export function refundable(t: WorkTask, who: string) {
  const b = t.Backers.find((b) => b.Who === who && !b.Claimed);
  return (
    (b &&
      (t.State === 'cancelled'
        ? BigInt(b.Amount)
        : t.State === 'settled'
          ? BigInt(b.Amount) - (BigInt(b.Amount) * BigInt(t.BasisPoints)) / 10000n
          : 0n)) ||
    0n
  );
}
export function myActions(t: WorkTask, p: WorkProject, who: string, now = Date.now()): string[] {
  if (!who) return [];
  const out: string[] = [];
  if (refundable(t, who) > 0n) out.push('Claim refund');
  if (expired(t, now)) {
    if (t.Backers.some((b) => b.Who === who)) out.push('Close expired milestone');
    return out;
  }
  if (t.State === 'open' && p.Owner === who && t.Funded === t.Target && t.Applications.length)
    out.push('Select contributor');
  if ((t.State === 'assigned' || t.State === 'changes') && t.Worker === who)
    out.push('Submit revision');
  if (t.State === 'submitted' && p.Reviewers.includes(who) && !t.Votes.some((v) => v.Who === who))
    out.push('Review contribution');
  if (t.State === 'disputed' && p.Arbiters.includes(who) && !t.Decisions.some((d) => d.Who === who))
    out.push('Resolve dispute');
  if (t.State === 'approved' || t.State === 'resolved') out.push('Settle contribution');
  if (t.State === 'settled' && p.Owner === who && t.Rating === 0 && BigInt(t.Paid) > 0n)
    out.push('Rate contribution');
  return out;
}
