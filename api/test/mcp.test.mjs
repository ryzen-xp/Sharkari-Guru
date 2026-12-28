import { article } from './posting-guide.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('MCP stdio handshake, tool discovery, and draft submission work end to end', { timeout: 20000 }, async t => {
  const token = `sg_${'b'.repeat(64)}`;
  const requests = [];
  const api = http.createServer(async (request, response) => {
    let raw = ''; for await (const part of request) raw += part;
    requests.push({ path: request.url, authorization: request.headers.authorization, body: raw ? JSON.parse(raw) : null });
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify(request.url.endsWith('/access') ? { categories: ['jobs'], actions: ['create_draft'] } : { id: 'draft', state: 'draft', reviewRequired: true }));
  });
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
  t.after(() => api.close());
  const child = spawn(process.execPath, [fileURLToPath(new URL('../dist/mcp.js', import.meta.url))], { env: { ...process.env, SHARKARI_API_URL: `http://127.0.0.1:${api.address().port}`, SHARKARI_API_TOKEN: token }, stdio: ['pipe', 'pipe', 'pipe'] });
  t.after(() => child.kill());
  let sequence = 0, buffer = '';
  const pending = new Map();
  child.stdout.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, end); buffer = buffer.slice(end + 1);
      if (!line.trim()) continue;
      const message = JSON.parse(line);
      if (pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
    }
  });
  const request = (method, params) => new Promise(resolve => {
    const id = ++sequence; pending.set(id, resolve);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  const initialized = await request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'integration-test', version: '1.0.0' } });
  assert.ok(initialized.result.serverInfo);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  const list = await request('tools/list', {});
  assert.deepEqual(list.result.tools.map(tool => tool.name).sort(), ['create_draft', 'create_template_draft', 'get_post_template', 'get_posting_access']);
  const access = await request('tools/call', { name: 'get_posting_access', arguments: {} });
  assert.equal(access.result.isError, false);
  const draft = await request('tools/call', { name: 'create_draft', arguments: { category: 'jobs', slug: 'verified-example', content: { titleEn: 'Verified example', summary: 'Official source summary.', officialUrl: 'https://example.gov', sourceUrl: 'https://example.gov/notice', bodyMarkdown: article } } });
  assert.equal(draft.result.isError, false);
  assert.equal(JSON.parse(draft.result.content[0].text).state, 'draft');
  assert.equal(requests[1].path, '/api/v1/integrations/drafts');
  assert.equal(requests[1].authorization, `Bearer ${token}`);
  assert.equal(requests[1].body.content.bodyMarkdown, article);
  const invalid = await request('tools/call', { name: 'create_draft', arguments: { category: 'jobs', slug: 'bad' } });
  assert.equal(invalid.result.isError, true);
  assert.equal(requests.length, 2);
});
