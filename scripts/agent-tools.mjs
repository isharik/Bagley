import profiles from '../public/networks.json' with { type: 'json' };
const selected = process.env.BAGLEY_NETWORK ?? 'onyx';
if (!['onyx', 'mainnet'].includes(selected)) throw Error('Unsupported network.');
const profile = profiles[selected];
// Fixed-destination public reads and unsigned call plans. This module never signs.
export const REALM = 'gno.land/r/g1qda3d56kss7sz4ue6jl878td2ahng3r24daujz/bagley/work/v1';
const RPC = profile.rpc;
const idSchema = { type: 'integer', minimum: 1, maximum: 999999999999999 };
const schema = (properties = {}, required = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});
export const tools = [
  {
    name: 'list_projects',
    description: 'Read up to 20 public project policies.',
    inputSchema: schema({ before: idSchema }),
  },
  {
    name: 'list_milestones',
    description: 'Read up to 20 funded-work milestones.',
    inputSchema: schema({ before: idSchema }),
  },
  {
    name: 'get_milestone',
    description: 'Read a milestone and its project policy.',
    inputSchema: schema({ id: idSchema }, ['id']),
  },
  {
    name: 'get_profile',
    description: 'Read wallet-owned profile and recorded contribution statistics.',
    inputSchema: schema({ address: { type: 'string', pattern: '^g1[a-z0-9]{38}$' } }, ['address']),
  },
  {
    name: 'escrow_accounting',
    description: 'Read deposited, paid, refunded and remaining liability totals.',
    inputSchema: schema(),
  },
  {
    name: 'prepare_action',
    description:
      'Prepare an UNSIGNED call plan. Never signs, broadcasts or opens a keybase. Requires human wallet review.',
    inputSchema: schema(
      {
        id: idSchema,
        action: {
          type: 'string',
          enum: [
            'Fund',
            'Apply',
            'Assign',
            'Submit',
            'Review',
            'Dispute',
            'Resolve',
            'Settle',
            'Refund',
            'Cancel',
            'Expire',
            'Rate',
          ],
        },
        amount: { type: 'string', description: 'Integer ugnot, only for Fund' },
        address: { type: 'string' },
        pr: idSchema,
        commit: { type: 'string' },
        note: { type: 'string' },
        accept: { type: 'boolean' },
        bps: { type: 'integer', minimum: 0, maximum: 10000 },
        rating: { type: 'integer', minimum: 1, maximum: 5 },
      },
      ['id', 'action'],
    ),
  },
].map((t) => ({
  ...t,
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
}));
const positive = (v) => {
  if (!Number.isSafeInteger(v) || v < 1 || v > 999999999999999)
    throw Error('Invalid positive identifier.');
  return v;
};
const address = (v) => {
  if (typeof v !== 'string' || !/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(v))
    throw Error('Invalid wallet address.');
  return v;
};
const text = (v, max = 600) => {
  if (typeof v !== 'string' || Buffer.byteLength(v) > max) throw Error('Invalid note.');
  return v;
};
async function rpc(method, params) {
  const r = await fetch(RPC, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  if (!r.ok) throw Error('Public RPC unavailable.');
  const body = await r.json();
  if (body.error) throw Error('The public RPC rejected the query.');
  return body.result;
}
async function query(expression) {
  const result = await rpc('abci_query', {
    path: 'vm/qeval',
    data: Buffer.from(REALM + '.' + expression).toString('base64'),
  });
  const r = result?.response;
  if (r?.code || r?.ResponseBase?.Error) throw Error('The realm rejected this read.');
  const data = Buffer.from(r?.ResponseBase?.Data ?? r?.data ?? '', 'base64').toString();
  const match = data.match(/^\(("(?:[^"\\]|\\.)*") string\)\s*$/s);
  if (!match) throw Error('Invalid public record.');
  return JSON.parse(JSON.parse(match[1]));
}
export async function executeTool(name, input = {}) {
  const definition = tools.find((t) => t.name === name);
  if (!definition) throw Error('Unknown tool.');
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).some((k) => !Object.hasOwn(definition.inputSchema.properties, k))
  )
    throw Error('Unsupported arguments.');
  const status = await rpc('status', {});
  if (status?.node_info?.network !== profile.chainId) throw Error('Unexpected network.');
  if (name === 'list_projects')
    return query(`ProjectsJSON(${input.before === undefined ? 0 : positive(input.before)})`);
  if (name === 'list_milestones')
    return query(`ListJSON(${input.before === undefined ? 0 : positive(input.before)})`);
  if (name === 'get_profile')
    return query('ProfileJSON(address(' + JSON.stringify(address(input.address)) + '))');
  if (name === 'escrow_accounting') return query('AccountingJSON()');
  const id = positive(input.id),
    t = await query(`GetJSON(${id})`);
  if (
    !t ||
    t.ID !== id ||
    !/^[a-f\d]{64}$/.test(t.Digest ?? '') ||
    !Number.isSafeInteger(t.Project) ||
    t.Project < 1
  )
    throw Error('Invalid milestone record.');
  if (name === 'get_milestone')
    return {
      milestone: t,
      project: await query(`ProjectJSON(${t.Project})`),
      trust: 'Public RPC observation; not a light-client proof.',
    };
  const args = [String(id), t.Digest];
  let send;
  switch (input.action) {
    case 'Fund':
      if (
        typeof input.amount !== 'string' ||
        !/^[1-9]\d{0,12}$/.test(input.amount) ||
        BigInt(input.amount) > 1_000_000_000_000n
      )
        throw Error('Use an integer ugnot amount.');
      args.push(input.amount);
      send = input.amount + 'ugnot';
      break;
    case 'Apply':
      args.push(text(input.note, 400));
      break;
    case 'Assign':
      args.push(address(input.address));
      break;
    case 'Submit':
      if (!/^[a-f\d]{40}$/.test(input.commit ?? '')) throw Error('Use an exact commit.');
      args.push(String(positive(input.pr)), input.commit);
      break;
    case 'Review':
      if (typeof input.accept !== 'boolean' || !/^[a-f\d]{64}$/.test(t.Evidence ?? ''))
        throw Error('An explicit decision and recorded revision are required.');
      args.push(t.Evidence, String(input.accept), text(input.note ?? '', 400));
      break;
    case 'Dispute':
      args.push(text(input.note));
      break;
    case 'Resolve':
      if (!Number.isInteger(input.bps) || input.bps < 0 || input.bps > 10000)
        throw Error('Invalid basis-point allocation.');
      args.push(String(input.bps), text(input.note));
      break;
    case 'Settle':
      if (!/^[a-f\d]{64}$/.test(t.Evidence ?? '')) throw Error('No submitted revision.');
      args.push(t.Evidence);
      break;
    case 'Cancel':
      if (typeof input.accept !== 'boolean') throw Error('Cancellation consent must be explicit.');
      args.push(String(input.accept));
      break;
    case 'Rate':
      if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5)
        throw Error('Invalid rating.');
      args.push(String(input.rating), text(input.note ?? '', 400));
      break;
    case 'Refund':
    case 'Expire':
      break;
    default:
      throw Error('Unsupported action.');
  }
  const cliArgs = [
    'maketx',
    'call',
    '-remote',
    RPC,
    '-chainid',
    profile.chainId,
    '-pkgpath',
    REALM,
    '-func',
    input.action,
    '-gas-wanted',
    '150000000',
    '-gas-fee',
    '150000ugnot',
    '-broadcast=false',
  ];
  for (const arg of args) cliArgs.push('-args', arg);
  if (send) cliArgs.push('-send', send);
  cliArgs.push('<your-selected-network-key>');
  return {
    unsigned: true,
    broadcast: false,
    path: REALM,
    function: input.action,
    args,
    send: send ?? '',
    cli: { binary: 'gnokey', args: cliArgs },
    review:
      'Review roles, current state, amount and GitHub evidence before signing. No private key, password or signature is accepted by this tool.',
  };
}
export async function handleMessage(request) {
  if (
    !request ||
    request.jsonrpc !== '2.0' ||
    typeof request.method !== 'string' ||
    Array.isArray(request)
  )
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request' } };
  if (!Object.hasOwn(request, 'id')) return undefined;
  const reply = (result) => ({ jsonrpc: '2.0', id: request.id, result });
  if (request.method === 'initialize')
    return reply({
      protocolVersion: '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'bagley-workspace', version: '0.3.0' },
    });
  if (request.method === 'ping') return reply({});
  if (request.method === 'tools/list') return reply({ tools });
  if (request.method !== 'tools/call')
    return { jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'Unknown method' } };
  try {
    const result = await executeTool(request.params?.name, request.params?.arguments);
    return reply({ content: [{ type: 'text', text: JSON.stringify(result) }], isError: false });
  } catch (e) {
    return reply({
      content: [{ type: 'text', text: String(e.message ?? 'Tool failed').slice(0, 350) }],
      isError: true,
    });
  }
}
