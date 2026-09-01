import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { defaultRedis, lockRedis, queueRedis } from './config/redis.js';
import { SocketServer } from './socket/index.js';
import { HoldSweeperService } from './services/hold-sweeper.service.js';
import { WaitlistSweeperService } from './services/waitlist-sweeper.service.js';
import { ShowService } from './services/show.service.js';
import { SeatHoldService } from './services/seat-hold.service.js';
import { ConsumerFeaturesService } from './services/consumer-features.service.js';

import { EvergreenRenewService } from './services/evergreen-renew.service.js';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function connectPostgresWithRetry(maxAttempts = 5): Promise<boolean> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (err) {
      if (attempt < maxAttempts) {
        await sleep(Math.min(1000 * Math.pow(2, attempt - 1), 5000));
      }
    }
  }
  return false;
}

async function connectRedisWithRetry(maxAttempts = 5): Promise<boolean> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await Promise.all([
        defaultRedis.status === 'ready' ? Promise.resolve() : defaultRedis.connect().catch(() => {}),
        lockRedis.status === 'ready' ? Promise.resolve() : lockRedis.connect().catch(() => {}),
        queueRedis.status === 'ready' ? Promise.resolve() : queueRedis.connect().catch(() => {})
      ]);
      const ping = await defaultRedis.ping();
      if (ping === 'PONG') {
        return true;
      }
    } catch (err) {
      if (attempt < maxAttempts) {
        await sleep(Math.min(1000 * Math.pow(2, attempt - 1), 5000));
      }
    }
  }
  return false;
}

async function bootstrap() {
  const app = createApp();
  const server = http.createServer(app);

  SocketServer.initialize(server);

  const dbConnected = await connectPostgresWithRetry(5);
  const redisConnected = await connectRedisWithRetry(5);

  if (dbConnected && redisConnected) {
    try {
      await defaultRedis.del('shows:list:all');
      await defaultRedis.del('shows:availability:cache');
    } catch {}
    ShowService.listShows().then(async (shows) => {
      for (let i = 0; i < shows.length; i += 10) {
        const chunk = shows.slice(i, i + 10);
        await Promise.all(chunk.map((s) => SeatHoldService.getShowSeatMap(s.id).catch(() => {})));
      }
    }).catch(() => {});
    ConsumerFeaturesService.getShowsAvailability().catch(() => {});
  }

  HoldSweeperService.start(3000);
  WaitlistSweeperService.start(3000);
  EvergreenRenewService.start(10 * 60 * 1000);

  server.listen(env.PORT, () => {
    process.stdout.write(`\n========================================\n`);
    process.stdout.write(`Ticket Booking API Server Running\n`);
    process.stdout.write(`Port: ${env.PORT}\n`);
    process.stdout.write(`Environment: ${env.NODE_ENV}\n`);
    process.stdout.write(`PostgreSQL: ${dbConnected ? 'CONNECTED' : 'DISCONNECTED'}\n`);
    process.stdout.write(`Redis: ${redisConnected ? 'CONNECTED' : 'DISCONNECTED'}\n`);
    process.stdout.write(`Hold Sweeper: ACTIVE (3s interval)\n`);
    process.stdout.write(`Waitlist Sweeper: ACTIVE (3s interval)\n`);
    process.stdout.write(`Evergreen Renewal: ACTIVE (10m interval)\n`);
    process.stdout.write(`========================================\n\n`);
  });

  const shutdown = async () => {
    EvergreenRenewService.stop();
    HoldSweeperService.stop();
    WaitlistSweeperService.stop();
    server.close();
    await prisma.$disconnect();
    await Promise.all([
      defaultRedis.quit().catch(() => {}),
      lockRedis.quit().catch(() => {}),
      queueRedis.quit().catch(() => {})
    ]);
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap().catch((error) => {
  process.stderr.write(`Fatal bootstrap error: ${error}\n`);
  process.exit(1);
});
