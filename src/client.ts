import { onchainDigest, validAddress, type Agreement, type NetworkConfig } from './domain';
export interface ChainAgreement extends Agreement {
  projectVersion: number;
  curatorEpoch: number;
  roleAuthorized: boolean;
  publicationAuthorized: boolean;
  ready: boolean;
}
export interface Call {
  path: string;
  func: string;
  args: string[];
  send?: string;
}
interface AdenaResult<T> {
  status: string;
  type?: string;
  message?: string;
  data?: T;
}
interface Adena {
  AddEstablish: (name: string) => Promise<AdenaResult<unknown>>;
  GetAccount: () => Promise<AdenaResult<{ address: string; chainId?: string }>>;
  GetNetwork: () => Promise<AdenaResult<{ chainId: string }>>;
  DoContract: (request: unknown) => Promise<AdenaResult<{ hash?: string; txHash?: string }>>;
}
declare global {
  interface Window {
    adena?: Adena;
  }
}
export function applicationPath(config: NetworkConfig, name: string) {
  return config.realm.replace(/\/coordinator\/(v\d+)$/, `/${name}/$1`);
}
export async function rpc(
  config: NetworkConfig,
  method: string,
  params: unknown,
  signal?: AbortSignal,
) {
  let response: Response;
  try {
    response = await fetch(config.rpc, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(15000)])
        : AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(
      `The ${config.chainId} public node is unreachable. Retry when the network is available. Wallet actions remain paused.`,
    );
  }
  if (!response.ok) throw new Error(`The network returned HTTP ${response.status}. Please retry.`);
  const body = await response.json();
  if (body.error) throw new Error(body.error.message ?? 'Network request failed.');
  return body.result;
}
export function decodeQuery(result: unknown): string {
  const response = (
    result as {
      response?: {
        ResponseBase?: { Error?: unknown; Log?: string; Data?: string };
        data?: string;
        Data?: string;
        code?: number;
        log?: string;
      };
    }
  )?.response;
  if (!response) throw new Error('The node returned an incomplete query response.');
  if (response.code || response.ResponseBase?.Error)
    throw new Error(response.log ?? response.ResponseBase?.Log ?? 'The realm query was rejected.');
  const encoded = response.data ?? response.Data ?? response.ResponseBase?.Data;
  if (!encoded) throw new Error('No query data returned.');
  const text = new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)));
  // qeval returns a typed Gno string. Its quoted payload is JSON-compatible for our serializer.
  const match = text.match(/^\(("(?:[^"\\]|\\.)*") string\)\s*$/s);
  if (match) return JSON.parse(match[1]);
  return text;
}
export async function query(config: NetworkConfig, expression: string, signal?: AbortSignal) {
  const bytes = new TextEncoder().encode(expression);
  let data = '';
  for (const b of bytes) data += String.fromCharCode(b);
  return decodeQuery(
    await rpc(config, 'abci_query', { path: 'vm/qeval', data: btoa(data) }, signal),
  );
}
export async function listAgreements(
  config: NetworkConfig,
  offset = 0,
  signal?: AbortSignal,
): Promise<ChainAgreement[]> {
  if (!config.deployed)
    throw new Error(
      'The selected network deployment has not been activated. Use Rehearsal to explore the workflow.',
    );
  const result = JSON.parse(await query(config, `${config.realm}.ListJSON(${offset},20)`, signal));
  if (!Array.isArray(result) || result.length > 20)
    throw new Error('Unexpected agreement list returned by the realm.');
  return Promise.all(result.map((a) => verifyAgreement(a, config)));
}
export async function verifyAgreement(
  value: unknown,
  config: NetworkConfig,
): Promise<ChainAgreement> {
  if (!value || typeof value !== 'object') throw new Error('Invalid agreement response.');
  const a = value as ChainAgreement;
  for (const key of [
    'id',
    'title',
    'description',
    'sponsor',
    'contributor',
    'projectOwner',
    'curator',
    'project',
    'role',
    'amount',
    'digest',
  ] as const)
    if (typeof a[key] !== 'string') throw new Error('Invalid agreement field: ' + key);
  for (const key of ['deadline', 'version', 'createdAt', 'projectVersion', 'curatorEpoch'] as const)
    if (!Number.isSafeInteger(a[key]) || a[key] < 0)
      throw new Error('Invalid agreement number: ' + key);
  for (const key of ['sponsor', 'contributor', 'projectOwner', 'curator'] as const)
    if (!validAddress(a[key])) throw new Error('Invalid participant address.');
  for (const key of [
    'funded',
    'executed',
    'cancelled',
    'withdrawn',
    'ready',
    'roleAuthorized',
    'publicationAuthorized',
  ] as const)
    if (typeof a[key] !== 'boolean') throw new Error('Invalid agreement state.');
  if (
    !/^\d+$/.test(a.amount) ||
    BigInt(a.amount) <= 0n ||
    BigInt(a.amount) > 1_000_000_000_000n ||
    !Array.isArray(a.approvals) ||
    a.approvals.length > 3 ||
    !a.approvals.every((p) => [a.sponsor, a.projectOwner, a.curator].includes(p))
  )
    throw new Error('Invalid amount or consent list.');
  if (!/^[a-f0-9]{64}$/.test(a.digest) || (await onchainDigest(a, config)) !== a.digest)
    throw new Error(
      'Agreement integrity check failed. Displayed terms do not match the on-chain approval hash.',
    );
  return a;
}
export async function connectWallet(config: NetworkConfig) {
  if (!window.adena)
    throw new Error(
      'Install the Adena browser extension to sign on the selected network. You can explore Rehearsal without a wallet.',
    );
  const establish = await window.adena.AddEstablish('Bagley');
  if (establish.status !== 'success' && establish.type !== 'ALREADY_CONNECTED')
    throw new Error(establish.message ?? 'Wallet connection declined.');
  const network = await window.adena.GetNetwork();
  if (network.status !== 'success' || network.data?.chainId !== config.chainId)
    throw new Error(`Switch Adena to ${config.chainId}, then reconnect.`);
  const account = await window.adena.GetAccount();
  if (account.status !== 'success' || !account.data?.address || !validAddress(account.data.address))
    throw new Error(account.message ?? 'Unable to read the wallet account.');
  return account.data.address;
}
export async function transact(config: NetworkConfig, caller: string, calls: Call[]) {
  if (!window.adena) throw new Error('Adena is not connected.');
  const account = await window.adena.GetAccount();
  if (account.status !== 'success' || !account.data?.address)
    throw new Error(
      'Adena could not read your wallet. Unlock Adena and reconnect before signing; your form has been kept.',
    );
  const network = await window.adena.GetNetwork();
  if (account.data.address !== caller)
    throw new Error('The wallet account changed. Reconnect before signing.');
  if (network.status !== 'success' || network.data?.chainId !== config.chainId)
    throw new Error(`Switch Adena to ${config.chainId}.`);
  const result = await window.adena.DoContract({
    memo: ('Bagley · ' + calls.map((c) => c.func).join(' + ')).slice(0, 160),
    networkInfo: { chainId: config.chainId, rpcUrl: config.rpc },
    messages: calls.map((c) => ({
      type: '/vm.m_call',
      value: { caller, send: c.send ?? '', pkg_path: c.path, func: c.func, args: c.args },
    })),
  });
  if (result.status !== 'success')
    throw new Error(result.message ?? 'The transaction was rejected.');
  return result.data?.hash ?? result.data?.txHash ?? '';
}
export function approvalCalls(config: NetworkConfig, a: ChainAgreement, actor: string): Call[] {
  const calls: Call[] = [{ path: config.realm, func: 'Approve', args: [a.id, a.digest] }];
  if (actor === a.projectOwner)
    calls.unshift({
      path: applicationPath(config, 'roles'),
      func: 'Authorize',
      args: [
        a.digest,
        a.project,
        a.contributor,
        a.role,
        String(a.deadline),
        String(a.projectVersion),
      ],
    });
  if (actor === a.curator)
    calls.unshift({
      path: applicationPath(config, 'publications'),
      func: 'Authorize',
      args: [a.digest, a.project, a.title, String(a.deadline), String(a.curatorEpoch)],
    });
  return calls;
}
