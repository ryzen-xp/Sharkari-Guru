import { createDatabase,transaction } from './db/database.ts';
import { createRedis } from './redis.ts';

if (!process.env.DATABASE_URL || !process.env.REDIS_URL) throw new Error('DATABASE_URL and REDIS_URL are required');
const pool=createDatabase(process.env.DATABASE_URL);
const redis=createRedis(process.env.REDIS_URL);
await redis.connect();
let stopped=false;
for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{stopped=true;});
try {
  while (!stopped) {
    try {
      await transaction(pool,async client=>{
        const {rows}=await client.query("SELECT * FROM outbox WHERE completed_at IS NULL AND available_at<=now() ORDER BY id LIMIT 20 FOR UPDATE SKIP LOCKED");
        for (const event of rows) {
          if (event.event_type!=='content.changed') throw new Error('Unknown outbox event type');
          // Incrementing again after a retry is safe: generation only moves forward.
          await redis.incr('sharkari:content:generation');
          await client.query('UPDATE outbox SET completed_at=now(),attempts=attempts+1 WHERE id=$1',[event.id]);
        }
      });
    } catch { console.error('Outbox processing failed; retrying'); }
    if (!stopped) await new Promise(resolve=>setTimeout(resolve,1000));
  }
} finally {redis.disconnect();await pool.end();}
