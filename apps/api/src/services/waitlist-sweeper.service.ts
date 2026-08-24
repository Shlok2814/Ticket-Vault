import { OfferStatus, WaitlistStatus, SeatState, SeatCategory } from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { defaultRedis } from '../config/redis.js';
import { SocketServer } from '../socket/index.js';
import { WaitlistService } from './waitlist.service.js';

export class WaitlistSweeperService {
  private static intervalHandle: NodeJS.Timeout | null = null;
  private static isRunning = false;

  static start(intervalMs: number = 3000): void {
    if (this.intervalHandle) return;

    this.intervalHandle = setInterval(async () => {
      if (this.isRunning) return;
      this.isRunning = true;

      try {
        await this.sweepExpiredOffers();
      } catch (error) {
        process.stderr.write(`Waitlist sweeper error: ${error}\n`);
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

  private static async sweepExpiredOffers(): Promise<void> {
    const now = new Date();

    const expiredOffers = await prisma.waitlistOffer.findMany({
      where: {
        status: OfferStatus.PENDING,
        expiresAt: { lte: now }
      },
      include: {
        waitlist: true
      },
      take: 50
    });

    if (expiredOffers.length === 0) return;

    for (const offer of expiredOffers) {
      await prisma.$transaction(async (tx) => {
        await tx.waitlistOffer.update({
          where: { id: offer.id },
          data: { status: OfferStatus.EXPIRED }
        });

        await tx.waitlist.update({
          where: { id: offer.waitlistId },
          data: { status: WaitlistStatus.EXPIRED }
        });

        for (const seatId of offer.offeredSeatIds) {
          await tx.showSeatStatus.update({
            where: {
              showId_seatId: {
                showId: offer.showId,
                seatId
              }
            },
            data: {
              status: SeatState.AVAILABLE,
              heldByUserId: null,
              heldExpiresAt: null
            }
          });
        }
      });

      for (const seatId of offer.offeredSeatIds) {
        await defaultRedis.del(`show:hold:${offer.showId}:${seatId}`);
        SocketServer.emitSeatRelease({
          showId: offer.showId,
          seatId,
          userId: offer.userId
        });
      }

      await WaitlistService.dispatchWaitlistForShowCategory(
        offer.showId,
        offer.category as SeatCategory
      );
    }
  }
}
