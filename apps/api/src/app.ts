import { Hono } from 'hono';
import { checkDatabaseHealth } from '@dewem/database/postgres';
import { getDb } from './lib/db';

export const app = new Hono();

app.get('/health', (c) =>
  c.json({
    status: 'ok',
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
    health = {
      status: 'error' as const,
      latencyMs: 0,
      error: error instanceof Error ? error.message : String(error),
    };
  }

  return c.json({ ...health, timestamp }, health.status === 'ok' ? 200 : 503);
});
