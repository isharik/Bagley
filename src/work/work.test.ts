import { describe, expect, it } from 'vitest';
import fixture from '../../docs/evidence/work-dev-demo.json';
import { digest } from '../milestones/model';
import {
  verifyProject,
  verifyTask,
  myActions,
  refundable,
  expired,
  profileFrom,
  WORK_REALM,
} from './model';
import {
  createWorkPassport,
  parseWorkPassport,
  atomicWorkMatches,
  workReceiptMatches,
} from './proof';

async function example() {
  const p = await verifyProject(fixture.project, 'dev');
  return { p, t: await verifyTask(fixture.settled, p, 'dev') };
}
async function onyxExample() {
  const { p, t } = await example();
  const project = {
    ...p,
    Digest: await digest([
      'bagley/work/project/v1',
      'onyx-1',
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
    ]),
  };
  const task = {
    ...t,
    Digest: await digest([
      'bagley/work/terms/v1',
      'onyx-1',
      WORK_REALM,
      t.ID,
      project.Digest,
      t.Issue,
      t.Title,
      t.Deliverable,
      t.Target,
      t.WorkBy,
      t.ReviewBy,
      t.ResolveBy,
    ]),
  };
  task.Evidence = await digest([
    'bagley/work/evidence/v1',
    task.Digest,
    task.Revision,
    task.PR,
    task.Commit,
  ]);
  return { p: project, t: task };
}
describe('project funding and decision records', () => {
  it('verifies actual Gno output for shared funding and a completed review quorum', async () => {
    const { p, t } = await example();
    expect(t.Backers).toHaveLength(2);
    expect(t.Votes.filter((v) => v.Accept)).toHaveLength(p.Quorum);
    expect(t.Paid).toBe('100000');
  });
  it('verifies an arbitrated allocation and reconciles every claimed backer refund', async () => {
    const p = await verifyProject(fixture.project, 'dev'),
      t = await verifyTask(fixture.split, p, 'dev');
    expect(t.Decisions).toHaveLength(2);
    expect(BigInt(t.Paid) + BigInt(t.Refunded)).toBe(BigInt(t.Funded));
    expect(refundable(t, t.Backers[0].Who)).toBe(0n);
    const unclaimed = { ...t, Backers: t.Backers.map((b) => ({ ...b, Claimed: false })) };
    expect(refundable(unclaimed, t.Backers[0].Who)).toBe(40003n);
  });
  it('rejects changed project quorum and duplicated council identities', async () => {
    await expect(verifyProject({ ...fixture.project, Quorum: 1 }, 'dev')).rejects.toThrow('digest');
    await expect(
      verifyProject(
        {
          ...fixture.project,
          Reviewers: [fixture.project.Reviewers[0], fixture.project.Reviewers[0]],
        },
        'dev',
      ),
    ).rejects.toThrow();
  });
  it('rejects changed funding terms, changed commit and forged backing totals', async () => {
    const { p, t } = await example();
    await expect(verifyTask({ ...t, Target: '100001' }, p, 'dev')).rejects.toThrow('digest');
    await expect(verifyTask({ ...t, Commit: 'c'.repeat(40) }, p, 'dev')).rejects.toThrow(
      'revision',
    );
    await expect(
      verifyTask({ ...t, Backers: [...t.Backers, t.Backers[0]] }, p, 'dev'),
    ).rejects.toThrow();
  });
  it('rejects missing quorum and a fabricated partial payout', async () => {
    const { p, t } = await example();
    await expect(verifyTask({ ...t, Votes: t.Votes.slice(1) }, p, 'dev')).rejects.toThrow('quorum');
    await expect(verifyTask({ ...t, Paid: '99999' }, p, 'dev')).rejects.toThrow('allocation');
  });
  it('reports action inbox entries for the relevant roles', async () => {
    const { p, t } = await example(),
      pending = { ...t, State: 'submitted' as const, Votes: t.Votes.slice(0, 1), Receipt: 0 };
    expect(myActions(pending, p, p.Reviewers[1], t.WorkBy)).toContain('Review contribution');
    expect(myActions(pending, p, t.Worker, t.WorkBy)).not.toContain('Review contribution');
    const approved = { ...pending, State: 'approved' as const };
    expect(myActions(approved, p, t.Worker, t.WorkBy)).toContain('Settle contribution');
  });
  it('distinguishes expiry recovery from completed settlement', async () => {
    const { t } = await example();
    expect(expired(t, t.ResolveBy + 1)).toBe(false);
    expect(expired({ ...t, State: 'disputed' }, t.ResolveBy)).toBe(true);
  });
  it('reads real contributor statistics and rejects invalid counters', () => {
    expect(profileFrom(fixture.profile)).toMatchObject({ Contributions: 2, Earned: '133330' });
    expect(() => profileFrom({ ...fixture.profile, Earned: '-1' })).toThrow();
  });
});
describe('portable work evidence', () => {
  it('matches the actual local-node transfer, publication and settlement events', async () => {
    const { p, t } = await example();
    expect(atomicWorkMatches(fixture.block, { project: p, settlement: t })).toBe(true);
    expect(workReceiptMatches(fixture.receipt, { project: p, settlement: t })).toBe(true);
  });
  it('rejects missing payout events and events split over separate transactions', async () => {
    const { p, t } = await example();
    const b = structuredClone(fixture.block);
    const tx = b.results.deliver_tx[0];
    const payment = tx.ResponseBase.Events.find((e) => e['@type'] === '/bank.TransferEvent');
    expect(payment).toBeDefined();
    tx.ResponseBase.Events = tx.ResponseBase.Events.filter((e) => e !== payment);
    expect(atomicWorkMatches(b, { project: p, settlement: t })).toBe(false);
    const separate = structuredClone(tx);
    separate.ResponseBase.Events = payment ? [payment] : [];
    b.results.deliver_tx.push(separate);
    expect(atomicWorkMatches(b, { project: p, settlement: t })).toBe(false);
  });
  it('round-trips the supported schema with deterministic fingerprints', async () => {
    const { t, p } = await onyxExample();
    const passport = await createWorkPassport(t, p);
    expect(await parseWorkPassport(JSON.stringify(passport))).toEqual(passport);
  });
  it('keeps a passport stable when later milestones, ratings or refunds change', async () => {
    const { p, t } = await onyxExample();
    const original = await createWorkPassport(t, p);
    const later = await createWorkPassport(
      { ...t, Rating: 4, RatingNote: 'Later feedback' },
      { ...p, Tasks: [...p.Tasks, 999] },
    );
    expect(later.fingerprint).toBe(original.fingerprint);
  });
  it('rejects tampered files, invalid network destinations and oversized imports', async () => {
    const { p, t } = await onyxExample(),
      a = await createWorkPassport(t, p);
    await expect(
      parseWorkPassport(JSON.stringify({ ...a, realm: 'https://example.invalid' })),
    ).rejects.toThrow('supported');
    await expect(
      parseWorkPassport(JSON.stringify({ ...a, fingerprint: '0'.repeat(64) })),
    ).rejects.toThrow('fingerprint');
    await expect(parseWorkPassport(' '.repeat(65537))).rejects.toThrow('64 KiB');
  });
});
