import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from '../dist/db/database.js';
import { migrate } from '../dist/db/migrate.js';
import { createNotice, transition, editNotice, deleteNotice } from '../dist/content.js';

const url = process.env.TEST_DATABASE_URL;
test('PostgreSQL migration and publication preserve review and concurrency constraints', { skip: !url }, async t => {
  const pool = createDatabase(url);
  await migrate(pool);
  await migrate(pool);
  const actor = {id:'integration-writer',active:true,owner:false,grants:['create','edit','submit','review','publish','unpublish','delete'].map(action=>({permission:`content.${action}`,categories:['jobs'],ownership:'any'})),delegation:[]};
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
  const published=(await pool.query('SELECT published_revision FROM notices WHERE id=$1',[notice.id])).rows[0].published_revision;
  await editNotice(pool,actor,notice.id,4,{titleEn:'Updated draft',summary:'Changed',sourceUrl:'https://example.com',officialUrl:'https://example.com'});
  assert.equal((await pool.query('SELECT published_revision FROM notices WHERE id=$1',[notice.id])).rows[0].published_revision,published);
  await assert.rejects(editNotice(pool,actor,notice.id,4,{}),{statusCode:409});
  await assert.rejects(transition(pool,reviewer,notice.id,5,'publish'),{statusCode:409});
  await transition(pool,reviewer,notice.id,5,'unpublish');
  await deleteNotice(pool,reviewer,notice.id,6);
  await assert.rejects(transition(pool,reviewer,notice.id,7,'submit'),{statusCode:404});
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
  assert.equal((await app.inject({method:'POST',url:'/api/v1/setup/bootstrap',payload:{}})).statusCode,404);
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
  const owner={id:'owner-test',active:true,owner:true,grants:[],delegation:[]};
  await assert.rejects(assignRoles(pool,owner,owner.id,[]),{statusCode:403});
  await assert.rejects(assignRoles(pool,owner,'missing-user',[]),{statusCode:404});
  const reader={...owner,owner:false};
  await assert.rejects(assignRoles(pool,reader,'missing-user',[]),{statusCode:403});
});

test('Google-authenticated scoped staff need no MFA and cannot list or delete other authors drafts',{skip:!url},async t=>{
  const {createApp}=await import('../dist/app.js');
  const pool=createDatabase(url);
  const id=`staff-test-${Date.now()}`;
  const actor={id,active:true,owner:true,grants:[],delegation:[]};
  await pool.query('INSERT INTO staff(user_id) VALUES ($1)',[id]);
  const {rows:[role]}=await pool.query('INSERT INTO roles(name,grants) VALUES ($1,$2) RETURNING id',[id,JSON.stringify([{permission:'content.edit',categories:['jobs'],ownership:'own'},{permission:'content.delete',categories:['jobs'],ownership:'own'}])]);
  await pool.query('INSERT INTO staff_roles(user_id,role_id) VALUES ($1,$2)',[id,role.id]);
  const content={titleEn:'Scoped notice',summary:'Testing',officialUrl:'https://ssc.gov.in',sourceUrl:'https://ssc.gov.in'};
  const own=await createNotice(pool,actor,{category:'jobs',slug:`own-${Date.now()}`,content});
  const other=await createNotice(pool,{...actor,id:'different-author'},{category:'jobs',slug:`other-${Date.now()}`,content});
  const auth={api:{getSession:async()=>({user:{id,emailVerified:true}})},handler:async()=>new Response(null,{status:404})};
  const app=await createApp({pool,auth,origin:'http://localhost:3000'});
  t.after(async()=>{
    await app.close();
    for(const notice of [own,other]){
      await pool.query('DELETE FROM revisions WHERE notice_id=$1',[notice.id]);
      await pool.query('DELETE FROM outbox WHERE resource_id=$1',[notice.id]);
      await pool.query('DELETE FROM notices WHERE id=$1',[notice.id]);
      await pool.query('DELETE FROM audit_events WHERE resource_id=$1',[notice.id]);
    }
    await pool.query('DELETE FROM staff WHERE user_id=$1',[id]);
    await pool.query('DELETE FROM roles WHERE id=$1',[role.id]);
    await pool.end();
  });
  for (const headers of [{}, {origin:'https://untrusted.example'}]) {
    assert.equal((await app.inject({method:'DELETE',url:`/api/v1/me/saved/${own.id}`,headers})).statusCode,403);
  }
  const list=await app.inject('/api/v1/staff/notices');
  assert.equal(list.statusCode,200);
  assert.deepEqual(list.json().items.map(item=>item.id),[own.id]);
  assert.equal((await app.inject(`/api/v1/staff/notices/${other.id}`)).statusCode,403);
  const deletion={method:'DELETE',headers:{origin:'http://localhost:3000'},payload:{version:1}};
  assert.equal((await app.inject({...deletion,url:`/api/v1/staff/notices/${other.id}`})).statusCode,403);
  assert.equal((await app.inject({...deletion,url:`/api/v1/staff/notices/${own.id}`})).statusCode,200);
  await pool.query('UPDATE staff SET active=false WHERE user_id=$1',[id]);
  assert.equal((await app.inject('/api/v1/staff/notices')).statusCode,403);
});
