import { afterEach, expect, it, vi } from 'vitest';
import profiles from '../public/networks.json';
const config = { ...profiles.onyx, realm: 'realm', deployed: true };
const backup = 'https://onyx.rpc.onbloc.xyz';
const status = { node_info: { network: 'onyx-1' } };
const result = (value: unknown) => Response.json({ result: value });
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('recovers read traffic through the pinned backup after verifying its chain', async () => {
  vi.resetModules();
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(result(status))
    .mockResolvedValueOnce(result({ response: 'live data' }));
  vi.stubGlobal('fetch', fetcher);
  const { readRpc, currentRpc } = await import('./rpcTransport');
  await expect(readRpc(config, 'abci_query', { path: 'vm/qpkgmeta_json' })).resolves.toEqual({
    response: 'live data',
  });
  expect(fetcher.mock.calls.map((c) => c[0])).toEqual([config.rpc, backup, backup]);
  expect(JSON.parse(fetcher.mock.calls[1][1].body).method).toBe('status');
  expect(currentRpc(config)).toBe(backup);
});

it('rejects a backup from a different chain before reading any realm', async () => {
  vi.resetModules();
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('offline'))
    .mockResolvedValueOnce(result({ node_info: { network: 'gnoland-1' } }));
  vi.stubGlobal('fetch', fetcher);
  const { readRpc, currentRpc } = await import('./rpcTransport');
  await expect(readRpc(config, 'abci_query', {})).rejects.toThrow('different network');
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(currentRpc(config)).toBe(config.rpc);
});

it.each([
  { ...config, chainId: 'gnoland-1', rpc: profiles.mainnet.rpc },
  { ...config, rpc: 'https://untrusted.example' },
])('never redirects mainnet or arbitrary endpoints to Onyx', async (c) => {
  vi.resetModules();
  const fetcher = vi.fn().mockRejectedValue(new TypeError('offline'));
  vi.stubGlobal('fetch', fetcher);
  const { readRpc } = await import('./rpcTransport');
  await expect(readRpc(c, 'status', {})).rejects.toThrow('unreachable');
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('does not retry application errors, broadcasts, or cancelled reads', async () => {
  vi.resetModules();
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ error: { message: 'query denied' } }));
  vi.stubGlobal('fetch', fetcher);
  const { readRpc } = await import('./rpcTransport');
  await expect(readRpc(config, 'abci_query', {})).rejects.toThrow('query denied');
  expect(fetcher).toHaveBeenCalledTimes(1);
  fetcher.mockRejectedValue(new TypeError('offline'));
  await expect(readRpc(config, 'broadcast_tx_commit', {})).rejects.toThrow('unreachable');
  expect(fetcher).toHaveBeenCalledTimes(2);
  const controller = new AbortController();
  controller.abort();
  await expect(readRpc(config, 'status', {}, controller.signal)).rejects.toThrow();
  expect(fetcher).toHaveBeenCalledTimes(3);
});

it('uses the verified recovery route for a single wallet request', async () => {
  vi.resetModules();
  vi.stubGlobal(
    'fetch',
    vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce(result(status)),
  );
  const { rpc, transact } = await import('./client');
  await rpc(config, 'status', {});
  const send = vi.fn().mockResolvedValue({ status: 'success', data: { hash: 'test' } });
  vi.stubGlobal('window', {
    adena: {
      GetAccount: async () => ({ status: 'success', data: { address: 'caller' } }),
      GetNetwork: async () => ({ status: 'success', data: { chainId: 'onyx-1' } }),
      DoContract: send,
    },
  });
  await transact(config, 'caller', []);
  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0].networkInfo).toEqual({ chainId: 'onyx-1', rpcUrl: backup });
});
