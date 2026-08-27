import {
  JoinWaitlistInput,
  WaitlistEntryDto,
  WaitlistOfferDto,
  WaitlistDepthDto,
  WaitlistCategoryDepth,
  SeatCategory,
  SeatState,
  WaitlistStatus,
  OfferStatus,
  BookingDto,
  BookingStatus,
  PaymentStatus,
  EventType
} from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { queueRedis, defaultRedis } from '../config/redis.js';
import { AppError } from '../middlewares/error.middleware.js';
import { SocketServer } from '../socket/index.js';
import { TicketTokenService } from './ticket-token.service.js';
import { emailService } from './email/index.js';

export class WaitlistService {
  private static getQueueKey(showId: string, category: SeatCategory): string {
    return `waitlist:${showId}:${category}`;
  }

  static async joinWaitlist(userId: string, input: JoinWaitlistInput): Promise<WaitlistEntryDto> {
    const { showId, category, requestedSeatCount = 1 } = input;

    const show = await prisma.show.findUnique({
      where: { id: showId },
      include: {
        event: true,
        venue: true,
        categoryPricings: true
      }
    });

    if (!show) {
      throw new AppError('Show not found', 404, 'SHOW_NOT_FOUND');
    }

    if (show.isCancelled) {
      throw new AppError('Show has been cancelled', 400, 'SHOW_CANCELLED');
    }

    const activeEntry = await prisma.waitlist.findFirst({
      where: {
        userId,
        showId,
        category,
        status: { in: [WaitlistStatus.ACTIVE, WaitlistStatus.OFFERED] }
      }
    });

    if (activeEntry) {
      throw new AppError(
        'You already have an active waitlist entry for this category',
        400,
        'ALREADY_IN_WAITLIST'
      );
    }

    const nowMs = Date.now();
    const queueKey = this.getQueueKey(showId, category);

    await queueRedis.zadd(queueKey, nowMs, userId);

    const createdWaitlist = await prisma.waitlist.create({
      data: {
        userId,
        showId,
        category,
        requestedSeatCount,
        priorityScore: BigInt(nowMs),
        status: WaitlistStatus.ACTIVE
      }
    });

    const rank = await queueRedis.zrank(queueKey, userId);
    const total = await queueRedis.zcard(queueKey);
    const position = rank !== null ? rank + 1 : 1;

    SocketServer.emitWaitlistUpdate({
      showId,
      category,
      userId,
      position,
      totalWaiting: total
    });

    return {
      id: createdWaitlist.id,
      userId,
      showId,
      category,
      requestedSeatCount,
      status: WaitlistStatus.ACTIVE,
      queuePosition: position,
      totalInQueue: total,
      activeOffer: null,
      show: {
        id: show.id,
        eventId: show.eventId,
        venueId: show.venueId,
        seatLayoutId: show.seatLayoutId,
        startTime: show.startTime.toISOString(),
        endTime: show.endTime.toISOString(),
        holdTtlMinutes: show.holdTtlMinutes,
        maxSeatsPerUser: show.maxSeatsPerUser,
        isCancelled: show.isCancelled,
        event: {
          id: show.event.id,
          organiserId: show.event.organiserId,
          title: show.event.title,
          description: show.event.description,
          type: show.event.type as EventType,
          durationMin: show.event.durationMin,
          posterUrl: show.event.posterUrl,
          createdAt: show.event.createdAt.toISOString(),
          updatedAt: show.event.updatedAt.toISOString()
        },
        venue: {
          id: show.venue.id,
          name: show.venue.name,
          address: show.venue.address,
          city: show.venue.city,
          totalRows: show.venue.totalRows,
          totalCols: show.venue.totalCols,
          createdAt: show.venue.createdAt.toISOString(),
          updatedAt: show.venue.updatedAt.toISOString()
        },
        categoryPricings: show.categoryPricings.map((cp) => ({
          id: cp.id,
          showId: cp.showId,
          category: cp.category as SeatCategory,
          price: cp.price
        })),
        createdAt: show.createdAt.toISOString(),
        updatedAt: show.updatedAt.toISOString()
      },
      createdAt: createdWaitlist.createdAt.toISOString()
    };
  }

  static async getWaitlistStatus(
    userId: string,
    showId: string,
    category: SeatCategory
  ): Promise<WaitlistEntryDto | null> {
    const entry = await prisma.waitlist.findFirst({
      where: {
        userId,
        showId,
        category,
        status: { in: [WaitlistStatus.ACTIVE, WaitlistStatus.OFFERED] }
      },
      include: {
        offers: {
          where: { status: OfferStatus.PENDING },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!entry) return null;

    const queueKey = this.getQueueKey(showId, category);
    const rank = await queueRedis.zrank(queueKey, userId);
    const total = await queueRedis.zcard(queueKey);
    const position = rank !== null ? rank + 1 : 1;

    let activeOffer: WaitlistOfferDto | null = null;
    if (entry.offers.length > 0) {
      const offer = entry.offers[0];
      activeOffer = {
        id: offer.id,
        waitlistId: offer.waitlistId,
        userId: offer.userId,
        showId: offer.showId,
        category: offer.category as SeatCategory,
        offeredSeatIds: offer.offeredSeatIds,
        expiresAt: offer.expiresAt.toISOString(),
        status: offer.status as OfferStatus,
        createdAt: offer.createdAt.toISOString()
      };
    }

    return {
      id: entry.id,
      userId,
      showId,
      category,
      requestedSeatCount: entry.requestedSeatCount,
      status: entry.status as WaitlistStatus,
      queuePosition: position,
      totalInQueue: total,
      activeOffer,
      createdAt: entry.createdAt.toISOString()
    };
  }

  static async listUserWaitlists(userId: string): Promise<WaitlistEntryDto[]> {
    const entries = await prisma.waitlist.findMany({
      where: {
        userId,
        status: { in: [WaitlistStatus.ACTIVE, WaitlistStatus.OFFERED] }
      },
      include: {
        show: {
          include: {
            event: true,
            venue: true,
            categoryPricings: true
          }
        },
        offers: {
          where: { status: OfferStatus.PENDING },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const results: WaitlistEntryDto[] = [];

    for (const e of entries) {
      const queueKey = this.getQueueKey(e.showId, e.category as SeatCategory);
      const rank = await queueRedis.zrank(queueKey, userId);
      const total = await queueRedis.zcard(queueKey);
      const position = rank !== null ? rank + 1 : 1;

      let activeOffer: WaitlistOfferDto | null = null;
      if (e.offers.length > 0) {
        const offer = e.offers[0];
        activeOffer = {
          id: offer.id,
          waitlistId: offer.waitlistId,
          userId: offer.userId,
          showId: offer.showId,
          category: offer.category as SeatCategory,
          offeredSeatIds: offer.offeredSeatIds,
          expiresAt: offer.expiresAt.toISOString(),
          status: offer.status as OfferStatus,
          createdAt: offer.createdAt.toISOString()
        };
      }

      results.push({
        id: e.id,
        userId: e.userId,
        showId: e.showId,
        category: e.category as SeatCategory,
        requestedSeatCount: e.requestedSeatCount,
        status: e.status as WaitlistStatus,
        queuePosition: position,
        totalInQueue: total,
        activeOffer,
        show: {
          id: e.show.id,
          eventId: e.show.eventId,
          venueId: e.show.venueId,
          seatLayoutId: e.show.seatLayoutId,
          startTime: e.show.startTime.toISOString(),
          endTime: e.show.endTime.toISOString(),
          holdTtlMinutes: e.show.holdTtlMinutes,
          maxSeatsPerUser: e.show.maxSeatsPerUser,
          isCancelled: e.show.isCancelled,
          event: {
            id: e.show.event.id,
            organiserId: e.show.event.organiserId,
            title: e.show.event.title,
            description: e.show.event.description,
            type: e.show.event.type as EventType,
            durationMin: e.show.event.durationMin,
            posterUrl: e.show.event.posterUrl,
            createdAt: e.show.event.createdAt.toISOString(),
            updatedAt: e.show.event.updatedAt.toISOString()
          },
          venue: {
            id: e.show.venue.id,
            name: e.show.venue.name,
            address: e.show.venue.address,
            city: e.show.venue.city,
            totalRows: e.show.venue.totalRows,
            totalCols: e.show.venue.totalCols,
            createdAt: e.show.venue.createdAt.toISOString(),
            updatedAt: e.show.venue.updatedAt.toISOString()
          },
          categoryPricings: e.show.categoryPricings.map((cp) => ({
            id: cp.id,
            showId: cp.showId,
            category: cp.category as SeatCategory,
            price: cp.price
          })),
          createdAt: e.show.createdAt.toISOString(),
          updatedAt: e.show.updatedAt.toISOString()
        },
        createdAt: e.createdAt.toISOString()
      });
    }

    return results;
  }

  static async leaveWaitlist(userId: string, showId: string, category: SeatCategory): Promise<boolean> {
    const queueKey = this.getQueueKey(showId, category);
    await queueRedis.zrem(queueKey, userId);

    await prisma.waitlist.updateMany({
      where: {
        userId,
        showId,
        category,
        status: { in: [WaitlistStatus.ACTIVE, WaitlistStatus.OFFERED] }
      },
      data: {
        status: WaitlistStatus.CANCELLED
      }
    });

    const total = await queueRedis.zcard(queueKey);
    SocketServer.emitWaitlistUpdate({
      showId,
      category,
      userId,
      position: 0,
      totalWaiting: total
    });

    return true;
  }

  static async getShowWaitlistDepth(showId: string): Promise<WaitlistDepthDto> {
    const categories: SeatCategory[] = [
      SeatCategory.PREMIUM,
      SeatCategory.STANDARD,
      SeatCategory.ECONOMY
    ];

    const categoryDepths: WaitlistCategoryDepth[] = [];
    let totalWaitingCount = 0;

    for (const cat of categories) {
      const queueKey = this.getQueueKey(showId, cat);
      const waitingCount = await queueRedis.zcard(queueKey);

      const dbAggregation = await prisma.waitlist.aggregate({
        where: {
          showId,
          category: cat,
          status: WaitlistStatus.ACTIVE
        },
        _sum: {
          requestedSeatCount: true
        }
      });

      const totalRequestedSeats = dbAggregation._sum.requestedSeatCount || 0;
      totalWaitingCount += waitingCount;

      categoryDepths.push({
        category: cat,
        waitingCount,
        totalRequestedSeats
      });
    }

    return {
      showId,
      totalWaitingCount,
      categories: categoryDepths
    };
  }

  static async dispatchWaitlistForShowCategory(
    showId: string,
    category: SeatCategory
  ): Promise<number> {
    const queueKey = this.getQueueKey(showId, category);
    const candidateUserIds = await queueRedis.zrange(queueKey, 0, -1);

    if (candidateUserIds.length === 0) return 0;

    const availableSeatStatuses = await prisma.showSeatStatus.findMany({
      where: {
        showId,
        status: SeatState.AVAILABLE,
        seat: {
          category
        }
      },
      include: {
        seat: true
      },
      orderBy: [{ seat: { gridRow: 'asc' } }, { seat: { gridCol: 'asc' } }]
    });

    if (availableSeatStatuses.length === 0) return 0;

    let availablePool = [...availableSeatStatuses];
    let offersDispatched = 0;

    const show = await prisma.show.findUnique({
      where: { id: showId },
      include: {
        event: true,
        venue: true
      }
    });

    if (!show || show.isCancelled) return 0;

    for (const userId of candidateUserIds) {
      if (availablePool.length === 0) break;

      const waitlistEntry = await prisma.waitlist.findFirst({
        where: {
          userId,
          showId,
          category,
          status: WaitlistStatus.ACTIVE
        },
        include: {
          user: true
        }
      });

      if (!waitlistEntry) {
        await queueRedis.zrem(queueKey, userId);
        continue;
      }

      const neededCount = waitlistEntry.requestedSeatCount;

      if (availablePool.length < neededCount) {
        continue;
      }

      const allocatedSeats = availablePool.slice(0, neededCount);
      const allocatedSeatIds = allocatedSeats.map((s) => s.seatId);
      availablePool = availablePool.slice(neededCount);

      const offerDurationMs = 15 * 60 * 1000;
      const offerExpiresAt = new Date(Date.now() + offerDurationMs);

      const createdOffer = await prisma.$transaction(async (tx) => {
        const offer = await tx.waitlistOffer.create({
          data: {
            waitlistId: waitlistEntry.id,
            userId,
            showId,
            category,
            offeredSeatIds: allocatedSeatIds,
            expiresAt: offerExpiresAt,
            status: OfferStatus.PENDING
          }
        });

        await tx.waitlist.update({
          where: { id: waitlistEntry.id },
          data: { status: WaitlistStatus.OFFERED }
        });

        for (const seatId of allocatedSeatIds) {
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
              heldExpiresAt: offerExpiresAt
            }
          });

          await defaultRedis.set(`show:hold:${showId}:${seatId}`, userId, 'EX', 15 * 60);

          SocketServer.emitSeatHold({
            showId,
            seatId,
            userId,
            expiresAt: offerExpiresAt.getTime()
          });
        }

        return offer;
      });

      await queueRedis.zrem(queueKey, userId);
      offersDispatched++;

      SocketServer.emitWaitlistOffered({
        offerId: createdOffer.id,
        showId,
        category,
        userId,
        offeredSeatIds: allocatedSeatIds,
        expiresAt: offerExpiresAt.getTime()
      });

      const divider = '='.repeat(60);
      process.stdout.write(`\n${divider}\n`);
      process.stdout.write(`[WAITLIST NOTIFICATION DISPATCHED]\n`);
      process.stdout.write(`To: ${waitlistEntry.user.name} <${waitlistEntry.user.email}>\n`);
      process.stdout.write(`Show: ${show.event.title} (${show.venue.name})\n`);
      process.stdout.write(`Category: ${category} (Quantity: ${neededCount})\n`);
      process.stdout.write(`Claim Window: 15 Minutes (Expires at ${offerExpiresAt.toLocaleTimeString()})\n`);
      process.stdout.write(`Seats Held: ${allocatedSeats.map((s) => `${s.seat.rowLabel}${s.seat.seatNumber}`).join(', ')}\n`);
      process.stdout.write(`${divider}\n\n`);
    }

    return offersDispatched;
  }

  static async acceptOffer(userId: string, offerId: string): Promise<BookingDto> {
    const offer = await prisma.waitlistOffer.findUnique({
      where: { id: offerId },
      include: {
        waitlist: true,
        user: true,
        show: {
          include: {
            event: true,
            venue: true,
            categoryPricings: true
          }
        }
      }
    });

    if (!offer) {
      throw new AppError('Waitlist offer not found', 404, 'OFFER_NOT_FOUND');
    }

    if (offer.userId !== userId) {
      throw new AppError('Unauthorized: This offer was issued to another user', 403, 'FORBIDDEN');
    }

    if (offer.status !== OfferStatus.PENDING) {
      throw new AppError(`Offer is no longer valid (status: ${offer.status})`, 400, 'OFFER_INVALID');
    }

    const now = new Date();
    if (offer.expiresAt <= now) {
      throw new AppError('Waitlist offer has expired', 400, 'OFFER_EXPIRED');
    }

    const pricingMap = new Map<SeatCategory, number>();
    offer.show.categoryPricings.forEach((cp) => {
      pricingMap.set(cp.category as SeatCategory, cp.price);
    });

    const seatStatuses = await prisma.showSeatStatus.findMany({
      where: {
        showId: offer.showId,
        seatId: { in: offer.offeredSeatIds }
      },
      include: { seat: true }
    });

    const result = await prisma.$transaction(async (tx) => {
      let totalPrice = 0;
      const bookingSeatData = seatStatuses.map((ss) => {
        const cat = ss.seat.category as SeatCategory;
        const price = pricingMap.get(cat) ?? 0;
        totalPrice += price;
        return {
          seatId: ss.seatId,
          price
        };
      });

      const booking = await tx.booking.create({
        data: {
          userId,
          showId: offer.showId,
          status: BookingStatus.CONFIRMED,
          totalPrice
        }
      });

      for (const item of bookingSeatData) {
        const createdBookingSeat = await tx.bookingSeat.create({
          data: {
            bookingId: booking.id,
            showId: offer.showId,
            seatId: item.seatId,
            price: item.price
          }
        });

        await tx.showSeatStatus.update({
          where: {
            showId_seatId: {
              showId: offer.showId,
              seatId: item.seatId
            }
          },
          data: {
            status: SeatState.BOOKED,
            bookingSeatId: createdBookingSeat.id,
            heldByUserId: null,
            heldExpiresAt: null
          }
        });
      }

      await tx.payment.create({
        data: {
          bookingId: booking.id,
          amount: totalPrice,
          currency: 'USD',
          provider: 'MOCK_WAITLIST_PAYMENT',
          providerTxnId: `txn_wl_${booking.id}_${Date.now()}`,
          status: PaymentStatus.COMPLETED
        }
      });

      await tx.waitlistOffer.update({
        where: { id: offer.id },
        data: { status: OfferStatus.ACCEPTED }
      });

      await tx.waitlist.update({
        where: { id: offer.waitlistId },
        data: { status: WaitlistStatus.FULFILLED }
      });

      return { booking, totalPrice };
    });

    const ticketToken = TicketTokenService.signTicket({
      bookingId: result.booking.id,
      showId: offer.showId,
      userId,
      seatCount: offer.offeredSeatIds.length,
      issuedAt: Date.now()
    });

    await prisma.booking.update({
      where: { id: result.booking.id },
      data: { ticketToken }
    });

    for (const seatId of offer.offeredSeatIds) {
      await defaultRedis.del(`show:hold:${offer.showId}:${seatId}`);
    }

    SocketServer.emitSeatBooked({
      showId: offer.showId,
      seatIds: offer.offeredSeatIds,
      userId
    });

    const qrCodeDataUrl = await TicketTokenService.generateQrCodeDataUrl(ticketToken);

    const bookingDto: BookingDto = {
      id: result.booking.id,
      userId,
      showId: offer.showId,
      status: BookingStatus.CONFIRMED,
      totalPrice: result.totalPrice,
      ticketToken,
      qrCodeDataUrl,
      checkedInAt: null,
      user: {
        id: offer.user.id,
        name: offer.user.name,
        email: offer.user.email
      },
      show: {
        id: offer.show.id,
        eventId: offer.show.eventId,
        venueId: offer.show.venueId,
        seatLayoutId: offer.show.seatLayoutId,
        startTime: offer.show.startTime.toISOString(),
        endTime: offer.show.endTime.toISOString(),
        holdTtlMinutes: offer.show.holdTtlMinutes,
        maxSeatsPerUser: offer.show.maxSeatsPerUser,
        isCancelled: offer.show.isCancelled,
        event: {
          id: offer.show.event.id,
          organiserId: offer.show.event.organiserId,
          title: offer.show.event.title,
          description: offer.show.event.description,
          type: offer.show.event.type as EventType,
          durationMin: offer.show.event.durationMin,
          posterUrl: offer.show.event.posterUrl,
          createdAt: offer.show.event.createdAt.toISOString(),
          updatedAt: offer.show.event.updatedAt.toISOString()
        },
        venue: {
          id: offer.show.venue.id,
          name: offer.show.venue.name,
          address: offer.show.venue.address,
          city: offer.show.venue.city,
          totalRows: offer.show.venue.totalRows,
          totalCols: offer.show.venue.totalCols,
          createdAt: offer.show.venue.createdAt.toISOString(),
          updatedAt: offer.show.venue.updatedAt.toISOString()
        },
        categoryPricings: offer.show.categoryPricings.map((cp) => ({
          id: cp.id,
          showId: cp.showId,
          category: cp.category as SeatCategory,
          price: cp.price
        })),
        createdAt: offer.show.createdAt.toISOString(),
        updatedAt: offer.show.updatedAt.toISOString()
      },
      seats: seatStatuses.map((ss) => ({
        id: ss.seat.id,
        seatId: ss.seat.id,
        rowLabel: ss.seat.rowLabel,
        seatNumber: ss.seat.seatNumber,
        category: ss.seat.category as SeatCategory,
        price: pricingMap.get(ss.seat.category as SeatCategory) ?? 0,
        isAccessible: ss.seat.isAccessible
      })),
      createdAt: result.booking.createdAt.toISOString(),
      updatedAt: result.booking.updatedAt.toISOString()
    };

    emailService.sendTicketEmail({
      to: offer.user.email,
      recipientName: offer.user.name,
      booking: bookingDto,
      qrCodeDataUrl
    }).catch(() => {});

    return bookingDto;
  }

  static async rejectOffer(userId: string, offerId: string): Promise<boolean> {
    const offer = await prisma.waitlistOffer.findUnique({
      where: { id: offerId }
    });

    if (!offer) {
      throw new AppError('Waitlist offer not found', 404, 'OFFER_NOT_FOUND');
    }

    if (offer.userId !== userId) {
      throw new AppError('Unauthorized: This offer was issued to another user', 403, 'FORBIDDEN');
    }

    if (offer.status !== OfferStatus.PENDING) {
      return false;
    }

    await prisma.$transaction(async (tx) => {
      await tx.waitlistOffer.update({
        where: { id: offer.id },
        data: { status: OfferStatus.REJECTED }
      });

      await tx.waitlist.update({
        where: { id: offer.waitlistId },
        data: { status: WaitlistStatus.CANCELLED }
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
        userId
      });
    }

    await this.dispatchWaitlistForShowCategory(offer.showId, offer.category as SeatCategory);
    return true;
  }
}
