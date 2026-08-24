import { Request, Response, NextFunction } from 'express';
import { HealthService } from '../services/health.service.js';
import { sendSuccess } from '../utils/response.js';

export class HealthController {
  static async check(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const healthData = await HealthService.getHealth();
      const statusCode = healthData.status === 'unhealthy' ? 503 : 200;
      sendSuccess(res, healthData, statusCode);
    } catch (error) {
      next(error);
    }
  }
}
