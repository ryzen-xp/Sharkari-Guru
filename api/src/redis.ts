import { Redis } from 'ioredis';

export function createRedis(url: string) {
  const redis=new Redis(url,{lazyConnect:true,maxRetriesPerRequest:1,connectTimeout:5_000,enableOfflineQueue:false});
  redis.on('error',()=>{});
  return redis;
}
