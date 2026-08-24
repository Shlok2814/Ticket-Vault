import { Request, Response, NextFunction } from 'express';
import { defaultRedis } from '../config/redis.js';
import { sendError } from '../utils/response.js';

export async function botMitigationHoldGuard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const ip = req.ip || req.socket.remoteAddress || 'unknown-ip';
  const userId = req.user?.userId;
  const now = Date.now();

  const ipWindowKey = `rate:hold:ip:${ip}`;
  const userWindowKey = userId ? `rate:hold:user:${userId}` : null;

  try {
    const ipCount = await defaultRedis.incr(ipWindowKey);
    if (ipCount === 1) {
      await defaultRedis.expire(ipWindowKey, 30);
    }

    if (ipCount > 20) {
      sendError(
        res,
        {
          message: 'Too many hold requests from this IP. Please slow down.',
          code: 'RATE_LIMIT_EXCEEDED'
        },
        429
      );
      return;
    }

    if (userWindowKey) {
      const userCount = await defaultRedis.incr(userWindowKey);
      if (userCount === 1) {
        await defaultRedis.expire(userWindowKey, 30);
      }

      if (userCount > 12) {
        sendError(
          res,
          {
            message: 'Too many seat hold attempts. Please wait a moment before trying again.',
            code: 'RATE_LIMIT_EXCEEDED'
          },
          429
        );
        return;
      }
    }

    const interactionTimestamp = req.headers['x-poi-timestamp'];
    if (interactionTimestamp) {
      const clientInitTime = parseInt(interactionTimestamp as string, 10);
      if (!isNaN(clientInitTime)) {
        const elapsed = now - clientInitTime;
        if (elapsed < 200) {
          sendError(
            res,
            {
              message: 'Rapid automated interaction detected. Please interact naturally.',
              code: 'BOT_INTERACTION_BLOCKED'
            },
            403
          );
          return;
        }
      }
    }

    next();
  } catch {
    next();
  }
}
