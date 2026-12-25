import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../dist/app.js';

async function setup(t) {
  const app = await createApp();
  t.after(() => app.close());
  return app;
}

test('health and unknown routes have safe responses', async (t) => {
  const app = await setup(t);
  const live = await app.inject('/health/live');
  assert.equal(live.statusCode, 200);
  assert.equal(live.headers['cache-control'], 'no-store');
  assert.equal(live.headers['x-content-type-options'], 'nosniff');
  assert.equal(live.headers['access-control-allow-origin'], undefined);
  assert.deepEqual(live.json(), { status: 'alive' });
  assert.equal((await app.inject('/health/ready')).statusCode, 503);
  for (const url of ['/admin', '/api/auth', '/api/v1/notices']) {
    assert.equal((await app.inject(url)).statusCode, 404);
  }
  assert.equal((await app.inject({ url: '/health/live', method: 'POST' })).statusCode, 404);
});

test('oversized and malformed input and internal errors do not leak details', async (t) => {
  const app = await setup(t);
  app.post('/test-body', async () => ({ ok: true }));
  app.get('/test-error', async () => { throw new Error('secret-database-url'); });
  const large = await app.inject({ method: 'POST', url: '/test-body', payload: { value: 'x'.repeat(20_000) } });
  assert.equal(large.statusCode, 413);
  const malformed = await app.inject({ method: 'POST', url: '/test-body', headers: { 'content-type': 'application/json' }, payload: '{' });
  assert.equal(malformed.statusCode, 400);
  const failure = await app.inject('/test-error');
  assert.equal(failure.statusCode, 500);
  assert.deepEqual(failure.json(), { error: 'internal_error' });
});

test('forwarded headers cannot bypass per-address quotas', async (t) => {
  const app = await setup(t);
  for (let i = 0; i < 100; i++) {
    const response = await app.inject({ url: '/health/live', headers: { 'x-forwarded-for': `192.0.2.${i}` } });
    assert.equal(response.statusCode, 200);
  }
  const limited = await app.inject('/health/live');
  assert.equal(limited.statusCode, 429);
  assert.ok(limited.headers['retry-after']);
});
