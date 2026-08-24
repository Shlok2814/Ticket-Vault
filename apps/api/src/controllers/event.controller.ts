import { Request, Response, NextFunction } from 'express';
import { EventService } from '../services/event.service.js';
import { sendSuccess } from '../utils/response.js';

export class EventController {
  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const organiserId = req.query.organiserId as string | undefined;
      const events = await EventService.listEvents(organiserId);
      sendSuccess(res, events, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const event = await EventService.getEventById(id);
      sendSuccess(res, event, 200);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const organiserId = req.user!.userId;
      const event = await EventService.createEvent(organiserId, req.body);
      sendSuccess(res, event, 201);
    } catch (error) {
      next(error);
    }
  }
}
