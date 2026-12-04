import { env } from './config/env.js';
import { connectDb, disconnectDb } from './config/db.js';
import { createApp } from './app.js';
import { ensureDefaults } from './services/bootstrap.js';
import { startScheduler } from './jobs/scheduler.js';
import * as models from './models/index.js';
import { logger } from './utils/logger.js';

async function start() {
  await connectDb();
  // Unique indexes enforce financial and registration integrity, so they must exist before traffic.
  await Promise.all(Object.values(models).map((m) => m.init().then(() => m.createIndexes())));
  await ensureDefaults();
  const server = createApp().listen(env.PORT, '0.0.0.0', () => logger.info('API listening', { port: env.PORT, environment: env.NODE_ENV, storage: env.storageDriver, email: env.emailLive ? 'brevo' : 'preview' }));
  const stopScheduler = startScheduler();

  let closing = false;
  const shutdown = (signal) => {
    if (closing) return;
    closing = true;
    logger.info('Shutting down', { signal });
    stopScheduler();
    const force = setTimeout(() => process.exit(1), 10000);
    force.unref();
    server.close(async () => {
      await disconnectDb().catch(() => {});
      process.exit(0);
    });
    server.closeIdleConnections();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (error) => logger.error('Unhandled rejection', { error: String(error?.message ?? error) }));

start().catch((error) => {
  logger.error('Startup failed', { error: error.message });
  process.exit(1);
});
