import {
  BookingDto,
  CheckoutInput,
  CheckInResultDto,
  BookingStatus,
  PaymentStatus,
  SeatState,
  SeatCategory,
  UserRole
} from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { defaultRedis } from '../config/redis.js';
import { AppError } from '../middlewares/error.middleware.js';
import { TicketTokenService } from './ticket-token.service.js';
import { SocketServer } from '../socket/index.js';
import { emailService } from './email/index.js';
import { ShowService } from './show.service.js';
import { WaitlistService } from './waitlist.service.js';

export class BookingService {
  static async checkout(userId: string, input: CheckoutInput): Promise<BookingDto> {
    const { showId, seatIds } = input;

    if (!seatIds || seatIds.length === 0) {
      throw new AppError('No seats selected for checkout', 400, 'NO_SEATS_SELECTED');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    const showDto = await ShowService.getShowById(showId);
    if (showDto.isCancelled) {
      throw new AppError('Show has been cancelled', 400, 'SHOW_CANCELLED');
    }

    const pricingMap = new Map<SeatCategory, number>();
    showDto.categoryPricings?.forEach((cp) => {
      pricingMap.set(cp.category, cp.price);
    });

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const seatStatuses = await tx.showSeatStatus.findMany({
        where: {
          showId,
          seatId: { in: seatIds }
        },
        include: {
          seat: true
        }
      });

      if (seatStatuses.length !== seatIds.length) {
        throw new AppError('One or more selected seats do not exist in this show', 400, 'INVALID_SEATS');
      }

      for (const ss of seatStatuses) {
        if (ss.status === SeatState.BOOKED) {
          throw new AppError(`Seat ${ss.seat.rowLabel}${ss.seat.seatNumber} is already booked`, 409, 'SEAT_ALREADY_BOOKED');
        }

        if (
          ss.status !== SeatState.HELD ||
          ss.heldByUserId !== userId ||
          !ss.heldExpiresAt ||
          ss.heldExpiresAt <= now
        ) {
          throw new AppError(
            `Hold on seat ${ss.seat.rowLabel}${ss.seat.seatNumber} has expired or is invalid`,
            409,
            'HOLD_EXPIRED'
          );
        }
      }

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
          showId,
          status: BookingStatus.CONFIRMED,
          totalPrice
        }
      });

      for (const item of bookingSeatData) {
        const createdBookingSeat = await tx.bookingSeat.create({
          data: {
            bookingId: booking.id,
            showId,
            seatId: item.seatId,
            price: item.price
          }
        });

        await tx.showSeatStatus.update({
          where: {
            showId_seatId: {
              showId,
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
          provider: 'MOCK_STRIPE',
          providerTxnId: `txn_${booking.id}_${Date.now()}`,
          status: PaymentStatus.COMPLETED
        }
      });

      return { booking, seatStatuses, totalPrice };
    });

    const ticketToken = TicketTokenService.signTicket({
      bookingId: result.booking.id,
      showId,
      userId,
      seatCount: seatIds.length,
      issuedAt: Date.now()
    });

    await prisma.booking.update({
      where: { id: result.booking.id },
      data: { ticketToken }
    });

    for (const seatId of seatIds) {
      await defaultRedis.del(`show:hold:${showId}:${seatId}`);
    }

    SocketServer.emitSeatBooked({
      showId,
      seatIds,
      userId
    });

    const qrCodeDataUrl = await TicketTokenService.generateQrCodeDataUrl(ticketToken);

    const bookingDto: BookingDto = {
      id: result.booking.id,
      userId: result.booking.userId,
      showId: result.booking.showId,
      status: BookingStatus.CONFIRMED,
      totalPrice: result.totalPrice,
      ticketToken,
      qrCodeDataUrl,
      checkedInAt: null,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      show: showDto,
      seats: result.seatStatuses.map((ss) => ({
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
      to: user.email,
      recipientName: user.name,
      booking: bookingDto,
      qrCodeDataUrl
    }).catch(() => {});

    return bookingDto;
  }

  static async cancelBooking(bookingId: string, userId: string, userRole: UserRole): Promise<boolean> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        seats: {
          include: {
            seat: true
          }
        }
      }
    });

    if (!booking) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }

    if (userRole !== UserRole.ADMIN && booking.userId !== userId) {
      throw new AppError('Forbidden: You can only cancel your own bookings', 403, 'FORBIDDEN');
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new AppError('Booking is already cancelled', 400, 'ALREADY_CANCELLED');
    }

    const categoriesFreed = new Set<SeatCategory>();

    await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED }
      });

      await tx.payment.updateMany({
        where: { bookingId },
        data: { status: PaymentStatus.REFUNDED }
      });

      for (const bookingSeat of booking.seats) {
        categoriesFreed.add(bookingSeat.seat.category as SeatCategory);

        await tx.showSeatStatus.updateMany({
          where: {
            showId: booking.showId,
            seatId: bookingSeat.seatId
          },
          data: {
            status: SeatState.AVAILABLE,
            bookingSeatId: null,
            heldByUserId: null,
            heldExpiresAt: null
          }
        });
      }
    });

    for (const bookingSeat of booking.seats) {
      SocketServer.emitSeatRelease({
        showId: booking.showId,
        seatId: bookingSeat.seatId,
        userId
      });
    }

    for (const category of categoriesFreed) {
      await WaitlistService.dispatchWaitlistForShowCategory(booking.showId, category);
    }

    return true;
  }

  static async releaseBatch(userId: string, showId: string, seatIds?: string[]): Promise<number> {
    const where: Record<string, unknown> = {
      showId,
      heldByUserId: userId,
      status: SeatState.HELD
    };

    if (seatIds && seatIds.length > 0) {
      where.seatId = { in: seatIds };
    }

    const heldSeats = await prisma.showSeatStatus.findMany({
      where,
      select: { seatId: true }
    });

    if (heldSeats.length === 0) return 0;

    const idsToRelease = heldSeats.map((s) => s.seatId);

    await prisma.showSeatStatus.updateMany({
      where: {
        showId,
        seatId: { in: idsToRelease },
        heldByUserId: userId,
        status: SeatState.HELD
      },
      data: {
        status: SeatState.AVAILABLE,
        heldByUserId: null,
        heldExpiresAt: null
      }
    });

    for (const seatId of idsToRelease) {
      await defaultRedis.del(`show:hold:${showId}:${seatId}`);
      SocketServer.emitSeatRelease({
        showId,
        seatId,
        userId
      });
    }

    return idsToRelease.length;
  }

  static async listUserBookings(userId: string): Promise<BookingDto[]> {
    const bookings = await prisma.booking.findMany({
      where: {
        userId
      },
      include: {
        user: true,
        show: {
          include: {
            event: true,
            venue: true,
            categoryPricings: true
          }
        },
        seats: {
          include: {
            seat: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const dtos: BookingDto[] = [];

    for (const b of bookings) {
      let qrCodeDataUrl = '';
      if (b.ticketToken) {
        qrCodeDataUrl = await TicketTokenService.generateQrCodeDataUrl(b.ticketToken);
      }

      dtos.push({
        id: b.id,
        userId: b.userId,
        showId: b.showId,
        status: b.status as BookingStatus,
        totalPrice: b.totalPrice,
        ticketToken: b.ticketToken || '',
        qrCodeDataUrl,
        checkedInAt: b.checkedInAt ? b.checkedInAt.toISOString() : null,
        user: {
          id: b.user.id,
          name: b.user.name,
          email: b.user.email
        },
        show: {
          id: b.show.id,
          eventId: b.show.eventId,
          venueId: b.show.venueId,
          seatLayoutId: b.show.seatLayoutId,
          startTime: b.show.startTime.toISOString(),
          endTime: b.show.endTime.toISOString(),
          holdTtlMinutes: b.show.holdTtlMinutes,
          maxSeatsPerUser: b.show.maxSeatsPerUser,
          isCancelled: b.show.isCancelled,
          event: {
            id: b.show.event.id,
            organiserId: b.show.event.organiserId,
            title: b.show.event.title,
            description: b.show.event.description,
            type: b.show.event.type,
            durationMin: b.show.event.durationMin,
            posterUrl: b.show.event.posterUrl,
            createdAt: b.show.event.createdAt.toISOString(),
            updatedAt: b.show.event.updatedAt.toISOString()
          },
          venue: {
            id: b.show.venue.id,
            name: b.show.venue.name,
            address: b.show.venue.address,
            city: b.show.venue.city,
            totalRows: b.show.venue.totalRows,
            totalCols: b.show.venue.totalCols,
            createdAt: b.show.venue.createdAt.toISOString(),
            updatedAt: b.show.venue.updatedAt.toISOString()
          },
          categoryPricings: b.show.categoryPricings.map((cp) => ({
            id: cp.id,
            showId: cp.showId,
            category: cp.category as SeatCategory,
            price: cp.price
          })),
          createdAt: b.show.createdAt.toISOString(),
          updatedAt: b.show.updatedAt.toISOString()
        },
        seats: b.seats.map((bs) => ({
          id: bs.id,
          seatId: bs.seatId,
          rowLabel: bs.seat.rowLabel,
          seatNumber: bs.seat.seatNumber,
          category: bs.seat.category as SeatCategory,
          price: bs.price,
          isAccessible: bs.seat.isAccessible
        })),
        createdAt: b.createdAt.toISOString(),
        updatedAt: b.updatedAt.toISOString()
      });
    }

    return dtos;
  }

  static async checkInTicket(
    ticketToken: string,
    scannerUserId: string,
    scannerRole: UserRole
  ): Promise<CheckInResultDto> {
    const verified = TicketTokenService.verifyTicket(ticketToken);

    if (!verified) {
      return {
        valid: false,
        message: 'Invalid or forged QR ticket token (cryptographic signature verification failed).'
      };
    }

    const booking = await prisma.booking.findUnique({
      where: { id: verified.bookingId },
      include: {
        user: true,
        show: {
          include: {
            event: true,
            venue: true
          }
        },
        seats: {
          include: {
            seat: true
          }
        }
      }
    });

    if (!booking) {
      return {
        valid: false,
        message: 'Booking not found in system.'
      };
    }

    if (
      scannerRole !== UserRole.ADMIN &&
      booking.show.event.organiserId !== scannerUserId
    ) {
      return {
        valid: false,
        message: 'Unauthorized: You are not the organiser for this show.'
      };
    }

    if (booking.checkedInAt) {
      return {
        valid: false,
        message: `Ticket already used. Checked in at ${booking.checkedInAt.toLocaleTimeString()} on ${booking.checkedInAt.toLocaleDateString()}.`,
        bookingId: booking.id,
        eventTitle: booking.show.event.title,
        venueName: booking.show.venue.name,
        attendeeName: booking.user.name,
        checkedInAt: booking.checkedInAt.toISOString()
      };
    }

    const now = new Date();
    await prisma.booking.update({
      where: { id: booking.id },
      data: { checkedInAt: now }
    });

    return {
      valid: true,
      message: 'Check-in successful! Valid entry granted.',
      bookingId: booking.id,
      eventTitle: booking.show.event.title,
      venueName: booking.show.venue.name,
      showTime: booking.show.startTime.toISOString(),
      attendeeName: booking.user.name,
      attendeeEmail: booking.user.email,
      checkedInAt: now.toISOString(),
      seats: booking.seats.map((s) => ({
        rowLabel: s.seat.rowLabel,
        seatNumber: s.seat.seatNumber,
        category: s.seat.category as SeatCategory
      }))
    };
  }
}
