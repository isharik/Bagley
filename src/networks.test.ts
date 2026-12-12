import { afterEach, describe, it, expect, vi } from 'vitest';
import fixture from '../docs/evidence/work-dev-demo.json';
import mainnetRehearsal from '../docs/evidence/mainnet-local-rehearsal.json';
import profiles from '../public/networks.json';
import { chooseNetwork } from './networks';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('fixed network boundary', () => {
  it('keeps Onyx as default and accepts only the two named networks', () => {
    expect(chooseNetwork('')).toBe('onyx');
    expect(chooseNetwork('?network=mainnet')).toBe('mainnet');
    expect(() => chooseNetwork('?network=https://attacker.example')).toThrow();
    expect(profiles.mainnet.chainId).toBe('gnoland-1');
    expect(profiles.mainnet.rpc).toBe('https://rpc.gno.land:443');
    expect(profiles.mainnet.threadsRealm).not.toBe(profiles.onyx.threadsRealm);
  });
  it('surfaces an invalid network link before the workspace can open', async () => {
    vi.resetModules();
    vi.stubGlobal('location', { search: '?network=gnoland-1' });
    const { networkError } = await import('./networks');
    expect(networkError).toContain('unsupported blockchain network');
  });
  it('binds mainnet project, task and passport digests to gnoland-1 and mainnet Threads', async () => {
    vi.resetModules();
    vi.stubGlobal('location', { search: '?network=mainnet' });
    const { digest } = await import('./milestones/model');
    const { verifyProject, verifyTask, WORK_REALM } = await import('./work/model');
    const { createWorkPassport, parseWorkPassport } = await import('./work/proof');
    const p = structuredClone(fixture.project);
    p.Digest = await digest([
      'bagley/work/project/v1',
      'gnoland-1',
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
    ]);
    const t = structuredClone(fixture.settled);
    t.Digest = await digest([
      'bagley/work/terms/v1',
      'gnoland-1',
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
    ]);
    t.Evidence = await digest(['bagley/work/evidence/v1', t.Digest, t.Revision, t.PR, t.Commit]);
    const project = await verifyProject(p);
    const task = await verifyTask(t, project);
    const passport = await createWorkPassport(task, project);
    expect(passport.chainId).toBe('gnoland-1');
    expect(passport.threadsRealm).toBe(profiles.mainnet.threadsRealm);
    await expect(parseWorkPassport(JSON.stringify(passport))).resolves.toEqual(passport);
    await expect(
      parseWorkPassport(JSON.stringify({ ...passport, chainId: 'onyx-1' })),
    ).rejects.toThrow('different network');
    await expect(verifyProject(p, 'onyx-1')).rejects.toThrow();
  });
  it.each(['absent', 'inert'])(
    'keeps mainnet signing inactive while a package is %s',
    async (status) => {
      vi.resetModules();
      vi.stubGlobal('location', { search: '?network=mainnet' });
      vi.stubGlobal(
        'fetch',
        vi.fn(async (_url, options) => {
          const request = JSON.parse(options.body);
          const result =
            request.method === 'status'
              ? { node_info: { network: 'gnoland-1' } }
              : {
                  response: {
                    ResponseBase: { Error: null, Data: btoa(JSON.stringify({ status })) },
                  },
                };
          return { ok: true, json: async () => ({ result }) };
        }),
      );
      const { checkNetwork } = await import('./work/client');
      await expect(checkNetwork()).rejects.toThrow('signing is paused');
    },
  );
  it('recognizes the real local mainnet-source payout/Post events and original receipt', async () => {
    vi.resetModules();
    vi.stubGlobal('location', { search: '?network=mainnet' });
    const { atomicWorkMatches, workReceiptMatches } = await import('./work/proof');
    const { verifyProject, verifyTask } = await import('./work/model');
    const project = await verifyProject(mainnetRehearsal.project, 'dev');
    const settlement = await verifyTask(mainnetRehearsal.settled, project, 'dev');
    const record = { project, settlement };
    expect(atomicWorkMatches(mainnetRehearsal.block, record)).toBe(true);
    expect(workReceiptMatches(mainnetRehearsal.receipt, record)).toBe(true);
  });
});
