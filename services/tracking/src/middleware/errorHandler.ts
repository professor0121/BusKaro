import { ErrorRequestHandler } from 'express';
import { logger } from '../utils/logger';

interface AppError extends Error {
  statusCode?: number;
  errorCode?: string;
}

/**
 * Global error handler — last middleware in the chain.
 *
 * Every error that reaches here is logged BEFORE the response is
 * sent. Because the logger writes synchronously to a local file
 * (see src/utils/logger.ts), this log line is durable on disk even
 * if the process crashes immediately after responding.
 */
export const errorHandler: ErrorRequestHandler = (err: AppError, req, res, _next) => {
  const traceId = (req as any).traceId || 'unknown';
  const statusCode = err.statusCode || 500;

  // Always log full detail server-side, regardless of what we expose to the client
  logger.error(
    {
      err: { message: err.message, stack: err.stack },
      traceId,
      path: req.path,
      method: req.method,
      statusCode,
      errorCode: err.errorCode || 'INTERNAL_ERROR',
    },
    'Request failed'
  );

  res.status(statusCode).json({
    success: false,
    errorCode: err.errorCode || 'INTERNAL_ERROR',
    message: statusCode === 500 ? 'Something went wrong' : err.message,
    traceId,
  });
};
