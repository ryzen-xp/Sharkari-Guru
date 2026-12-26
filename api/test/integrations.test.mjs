import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../dist/app.js';

const token = `sg_${'a'.repeat(64)}`;
const content = { titleEn: 'Verified recruitment', summary: 'Official notice summary', officialUrl: 'https://example.gov/jobs', sourceUrl: 'https://example.gov/notice.pdf', bodyMarkdown: '## Eligibility\nSee official notice.' };
async function setup(t, { validToken = true, active = true, owner = false, grants = [{ permission: 'content.create', categories: ['jobs'], ownership: 'own' }] } = {}) {
  const writes = [];
  const pool = {
    query: async (sql, params) => {
      writes.push({ sql, params });
      if (sql.includes('FROM integration_tokens WHERE token_hash')) return { rows: validToken ? [{ id: 'connection', user_id: 'writer', categories: ['jobs'] }] : [] };
      if (sql.includes('SELECT * FROM staff')) return { rows: active ? [{ user_id: 'writer', is_owner: owner, delegation: [] }] : [] };
      if (sql.includes('SELECT r.grants')) return { rows: [{ grants }] };
      if (sql.includes('INSERT INTO notices')) return { rows: [{ id: '11111111-1111-4111-8111-111111111111', version: 1 }] };
      return { rows: [], rowCount: 0 };
    },
    connect: async () => ({ query: (...args) => pool.query(...args), release() {} }),
  };
  const auth = { api: { getSession: async () => null } };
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
