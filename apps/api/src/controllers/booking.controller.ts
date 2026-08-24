import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@ticket-booking/shared';
import { BookingService } from '../services/booking.service.js';
import { sendSuccess } from '../utils/response.js';

export class BookingController {
  static async checkout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const booking = await BookingService.checkout(userId, req.body);
      sendSuccess(res, booking, 201);
    } catch (error) {
      next(error);
    }
  }

  static async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const userRole = req.user!.role as UserRole;
      const { id } = req.params;
      const success = await BookingService.cancelBooking(id, userId, userRole);
      sendSuccess(res, { cancelled: success }, 200);
    } catch (error) {
      next(error);
    }
  }

  static async releaseBatch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      const { showId, seatIds } = req.body;

      if (!userId || !showId) {
        sendSuccess(res, { count: 0 }, 200);
        return;
      }

      const count = await BookingService.releaseBatch(userId, showId, seatIds);
      sendSuccess(res, { count }, 200);
    } catch (error) {
      next(error);
    }
  }

  static async listMyBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const bookings = await BookingService.listUserBookings(userId);
      sendSuccess(res, bookings, 200);
    } catch (error) {
      next(error);
    }
  }

  static async checkIn(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const scannerUserId = req.user!.userId;
      const scannerRole = req.user!.role as UserRole;
      const { ticketToken } = req.body;

      const result = await BookingService.checkInTicket(ticketToken, scannerUserId, scannerRole);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }
}
