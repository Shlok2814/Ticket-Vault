import rateLimit from 'express-rate-limit';
import { ApiResponseError } from '@ticket-booking/shared';

const rateLimitErrorPayload: ApiResponseError = {
  success: false,
  data: null,
  error: {
    message: 'Too many requests, please try again later',
    code: 'RATE_LIMIT_EXCEEDED'
  }
};

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitErrorPayload
});

export const strictAuthRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: rateLimitErrorPayload
});
