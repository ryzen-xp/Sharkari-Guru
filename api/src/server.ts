import { createApp } from './app.ts';

const rawPort = process.env.PORT ?? '4000';
const port = Number(rawPort);
if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}
const app = await createApp();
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
