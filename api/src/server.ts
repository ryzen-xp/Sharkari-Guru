import { createRedis } from './redis.ts';
import { createDatabase,transaction } from './db/database.ts';
import { createAuth } from './auth.ts';
import { createApp } from './app.ts';
import { migrate } from './db/migrate.ts';
import { getMigrations } from 'better-auth/db/migration';

const rawPort = process.env.PORT ?? '4000';
const port = Number(rawPort);
if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}
const databaseUrl=process.env.DATABASE_URL;
const origin=process.env.SITE_URL;
const secret=process.env.AUTH_SECRET;
const googleId=process.env.GOOGLE_CLIENT_ID ?? '';
const googleSecret=process.env.GOOGLE_CLIENT_SECRET ?? '';
if (!databaseUrl || !origin || !secret || secret.length < 32) {
  throw new Error('DATABASE_URL, SITE_URL and AUTH_SECRET (32+ characters) are required');
}
if (Boolean(googleId) !== Boolean(googleSecret)) throw new Error('Configure both Google credentials together');
const parsedOrigin=new URL(origin);
if (parsedOrigin.origin !== origin || (parsedOrigin.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && parsedOrigin.hostname === 'localhost'))) {
  throw new Error('SITE_URL must be an HTTPS origin (localhost HTTP allowed in development)');
}
const pool=createDatabase(databaseUrl);
const auth=createAuth(pool,{origin,secret,googleId,googleSecret});

// Terminal-free deploys: apply SQL + better-auth table migrations and (best-effort) claim the owner on every boot.
// Bounded retries absorb provider cold starts (sleeping databases/DNS races) inside the platform healthcheck window.
let migrated=false;
for (let attempt=1; attempt<=3 && !migrated; attempt++) {
  try {
    await migrate(pool);
    await (await getMigrations(auth.options)).runMigrations();
    migrated=true;
    console.info('Database migrations applied.');
  } catch (error) {
    console.warn(`Migration attempt ${attempt} failed:`, error instanceof Error?error.message:error);
    if (attempt<3) await new Promise(resolve=>setTimeout(resolve,5_000));
    else { console.error('Migrations failed after retries; exiting so the platform surfaces the failure.'); process.exit(1); }
  }
}
const bootstrapEmail=process.env.BOOTSTRAP_OWNER_EMAIL;
if (bootstrapEmail) {
  try {
    await transaction(pool,async client=>{
      await client.query('SELECT pg_advisory_xact_lock(742982)');
      if ((await client.query('SELECT 1 FROM staff WHERE is_owner LIMIT 1')).rowCount) return;
      const {rows:[user]}=await client.query('SELECT id FROM "user" WHERE lower(email)=lower($1) AND "emailVerified"=true',[bootstrapEmail]);
      if (!user) { console.warn(`BOOTSTRAP_OWNER_EMAIL ${bootstrapEmail} has not signed in yet; owner claim retries on next boot.`); return; }
      await client.query('INSERT INTO staff(user_id,is_owner) VALUES ($1,true)',[user.id]);
      await client.query("INSERT INTO audit_events(actor_id,action,resource_id) VALUES ($1,'owner.bootstrap',$1)",[user.id]);
      console.info(`Owner bootstrapped for ${bootstrapEmail}.`);
    });
  } catch (error) { console.warn('Owner bootstrap skipped:', error instanceof Error?error.message:error); }
}

if (!process.env.REDIS_URL) throw new Error('REDIS_URL is required');
// shortcut: Redis is rate-limit backing only; degrade to in-memory limiting when the
// handshake keeps failing (wrong URL or boot-time DNS races), when Redis-backed
// limiting across replicas becomes required
const redis=createRedis(process.env.REDIS_URL);
let redisReady: Awaited<ReturnType<typeof redis.connect>> | undefined;
for (let attempt=1; attempt<=3 && !redisReady; attempt++) {
  try { redisReady = await redis.connect(); }
  catch (error) {
    console.warn(`Redis connect attempt ${attempt} failed:`, error instanceof Error?error.message:error);
    if (attempt===3) console.warn('Continuing without Redis; rate limiting falls back to in-memory per instance.');
    else await new Promise(resolve=>setTimeout(resolve,2_000*attempt));
  }
}
const app = await createApp({pool,auth,origin,...(redisReady?{redis}:{})});
app.addHook('onClose',async()=>{await pool.end();redis.disconnect();});
try {
  await app.listen({ port, host: process.env.HOST ?? '0.0.0.0' });
  console.info(`API listening on port ${port}`);
} catch {
  console.error('API failed to start');
  process.exit(1);
}
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    const timeout = setTimeout(() => process.exit(1), 10_000);
    timeout.unref();
    app.close().then(() => { clearTimeout(timeout); }, () => process.exit(1));
  });
}
