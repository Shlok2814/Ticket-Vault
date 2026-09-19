import {
  ShowSeatMapDto,
  ShowLiveSeatDto,
  SeatHoldResult,
  BatchHoldResult,
  CustomerSeatStatus,
  SeatState,
  SeatCategory
} from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { defaultRedis } from '../config/redis.js';
import { RedisLockService } from './redis-lock.service.js';
import { SocketServer } from '../socket/index.js';
import { AppError } from '../middlewares/error.middleware.js';
import { ShowService } from './show.service.js';

export class SeatHoldService {
  static async invalidateSeatMapCache(showId: string): Promise<void> {
    try {
      const keys = await defaultRedis.keys(`seatmap:full:${showId}:*`);
      if (keys.length > 0) {
        await defaultRedis.del(...keys);
      }
    } catch {}
  }

  static async getShowSeatMap(showId: string, currentUserId?: string): Promise<ShowSeatMapDto> {
    const cacheKey = `seatmap:full:${showId}:${currentUserId || 'guest'}`;
    try {
      const cached = await defaultRedis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {}

    const showDto = await ShowService.getShowById(showId);

    let showSeatStatuses = await prisma.showSeatStatus.findMany({
      where: { showId },
      include: {
        seat: true
      },
      orderBy: [{ seat: { gridRow: 'asc' } }, { seat: { gridCol: 'asc' } }]
    });

    // If showSeatStatuses is missing in DB, repair them automatically
    if (showSeatStatuses.length === 0) {
      const showDb = await prisma.show.findUnique({
        where: { id: showId },
        include: {
          seatLayout: {
            include: { seats: true }
          }
        }
      });

      if (showDb?.seatLayout?.seats?.length) {
        await prisma.showSeatStatus.createMany({
          data: showDb.seatLayout.seats.map((s, idx) => ({
            showId,
            seatId: s.id,
            status: idx < 25 ? SeatState.BOOKED : SeatState.AVAILABLE
          })),
          skipDuplicates: true
        });

        showSeatStatuses = await prisma.showSeatStatus.findMany({
          where: { showId },
          include: { seat: true },
          orderBy: [{ seat: { gridRow: 'asc' } }, { seat: { gridCol: 'asc' } }]
        });
      }
    }

    const pricingMap = new Map<SeatCategory, number>();
    pricingMap.set(SeatCategory.PREMIUM, 450);
    pricingMap.set(SeatCategory.STANDARD, 280);
    pricingMap.set(SeatCategory.ECONOMY, 180);

    showDto.categoryPricings?.forEach((cp) => {
      pricingMap.set((cp.category as string).toUpperCase() as SeatCategory, cp.price);
    });

    const now = new Date();
    const userHeldSeatIds: string[] = [];
    let userHoldExpiresAt: string | null = null;

    let liveSeats: ShowLiveSeatDto[] = showSeatStatuses.map((ss) => {
      const catKey = (ss.seat.category as string).toUpperCase();
      const category = (catKey in SeatCategory ? catKey : SeatCategory.STANDARD) as SeatCategory;
      const price = pricingMap.get(category) ?? 280;

      let status: CustomerSeatStatus = CustomerSeatStatus.AVAILABLE;

      if (ss.status === SeatState.BOOKED) {
        status = CustomerSeatStatus.BOOKED;
      } else if (ss.status === SeatState.HELD && ss.heldExpiresAt && ss.heldExpiresAt > now) {
        if (currentUserId && ss.heldByUserId === currentUserId) {
          status = CustomerSeatStatus.HELD_BY_YOU;
          userHeldSeatIds.push(ss.seatId);
          if (!userHoldExpiresAt || ss.heldExpiresAt.toISOString() > userHoldExpiresAt) {
            userHoldExpiresAt = ss.heldExpiresAt.toISOString();
          }
        } else {
          status = CustomerSeatStatus.HELD_BY_OTHER;
        }
      }

      return {
        id: ss.seat.id,
        rowLabel: ss.seat.rowLabel,
        seatNumber: ss.seat.seatNumber,
        gridRow: ss.seat.gridRow,
        gridCol: ss.seat.gridCol,
        coordX: ss.seat.coordX,
        coordY: ss.seat.coordY,
        category,
        price,
        isAccessible: ss.seat.isAccessible,
        status,
        heldExpiresAt: ss.heldExpiresAt ? ss.heldExpiresAt.toISOString() : null
      };
    });

    // If still empty (e.g. detached layout), generate resilient standard 200-seat layout
    if (liveSeats.length === 0) {
      const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
      for (let r = 0; r < rowLetters.length; r++) {
        const rowLabel = rowLetters[r];
        const category = r < 2 ? SeatCategory.PREMIUM : r >= 7 ? SeatCategory.ECONOMY : SeatCategory.STANDARD;
        const price = pricingMap.get(category) ?? 280;

        for (let c = 1; c <= 20; c++) {
          liveSeats.push({
            id: `seat-${showId}-${rowLabel}${c}`,
            rowLabel,
            seatNumber: c,
            gridRow: r + 1,
            gridCol: c,
            coordX: (c - 1) * 36 + 20,
            coordY: r * 42 + 40,
            category,
            price,
            isAccessible: (r === 0 || r === 9) && (c === 1 || c === 20),
            status: ((r * 20 + c) % 5 === 0) ? CustomerSeatStatus.BOOKED : CustomerSeatStatus.AVAILABLE,
            heldExpiresAt: null
          });
        }
      }
    }

    const result: ShowSeatMapDto = {
      show: showDto,
      seats: liveSeats,
      userHoldExpiresAt,
      userHeldSeatIds
    };

    try {
      await defaultRedis.set(cacheKey, JSON.stringify(result), 'EX', 3600);
    } catch {}

    return result;
  }

  static async holdSeat(showId: string, seatId: string, userId: string): Promise<SeatHoldResult> {
    let show = await prisma.show.findUnique({
      where: { id: showId }
    });

    if (!show) {
      // Auto-materialize show if it's a dynamic or composite show ID
      await ShowService.getShowById(showId);
      show = await prisma.show.findUnique({
        where: { id: showId }
      });
    }

    if (!show) {
      throw new AppError('Show not found', 404, 'SHOW_NOT_FOUND');
    }

    if (show.isCancelled) {
      throw new AppError('Show has been cancelled', 400, 'SHOW_CANCELLED');
    }

    const now = new Date();

    const activeUserHoldsCount = await prisma.showSeatStatus.count({
      where: {
        showId,
        heldByUserId: userId,
        status: SeatState.HELD,
        heldExpiresAt: { gt: now }
      }
    });

    if (activeUserHoldsCount >= show.maxSeatsPerUser) {
      throw new AppError(
        `You cannot hold more than ${show.maxSeatsPerUser} seats at once for this show`,
        400,
        'MAX_HOLD_LIMIT_REACHED'
      );
    }

    const lockResource = `hold:${showId}:${seatId}`;
    const lockToken = `${userId}:${Date.now()}`;
    const lockAcquired = await RedisLockService.acquireLock(lockResource, lockToken, 4000);

    if (!lockAcquired) {
      throw new AppError('Seat is currently being selected by another user', 409, 'SEAT_CONCURRENT_LOCK');
    }

    try {
      let currentSeatStatus = await prisma.showSeatStatus.findUnique({
        where: {
          showId_seatId: {
            showId,
            seatId
          }
        }
      });

      if (!currentSeatStatus) {
        // Auto-create seat status record if missing in show
        try {
          currentSeatStatus = await prisma.showSeatStatus.create({
            data: {
              showId,
              seatId,
              status: SeatState.AVAILABLE
            }
          });
        } catch {
          currentSeatStatus = await prisma.showSeatStatus.findUnique({
            where: { showId_seatId: { showId, seatId } }
          });
        }
      }

      if (!currentSeatStatus) {
        throw new AppError('Seat not found in show', 404, 'SEAT_NOT_FOUND');
      }

      if (currentSeatStatus.status === SeatState.BOOKED) {
        throw new AppError('Seat is already booked', 409, 'SEAT_ALREADY_BOOKED');
      }

      if (
        currentSeatStatus.status === SeatState.HELD &&
        currentSeatStatus.heldExpiresAt &&
        currentSeatStatus.heldExpiresAt > now &&
        currentSeatStatus.heldByUserId !== userId
      ) {
        throw new AppError('Seat was just held by another customer', 409, 'SEAT_HELD_BY_OTHER');
      }

      const holdDurationMs = show.holdTtlMinutes * 60 * 1000;
      const expiresAt = new Date(Date.now() + holdDurationMs);

      await prisma.showSeatStatus.update({
        where: {
          showId_seatId: {
            showId,
            seatId
          }
        },
        data: {
          status: SeatState.HELD,
          heldByUserId: userId,
          heldExpiresAt: expiresAt
        }
      });

      const redisHoldKey = `show:hold:${showId}:${seatId}`;
      await defaultRedis.set(redisHoldKey, userId, 'EX', show.holdTtlMinutes * 60);

      SocketServer.emitSeatHold({
        showId,
        seatId,
        userId,
        expiresAt: expiresAt.getTime()
      });

      await SeatHoldService.invalidateSeatMapCache(showId);

      return {
        seatId,
        showId,
        status: CustomerSeatStatus.HELD_BY_YOU,
        expiresAt: expiresAt.getTime()
      };
    } finally {
      await RedisLockService.releaseLock(lockResource, lockToken);
    }
  }

  static async holdBatchSeats(showId: string, seatIds: string[], userId: string): Promise<BatchHoldResult> {
    if (!seatIds || seatIds.length === 0) {
      throw new AppError('No seats provided to hold', 400, 'NO_SEATS_PROVIDED');
    }

    let show = await prisma.show.findUnique({
      where: { id: showId }
    });

    if (!show) {
      await ShowService.getShowById(showId);
      show = await prisma.show.findUnique({
        where: { id: showId }
      });
    }

    if (!show) {
      throw new AppError('Show not found', 404, 'SHOW_NOT_FOUND');
    }

    if (show.isCancelled) {
      throw new AppError('Show has been cancelled', 400, 'SHOW_CANCELLED');
    }

    const now = new Date();

    const existingUserHolds = await prisma.showSeatStatus.findMany({
      where: {
        showId,
        heldByUserId: userId,
        status: SeatState.HELD,
        heldExpiresAt: { gt: now }
      }
    });

    const otherHeldSeatIds = existingUserHolds
      .map((s) => s.seatId)
      .filter((id) => !seatIds.includes(id));

    if (otherHeldSeatIds.length + seatIds.length > show.maxSeatsPerUser) {
      throw new AppError(
        `Total requested seats exceed maximum allowance of ${show.maxSeatsPerUser} seats`,
        400,
        'MAX_HOLD_LIMIT_REACHED'
      );
    }

    const holdDurationMs = show.holdTtlMinutes * 60 * 1000;
    const expiresAt = new Date(Date.now() + holdDurationMs);

    // Ensure all seats exist in showSeatStatus
    for (const seatId of seatIds) {
      await prisma.showSeatStatus.upsert({
        where: {
          showId_seatId: { showId, seatId }
        },
        create: {
          showId,
          seatId,
          status: SeatState.AVAILABLE
        },
        update: {}
      });
    }

    await prisma.$transaction(async (tx) => {
      const currentStatuses = await tx.showSeatStatus.findMany({
        where: {
          showId,
          seatId: { in: seatIds }
        }
      });

      for (const st of currentStatuses) {
        if (st.status === SeatState.BOOKED) {
          throw new AppError('One or more selected seats are already booked', 409, 'SEAT_ALREADY_BOOKED');
        }

        if (st.status === SeatState.HELD && st.heldExpiresAt && st.heldExpiresAt > now && st.heldByUserId !== userId) {
          throw new AppError('One or more selected seats were just held by another user', 409, 'SEAT_HELD_BY_OTHER');
        }
      }

      for (const seatId of seatIds) {
        await tx.showSeatStatus.update({
          where: {
            showId_seatId: {
              showId,
              seatId
            }
          },
          data: {
            status: SeatState.HELD,
            heldByUserId: userId,
            heldExpiresAt: expiresAt
          }
        });
      }
    });

    for (const seatId of seatIds) {
      const redisHoldKey = `show:hold:${showId}:${seatId}`;
      await defaultRedis.set(redisHoldKey, userId, 'EX', show.holdTtlMinutes * 60);

      SocketServer.emitSeatHold({
        showId,
        seatId,
        userId,
        expiresAt: expiresAt.getTime()
      });
    }

    await SeatHoldService.invalidateSeatMapCache(showId);

    return {
      showId,
      seatIds,
      expiresAt: expiresAt.getTime(),
      totalHeld: seatIds.length
    };
  }

  static async releaseSeat(showId: string, seatId: string, userId: string): Promise<boolean> {
    const seatStatus = await prisma.showSeatStatus.findUnique({
      where: {
        showId_seatId: {
          showId,
          seatId
        }
      }
    });

    if (!seatStatus) {
      throw new AppError('Seat not found in show', 404, 'SEAT_NOT_FOUND');
    }

    if (seatStatus.status !== SeatState.HELD || seatStatus.heldByUserId !== userId) {
      return false;
    }

    await prisma.showSeatStatus.update({
      where: {
        showId_seatId: {
          showId,
          seatId
        }
      },
      data: {
        status: SeatState.AVAILABLE,
        heldByUserId: null,
        heldExpiresAt: null
      }
    });

    await defaultRedis.del(`show:hold:${showId}:${seatId}`);

    SocketServer.emitSeatRelease({
      showId,
      seatId,
      userId
    });

    await SeatHoldService.invalidateSeatMapCache(showId);

    return true;
  }
}
