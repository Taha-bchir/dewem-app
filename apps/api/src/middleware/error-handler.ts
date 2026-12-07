import type { Context, ErrorHandler, NotFoundHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { AppError, errorCodeFromStatus } from '@dewem/utils';
import { logger } from '../lib/logger';

function respond(c: Context, error: AppError) {
  const requestId = c.get('requestId');

  if (error.retryAfterSeconds !== undefined) {
    c.header('Retry-After', String(error.retryAfterSeconds));
  }

  return c.json(error.toBody(requestId), error.status);
}

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  // Thrown by Hono itself or its middleware, e.g. malformed JSON or a body that is too large.
  // Its message can describe internals, so only the status is kept.
  if (err instanceof HTTPException) {
    return new AppError(errorCodeFromStatus(err.status), { cause: err });
  }

  // Thrown by c.req.json() when the client sends a body that is not valid JSON.
  if (err instanceof SyntaxError) {
    return new AppError('BAD_REQUEST', {
      message: 'The request body is not valid JSON.',
      cause: err,
    });
  }

  return new AppError('INTERNAL_ERROR', { cause: err });
}

/** Turns every thrown error into a safe, consistent error response. */
export const errorHandler: ErrorHandler = (err, c) => {
  const error = toAppError(err);

  if (error.status >= 500) {
    logger.error('Request failed', {
      requestId: c.get('requestId'),
      method: c.req.method,
      path: c.req.path,
      code: error.code,
      error: error.cause ?? error,
    });
  }

  return respond(c, error);
};

export const notFoundHandler: NotFoundHandler = (c) =>
  respond(c, new AppError('NOT_FOUND'));
