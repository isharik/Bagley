import type { NetworkConfig } from './domain';
import profiles from '../public/networks.json';

class TransportUnavailable extends Error {}
const routes = new Map<string, { endpoint: string; until: number }>();
const backup = 'https://onyx.rpc.onbloc.xyz';
const readMethods = new Set(['status', 'abci_query', 'block_results', 'block', 'tx']);
const key = (config: NetworkConfig) => `${config.chainId}|${config.rpc}`;
export function currentRpc(config: NetworkConfig) {
  const route = routes.get(key(config));
  return route && route.until > Date.now() ? route.endpoint : config.rpc;
}

async function request(endpoint: string, method: string, params: unknown, signal?: AbortSignal) {
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(6000)])
        : AbortSignal.timeout(6000),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new TransportUnavailable('The public node did not respond.');
  }
  if (!response.ok) {
    const message = `The network returned HTTP ${response.status}. Please retry.`;
    if (response.status >= 500 || [408, 429].includes(response.status))
      throw new TransportUnavailable(message);
    throw Error(message);
  }
  let body;
  try {
    body = await response.json();
  } catch {
    throw new TransportUnavailable('The node returned an unreadable response.');
  }
  if (body.error) throw Error(body.error.message ?? 'Network request failed.');
  if (!body.result) throw new TransportUnavailable('The node returned an incomplete response.');
  return body.result;
}

export async function readRpc(
  config: NetworkConfig,
  method: string,
  params: unknown,
  signal?: AbortSignal,
) {
  // Failover is restricted to known read operations and a single pinned Onyx deployment.
  // Wallet broadcasts are never retried here. Arbitrary configuration URLs cannot opt in.
  const canFailover =
    readMethods.has(method) &&
    config.chainId === profiles.onyx.chainId &&
    config.rpc === profiles.onyx.rpc;
  const endpoints = canFailover
    ? [...new Set([currentRpc(config), config.rpc, backup])]
    : [config.rpc];
  for (const endpoint of endpoints) {
    try {
      if (endpoint !== config.rpc) {
        const status = await request(endpoint, 'status', {}, signal);
        if (status.node_info?.network !== config.chainId)
          throw Error('The backup RPC returned a different network. Signing remains paused.');
        if (method === 'status') {
          routes.set(key(config), { endpoint, until: Date.now() + 60000 });
          return status;
        }
      }
      const result = await request(endpoint, method, params, signal);
      if (canFailover) routes.set(key(config), { endpoint, until: Date.now() + 60000 });
      return result;
    } catch (error) {
      if (signal?.aborted || !(error instanceof TransportUnavailable)) throw error;
      routes.delete(key(config));
    }
  }
  throw Error(
    `The ${config.chainId} public nodes are unreachable. Retry when the network is available. Live signing remains paused.`,
  );
}
