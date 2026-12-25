import Fastify from 'fastify';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';

export async function createApp() {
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
  // Per-process limit; use a Redis store before deploying multiple API replicas.
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
  app.addHook('onSend', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
  });
  app.get('/health/live', async () => ({ status: 'alive' }));
  app.get('/health/ready', async (_request, reply) => {
    return reply.code(503).send({ status: 'not_configured' });
  });
  app.setNotFoundHandler((_request, reply) => {
    return reply.code(404).send({ error: 'not_found' });
  });
  app.setErrorHandler((error, _request, reply) => {
    const code = error instanceof Error && 'statusCode' in error ? error.statusCode : undefined;
    const status = typeof code === 'number' && code >= 400 && code < 500 ? code : 500;
    return reply.code(status).send({ error: status === 500 ? 'internal_error' : 'invalid_request' });
  });
  return app;
}
