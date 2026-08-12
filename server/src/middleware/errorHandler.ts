import { Request, Response, NextFunction } from 'express';
import env from '../config/env';

interface AppError extends Error {
  statusCode?: number;
  status?: number;
  code?: number | string;
  errors?: Record<string, { message: string }>;
}

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

const errorHandler = (err: AppError, _req: Request, res: Response, _next: NextFunction): void => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  // Mongoose validation — safe to surface, it describes the caller's own input.
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Malformed identifier';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'That record already exists';
  } else if (err.message?.includes('not allowed by CORS')) {
    statusCode = 403;
    message = 'Origin not allowed';
  }

  console.error(`❌ ${statusCode} ${message}`, statusCode >= 500 ? err.stack : '');

  // A 500 message can carry connection strings or internal paths — never send
  // the raw text to a production client.
  const body: Record<string, unknown> = {
    success: false,
    message: statusCode >= 500 && env.isProduction ? 'Internal server error' : message,
  };

  if (!env.isProduction && err.stack) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
};

export default errorHandler;
