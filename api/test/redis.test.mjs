import test from 'node:test';
import assert from 'node:assert/strict';
import {createRedis} from '../dist/redis.js';

test('Redis connection supports quota storage and does not queue writes when offline',{skip:!process.env.TEST_REDIS_URL},async t=>{
  const redis=createRedis(process.env.TEST_REDIS_URL);
  t.after(()=>redis.disconnect());
  await redis.connect();
  assert.equal(await redis.ping(),'PONG');
  const key=`integration:${Date.now()}`;
  await redis.set(key,'1','EX',5);
  assert.equal(await redis.incr(key),2);
  await redis.del(key);
  redis.disconnect();
  await assert.rejects(redis.incr(key));
});
