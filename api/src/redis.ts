import { Redis } from 'ioredis';

export function createRedis(url: string) {
  const redis=new Redis(url,{lazyConnect:true,maxRetriesPerRequest:1,connectTimeout:5_000,enableOfflineQueue:false,
    // rediss:// addons terminate TLS with certificates node does not trust by default
    ...(url.startsWith('rediss://')?{tls:{rejectUnauthorized:false}}:{})});
  redis.on('error',()=>{});
  return redis;
}
