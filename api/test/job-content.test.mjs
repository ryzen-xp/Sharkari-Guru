import test from 'node:test';
import assert from 'node:assert/strict';
import fixture from '../../tests/fixtures/job.json' with { type: 'json' };
import { richTextErrors, jobContentErrors, blankJobContent, insertJobTemplate, safeLink } from '../dist/job-content.js';
import { createApp } from '../dist/app.js';
import { createNotice, editNotice, transition } from '../dist/content.js';
const clone = () => structuredClone(fixture);
const p = text => ({ type: 'paragraph', content: [{ type: 'text', text }] });

test('structured facts have one authoritative source and unknown dates remain unknown', () => {
  assert.deepEqual(jobContentErrors(fixture, true), []);
  for (const mutate of [c => c.dates.exam = '2027-03-01', c => c.dates.last = '2026-01-01', c => c.dates.start = '2027-02-30', c => c.vacancies = 99, c => c.bodyMarkdown = 'Duplicate article', c => c.editorFields = {}, c => c.jobDetails.fees[0].amount = -1, c => c.jobDetails.ageMax = 10]) {
    const c = clone(); mutate(c); assert.ok(jobContentErrors(c).length);
  }
  const empty = blankJobContent(); empty.titleEn = 'Fictional draft'; empty.summary = 'Testing'; empty.sourceUrl = fixture.sourceUrl; empty.officialUrl = fixture.officialUrl;
  assert.deepEqual(jobContentErrors(empty), []);
  assert.ok(jobContentErrors(empty, true).length);
  assert.deepEqual(jobContentErrors({ titleEn: 'Legacy', bodyMarkdown: 'Old Markdown', editorFields: { titleEn: 'Legacy' } }), []);
});

test('template insertion is idempotent and does not replace facts or rich content', () => {
  const inserted = insertJobTemplate(fixture);
  assert.deepEqual(insertJobTemplate(inserted), inserted);
  assert.deepEqual(inserted.richSections.qualifications, fixture.richSections.qualifications);
  assert.deepEqual(inserted.jobDetails, fixture.jobDetails);
  assert.deepEqual(inserted.dates, fixture.dates);
  assert.equal(inserted.dateStatus.exam, 'tba');
});

test('rich JSON rejects executable links, foreign nodes, attributes and excessive depth', () => {
  for (const href of ['javascript:alert(1)', 'data:text/html,bad', '//evil.example', 'https://user:password@example.org', 'java\nscript:evil']) {
    assert.equal(safeLink(href), false);
    assert.ok(richTextErrors({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Unsafe', marks: [{ type: 'link', attrs: { href } }] }] }] }).length);
  }
  for (const content of [[{ type: 'image', attrs: { src: 'https://example.org' } }], [{ ...p('Text'), attrs: { onclick: 'bad' } }], [{ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Bad heading' }] }]]) assert.ok(richTextErrors({ type: 'doc', content }).length);
  assert.deepEqual(richTextErrors({ type: 'doc', content: [p(' ')] }), []);
  const deep = { type: 'doc', content: [] }; let target = deep;
  for (let i = 0; i < 25; i++) { const list = { type: 'bulletList', content: [{ type: 'listItem', content: [p('Nested')] }] }; target.content.push(list); target = list.content[0]; }
  assert.ok(richTextErrors(deep).length);
});

test('merged tables must be rectangular and reject overlapping spans', () => {
  const cell = (text, attrs = {}) => ({ type: 'tableCell', attrs, content: [p(text)] });
  const table = { type: 'doc', content: [{ type: 'table', content: [{ type: 'tableRow', content: [cell('Merged', { colspan: 2, rowspan: 1 })] }, { type: 'tableRow', content: [cell('A'), cell('B')] }] }] };
  assert.deepEqual(richTextErrors(table), []);
  table.content[0].content[1].content.pop(); assert.ok(richTextErrors(table).length);
});

async function setup(t) {
  const writes = [];
  const pool = { query: async (sql, params) => {
    if (sql.includes('SELECT * FROM staff')) return { rows: [{ user_id: 'writer', is_owner: true, delegation: [] }] };
    if (sql.includes('SELECT r.grants')) return { rows: [] };
    writes.push({ sql, params });
    if (sql.includes('INSERT INTO notices')) return { rows: [{ id: '11111111-1111-4111-8111-111111111111', version: 1 }] };
    return { rows: [], rowCount: 0 };
  }, connect: async () => ({ query: (...args) => pool.query(...args), release() {} }) };
  const auth = { api: { getSession: async () => ({ user: { id: 'writer', emailVerified: true } }) } };
  const app = await createApp({ pool, auth, origin: 'http://localhost:3000' }); t.after(() => app.close());
  return { app, writes };
}

test('HTTP saves validated JSON unchanged and rejects unsafe data before inserting revisions', async t => {
  const { app, writes } = await setup(t);
  const post = content => app.inject({ method: 'POST', url: '/api/v1/staff/notices', headers: { origin: 'http://localhost:3000' }, payload: { category: 'jobs', slug: 'fictional-records', content } });
  assert.equal((await post(fixture)).statusCode, 201);
  assert.deepEqual(writes.find(w => w.sql.startsWith('INSERT INTO revisions')).params[1], fixture);
  writes.length = 0;
  const bad = clone(); bad.richSections.qualifications.content[0].content[0].marks = [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }];
  const response = await post(bad); assert.equal(response.statusCode, 422); assert.match(response.json().error, /Links must use/);
  assert.equal(writes.filter(w => w.sql.startsWith('INSERT')).length, 0);
});

test('editing and publishing keep version checks, independent review and draft isolation', async () => {
  const actor = { id: 'writer', active: true, owner: false, grants: ['edit', 'review', 'publish'].map(action => ({ permission: `content.${action}`, categories: ['jobs'], ownership: 'any' })), delegation: [] };
  const reviewer = { ...actor, id: 'reviewer' };
  const notice = { id: 'notice', category: 'jobs', author_id: 'writer', version: 1 };
  const revision = { id: 'revision', state: 'draft', author_id: 'writer', content: clone() };
  const writes = [];
  const pool = { connect: async () => ({ release() {}, query: async (sql, params) => {
    if (sql.startsWith('SELECT * FROM notices')) return { rows: [notice] };
    if (sql.startsWith('SELECT * FROM revisions')) return { rows: [revision] };
    writes.push({ sql, params }); return { rows: [] };
  } }) };
  await assert.rejects(transition(pool, actor, 'notice', 1, 'publish'), { statusCode: 409 });
  revision.state = 'submitted';
  await assert.rejects(transition(pool, actor, 'notice', 1, 'review'), { statusCode: 403 });
  revision.state = 'approved';
  revision.content.richSections.qualifications = { type: 'doc', content: [{ type: 'paragraph' }] };
  await assert.rejects(transition(pool, reviewer, 'notice', 1, 'publish'), { statusCode: 422 });
  revision.content = clone();
  await assert.rejects(editNotice(pool, actor, 'notice', 0, fixture), { statusCode: 409 });
  writes.length = 0;
  await editNotice(pool, actor, 'notice', 1, fixture);
  assert.ok(writes.some(w => w.sql.startsWith('INSERT INTO revisions')));
  assert.ok(!writes.some(w => w.sql.includes('published_revision=')));
  const unauthorized = { ...actor, owner: false };
  await assert.rejects(createNotice(pool, unauthorized, { category: 'jobs', slug: 'test', content: fixture }), { statusCode: 403 });
});
