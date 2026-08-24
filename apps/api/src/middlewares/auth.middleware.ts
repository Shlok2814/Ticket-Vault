import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@ticket-booking/shared';
import { verifyAccessToken, TokenPayload } from '../utils/token.js';
import { sendError } from '../utils/response.js';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendError(
      res,
      {
        message: 'Authentication token required',
        code: 'UNAUTHORIZED'
      },
      401
    );
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch {
    sendError(
      res,
      {
        message: 'Invalid or expired access token',
        code: 'INVALID_TOKEN'
      },
      401
    );
  }
}

export function optionalAuthenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const payload = verifyAccessToken(token);
      req.user = payload;
    } catch {}
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(
        res,
        {
          message: 'Authentication required',
          code: 'UNAUTHORIZED'
        },
        401
      );
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      sendError(
        res,
        {
          message: 'Forbidden: Insufficient role permissions',
          code: 'FORBIDDEN'
        },
        403
      );
      return;
    }

    next();
  };
}
