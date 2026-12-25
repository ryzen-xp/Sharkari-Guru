import { createDatabase,transaction } from './database.ts';

const url=process.env.DATABASE_MIGRATION_URL??process.env.DATABASE_URL;
const email=process.env.BOOTSTRAP_OWNER_EMAIL;
if (!url || !email) throw new Error('Database URL and BOOTSTRAP_OWNER_EMAIL are required');
const pool=createDatabase(url);
try {
  await transaction(pool,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(742982)');
    if ((await client.query('SELECT user_id FROM staff WHERE is_owner')).rowCount) throw new Error('Owner already exists');
    const {rows:[user]}=await client.query('SELECT id FROM "user" WHERE lower(email)=lower($1) AND "emailVerified"=true',[email]);
    if (!user) throw new Error('Owner must first sign in with a verified Google account');
    await client.query('INSERT INTO staff(user_id,is_owner) VALUES ($1,true)',[user.id]);
    await client.query("INSERT INTO audit_events(actor_id,action,resource_id) VALUES ($1,'owner.bootstrap',$1)",[user.id]);
  });
  console.info('Owner created. Sign in with the verified Google account to use staff endpoints.');
} finally {await pool.end();}
