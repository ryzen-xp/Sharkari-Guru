import { article } from './posting-guide.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../dist/app.js';

const token = `sg_${'a'.repeat(64)}`;
const content = { titleEn: 'Verified recruitment', summary: 'Official notice summary', officialUrl: 'https://example.gov/jobs', sourceUrl: 'https://example.gov/notice.pdf', bodyMarkdown: article };

test('integration rejects thin drafts before database writes', async t => {
  const { app, writes } = await setup(t);
  const response = await app.inject({ method: 'POST', url: '/api/v1/integrations/drafts', headers: { authorization: `Bearer ${token}` }, payload: { category: 'jobs', slug: 'thin-draft', content: { ...content, bodyMarkdown: 'Please verify the details later.' } } });
  assert.equal(response.statusCode, 422);
  assert.ok(response.json().issues.length);
  assert.ok(!writes.some(write => write.sql.startsWith('INSERT INTO notices')));
});
async function setup(t, { signedIn = false, validToken = true, active = true, owner = false, grants = [{ permission: 'content.create', categories: ['jobs'], ownership: 'own' }] } = {}) {
  const writes = [];
  const pool = {
    query: async (sql, params) => {
      writes.push({ sql, params });
      if (sql.includes('FROM integration_tokens WHERE token_hash')) return { rows: validToken ? [{ id: 'connection', user_id: 'writer', categories: ['jobs'] }] : [] };
      if (sql.includes('SELECT * FROM staff')) return { rows: active ? [{ user_id: 'writer', is_owner: owner, delegation: [] }] : [] };
      if (sql.includes('SELECT r.grants')) return { rows: [{ grants }] };
      if (sql.includes('INSERT INTO integration_tokens')) return { rows: [{ id: '11111111-1111-4111-8111-111111111111', name: params[1], categories: params[3] }] };
      if (sql.includes('INSERT INTO notices')) return { rows: [{ id: '11111111-1111-4111-8111-111111111111', version: 1 }] };
      return { rows: [], rowCount: 0 };
    },
    connect: async () => ({ query: (...args) => pool.query(...args), release() {} }),
  };
  const auth = { api: { getSession: async () => signedIn ? { user: { id: 'writer', emailVerified: true } } : null } };
  const app = await createApp({ pool, auth, origin: 'http://localhost:3000' });
  t.after(() => app.close());
  return { app, writes };
}

test('integration requires bearer auth and blocks invalid, revoked, or expired tokens', async t => {
  const { app } = await setup(t, { validToken: false });
  for (const authorization of ['', 'Bearer wrong', `Bearer ${token}`]) {
    assert.equal((await app.inject({ url: '/api/v1/integrations/access', headers: { authorization } })).statusCode, 401);
  }
});

test('integration respects token categories and current staff permissions', async t => {
  for (const options of [{ active: false }, { grants: [] }]) {
    const { app } = await setup(t, options);
    const response = await app.inject({ method: 'POST', url: '/api/v1/integrations/drafts', headers: { authorization: `Bearer ${token}` }, payload: { category: 'jobs', slug: 'verified-job', content } });
    assert.equal(response.statusCode, 403);
  }
  const { app } = await setup(t, { owner: true });
  const response = await app.inject({ method: 'POST', url: '/api/v1/integrations/drafts', headers: { authorization: `Bearer ${token}` }, payload: { category: 'results', slug: 'other-category', content } });
  assert.equal(response.statusCode, 403);
});

test('AI submission creates only a draft, preserves Markdown, and cannot publish', async t => {
  const { app, writes } = await setup(t);
  const response = await app.inject({ method: 'POST', url: '/api/v1/integrations/drafts', headers: { authorization: `Bearer ${token}` }, payload: { category: 'jobs', slug: 'verified-job', content } });
  assert.equal(response.statusCode, 201);
  assert.equal(response.json().state, 'draft');
  assert.equal(response.json().reviewRequired, true);
  assert.deepEqual(writes.find(write => write.sql.startsWith('INSERT INTO revisions')).params[1], content);
  assert.ok(!writes.some(write => write.sql.includes('published_revision=')));
  const publish = await app.inject({ method: 'POST', url: `/api/v1/staff/notices/${response.json().id}/publish`, headers: { authorization: `Bearer ${token}`, origin: 'http://localhost:3000' }, payload: { version: 1 } });
  assert.equal(publish.statusCode, 401);
});

test('AI content schema rejects unsafe source links and oversized Markdown', async t => {
  const { app } = await setup(t);
  for (const badContent of [{ ...content, officialUrl: 'javascript:alert(1)' }, { ...content, bodyMarkdown: 'x'.repeat(30001) }]) {
    assert.equal((await app.inject({ method: 'POST', url: '/api/v1/integrations/drafts', headers: { authorization: `Bearer ${token}` }, payload: { category: 'jobs', slug: 'test', content: badContent } })).statusCode, 400);
  }
});


test('staff and owners can issue scoped tokens, storing only the hash', async t => {
  for (const owner of [false, true]) {
    const { app, writes } = await setup(t, { signedIn: true, owner });
    const response = await app.inject({ method: 'POST', url: '/api/v1/staff/integrations', headers: { origin: 'http://localhost:3000' }, payload: { name: 'My AI', categories: ['jobs'] } });
    assert.equal(response.statusCode, 201);
    assert.match(response.json().token, /^sg_[a-f0-9]{64}$/);
    const insert = writes.find(write => write.sql.startsWith('INSERT INTO integration_tokens'));
    assert.equal(insert.params[0], 'writer');
    assert.match(insert.params[2], /^[a-f0-9]{64}$/);
    assert.ok(!JSON.stringify(writes).includes(response.json().token));
    assert.equal(response.headers['cache-control'], 'no-store');
  }
});

test('token creation rejects unauthorized categories, inactive staff and anonymous users', async t => {
  for (const [options, categories, status] of [
    [{ signedIn: true }, ['jobs', 'results'], 403],
    [{ signedIn: true, grants: [] }, ['jobs'], 403],
    [{ signedIn: true, active: false }, ['jobs'], 403],
    [{}, ['jobs'], 401],
  ]) {
    const { app, writes } = await setup(t, options);
    const response = await app.inject({ method: 'POST', url: '/api/v1/staff/integrations', headers: { origin: 'http://localhost:3000' }, payload: { name: 'My AI', categories } });
    assert.equal(response.statusCode, status);
    assert.ok(!writes.some(write => write.sql.startsWith('INSERT INTO integration_tokens')));
  }
});

test('staff without creation rights can list and revoke only their own connections', async t => {
  const { app, writes } = await setup(t, { signedIn: true, grants: [] });
  assert.equal((await app.inject({ url: '/api/v1/staff/integrations' })).statusCode, 200);
  const list = writes.find(write => write.sql.includes('FROM integration_tokens WHERE user_id'));
  assert.deepEqual(list.params, ['writer']);
  const response = await app.inject({ method: 'DELETE', url: '/api/v1/staff/integrations/11111111-1111-4111-8111-111111111111', headers: { origin: 'http://localhost:3000' } });
  assert.equal(response.statusCode, 404);
  const revoke = writes.find(write => write.sql.startsWith('UPDATE integration_tokens'));
  assert.ok(revoke.sql.includes('user_id=$2'));
  assert.equal(revoke.params[1], 'writer');
});
