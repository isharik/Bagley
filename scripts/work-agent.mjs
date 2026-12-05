import { executeTool, handleMessage } from './agent-tools.mjs';
if (process.argv[2] && process.argv[2] !== '--stdio') {
  try {
    const result = await executeTool(process.argv[2], JSON.parse(process.argv[3] ?? '{}'));
    console.log(JSON.stringify(result, null, 2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
} else {
  let buffer = '',
    queue = Promise.resolve(),
    pending = 0;
  const reply = (value) => {
    if (value) process.stdout.write(JSON.stringify(value) + '\n');
  };
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      if (Buffer.byteLength(line) > 65536 || pending >= 32) {
        reply({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32600, message: 'Request limit exceeded' },
        });
        continue;
      }
      pending++;
      queue = queue.then(async () => {
        try {
          reply(await handleMessage(JSON.parse(line)));
        } catch {
          reply({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON' } });
        } finally {
          pending--;
        }
      });
    }
    if (Buffer.byteLength(buffer) > 65536) {
      buffer = '';
      reply({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Message exceeds 64 KiB' },
      });
      process.stdin.destroy();
      process.exitCode = 1;
    }
  });
}
