import Fastify from 'fastify';
import cors from '@fastify/cors';
import { CONFIG } from './config';
import { disconnectPrisma } from './services/prisma';
import { signalsRoutes } from './routes/signals';
import { scoresRoutes } from './routes/scores';
import { membersRoutes } from './routes/members';
import { communitiesRoutes } from './routes/communities';
import { badgesRoutes } from './routes/badges';
import { errorHandler } from './lib/errors';
import { logger } from './lib/logger';
import { getMetricsSnapshot } from './lib/metrics';

const fastify = Fastify({
  logger: {
    level: CONFIG.nodeEnv === 'development' ? 'info' : 'warn',
    transport:
      CONFIG.nodeEnv === 'development'
        ? {
            target: 'pino-pretty',
            options: {
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
            },
          }
        : undefined,
  },
});

// Register CORS
fastify.register(cors, {
  origin: CONFIG.cors.origin,
});

// Register error handler
fastify.setErrorHandler(errorHandler);

// Health check endpoint
fastify.get('/health', async () => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'trust-reputation-oracle',
  };
});

// Metrics endpoint (for monitoring)
fastify.get('/metrics', async () => {
  return {
    success: true,
    metrics: getMetricsSnapshot(),
  };
});

// Register routes
fastify.register(membersRoutes);
fastify.register(communitiesRoutes);
fastify.register(badgesRoutes);
fastify.register(signalsRoutes);
fastify.register(scoresRoutes);

// Graceful shutdown
const gracefulShutdown = async () => {
  logger.info('Shutting down gracefully...');
  await disconnectPrisma();
  await fastify.close();
  process.exit(0);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Start server
const start = async () => {
  try {
    await fastify.listen({
      port: CONFIG.port,
      host: CONFIG.host,
    });

    logger.info(`Trust & Reputation Oracle Service is running`);
    logger.info(`Environment: ${CONFIG.nodeEnv}`);
    logger.info(`Server listening on http://${CONFIG.host}:${CONFIG.port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
