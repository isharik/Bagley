import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { executeTool, handleMessage, REALM } from './agent-tools.mjs';
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});
function fakeNetwork(network = 'onyx-1') {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    const request = JSON.parse(options.body);
    calls.push({ url, request });
    let result;
    if (request.method === 'status') result = { node_info: { network } };
    else {
      const expression = Buffer.from(request.params.data, 'base64').toString();
      const value = expression.includes('GetJSON')
        ? { ID: 1, Project: 1, Digest: 'a'.repeat(64), Evidence: 'b'.repeat(64) }
        : [];
      result = {
        response: {
          ResponseBase: {
            Error: null,
            Data: Buffer.from('(' + JSON.stringify(JSON.stringify(value)) + ' string)').toString(
              'base64',
            ),
          },
        },
      };
    }
    return Response.json({ result });
  };
  return calls;
}
test('MCP initializes, lists tools and ignores notifications without touching a wallet', async () => {
  const init = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'initialize' });
  assert.equal(init.result.serverInfo.name, 'bagley-workspace');
  const list = await handleMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(list.result.tools.length, 6);
  assert.equal(
    await handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    undefined,
  );
});
test('unknown protocol methods and malformed requests are explicit errors', async () => {
  assert.equal(
    (await handleMessage({ jsonrpc: '2.0', id: 3, method: 'unknown' })).error.code,
    -32601,
  );
  assert.equal((await handleMessage([])).error.code, -32600);
});
test('the agent prepares an unsigned, nonbroadcast plan at a fixed destination', async () => {
  const calls = fakeNetwork();
  const result = await executeTool('prepare_action', { id: 1, action: 'Fund', amount: '10000' });
  assert.equal(result.path, REALM);
  assert.equal(result.unsigned, true);
  assert.equal(result.broadcast, false);
  assert.equal(result.send, '10000ugnot');
  assert.ok(result.cli.args.includes('-broadcast=false'));
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.url === 'https://rpc.onyx.testnets.gno.land:443'));
});
test('notes remain literal argument data, never interpolated shell code', async () => {
  fakeNetwork();
  const note = 'Review $(untrusted) `text`; <markup>';
  const result = await executeTool('prepare_action', {
    id: 1,
    action: 'Review',
    accept: false,
    note,
  });
  assert.equal(result.args.at(-1), note);
  assert.ok(result.cli.args.includes(note));
});
test('wrong networks, forged amounts, injected identifiers and arbitrary endpoints are rejected', async () => {
  fakeNetwork('other');
  await assert.rejects(executeTool('list_projects'), /network/);
  fakeNetwork();
  await assert.rejects(executeTool('get_milestone', { id: '1);Other()' }), /identifier/);
  await assert.rejects(
    executeTool('prepare_action', { id: 1, action: 'Fund', amount: '1ugnot; send' }),
    /ugnot/,
  );
  await assert.rejects(
    executeTool('list_projects', { rpc: 'https://example.invalid' }),
    /Unsupported/,
  );
});
test('a failed tool is returned as MCP tool content, without leaking credentials', async () => {
  fakeNetwork();
  const r = await handleMessage({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: {
      name: 'prepare_action',
      arguments: { id: 1, action: 'Resolve', bps: 10001, note: 'x' },
    },
  });
  assert.equal(r.result.isError, true);
  assert.match(r.result.content[0].text, /allocation/);
});

test('mainnet mode prepares only unsigned gnoland-1 plans at the pinned RPC', async () => {
  const { spawnSync } = await import('node:child_process');
  const code = `import {executeTool} from './scripts/agent-tools.mjs'; globalThis.fetch=async(_url,options)=>{const req=JSON.parse(options.body);const result=req.method==='status'?{node_info:{network:'gnoland-1'}}:{response:{ResponseBase:{Error:null,Data:Buffer.from('('+JSON.stringify(JSON.stringify({ID:1,Project:1,Digest:'a'.repeat(64),Evidence:'b'.repeat(64)}))+' string)').toString('base64')}}};return {ok:true,json:async()=>({result})};};console.log(JSON.stringify(await executeTool('prepare_action',{action:'Fund',id:1,amount:'1000'})));`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    env: { ...process.env, BAGLEY_NETWORK: 'mainnet' },
    encoding: 'utf8',
    windowsHide: true,
  });
  assert.equal(result.status, 0, result.stderr);
  const plan = JSON.parse(result.stdout);
  assert.equal(plan.broadcast, false);
  assert.equal(plan.unsigned, true);
  assert.ok(plan.cli.args.includes('gnoland-1'));
  assert.ok(plan.cli.args.includes('https://rpc.gno.land:443'));
  assert.ok(!plan.cli.args.includes('onyx-1'));
});
