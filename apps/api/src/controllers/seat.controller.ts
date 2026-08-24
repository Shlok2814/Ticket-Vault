import { Request, Response, NextFunction } from 'express';
import { SeatHoldService } from '../services/seat-hold.service.js';
import { sendSuccess } from '../utils/response.js';

export class SeatController {
  static async getSeatMap(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { showId } = req.params;
      const currentUserId = req.user?.userId;
      const seatMap = await SeatHoldService.getShowSeatMap(showId, currentUserId);
      sendSuccess(res, seatMap, 200);
    } catch (error) {
      next(error);
    }
  }

  static async holdSeat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { showId, seatId } = req.params;
      const userId = req.user!.userId;
      const result = await SeatHoldService.holdSeat(showId, seatId, userId);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  static async holdBatch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { showId } = req.params;
      const { seatIds } = req.body;
      const userId = req.user!.userId;
      const result = await SeatHoldService.holdBatchSeats(showId, seatIds, userId);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  static async releaseSeat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { showId, seatId } = req.params;
      const userId = req.user!.userId;
      const released = await SeatHoldService.releaseSeat(showId, seatId, userId);
      sendSuccess(res, { released }, 200);
    } catch (error) {
      next(error);
    }
  }
}
