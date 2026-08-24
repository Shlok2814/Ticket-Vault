import { HealthCheckData } from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { defaultRedis } from '../config/redis.js';

export class HealthService {
  private static startTime = Date.now();

  static async getHealth(): Promise<HealthCheckData> {
    let databaseStatus: 'connected' | 'disconnected' = 'disconnected';
    let redisStatus: 'connected' | 'disconnected' = 'disconnected';

    try {
      await prisma.$queryRaw`SELECT 1`;
      databaseStatus = 'connected';
    } catch {
      databaseStatus = 'disconnected';
    }

    try {
      if (defaultRedis.status !== 'ready') {
        await defaultRedis.connect().catch(() => {});
      }
      const redisPing = await defaultRedis.ping();
      if (redisPing === 'PONG') {
        redisStatus = 'connected';
      }
    } catch {
      redisStatus = 'disconnected';
    }

    const isHealthy = databaseStatus === 'connected' && redisStatus === 'connected';
    const isDegraded = databaseStatus === 'connected' || redisStatus === 'connected';

    return {
      status: isHealthy ? 'healthy' : isDegraded ? 'degraded' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      services: {
        database: databaseStatus,
        redis: redisStatus
      }
    };
  }
}
