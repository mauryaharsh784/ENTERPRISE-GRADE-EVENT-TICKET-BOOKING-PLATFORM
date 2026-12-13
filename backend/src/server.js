import { createApp } from './app.js';
import { assertRequiredDatabase, assertRequiredSecrets, env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { startReservationExpiryJob, stopReservationExpiryJob } from './jobs/reservationExpiry.job.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  assertRequiredSecrets();
  assertRequiredDatabase();
  await connectDatabase(env.mongodbUri, { dbName: 'eventify' });

  const app = createApp();
  startReservationExpiryJob();
  const server = app.listen(env.port, () => {
    logger.info(`Eventify backend listening on port ${env.port}`, { env: env.nodeEnv });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    stopReservationExpiryJob();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { error: err.message, stack: err.stack });
  process.exit(1);
});
