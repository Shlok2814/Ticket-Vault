import express, { Express } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { sendError } from './utils/response.js';

export function createApp(): Express {
  const app = express();

  app.use(
    cors({
      origin: true,
      credentials: true
    })
  );

  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use('/api', apiRouter);

  app.use((_req, res) => {
    sendError(
      res,
      {
        message: 'Resource not found',
        code: 'NOT_FOUND'
      },
      404
    );
  });

  app.use(errorHandler);

  return app;
}
