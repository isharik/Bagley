import { beforeEach, describe, expect, it, vi } from 'vitest';
import fixture from './__fixtures__/settlement-2.json';
import browserExport from '../../docs/evidence/settlement-passport-2.json';
import { query, rpc } from '../client';
import { fetchEvidence } from './github';
import {
  createPassport,
  loadPassport,
  MAX_PASSPORT_BYTES,
  parsePassport,
  receiptMatches,
  settlementMatches,
  verifyPassport,
} from './passport';
import { projectFrom, verifyMilestone } from './model';
vi.mock('../client', () => ({ query: vi.fn(), rpc: vi.fn() }));
vi.mock('./github', () => ({ fetchEvidence: vi.fn() }));
const block = () => structuredClone(fixture.block);
async function example() {
  const p = projectFrom(fixture.project);
  return createPassport(await verifyMilestone(fixture.milestone, p), p);
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(rpc).mockImplementation(async (_config, method) =>
    method === 'status' ? { node_info: { network: 'onyx-1' } } : fixture.block,
  );
  vi.mocked(query).mockImplementation(async (_config, expression) =>
    expression.includes('ProjectJSON')
      ? JSON.stringify(fixture.project)
      : expression.includes('.Render(')
        ? fixture.receipt
        : JSON.stringify(fixture.milestone),
  );
  vi.mocked(fetchEvidence).mockResolvedValue({
    repository: fixture.project.Repository,
    repositoryID: fixture.project.RepositoryID,
    number: fixture.milestone.PR,
    title: 'Recorded PR',
    author: 'author',
    state: 'merged',
    commit: fixture.milestone.Commit,
  });
});
describe('portable settlement passports', () => {
  it('validates the file actually downloaded through the browser', async () => {
    expect(await parsePassport(JSON.stringify(browserExport))).toEqual(await example());
  });
  it('round-trips a real Onyx settlement with deterministic fingerprints', async () => {
    const a = await example();
    expect(await parsePassport(JSON.stringify(a))).toEqual(a);
    expect((await example()).fingerprint).toBe(a.fingerprint);
    const reordered = Object.fromEntries(Object.entries(a).reverse());
    expect((await parsePassport(JSON.stringify(reordered))).fingerprint).toBe(a.fingerprint);
  });
  it.each(['Amount', 'Contributor', 'Commit'])('rejects a substituted %s', async (key) => {
    const a = await example();
    const milestone = {
      ...a.milestone,
      [key]: key === 'Amount' ? '20000' : key === 'Commit' ? 'a'.repeat(40) : a.milestone.Sponsor,
    };
    await expect(parsePassport(JSON.stringify({ ...a, milestone }))).rejects.toThrow();
  });
  it('rejects a modified file even when its terms digest remains valid', async () => {
    const a = await example();
    a.milestone.ReceiptHeight++;
    await expect(parsePassport(JSON.stringify(a))).rejects.toThrow('fingerprint');
  });
  it('rejects oversized, malformed and unexpected schema input', async () => {
    await expect(parsePassport(' '.repeat(MAX_PASSPORT_BYTES + 1))).rejects.toThrow('64 KiB');
    await expect(parsePassport('<script>')).rejects.toThrow('valid JSON');
    await expect(parsePassport('null')).rejects.toThrow('Unsupported');
    const a = await example();
    await expect(
      parsePassport(JSON.stringify({ ...a, url: 'https://example.invalid' })),
    ).rejects.toThrow('Unsupported');
    await expect(parsePassport(JSON.stringify({ ...a, chainId: 'mainnet' }))).rejects.toThrow(
      'deployment',
    );
    await expect(
      parsePassport(JSON.stringify({ ...a, realm: 'https://example.invalid' })),
    ).rejects.toThrow('deployment');
  });
  it('does not issue passports for unsettled or rejected work', async () => {
    const a = await example();
    await expect(createPassport({ ...a.milestone, Receipt: 0 }, a.project)).rejects.toThrow(
      'completed',
    );
    await expect(createPassport({ ...a.milestone, Review: 'changes' }, a.project)).rejects.toThrow(
      'completed',
    );
  });
});
describe('atomic settlement evidence', () => {
  it('matches exact transfer, publication and settlement events from Onyx block 1616475', async () => {
    expect(settlementMatches(fixture.block, await example())).toBe(true);
  });
  it.each([0, 1, 2])('rejects a block missing critical event %s', async (index) => {
    const b = block();
    b.results.deliver_tx[0].ResponseBase.Events.splice(index, 1);
    expect(settlementMatches(b, await example())).toBe(false);
  });
  it('rejects events assembled from separate successful transactions', async () => {
    const b = block();
    const tx = structuredClone(b.results.deliver_tx[0]);
    tx.ResponseBase.Events = tx.ResponseBase.Events.slice(0, 2);
    b.results.deliver_tx[0].ResponseBase.Events =
      b.results.deliver_tx[0].ResponseBase.Events.slice(2);
    b.results.deliver_tx.push(tx);
    expect(settlementMatches(b, await example())).toBe(false);
  });
  it('rejects an unsuccessful transaction and the wrong historical block', async () => {
    const b = block();
    expect(settlementMatches({ ...b, height: '123' }, await example())).toBe(false);
    const failed = {
      ...b,
      results: {
        deliver_tx: [
          {
            ...b.results.deliver_tx[0],
            ResponseBase: {
              ...b.results.deliver_tx[0].ResponseBase,
              Error: { message: 'aborted' },
            },
          },
        ],
      },
    };
    expect(settlementMatches(failed, await example())).toBe(false);
  });
  it('rejects different recipients, amounts, realm origins and ambiguous attributes', async () => {
    for (const mutate of [
      (b: ReturnType<typeof block>) => {
        b.results.deliver_tx[0].ResponseBase.Events[0].to = fixture.milestone.Sponsor;
      },
      (b: ReturnType<typeof block>) => {
        b.results.deliver_tx[0].ResponseBase.Events[0].coins = '9999ugnot';
      },
      (b: ReturnType<typeof block>) => {
        b.results.deliver_tx[0].ResponseBase.Events[2].pkg_path = 'gno.land/r/other';
      },
      (b: ReturnType<typeof block>) => {
        b.results.deliver_tx[0].ResponseBase.Events[2].attrs!.push({ key: 'id', value: '2' });
      },
    ]) {
      const b = block();
      mutate(b);
      expect(settlementMatches(b, await example())).toBe(false);
    }
  });
  it('checks the original receipt, never a matching reply', async () => {
    const a = await example();
    expect(receiptMatches(fixture.receipt, a)).toBe(true);
    expect(receiptMatches(fixture.receipt.replace('Thread #3', 'Thread #4'), a)).toBe(false);
    const replyOnly =
      fixture.receipt.replace('> Bagley', '> Other') +
      '\n> Bagley settled milestone 2. Evidence: https://github.com/gnolang/gno/pull/6569 at ' +
      a.milestone.Commit;
    expect(receiptMatches(replyOnly, a)).toBe(false);
  });
});
describe('live verification orchestration', () => {
  it('verifies the recorded settlement and reports GitHub separately', async () => {
    const result = await verifyPassport(await example());
    expect(result.checks.slice(0, 5).every((c) => c.state === 'verified')).toBe(true);
    expect(result.checks[5]).toMatchObject({ name: 'GitHub now', state: 'observed' });
  });
  it('fails closed when Onyx returns a different network', async () => {
    vi.mocked(rpc).mockResolvedValue({ node_info: { network: 'other' } });
    const result = await verifyPassport(await example());
    expect(result.checks.slice(0, 5).every((c) => c.state === 'unavailable')).toBe(true);
    expect(query).not.toHaveBeenCalled();
  });
  it('does not hide missing historical evidence behind a green overall result', async () => {
    vi.mocked(rpc).mockImplementation(async (_config, method) => {
      if (method === 'status') return { node_info: { network: 'onyx-1' } };
      throw Error('pruned');
    });
    const result = await verifyPassport(await example());
    expect(result.checks.find((c) => c.name === 'Atomic payout and publication')?.state).toBe(
      'unavailable',
    );
    expect(result.checks.find((c) => c.name === 'Independent Threads receipt')?.state).toBe(
      'verified',
    );
  });
  it('rejects recomputed fingerprints that disguise a different receipt height', async () => {
    const a = await example();
    const forged = await createPassport({ ...a.milestone, ReceiptHeight: 123 }, a.project);
    const result = await verifyPassport(forged);
    expect(result.checks.find((c) => c.name === 'Settlement record')?.state).toBe('mismatch');
    expect(result.checks.find((c) => c.name === 'Atomic payout and publication')?.state).toBe(
      'mismatch',
    );
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it('keeps current GitHub drift and rate limits separate from settlement validity', async () => {
    vi.mocked(fetchEvidence).mockResolvedValue({
      repository: 'gnolang/gno',
      repositoryID: '1',
      number: 6569,
      title: 'PR',
      author: 'author',
      state: 'closed',
      commit: 'f'.repeat(40),
    });
    const drift = await verifyPassport(await example());
    expect(drift.checks[5].detail).toContain('differs');
    expect(drift.checks.slice(0, 5).every((c) => c.state === 'verified')).toBe(true);
    vi.mocked(fetchEvidence).mockRejectedValue(Error('rate limited'));
    expect((await verifyPassport(await example())).checks[5].state).toBe('unavailable');
  });
  it('rejects bad IDs before making a public request', async () => {
    await expect(loadPassport(-1)).rejects.toThrow('number');
    await expect(loadPassport(Infinity)).rejects.toThrow('number');
    expect(rpc).not.toHaveBeenCalled();
  });
});
