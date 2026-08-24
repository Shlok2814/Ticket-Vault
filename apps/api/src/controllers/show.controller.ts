import { Request, Response, NextFunction } from 'express';
import { ShowService } from '../services/show.service.js';
import { sendSuccess } from '../utils/response.js';

export class ShowController {
  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const organiserId = req.query.myOnly === 'true' ? req.user?.userId : undefined;
      const shows = await ShowService.listShows(organiserId, req.user?.role);
      sendSuccess(res, shows, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const show = await ShowService.getShowById(id);
      sendSuccess(res, show, 200);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const organiserId = req.user!.userId;
      const userRole = req.user!.role;
      const show = await ShowService.createShow(organiserId, userRole, req.body);
      sendSuccess(res, show, 201);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const organiserId = req.user!.userId;
      const userRole = req.user!.role;
      const show = await ShowService.updateShow(id, organiserId, userRole, req.body);
      sendSuccess(res, show, 200);
    } catch (error) {
      next(error);
    }
  }

  static async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const organiserId = req.user!.userId;
      const userRole = req.user!.role;
      await ShowService.cancelShow(id, organiserId, userRole);
      sendSuccess(res, { message: 'Show cancelled successfully' }, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const organiserId = req.user!.userId;
      const userRole = req.user!.role;
      const analytics = await ShowService.getShowAnalytics(id, organiserId, userRole);
      sendSuccess(res, analytics, 200);
    } catch (error) {
      next(error);
    }
  }
}
