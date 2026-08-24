import { Response } from 'express';
import { ApiResponseSuccess, ApiResponseError, ApiError } from '@ticket-booking/shared';

export function sendSuccess<T>(res: Response, data: T, statusCode: number = 200): Response {
  const payload: ApiResponseSuccess<T> = {
    success: true,
    data,
    error: null
  };
  return res.status(statusCode).json(payload);
}

export function sendError(
  res: Response,
  error: ApiError | string,
  statusCode: number = 500
): Response {
  const normalizedError: ApiError = typeof error === 'string' ? { message: error } : error;
  const payload: ApiResponseError = {
    success: false,
    data: null,
    error: normalizedError
  };
  return res.status(statusCode).json(payload);
}
