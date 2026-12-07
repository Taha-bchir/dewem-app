import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { requestId } from 'hono/request-id';
import { checkDatabaseHealth } from '@dewem/database/postgres';
import { createAccessTokenVerifier } from './auth/access-token';
import { createSupabaseAuthGateway } from './auth/gateway';
import { createSupabaseProfileReader } from './auth/profile-reader';
import { DEFAULT_WEB_APP_URL, env } from './config/env';
import { getDb } from './lib/db';
import { logger } from './lib/logger';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { createAuthRoutes } from './routes/auth';

export const app = new Hono();

const webAppUrl = env.WEB_APP_URL ?? DEFAULT_WEB_APP_URL;

app.use('*', requestId());
// Only the web app may call the API from a browser, with its session cookies.
app.use(
  '*',
  cors({
    origin: [new URL(webAppUrl).origin],
    credentials: true,
    allowMethods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowHeaders: ['Content-Type', 'Authorization'],
    exposeHeaders: ['X-Request-Id', 'Retry-After'],
    maxAge: 600,
  }),
);
app.onError(errorHandler);
app.notFound(notFoundHandler);

const supabase = {
  url: env.SUPABASE_URL,
  publishableKey: env.SUPABASE_PUBLISHABLE_KEY,
};

app.route(
  '/v1/auth',
  createAuthRoutes({
    gateway: createSupabaseAuthGateway({ ...supabase, logger }),
    verifyAccessToken: createAccessTokenVerifier({ url: supabase.url }),
    readProfile: createSupabaseProfileReader(supabase),
    webAppUrl,
    cookies: { secure: env.APP_ENV === 'production' },
    logger,
  }),
);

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
