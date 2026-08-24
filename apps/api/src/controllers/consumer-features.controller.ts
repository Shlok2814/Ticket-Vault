import { Request, Response, NextFunction } from 'express';
import { ConsumerFeaturesService } from '../services/consumer-features.service.js';
import { sendSuccess } from '../utils/response.js';

export class ConsumerFeaturesController {
  static async getReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { eventId } = req.params;
      const reviews = await ConsumerFeaturesService.getReviewsByEvent(eventId);
      sendSuccess(res, reviews, 200);
    } catch (error) {
      next(error);
    }
  }

  static async createReview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const review = await ConsumerFeaturesService.createReview(userId, req.body);
      sendSuccess(res, review, 201);
    } catch (error) {
      next(error);
    }
  }

  static async validatePromo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await ConsumerFeaturesService.validatePromoCode(req.body);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  static async listPromoCodes(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const codes = await ConsumerFeaturesService.listPromoCodes();
      sendSuccess(res, codes, 200);
    } catch (error) {
      next(error);
    }
  }

  static async createPromoCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const code = await ConsumerFeaturesService.createPromoCode(req.body);
      sendSuccess(res, code, 201);
    } catch (error) {
      next(error);
    }
  }

  static async toggleWishlist(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { eventId } = req.params;
      const result = await ConsumerFeaturesService.toggleWishlist(userId, eventId);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getMyWishlist(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const items = await ConsumerFeaturesService.getMyWishlist(userId);
      sendSuccess(res, items, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getReferralInfo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const info = await ConsumerFeaturesService.getReferralInfo(userId);
      sendSuccess(res, info, 200);
    } catch (error) {
      next(error);
    }
  }

  static async applyReferralCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { code } = req.body;
      const result = await ConsumerFeaturesService.applyReferralCode(userId, code);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getShowsAvailability(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const availability = await ConsumerFeaturesService.getShowsAvailability();
      sendSuccess(res, availability, 200);
    } catch (error) {
      next(error);
    }
  }
}
