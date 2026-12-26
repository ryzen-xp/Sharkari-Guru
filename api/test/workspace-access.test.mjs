import test from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { registerStaffRoutes } from '../dist/staff-routes.js';

async function setup(t, { signedIn = true, verified = true, active = true, owner = false, staff = true, roles = [] } = {}) {
  const app = Fastify();
  t.after(() => app.close());
  app.setErrorHandler((error, request, reply) => reply.code(error.statusCode || 500).send({ error: error.message }));
  const auth = { api: { getSession: async () => signedIn ? { user: { id: 'user-1', emailVerified: verified } } : null } };
  const pool = {
    query: async sql => {
      if (sql.includes('SELECT * FROM staff')) return { rows: staff && active ? [{ user_id: 'user-1', active, is_owner: owner, delegation: [] }] : [] };
      if (sql.includes('SELECT r.grants')) return { rows: roles.map(role => ({ grants: role.grants })) };
      if (sql.includes('SELECT r.name')) return { rows: roles.map(role => ({ name: role.name })) };
      throw new Error('Unexpected query');
    },
  };
  await registerStaffRoutes(app, pool, auth, 'http://localhost:3000');
  return app;
}

test('workspace access denies guests, unverified accounts, members, and inactive staff', async t => {
  for (const [options, expected] of [[{ signedIn: false }, 401], [{ verified: false }, 401], [{ staff: false }, 403], [{ active: false, owner: true }, 403]]) {
    const app = await setup(t, options);
    assert.equal((await app.inject('/api/v1/staff/access')).statusCode, expected);
  }
});

test('writer sees only assigned creation categories and their own role names', async t => {
  const app = await setup(t, { roles: [{ name: 'Jobs writer', grants: [
    { permission: 'content.create', categories: ['jobs', 'results'], ownership: 'own' },
    { permission: 'content.read', categories: ['scholarship'], ownership: 'any' },
  ] }] });
  const response = await app.inject('/api/v1/staff/access');
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { isOwner: false, roles: ['Jobs writer'], createCategories: ['jobs', 'results'] });
  assert.equal((await app.inject('/api/v1/staff/users')).statusCode, 403);
  assert.equal((await app.inject('/api/v1/staff/roles')).statusCode, 403);
});

test('review-only and unassigned staff cannot create posts', async t => {
  for (const roles of [[], [{ name: 'Reviewer', grants: [{ permission: 'content.review', categories: ['jobs'], ownership: 'any' }] }]]) {
    const app = await setup(t, { roles });
    const response = await app.inject('/api/v1/staff/access');
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json().createCategories, []);
    assert.equal(response.json().isOwner, false);
  }
});

test('active owner can create content in all supported categories', async t => {
  const app = await setup(t, { owner: true });
  const response = await app.inject('/api/v1/staff/access');
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().isOwner, true);
  assert.deepEqual(response.json().createCategories, ['jobs', 'results', 'admit-card', 'answer-key', 'admission', 'scholarship', 'important', 'syllabus', 'yojana', 'documents', '10th-iti']);
});
