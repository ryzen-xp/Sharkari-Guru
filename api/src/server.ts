import { createRedis } from './redis.ts';
import { createDatabase } from './db/database.ts';
import { createAuth } from './auth.ts';
import { createApp } from './app.ts';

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
if (!process.env.REDIS_URL) throw new Error('REDIS_URL is required');
const redis=createRedis(process.env.REDIS_URL);
await redis.connect();
const app = await createApp({pool,auth,origin,redis});
app.addHook('onClose',async()=>{await pool.end();redis.disconnect();});
try {
  await app.listen({ port, host: process.env.HOST ?? '127.0.0.1' });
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
