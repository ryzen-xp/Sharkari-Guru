import { HttpError } from './policy.ts';
import type { Redis } from 'ioredis';
import type pg from 'pg';
import type { Auth } from './auth.ts';
import { registerRoutes } from './routes.ts';
import Fastify from 'fastify';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';

export async function createApp(services?: { pool: pg.Pool; auth: Auth; origin: string; redis?: Redis }) {
  const app = Fastify({
    logger: false,
    trustProxy: false,
    requestIdHeader: false,
    bodyLimit: 16_384,
    requestTimeout: 15_000,
    connectionTimeout: 15_000,
    keepAliveTimeout: 5_000,
    maxRequestsPerSocket: 100,
    http: { maxHeaderSize: 8192 },
  });

  await app.register(helmet);
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute', ...(services?.redis ? {redis:services.redis,skipOnError:false} : {}) });
  app.addHook('onSend', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
  });
  app.get('/health/live', async () => ({ status: 'alive' }));
  app.get('/health/ready', async (_request, reply) => {
    if (!services) return reply.code(503).send({ status: 'not_configured' });
    try { await services.pool.query('SELECT 1'); if (services.redis && services.redis.status==='ready') await services.redis.ping(); return { status: 'ready' }; }
    catch { return reply.code(503).send({status:'unavailable'}); }
  });
  app.setNotFoundHandler((_request, reply) => {
    return reply.code(404).send({ error: 'not_found' });
  });
  app.setErrorHandler((error, _request, reply) => {
    if(error && typeof error==='object' && 'code' in error && error.code==='23505')return reply.code(409).send({error:'An entry with these details already exists.'});
    const code = error instanceof Error && 'statusCode' in error ? error.statusCode : undefined;
    const status = typeof code === 'number' && code >= 400 && code < 500 ? code : 500;
    return reply.code(status).send({ error: error instanceof HttpError ? error.message : status === 500 ? 'internal_error' : 'invalid_request' });
  });
  if (services) await registerRoutes(app,services.pool,services.auth,services.origin);
  return app;
}
