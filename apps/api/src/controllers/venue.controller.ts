import { Request, Response, NextFunction } from 'express';
import { VenueService } from '../services/venue.service.js';
import { sendSuccess } from '../utils/response.js';

export class VenueController {
  static async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const venues = await VenueService.listVenues();
      sendSuccess(res, venues, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const venue = await VenueService.getVenueById(id);
      sendSuccess(res, venue, 200);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const venue = await VenueService.createVenue(req.body);
      sendSuccess(res, venue, 201);
    } catch (error) {
      next(error);
    }
  }

  static async createLayout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { venueId } = req.params;
      const layout = await VenueService.createSeatLayout(venueId, req.body);
      sendSuccess(res, layout, 201);
    } catch (error) {
      next(error);
    }
  }

  static async getLayoutById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const layout = await VenueService.getLayoutById(id);
      sendSuccess(res, layout, 200);
    } catch (error) {
      next(error);
    }
  }

  static async duplicateLayout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const layout = await VenueService.duplicateLayout(id, req.body);
      sendSuccess(res, layout, 201);
    } catch (error) {
      next(error);
    }
  }

  static async deleteLayout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      await VenueService.deleteLayout(id);
      sendSuccess(res, { message: 'Layout deleted successfully' }, 200);
    } catch (error) {
      next(error);
    }
  }
}
