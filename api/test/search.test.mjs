import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createApp } from '../dist/app.js';

test('public search bounds queries and parameterizes wildcard input', async t => {
  const calls = [];
  const app = await createApp({ pool: { query: async (sql, args) => { calls.push({ sql, args }); return { rows: [] }; } }, auth: {}, origin: 'http://localhost' });
  t.after(() => app.close());
  assert.equal((await app.inject('/api/v1/notices?q=railwy&category=jobs')).statusCode, 200);
  assert.equal(calls[0].args[4], 'railwy');
  assert.match(calls[0].sql, /r.id=n.published_revision/);
  assert.match(calls[0].sql, /NOT n.archived/);
  assert.equal((await app.inject(`/api/v1/notices?q=${'x'.repeat(201)}`)).statusCode, 400);
  assert.equal((await app.inject('/api/v1/notices?q=%25_%5C')).statusCode, 200);
  assert.equal(calls[1].args[5], '%\\%\\_\\\\%');
  assert.equal((await app.inject('/api/v1/notices')).statusCode, 200);
  assert.equal(calls[2].args.length, 4);
});

test('PostgreSQL search ranks matches, handles typos/Hindi, and isolates published content', { skip: !process.env.TEST_DATABASE_URL }, async t => {
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await client.connect();
  t.after(() => client.end());
  // Temporary tables shadow real tables on this connection and vanish on disconnect.
  await client.query(`CREATE TEMP TABLE notices (id uuid, category text, slug text, updated_at timestamptz, published_at timestamptz, created_at timestamptz, published_revision int, archived boolean);
    CREATE TEMP TABLE revisions (id int, content jsonb);
    INSERT INTO revisions VALUES
      (1,'{"titleEn":"Railway Recruitment","titleHi":"रेलवे भर्ती","bodyMarkdown":"Engineering vacancies"}'),
      (2,'{"titleEn":"Secret Draft"}'),
      (3,'{"titleEn":"Other Jobs","bodyMarkdown":"Railway information"}');
    INSERT INTO notices VALUES
      ('00000000-0000-0000-0000-000000000001','jobs','railway',now(),now()-interval '1 day',now(),1,false),
      ('00000000-0000-0000-0000-000000000002','jobs','draft',now(),null,now(),null,false),
      ('00000000-0000-0000-0000-000000000003','jobs','archived',now(),now(),now(),1,true),
      ('00000000-0000-0000-0000-000000000004','jobs','other',now(),now(),now(),3,false);`);
  // Run the actual migration against pre-existing records to verify backfilling.
  await client.query(await readFile(new URL('../migrations/005_notice_search.sql', import.meta.url), 'utf8'));
  const app = await createApp({ pool: client, auth: {}, origin: 'http://localhost' });
  t.after(() => app.close());
  const find = async (q, extra = '') => {
    const response = await app.inject(`/api/v1/notices?q=${encodeURIComponent(q)}${extra}`);
    assert.equal(response.statusCode, 200, response.body);
    return response.json().items;
  };
  for (const term of ['railwy', 'rail', 'भर्ती', 'engineer', 'railway engineering']) {
    assert.equal((await find(term))[0]?.slug, 'railway', term);
  }
  assert.deepEqual((await find('railway')).map(row => row.slug), ['railway', 'other']);
  assert.deepEqual((await find('railway', '&limit=1&offset=1')).map(row => row.slug), ['other']);
  for (const term of ['secret', '%', "' OR true --", 'nonexistentxyz']) assert.deepEqual(await find(term), [], term);
  assert.deepEqual(await find('railway', '&category=results'), []);
  await client.query(`UPDATE revisions SET content='{"titleEn":"Nursing Vacancy"}' WHERE id=1`);
  assert.equal((await find('nursing'))[0]?.slug, 'railway');
  await client.query('UPDATE notices SET published_revision=NULL WHERE published_revision=1');
  assert.deepEqual(await find('nursing'), []);
});
