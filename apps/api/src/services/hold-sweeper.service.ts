import { SeatState } from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { defaultRedis } from '../config/redis.js';
import { SocketServer } from '../socket/index.js';

export class HoldSweeperService {
  private static intervalHandle: NodeJS.Timeout | null = null;
  private static isRunning = false;

  static start(intervalMs: number = 3000): void {
    if (this.intervalHandle) return;

    this.intervalHandle = setInterval(async () => {
      if (this.isRunning) return;
      this.isRunning = true;

      try {
        await this.sweepExpiredHolds();
      } catch (error) {
        process.stderr.write(`Hold sweeper error: ${error}\n`);
      } finally {
        this.isRunning = false;
      }
    }, intervalMs);
  }

  static stop(): void {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  private static async sweepExpiredHolds(): Promise<void> {
    const now = new Date();

    const expiredStatuses = await prisma.showSeatStatus.findMany({
      where: {
        status: SeatState.HELD,
        heldExpiresAt: {
          lte: now
        }
      },
      select: {
        id: true,
        showId: true,
        seatId: true,
        heldByUserId: true
      },
      take: 100
    });

    if (expiredStatuses.length === 0) return;

    const idsToReset = expiredStatuses.map((s) => s.id);

    await prisma.showSeatStatus.updateMany({
      where: {
        id: { in: idsToReset },
        status: SeatState.HELD,
        heldExpiresAt: { lte: now }
      },
      data: {
        status: SeatState.AVAILABLE,
        heldByUserId: null,
        heldExpiresAt: null
      }
    });

    for (const seat of expiredStatuses) {
      await defaultRedis.del(`show:hold:${seat.showId}:${seat.seatId}`);

      SocketServer.emitSeatRelease({
        showId: seat.showId,
        seatId: seat.seatId,
        userId: seat.heldByUserId || undefined
      });
    }
  }
}
