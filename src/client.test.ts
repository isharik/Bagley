import { it, expect, vi, afterEach } from 'vitest';
import {
  rpc,
  decodeQuery,
  approvalCalls,
  connectWallet,
  verifyAgreement,
  transact,
} from './client';
import evidence from '../docs/evidence/dev-demo.json';
import type { ChainAgreement } from './client';
afterEach(() => vi.unstubAllGlobals());
it('explains node transport failure without retrying or enabling signing', async () => {
  const fetcher = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
  vi.stubGlobal('fetch', fetcher);
  await expect(
    rpc(
      { chainId: 'onyx-1', realm: '', rpc: 'https://rpc.example', web: '', deployed: true },
      'status',
      {},
    ),
  ).rejects.toThrow('onyx-1 public nodes are unreachable');
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it('reconnects an authorized Adena origin and still checks the network', async () => {
  const address = evidence.agreement.sponsor;
  const GetNetwork = vi.fn(async () => ({ status: 'success', data: { chainId: 'onyx-1' } }));
  vi.stubGlobal('window', {
    adena: {
      AddEstablish: async () => ({ status: 'failure', type: 'ALREADY_CONNECTED', code: 4001 }),
      GetAccount: async () => ({ status: 'success', data: { address } }),
      GetNetwork,
    },
  });
  const config = { chainId: 'onyx-1', realm: 'realm', rpc: 'rpc', web: '', deployed: true };
  await expect(connectWallet(config)).resolves.toBe(address);
  GetNetwork.mockResolvedValueOnce({ status: 'success', data: { chainId: 'gnoland-1' } });
  await expect(connectWallet(config)).rejects.toThrow('Switch Adena to onyx-1');
});
it.each(['account', 'network'])('blocks signing after a wallet %s change', async (changed) => {
  const send = vi.fn();
  vi.stubGlobal('window', {
    adena: {
      GetAccount: async () => ({
        status: 'success',
        data: { address: changed === 'account' ? 'another-account' : 'expected-account' },
      }),
      GetNetwork: async () => ({
        status: 'success',
        data: { chainId: changed === 'network' ? 'another-chain' : 'onyx-1' },
      }),
      DoContract: send,
    },
  });
  await expect(
    transact(
      { chainId: 'onyx-1', realm: 'realm', rpc: 'rpc', web: '', deployed: true },
      'expected-account',
      [],
    ),
  ).rejects.toThrow(changed === 'account' ? 'account changed' : 'Switch Adena');
  expect(send).not.toHaveBeenCalled();
});
it('decodes a typed Gno string without executing it', () => {
  const text = '(' + JSON.stringify('[{"title":"Hello \\"world\\""}]') + ' string)';
  expect(decodeQuery({ response: { data: btoa(text) } })).toContain('title');
  expect(() =>
    decodeQuery({ response: { ResponseBase: { Error: 'denied', Log: 'query denied' } } }),
  ).toThrow('query denied');
});
it('matches a real Gno manifest and rejects a forged display', async () => {
  const config = { chainId: 'dev', realm: evidence.realm, rpc: '', web: '', deployed: true };
  await expect(verifyAgreement(evidence.agreement, config)).resolves.toMatchObject({
    id: evidence.agreement.id,
  });
  await expect(
    verifyAgreement({ ...evidence.agreement, amount: '2000000' }, config),
  ).rejects.toThrow('integrity');
  await expect(
    verifyAgreement(evidence.agreement, { ...config, chainId: 'onyx-1' }),
  ).rejects.toThrow('integrity');
});
it('reads the exact TM2 ResponseBase envelope', () => {
  expect(
    decodeQuery({ response: { ResponseBase: { Data: btoa('(\"[]\" string)'), Error: null } } }),
  ).toBe('[]');
});
it('pairs local permission consent with whole-agreement approval', () => {
  const config = {
    chainId: 'onyx-1',
    rpc: '',
    web: '',
    deployed: true,
    realm: 'gno.land/r/test/coordinator/v1',
  };
  const a = {
    id: '2',
    digest: 'digest',
    projectOwner: 'owner',
    curator: 'curator',
    project: 'proj',
    contributor: 'dev',
    role: 'member',
    deadline: 123,
    projectVersion: 3,
    curatorEpoch: 2,
  } as ChainAgreement;
  expect(approvalCalls(config, a, 'owner').map((c) => c.func)).toEqual(['Authorize', 'Approve']);
  expect(approvalCalls(config, a, 'curator')[0].path).toContain('/publications/');
  expect(approvalCalls(config, a, 'sponsor')).toHaveLength(1);
});

it('distinguishes a locked or unavailable wallet from a changed account and never requests a transaction', async () => {
  const send = vi.fn(),
    network = vi.fn();
  vi.stubGlobal('window', {
    adena: {
      GetAccount: async () => ({ status: 'failure', type: 'WALLET_LOCKED' }),
      GetNetwork: network,
      DoContract: send,
    },
  });
  await expect(
    transact(
      { chainId: 'onyx-1', realm: 'realm', rpc: 'rpc', web: '', deployed: true },
      'expected-account',
      [],
    ),
  ).rejects.toThrow('Unlock Adena and reconnect');
  expect(send).not.toHaveBeenCalled();
  expect(network).not.toHaveBeenCalled();
});
