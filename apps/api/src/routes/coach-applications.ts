import { Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { AppError } from '@dewem/utils';
import {
  activeCoachQuerySchema,
  coachApplicationListQuerySchema,
  rejectCoachApplicationSchema,
  submitCoachApplicationSchema,
} from '@dewem/validators';
import type { Logger } from '../auth/gateway';
import { readIdParam, readJsonBody, readQuery } from '../lib/validation';
import type { AccountVariables, Authorize } from '../middleware/authorize';
import type { CoachApplicationStore } from '../stores/coach-applications';
import { assertAdmin, type AdminModule } from './admin';

export type CoachApplicationRouteDeps = {
  authorize: Authorize;
  applications: CoachApplicationStore;
  logger: Logger;
};

const noStore: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
};

/**
 * `/v1/me/coach-application`: a signed-in member applies to become a coach and follows
 * the decision. The application never changes their member account; the coach role is
 * granted only when an admin approves it.
 */
export function createCoachApplicationRoutes(deps: CoachApplicationRouteDeps) {
  const routes = new Hono<{ Variables: AccountVariables }>();

  routes.use('*', bodyLimit({ maxSize: 16 * 1024 }));
  routes.use('*', noStore);

  routes.get('/', deps.authorize(), async (c) => {
    const application = await deps.applications.readOwn({
      accessToken: c.get('accessToken'),
      userId: c.get('user').id,
    });
    if (!application) {
      throw new AppError('NOT_FOUND', {
        message: 'You have not applied to become a coach yet.',
      });
    }
    return c.json(application, 200);
  });

  routes.post('/', deps.authorize(), async (c) => {
    const input = await readJsonBody(c, submitCoachApplicationSchema);
    const userId = c.get('user').id;

    const application = await deps.applications.submit({
      accessToken: c.get('accessToken'),
      userId,
      input,
    });

    deps.logger.info('Coach application submitted', {
      requestId: c.get('requestId'),
      userId,
      applicationId: application.id,
    });
    return c.json(application, 201);
  });

  return routes;
}

/**
 * Admin module for `/v1/admin/coach-applications`: list, read, approve and reject.
 * Mount it with `createAdminRoutes`, which applies the admin guard.
 */
export function createCoachApplicationAdminRoutes(
  deps: Omit<CoachApplicationRouteDeps, 'authorize'>,
): AdminModule {
  const routes: AdminModule = new Hono();
  routes.use('*', assertAdmin);

  routes.get('/', async (c) => {
    const { status } = readQuery(c, coachApplicationListQuerySchema);
    const applications = await deps.applications.list({
      accessToken: c.get('accessToken'),
      status,
    });
    return c.json({ applications }, 200);
  });

  routes.get('/:id', async (c) => {
    const application = await deps.applications.get({
      accessToken: c.get('accessToken'),
      id: readIdParam(c),
    });
    if (!application) throw new AppError('NOT_FOUND');
    return c.json(application, 200);
  });

  routes.post('/:id/approve', async (c) => {
    const id = readIdParam(c);
    const application = await deps.applications.review({
      accessToken: c.get('accessToken'),
      id,
      decision: 'approved',
    });

    deps.logger.info('Coach application approved', {
      requestId: c.get('requestId'),
      reviewerId: c.get('user').id,
      applicationId: id,
      applicantId: application.userId,
    });
    return c.json(application, 200);
  });

  routes.post('/:id/reject', async (c) => {
    const id = readIdParam(c);
    const { reason } = await readJsonBody(c, rejectCoachApplicationSchema);
    const application = await deps.applications.review({
      accessToken: c.get('accessToken'),
      id,
      decision: 'rejected',
      reason,
    });

    deps.logger.info('Coach application rejected', {
      requestId: c.get('requestId'),
      reviewerId: c.get('user').id,
      applicationId: id,
      applicantId: application.userId,
    });
    return c.json(application, 200);
  });

  return routes;
}

/**
 * `/v1/coaches`: active coach discovery for signed-in users. Only approved coaches whose
 * account is active and who still hold the coach role are listed; pending and rejected
 * applicants never appear.
 */
export function createCoachDiscoveryRoutes(
  deps: Pick<CoachApplicationRouteDeps, 'authorize' | 'applications'>,
) {
  const routes = new Hono<{ Variables: AccountVariables }>();
  routes.use('*', noStore);

  routes.get('/', deps.authorize(), async (c) => {
    const filters = readQuery(c, activeCoachQuerySchema);
    const coaches = await deps.applications.listActiveCoaches({
      accessToken: c.get('accessToken'),
      filters,
    });
    return c.json({ coaches }, 200);
  });

  return routes;
}
