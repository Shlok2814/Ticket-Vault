import { Request, Response, NextFunction } from 'express';
import { SeatCategory } from '@ticket-booking/shared';
import { WaitlistService } from '../services/waitlist.service.js';
import { sendSuccess } from '../utils/response.js';

export class WaitlistController {
  static async join(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const entry = await WaitlistService.joinWaitlist(userId, req.body);
      sendSuccess(res, entry, 201);
    } catch (error) {
      next(error);
    }
  }

  static async getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const showId = req.query.showId as string;
      const category = req.query.category as SeatCategory;
      const entry = await WaitlistService.getWaitlistStatus(userId, showId, category);
      sendSuccess(res, entry, 200);
    } catch (error) {
      next(error);
    }
  }

  static async listMyWaitlists(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const entries = await WaitlistService.listUserWaitlists(userId);
      sendSuccess(res, entries, 200);
    } catch (error) {
      next(error);
    }
  }

  static async leave(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { showId, category } = req.body;
      const success = await WaitlistService.leaveWaitlist(userId, showId, category);
      sendSuccess(res, { success }, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getDepth(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { showId } = req.params;
      const depth = await WaitlistService.getShowWaitlistDepth(showId);
      sendSuccess(res, depth, 200);
    } catch (error) {
      next(error);
    }
  }

  static async acceptOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { offerId } = req.params;
      const booking = await WaitlistService.acceptOffer(userId, offerId);
      sendSuccess(res, booking, 200);
    } catch (error) {
      next(error);
    }
  }

  static async rejectOffer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { offerId } = req.params;
      const rejected = await WaitlistService.rejectOffer(userId, offerId);
      sendSuccess(res, { rejected }, 200);
    } catch (error) {
      next(error);
    }
  }
}
