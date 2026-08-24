import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const resolveDatabaseUrl = (): string => {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim()) {
    return process.env.DATABASE_URL.trim();
  }
  if (process.env.DB_URL && process.env.DB_URL.trim()) {
    return process.env.DB_URL.trim();
  }
  if (process.env.POSTGRES_URL && process.env.POSTGRES_URL.trim()) {
    return process.env.POSTGRES_URL.trim();
  }
  const user = process.env.POSTGRES_USER || 'postgres';
  const pass = process.env.POSTGRES_PASSWORD || 'postgres';
  const host = process.env.POSTGRES_HOST || (process.env.NODE_ENV === 'docker' ? 'postgres' : 'localhost');
  const port = process.env.POSTGRES_PORT || '5432';
  const db = process.env.POSTGRES_DB || 'ticket_booking';
  return `postgresql://${user}:${pass}@${host}:${port}/${db}?schema=public`;
};

const resolveRedisUrl = (): string => {
  if (process.env.REDIS_URL && process.env.REDIS_URL.trim()) {
    return process.env.REDIS_URL.trim();
  }
  if (process.env.REDIS_URI && process.env.REDIS_URI.trim()) {
    return process.env.REDIS_URI.trim();
  }
  const host = process.env.REDIS_HOST || (process.env.NODE_ENV === 'docker' ? 'redis' : 'localhost');
  const port = process.env.REDIS_PORT || '6379';
  return `redis://${host}:${port}`;
};

const resolvedDatabaseUrl = resolveDatabaseUrl();
const resolvedRedisUrl = resolveRedisUrl();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production', 'docker']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().default(resolvedDatabaseUrl),
  REDIS_URL: z.string().default(resolvedRedisUrl),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z.string().default('ticketvault_dev_access_secret_key_123456789'),
  JWT_REFRESH_SECRET: z.string().default('ticketvault_dev_refresh_secret_key_987654321'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d')
});

const rawEnv = {
  ...process.env,
  DATABASE_URL: resolvedDatabaseUrl,
  REDIS_URL: resolvedRedisUrl
};

const parsedEnv = envSchema.safeParse(rawEnv);

if (!parsedEnv.success) {
  const formattedErrors = parsedEnv.error.format();
  process.stderr.write(`Invalid environment configuration: ${JSON.stringify(formattedErrors, null, 2)}\n`);
  process.exit(1);
}

export const env = parsedEnv.data;
