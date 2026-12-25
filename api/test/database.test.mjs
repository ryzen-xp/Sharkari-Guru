import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from '../dist/db/database.js';
import { migrate } from '../dist/db/migrate.js';
import { createNotice, transition } from '../dist/content.js';

const url = process.env.TEST_DATABASE_URL;
test('PostgreSQL migration and publication preserve review and concurrency constraints', { skip: !url }, async t => {
  const pool = createDatabase(url);
  await migrate(pool);
  await migrate(pool);
  const actor = {id:'integration-writer',active:true,owner:true,mfa:true,grants:[],delegation:[]};
  const reviewer = {...actor,id:'integration-reviewer'};
  const notice = await createNotice(pool,actor,{category:'jobs',slug:`test-${Date.now()}`,content:{titleEn:'Test notice',summary:'Integration test',sourceUrl:'https://example.com/source',officialUrl:'https://example.com'}});
  t.after(async () => {
    await pool.query('UPDATE notices SET published_revision=NULL WHERE id=$1',[notice.id]);
    await pool.query('DELETE FROM revisions WHERE notice_id=$1',[notice.id]);
    await pool.query('DELETE FROM outbox WHERE resource_id=$1',[notice.id]);
    await pool.query('DELETE FROM notices WHERE id=$1',[notice.id]);
    await pool.query('DELETE FROM audit_events WHERE resource_id=$1',[notice.id]);
    await pool.end();
  });
  await assert.rejects(transition(pool,actor,notice.id,1,'publish'),{statusCode:409});
  await transition(pool,actor,notice.id,1,'submit');
  await assert.rejects(transition(pool,actor,notice.id,2,'review'),{statusCode:403});
  await transition(pool,reviewer,notice.id,2,'review');
  const results = await Promise.allSettled([transition(pool,reviewer,notice.id,3,'publish'),transition(pool,reviewer,notice.id,3,'publish')]);
  assert.equal(results.filter(result=>result.status==='fulfilled').length,1);
  assert.equal((await pool.query('SELECT * FROM outbox WHERE resource_id=$1',[notice.id])).rowCount,1);
  await transition(pool,reviewer,notice.id,4,'unpublish');
  assert.equal((await pool.query('SELECT published_revision FROM notices WHERE id=$1',[notice.id])).rows[0].published_revision,null);
});

test('public routes cannot read drafts and reject unauthenticated account access', { skip: !url }, async t => {
  const { createAuth } = await import('../dist/auth.js');
  const { createApp } = await import('../dist/app.js');
  const { getMigrations } = await import('better-auth/db/migration');
  const pool=createDatabase(url);
  const auth=createAuth(pool,{origin:'http://localhost:3000',secret:'integration-test-secret-not-for-production-123456789',googleId:'',googleSecret:''});
  const migration=await getMigrations(auth.options);
  await migration.runMigrations();
  const app=await createApp({pool,auth,origin:'http://localhost:3000'});
  t.after(async()=>{await app.close();await pool.end();});
  assert.equal((await app.inject('/api/v1/me')).statusCode,401);
  const list=await app.inject('/api/v1/notices');
  assert.equal(list.statusCode,200);
  assert.ok(Array.isArray(list.json().items));
  assert.equal((await app.inject('/api/v1/notices/not-a-uuid')).statusCode,400);
  assert.equal((await app.inject('/api/v1/notices?limit=10000')).statusCode,400);
  assert.equal((await app.inject({method:'POST',url:'/api/v1/notices',payload:{}})).statusCode,404);
  const write={method:'POST',url:'/api/v1/staff/notices',payload:{category:'jobs',slug:'forged',content:{titleEn:'Forged',summary:'test',sourceUrl:'https://example.com',officialUrl:'https://example.com'}}};
  assert.equal((await app.inject(write)).statusCode,403);
  assert.equal((await app.inject({...write,headers:{origin:'http://localhost:3000'}})).statusCode,401);
});

test('staff role assignment rejects self promotion, unknown users and delegated privilege expansion', {skip:!url},async t=>{
  const {assignRoles}=await import('../dist/roles.js');
  const pool=createDatabase(url);
  t.after(()=>pool.end());
  const owner={id:'owner-test',active:true,owner:true,mfa:true,grants:[],delegation:[]};
  await assert.rejects(assignRoles(pool,owner,owner.id,[]),{statusCode:403});
  await assert.rejects(assignRoles(pool,owner,'missing-user',[]),{statusCode:404});
  const reader={...owner,owner:false};
  await assert.rejects(assignRoles(pool,reader,'missing-user',[]),{statusCode:403});
});
