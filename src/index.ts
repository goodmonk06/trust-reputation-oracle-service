import Fastify from 'fastify';
import cors from '@fastify/cors';
import { CONFIG } from './config';
import { disconnectPrisma } from './services/prisma';
import { signalsRoutes } from './routes/signals';
import { scoresRoutes } from './routes/scores';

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

// Health check endpoint
fastify.get('/health', async () => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'trust-reputation-oracle',
  };
});

// Register routes
fastify.register(signalsRoutes);
fastify.register(scoresRoutes);

// Graceful shutdown
const gracefulShutdown = async () => {
  fastify.log.info('Shutting down gracefully...');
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

    fastify.log.info(`Trust & Reputation Oracle Service is running`);
    fastify.log.info(`Environment: ${CONFIG.nodeEnv}`);
    fastify.log.info(`Server listening on http://${CONFIG.host}:${CONFIG.port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
