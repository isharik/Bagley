import { selectedNetwork } from '../networks';
import { validAddress } from '../domain';

export const MILESTONE_REALM =
  'gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/milestones/v1';
export const THREADS_REALM = selectedNetwork.threadsRealm;

export interface Project {
  RepositoryID: string;
  Repository: string;
  Reviewer: string;
}

export interface Milestone {
  ID: number;
  Project: number;
  Issue: number;
  Title: string;
  Deliverable: string;
  Sponsor: string;
  Contributor: string;
  Amount: string;
  AcceptBy: number;
  SubmitBy: number;
  ReviewBy: number;
  SettleBy: number;
  Digest: string;
  Funded: boolean;
  Accepted: boolean;
  PR: number;
  Commit: string;
  Evidence: string;
  Revision: number;
  Review: '' | 'pending' | 'accepted' | 'changes';
  ReviewNote: string;
  SponsorCancel: boolean;
  ContributorCancel: boolean;
  Cancelled: boolean;
  Refunded: boolean;
  Receipt: number;
  ReceiptHeight: number;
}

export const repoPattern = /^[a-z\d_.-]+\/[a-z\d_.-]+$/i;
const sha256Pattern = /^[a-f\d]{64}$/;
export const commitPattern = /^[a-f\d]{40}$/;
const safeInt = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;

export function projectFrom(value: unknown): Project {
  const p = value as Project | null;
  if (
    !p ||
    typeof p.Repository !== 'string' ||
    !repoPattern.test(p.Repository) ||
    p.Repository.split('/').some((part) => part === '.' || part === '..') ||
    typeof p.RepositoryID !== 'string' ||
    !/^[1-9]\d{0,19}$/.test(p.RepositoryID) ||
    typeof p.Reviewer !== 'string' ||
    !validAddress(p.Reviewer)
  )
    throw new Error('The chain returned an invalid project.');
  return p;
}

export async function digest(fields: (string | number)[]) {
  const utf8 = new TextEncoder();
  const canonical = fields
    .map(String)
    .map((s) => `${utf8.encode(s).length}:${s}`)
    .join('');
  const hash = await crypto.subtle.digest('SHA-256', utf8.encode(canonical));
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('');
}

export async function verifyMilestone(
  value: unknown,
  p: Project,
  chainId = selectedNetwork.chainId,
): Promise<Milestone> {
  const m = value as Milestone | null;
  if (
    !m ||
    ![
      m.ID,
      m.Project,
      m.Issue,
      m.AcceptBy,
      m.SubmitBy,
      m.ReviewBy,
      m.SettleBy,
      m.PR,
      m.Revision,
      m.Receipt,
      m.ReceiptHeight,
    ].every(safeInt) ||
    !m.ID ||
    !m.Project ||
    !m.Issue ||
    ![m.Title, m.Deliverable, m.ReviewNote, m.Sponsor, m.Contributor, m.Commit, m.Evidence].every(
      (v) => typeof v === 'string',
    ) ||
    !validAddress(m.Sponsor) ||
    !validAddress(m.Contributor) ||
    typeof m.Amount !== 'string' ||
    !/^[1-9]\d{0,12}$/.test(m.Amount) ||
    BigInt(m.Amount) > 1_000_000_000_000n ||
    ![m.Funded, m.Accepted, m.SponsorCancel, m.ContributorCancel, m.Cancelled, m.Refunded].every(
      (v) => typeof v === 'boolean',
    ) ||
    !['', 'pending', 'accepted', 'changes'].includes(m.Review)
  ) {
    throw new Error('The chain returned an invalid milestone.');
  }
  if (
    !sha256Pattern.test(m.Digest) ||
    m.Digest !==
      (await digest([
        'bagley/milestone/v1',
        chainId,
        MILESTONE_REALM,
        m.ID,
        m.Project,
        p.RepositoryID,
        p.Repository,
        p.Reviewer,
        m.Issue,
        m.Title,
        m.Deliverable,
        m.Sponsor,
        m.Contributor,
        m.Amount,
        m.AcceptBy,
        m.SubmitBy,
        m.ReviewBy,
        m.SettleBy,
      ]))
  )
    throw new Error('Milestone terms did not match their on-chain digest.');
  if (
    m.PR &&
    (!commitPattern.test(m.Commit) ||
      m.Evidence !== (await digest(['bagley/evidence/v1', m.Digest, m.Revision, m.PR, m.Commit])))
  )
    throw new Error('The evidence did not match its on-chain digest.');
  return m;
}

export type Stage =
  | 'Awaiting deposit'
  | 'Awaiting contributor'
  | 'In progress'
  | 'In review'
  | 'Changes requested'
  | 'Ready to settle'
  | 'Settled'
  | 'Closed'
  | 'Refundable'
  | 'Refunded';

export function stage(m: Milestone, now: number): Stage {
  if (m.Receipt) return 'Settled';
  if (m.Refunded) return 'Refunded';
  if (
    m.Cancelled ||
    now >= m.SettleBy ||
    (!m.Accepted && now >= m.AcceptBy) ||
    (!m.PR && now >= m.SubmitBy) ||
    (m.Review !== 'accepted' && now >= m.ReviewBy)
  )
    return m.Funded ? 'Refundable' : 'Closed';
  if (!m.Funded) return 'Awaiting deposit';
  if (!m.Accepted) return 'Awaiting contributor';
  if (m.Review === 'accepted') return 'Ready to settle';
  if (m.Review === 'pending') return 'In review';
  if (m.Review === 'changes') return 'Changes requested';
  return 'In progress';
}
