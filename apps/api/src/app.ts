import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { requestId } from 'hono/request-id';
import { checkDatabaseHealth } from '@dewem/database/postgres';
import { createAccessTokenVerifier } from './auth/access-token';
import { createSupabaseAuthGateway } from './auth/gateway';
import { createSupabaseProfileStore } from './auth/profile-store';
import { DEFAULT_WEB_APP_URL, env } from './config/env';
import { getDb } from './lib/db';
import { logger } from './lib/logger';
import { createAuthorize } from './middleware/authorize';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { createAdminRoutes } from './routes/admin';
import { createAuthRoutes } from './routes/auth';
import { createCalorieTargetRoutes } from './routes/calorie-target';
import {
  createCoachApplicationAdminRoutes,
  createCoachApplicationRoutes,
  createCoachDiscoveryRoutes,
} from './routes/coach-applications';
import { createFavoriteRoutes } from './routes/favorites';
import { createFitnessGoalRoutes } from './routes/fitness-goals';
import { createMealEntryRoutes } from './routes/meal-entries';
import { createNutritionRoutes } from './routes/nutrition';
import { createProfileRoutes } from './routes/profile';
import {
  createRoutineAdminRoutes,
  createRoutineLibraryRoutes,
} from './routes/routines';
import { createSettingsRoutes } from './routes/settings';
import { createWorkoutSessionRoutes } from './routes/workout-sessions';
import { createSupabaseCalorieTargetStore } from './stores/calorie-targets';
import { createSupabaseCoachApplicationStore } from './stores/coach-applications';
import { createSupabaseFavoriteStore } from './stores/favorites';
import { createSupabaseFitnessGoalStore } from './stores/fitness-goals';
import { createSupabaseMealEntryStore } from './stores/meal-entries';
import { createSupabaseRoutineStore } from './stores/routines';
import { createSupabaseUserSettingsStore } from './stores/user-settings';
import { createSupabaseWorkoutSessionStore } from './stores/workout-sessions';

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
const verifyAccessToken = createAccessTokenVerifier({ url: supabase.url });
const profiles = createSupabaseProfileStore(supabase);
const fitnessGoals = createSupabaseFitnessGoalStore(supabase);
const coachApplications = createSupabaseCoachApplicationStore(supabase);
const routines = createSupabaseRoutineStore(supabase);
const favorites = createSupabaseFavoriteStore(supabase);
const workoutSessions = createSupabaseWorkoutSessionStore(supabase);
const mealEntries = createSupabaseMealEntryStore(supabase);
const settings = createSupabaseUserSettingsStore(supabase);
const calorieTargets = createSupabaseCalorieTargetStore(supabase);

/**
 * Guard for protected endpoints: `authorize()` for any active signed-in user,
 * `authorize('admin')` (or other roles) to require a role. Pass it to new route modules.
 */
export const authorize = createAuthorize({
  verifyAccessToken,
  readProfile: profiles.read,
  logger,
});

app.route(
  '/v1/auth',
  createAuthRoutes({
    gateway: createSupabaseAuthGateway({ ...supabase, logger }),
    verifyAccessToken,
    readProfile: profiles.read,
    webAppUrl,
    cookies: { secure: env.APP_ENV === 'production' },
    logger,
  }),
);
app.route(
  '/v1/me/profile',
  createProfileRoutes({ authorize, updateProfile: profiles.update, logger }),
);
app.route(
  '/v1/me/fitness-goals',
  createFitnessGoalRoutes({ authorize, goals: fitnessGoals, logger }),
);
app.route(
  '/v1/me/settings',
  createSettingsRoutes({ authorize, settings, logger }),
);

app.route(
  '/v1/me/coach-application',
  createCoachApplicationRoutes({
    authorize,
    applications: coachApplications,
    logger,
  }),
);
app.route(
  '/v1/coaches',
  createCoachDiscoveryRoutes({ authorize, applications: coachApplications }),
);
app.route(
  '/v1/routines',
  createRoutineLibraryRoutes({
    authorize,
    routines,
    readFitnessGoals: fitnessGoals.read,
  }),
);
// Favorites span /v1/routines/:id/favorite and /v1/me/favorite-routines.
app.route('/v1', createFavoriteRoutes({ authorize, favorites, logger }));
// Workout sessions span /v1/workout-sessions, /v1/me/workout-sessions and
// /v1/me/workout-history.
app.route(
  '/v1',
  createWorkoutSessionRoutes({
    authorize,
    workoutSessions,
    readSettings: settings.read,
    logger,
  }),
);

app.route(
  '/v1/me/meal-entries',
  createMealEntryRoutes({ authorize, mealEntries, logger }),
);
app.route(
  '/v1/me/nutrition',
  createNutritionRoutes({
    authorize,
    mealEntries,
    readCalorieTarget: calorieTargets.readTarget,
    readSettings: settings.read,
  }),
);
app.route(
  '/v1/me/calorie-target',
  createCalorieTargetRoutes({
    authorize,
    calorieTargets,
    readFitnessGoals: fitnessGoals.read,
    logger,
  }),
);

// The admin dashboard's API: every path under /v1/admin requires an active admin account.
app.route(
  '/v1/admin',
  createAdminRoutes({
    authorize,
    modules: {
      '/coach-applications': createCoachApplicationAdminRoutes({
        applications: coachApplications,
        logger,
      }),
      '/routines': createRoutineAdminRoutes({ routines, logger }),
    },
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
