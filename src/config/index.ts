import { config } from 'dotenv';

config();

export const CONFIG = {
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
  },
} as const;

export const isDevelopment = CONFIG.nodeEnv === 'development';
export const isProduction = CONFIG.nodeEnv === 'production';
