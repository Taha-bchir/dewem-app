import { Hono } from 'hono';
import { requestId } from 'hono/request-id';
import { checkDatabaseHealth } from '@dewem/database/postgres';
import { env } from './config/env';
import { getDb } from './lib/db';
import { logger } from './lib/logger';
import { errorHandler, notFoundHandler } from './middleware/error-handler';

export const app = new Hono();

app.use('*', requestId());
app.onError(errorHandler);
app.notFound(notFoundHandler);

app.get('/health', (c) =>
  c.json({
    status: 'ok',
    environment: env.APP_ENV,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  }),
);

app.get('/health/db', async (c) => {
  const timestamp = new Date().toISOString();

  let health;
  try {
    health = await checkDatabaseHealth(getDb());
  } catch (error) {
    // getDb() throws when DATABASE_URL is missing.
    health = { status: 'error' as const, latencyMs: 0, error };
  }

  if (health.status === 'ok') {
    return c.json({ status: 'ok', latencyMs: health.latencyMs, timestamp });
  }

  // The reason stays in the server logs; clients only learn that the database is unavailable.
  logger.error('Database health check failed', {
    requestId: c.get('requestId'),
    error: health.error,
  });

  return c.json({ status: 'unavailable', timestamp }, 503);
});
