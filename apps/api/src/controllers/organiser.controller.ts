import { Request, Response, NextFunction } from 'express';
import { OrganiserService } from '../services/organiser.service.js';
import { sendSuccess } from '../utils/response.js';

export class OrganiserController {
  static async apply(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { organizationName, contactEmail, description } = req.body;
      const result = await OrganiserService.submitApplication(
        userId,
        organizationName,
        contactEmail,
        description
      );
      sendSuccess(res, result, 201);
    } catch (error) {
      next(error);
    }
  }

  static async getMyStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const result = await OrganiserService.getUserApplicationStatus(userId);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  static async getPending(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await OrganiserService.getPendingApplications();
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  static async approve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const adminUserId = req.user!.userId;
      const { id } = req.params;
      const result = await OrganiserService.approveApplication(id, adminUserId);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }

  static async reject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const adminUserId = req.user!.userId;
      const { id } = req.params;
      const result = await OrganiserService.rejectApplication(id, adminUserId);
      sendSuccess(res, result, 200);
    } catch (error) {
      next(error);
    }
  }
}
