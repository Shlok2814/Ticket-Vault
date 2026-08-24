import Redis, { RedisOptions } from 'ioredis';
import { env } from './env.js';

const redisOptions: RedisOptions = {
  maxRetriesPerRequest: 5,
  connectTimeout: 10000,
  enableReadyCheck: true,
  lazyConnect: true,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 200, 3000);
    return delay;
  },
  reconnectOnError: (err: Error) => {
    const targetErrors = ['READONLY', 'ECONNREFUSED', 'ETIMEDOUT'];
    return targetErrors.some((target) => err.message.includes(target));
  }
};

export const defaultRedis = new Redis(env.REDIS_URL, redisOptions);
export const lockRedis = new Redis(env.REDIS_URL, redisOptions);
export const queueRedis = new Redis(env.REDIS_URL, redisOptions);

defaultRedis.on('error', () => {});
lockRedis.on('error', () => {});
queueRedis.on('error', () => {});
