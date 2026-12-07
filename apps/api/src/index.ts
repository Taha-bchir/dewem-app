import { serve } from '@hono/node-server';
import { app } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';

serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  logger.info('API started', {
    environment: env.APP_ENV,
    url: `http://localhost:${info.port}`,
  });
});
