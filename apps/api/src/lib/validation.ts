import type { Context } from 'hono';
import type { z } from 'zod';
import { AppError, validationError } from '@dewem/utils';

/**
 * Reads and validates a JSON request body. Requiring `application/json` also means that a
 * plain cross-site HTML form can never reach these endpoints.
 */
export async function readJsonBody<T extends z.ZodType>(
  c: Context,
  schema: T,
): Promise<z.output<T>> {
  const contentType = c.req.header('Content-Type') ?? '';
  if (!/^application\/json\s*(;|$)/i.test(contentType)) {
    throw new AppError('BAD_REQUEST', {
      message: 'Send the request body as JSON.',
    });
  }

  // Invalid JSON throws a SyntaxError, which the error handler turns into BAD_REQUEST.
  const body: unknown = await c.req.json();
  const result = schema.safeParse(body);
  if (!result.success) {
    throw validationError(result.error.issues);
  }
  return result.data;
}

/** Validates the query string. */
export function readQuery<T extends z.ZodType>(
  c: Context,
  schema: T,
): z.output<T> {
  const result = schema.safeParse(c.req.query());
  if (!result.success) {
    throw validationError(result.error.issues);
  }
  return result.data;
}
