import test from 'node:test';
import assert from 'node:assert/strict';
import fixture from '../../tests/fixtures/job.json' with { type: 'json' };
import { transition } from '../dist/content.js';
import { permissions, requirePermission } from '../dist/policy.js';

const owner = { id: 'owner', active: true, owner: true, grants: [], delegation: [] };
function setup(state, author = owner.id) {
  const notice = { id: 'notice', category: 'jobs', author_id: author, version: 3 };
  const revision = { id: 'revision', state, author_id: author, content: structuredClone(fixture) };
  const writes = [];
  const pool = { connect: async () => ({ release() {}, query: async (sql, params) => {
    if (sql.startsWith('SELECT * FROM notices')) return { rows: [notice] };
    if (sql.startsWith('SELECT * FROM revisions')) return { rows: [revision] };
    writes.push({ sql, params });
    return { rows: [] };
  } }) };
  return { pool, notice, revision, writes };
}

test('active owner has every permission without role assignments', () => {
  for (const permission of permissions) {
    assert.doesNotThrow(() => requirePermission(owner, permission, { category: 'yojana', authorId: 'other' }));
    assert.throws(() => requirePermission({ ...owner, active: false }, permission, { category: 'yojana', authorId: 'other' }), { statusCode: 403 });
  }
});

test('owner publishes own and other authors drafts or submissions directly with audit and cache invalidation', async () => {
  for (const state of ['draft', 'submitted', 'approved']) {
    for (const author of ['owner', 'writer']) {
      const { pool, writes } = setup(state, author);
      assert.deepEqual(await transition(pool, owner, 'notice', 3, 'publish'), { id: 'notice', version: 4 });
      assert.ok(writes.some(w => w.sql.startsWith('UPDATE revisions') && w.params[0] === 'published'));
      assert.ok(writes.some(w => w.sql.includes('published_revision=$1') && w.params[0] === 'revision'));
      assert.ok(writes.some(w => w.sql.startsWith('INSERT INTO audit_events') && w.params[0] === 'owner' && w.params[1] === 'content.publish'));
      assert.ok(writes.some(w => w.sql.startsWith('INSERT INTO outbox')));
    }
  }
});

test('owner may approve their own submitted revision', async () => {
  const { pool, writes } = setup('submitted');
  await transition(pool, owner, 'notice', 3, 'review');
  assert.ok(writes.some(w => w.sql.startsWith('UPDATE revisions') && w.params[0] === 'approved' && w.params[1] === true && w.params[2] === owner.id));
});

test('owner bypass preserves content validation, version, active status and publication state checks', async () => {
  for (const [change, actor, version, statusCode] of [
    [() => {}, owner, 2, 409],
    [() => {}, { ...owner, active: false }, 3, 403],
    [s => { s.revision.state = 'published'; }, owner, 3, 409],
    [s => { s.notice.archived = true; }, owner, 3, 404],
    [s => { s.revision.content.richSections.qualifications = { type: 'doc', content: [{ type: 'paragraph' }] }; }, owner, 3, 422],
  ]) {
    const s = setup('draft'); change(s);
    await assert.rejects(transition(s.pool, actor, 'notice', version, 'publish'), { statusCode });
    assert.ok(!s.writes.some(w => /^(UPDATE|INSERT)/.test(w.sql)));
  }
});

test('non-owner with all grants still needs independent review', async () => {
  const actor = { ...owner, owner: false, grants: permissions.map(permission => ({ permission, categories: ['jobs'], ownership: 'any' })) };
  for (const state of ['draft', 'submitted']) {
    const { pool } = setup(state);
    await assert.rejects(transition(pool, actor, 'notice', 3, 'publish'), { statusCode: 409 });
  }
  await assert.rejects(transition(setup('submitted').pool, actor, 'notice', 3, 'review'), { statusCode: 403 });
});
