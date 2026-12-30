import { Hono } from 'hono';
import { requestId } from 'hono/request-id';
import { vi } from 'vitest';
import { AppError, validationError } from '@dewem/utils';
import type {
  ActiveCoach,
  AdminCoachApplication,
  AppRole,
  FitnessGoal,
  Profile,
  Routine,
  UserSettings,
  WorkoutSession,
} from '@dewem/validators';
import { createAuthorize } from '../src/middleware/authorize';
import { errorHandler, notFoundHandler } from '../src/middleware/error-handler';
import { createAdminRoutes } from '../src/routes/admin';
import {
  createCoachApplicationAdminRoutes,
  createCoachApplicationRoutes,
  createCoachDiscoveryRoutes,
} from '../src/routes/coach-applications';
import { createFavoriteRoutes } from '../src/routes/favorites';
import { createFitnessGoalRoutes } from '../src/routes/fitness-goals';
import { createWorkoutSessionRoutes } from '../src/routes/workout-sessions';
import {
  createRoutineAdminRoutes,
  createRoutineLibraryRoutes,
} from '../src/routes/routines';
import type { CoachApplicationStore } from '../src/stores/coach-applications';
import type { FavoriteStore } from '../src/stores/favorites';
import type { FitnessGoalStore } from '../src/stores/fitness-goals';
import type { RoutineStore } from '../src/stores/routines';
import type { UserSettingsStore } from '../src/stores/user-settings';
import {
  WORKOUT_SESSION_MESSAGES,
  type WorkoutSessionStore,
} from '../src/stores/workout-sessions';
import {
  NOW_S,
  fakeVerifier,
  profileFor,
  sessionFor,
  userA,
  userB,
} from './auth-helpers';

export const adminUser = {
  id: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
  email: 'admin@example.com',
};

export const tokens = {
  member: sessionFor(userA).accessToken,
  other: sessionFor(userB).accessToken,
  admin: sessionFor(adminUser).accessToken,
};

export const bearer = (token: string, init: RequestInit = {}) => ({
  ...init,
  headers: { Authorization: `Bearer ${token}`, ...init.headers },
});

export const json = (token: string, method: string, body: unknown) =>
  bearer(token, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const ID_PREFIX = '00000000-0000-4000-8000-';
let nextId = 1;
const newId = () => `${ID_PREFIX}${String(nextId++).padStart(12, '0')}`;
const now = () => new Date().toISOString();

/** Fitness goals kept per user, as row-level security would scope them. */
export function createMemoryGoalStore() {
  const goals = new Map<string, FitnessGoal[]>();
  const store: FitnessGoalStore = {
    read: vi.fn(async ({ userId }) => goals.get(userId) ?? []),
    replace: vi.fn(async ({ userId, goals: chosen }) => {
      goals.set(userId, chosen);
      return chosen;
    }),
  };
  return { store, goals };
}

/** Settings kept per user. Everyone starts in UTC. */
export function createMemorySettingsStore() {
  const settings = new Map<string, UserSettings>();
  const store: UserSettingsStore = {
    read: vi.fn(
      async ({ userId }) => settings.get(userId) ?? { timeZone: 'UTC' },
    ),
    update: vi.fn(async ({ userId, changes }) => {
      settings.set(userId, changes);
      return changes;
    }),
  };
  return { store, settings };
}

/**
 * Coach applications with the database's rules: one open application per user, decisions
 * only on pending applications, and the coach role granted on approval.
 */
export function createMemoryCoachStore(profiles: Map<string, Profile>) {
  const rows = new Map<string, AdminCoachApplication>();
  const toApplicant = ({
    applicantName,
    reviewedBy,
    ...rest
  }: AdminCoachApplication) => {
    void applicantName;
    void reviewedBy;
    return rest;
  };

  const store: CoachApplicationStore = {
    readOwn: vi.fn(async ({ userId }) => {
      const own = [...rows.values()].filter((row) => row.userId === userId);
      const latest = own.at(-1);
      return latest ? toApplicant(latest) : null;
    }),
    submit: vi.fn(async ({ userId, input }) => {
      const open = [...rows.values()].some(
        (row) => row.userId === userId && row.status !== 'rejected',
      );
      if (open) {
        throw new AppError('CONFLICT', {
          message:
            'You already have a coach application that is pending or approved.',
        });
      }
      const row: AdminCoachApplication = {
        id: newId(),
        userId,
        status: 'pending',
        ...input,
        decisionReason: null,
        submittedAt: now(),
        reviewedAt: null,
        applicantName: profiles.get(userId)?.displayName ?? null,
        reviewedBy: null,
      };
      rows.set(row.id, row);
      return toApplicant(row);
    }),
    list: vi.fn(async ({ status }) =>
      [...rows.values()].filter((row) => !status || row.status === status),
    ),
    get: vi.fn(async ({ id }) => rows.get(id) ?? null),
    review: vi.fn(async ({ accessToken, id, decision, reason }) => {
      const row = rows.get(id);
      if (!row) throw new AppError('NOT_FOUND');
      if (row.status !== 'pending') throw new AppError('CONFLICT');
      const reviewer = [...profiles.keys()].find((userId) =>
        accessToken.includes(userId),
      );
      const reviewed: AdminCoachApplication = {
        ...row,
        status: decision,
        reviewedAt: now(),
        reviewedBy: reviewer ?? null,
        decisionReason: decision === 'rejected' ? (reason ?? null) : null,
      };
      rows.set(id, reviewed);
      if (decision === 'approved') {
        const profile = profiles.get(row.userId)!;
        profiles.set(row.userId, {
          ...profile,
          roles: [...new Set<AppRole>([...profile.roles, 'coach'])],
        });
      }
      return reviewed;
    }),
    listActiveCoaches: vi.fn(async ({ filters = {} }) =>
      [...rows.values()]
        .filter(
          (row) =>
            row.status === 'approved' &&
            profiles.get(row.userId)?.status === 'active' &&
            profiles.get(row.userId)?.roles.includes('coach'),
        )
        .filter(
          (row) =>
            !filters.specialty || row.specialties.includes(filters.specialty),
        )
        .filter(
          (row) =>
            !filters.ageGroup || row.ageGroups.includes(filters.ageGroup),
        )
        .map((row): ActiveCoach => ({
          userId: row.userId,
          displayName: row.applicantName,
          headline: row.headline,
          bio: row.bio,
          qualifications: row.qualifications,
          experienceYears: row.experienceYears,
          specialties: row.specialties,
          ageGroups: row.ageGroups,
          approvedAt: row.reviewedAt!,
        })),
    ),
  };
  return { store, rows };
}

/** Routines with the database's rules: drafts on creation, publication state tracked. */
export function createMemoryRoutineStore() {
  const rows = new Map<string, Routine>();
  const published = () =>
    [...rows.values()].filter((row) => row.status === 'published');

  const store: RoutineStore = {
    listPublished: vi.fn(async ({ filters = {}, page }) => {
      const q = filters.q?.toLowerCase();
      const matching = published()
        .filter(
          (row) =>
            !q ||
            row.title.toLowerCase().includes(q) ||
            row.description.toLowerCase().includes(q),
        )
        .filter((row) => !filters.goal || row.goal === filters.goal)
        .filter((row) => !filters.level || row.level === filters.level)
        .filter((row) => !filters.goals || filters.goals.includes(row.goal))
        .filter(
          (row) =>
            filters.minDuration === undefined ||
            row.durationMinutes >= filters.minDuration,
        )
        .filter(
          (row) =>
            filters.maxDuration === undefined ||
            row.durationMinutes <= filters.maxDuration,
        )
        .filter(
          (row) =>
            !filters.equipment ||
            (row.equipment.length > 0 &&
              row.equipment.every(
                (item) => item === 'none' || filters.equipment?.includes(item),
              )),
        )
        .sort(
          (a, b) =>
            (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '') ||
            a.id.localeCompare(b.id),
        );
      return {
        total: matching.length,
        routines: matching
          .slice(page.offset, page.offset + page.limit)
          .map((row) => ({
            id: row.id,
            title: row.title,
            description: row.description,
            goal: row.goal,
            level: row.level,
            durationMinutes: row.durationMinutes,
            equipment: row.equipment,
            exerciseCount: row.exercises.length,
            publishedAt: row.publishedAt ?? '',
          })),
      };
    }),
    getPublished: vi.fn(async ({ id }) => {
      const row = rows.get(id);
      return row?.status === 'published' ? row : null;
    }),
    list: vi.fn(async ({ status }) =>
      [...rows.values()].filter((row) => !status || row.status === status),
    ),
    get: vi.fn(async ({ id }) => rows.get(id) ?? null),
    create: vi.fn(async ({ input }) => {
      const row: Routine = {
        id: newId(),
        ...input,
        status: 'draft',
        publishedAt: null,
        createdAt: now(),
        updatedAt: now(),
      };
      rows.set(row.id, row);
      return row;
    }),
    update: vi.fn(async ({ id, changes }) => {
      const row = rows.get(id);
      if (!row) return null;
      const updated = { ...row, ...changes, updatedAt: now() };
      rows.set(id, updated);
      return updated;
    }),
    setStatus: vi.fn(async ({ id, status }) => {
      const row = rows.get(id);
      if (!row) return null;
      const updated: Routine = {
        ...row,
        status,
        publishedAt: status === 'published' ? now() : null,
        updatedAt: now(),
      };
      rows.set(id, updated);
      return updated;
    }),
  };
  return { store, rows };
}

/**
 * Favorites with the database's rules: scoped to the caller, only published routines can
 * be saved, saving or removing twice changes nothing, and unpublished routines drop out of
 * the list.
 */
export function createMemoryFavoriteStore(routines: Map<string, Routine>) {
  /** user id, then routine id, then the order it was favorited in. */
  const rows = new Map<string, Map<string, number>>();
  let clock = 0;

  const store: FavoriteStore = {
    add: vi.fn(async ({ userId, routineId }) => {
      if (routines.get(routineId)?.status !== 'published') return false;
      const own = rows.get(userId) ?? new Map<string, number>();
      if (!own.has(routineId)) own.set(routineId, clock++);
      rows.set(userId, own);
      return true;
    }),
    remove: vi.fn(async ({ userId, routineId }) => {
      rows.get(userId)?.delete(routineId);
    }),
    list: vi.fn(async ({ userId }) =>
      [...(rows.get(userId) ?? [])]
        .sort(([, a], [, b]) => b - a)
        .flatMap(([routineId]) => {
          const routine = routines.get(routineId);
          if (routine?.status !== 'published') return [];
          return [
            {
              id: routine.id,
              title: routine.title,
              description: routine.description,
              goal: routine.goal,
              level: routine.level,
              durationMinutes: routine.durationMinutes,
              equipment: routine.equipment,
              exerciseCount: routine.exercises.length,
              publishedAt: routine.publishedAt,
            },
          ];
        }),
    ),
  };
  return { store, rows };
}

/**
 * Workout sessions with the database's rules: only published routines can be started, the
 * routine's exercises are copied at start, one session in progress per user and routine,
 * every read and write is scoped to the caller, progress stays within each exercise's sets,
 * and a session is completed all-or-nothing, only while in progress and with every
 * exercise done. Ended sessions never change.
 */
export function createMemoryWorkoutSessionStore(
  routines: Map<string, Routine>,
) {
  type Row = { userId: string; session: WorkoutSession; seq: number };
  const rows = new Map<string, Row>();
  let seq = 0;

  const own = (userId: string, id: string) => {
    const row = rows.get(id);
    return row?.userId === userId ? row : undefined;
  };
  const copy = (session: WorkoutSession): WorkoutSession =>
    structuredClone(session);
  const inProgress = (userId: string, routineId: string) =>
    [...rows.values()].find(
      (row) =>
        row.userId === userId &&
        row.session.routineId === routineId &&
        row.session.status === 'in_progress',
    );
  const ended = () =>
    new AppError('CONFLICT', { message: WORKOUT_SESSION_MESSAGES.ended });

  const store: WorkoutSessionStore = {
    start: vi.fn(async ({ userId, routineId }) => {
      const existing = inProgress(userId, routineId);
      if (existing) return { session: copy(existing.session), created: false };

      const routine = routines.get(routineId);
      if (routine?.status !== 'published') return null;

      const session: WorkoutSession = {
        id: newId(),
        routineId,
        routineTitle: routine.title,
        status: 'in_progress',
        startedAt: now(),
        completedAt: null,
        abandonedAt: null,
        updatedAt: now(),
        exercises: routine.exercises.map((exercise, index) => ({
          ...structuredClone(exercise),
          position: index + 1,
          completedSets: 0,
          completedAt: null,
        })),
      };
      rows.set(session.id, { userId, session, seq: seq++ });
      return { session: copy(session), created: true };
    }),
    get: vi.fn(async ({ userId, id }) => {
      const row = own(userId, id);
      return row ? copy(row.session) : null;
    }),
    recordProgress: vi.fn(async ({ userId, id, position, completedSets }) => {
      const row = own(userId, id);
      const exercise = row?.session.exercises.find(
        (item) => item.position === position,
      );
      if (!row || !exercise) return null;
      if (row.session.status !== 'in_progress') throw ended();
      if (completedSets > exercise.sets) {
        throw validationError([
          {
            path: ['completedSets'],
            message: `completed sets must be between 0 and ${exercise.sets}`,
          },
        ]);
      }
      exercise.completedSets = completedSets;
      exercise.completedAt = completedSets === exercise.sets ? now() : null;
      row.session.updatedAt = now();
      return copy(row.session);
    }),
    complete: vi.fn(async ({ userId, id }) => {
      const row = own(userId, id);
      if (!row) return null;
      if (row.session.status !== 'in_progress') throw ended();
      if (row.session.exercises.some((item) => item.completedAt === null)) {
        throw new AppError('CONFLICT', {
          message: WORKOUT_SESSION_MESSAGES.unfinished,
        });
      }
      // One commit: the status and its timestamp change together.
      row.session = {
        ...row.session,
        status: 'completed',
        completedAt: now(),
        updatedAt: now(),
      };
      return copy(row.session);
    }),
    abandon: vi.fn(async ({ userId, id }) => {
      const row = own(userId, id);
      if (!row) return null;
      if (row.session.status !== 'in_progress') throw ended();
      row.session = {
        ...row.session,
        status: 'abandoned',
        abandonedAt: now(),
        updatedAt: now(),
      };
      return copy(row.session);
    }),
    list: vi.fn(async ({ userId, status, page }) => {
      const matching = [...rows.values()]
        .filter((row) => row.userId === userId)
        .filter((row) => !status || row.session.status === status)
        .sort((a, b) => b.seq - a.seq);
      return {
        total: matching.length,
        sessions: matching
          .slice(page.offset, page.offset + page.limit)
          .map(({ session }) => {
            const { exercises, ...rest } = session;
            return {
              ...rest,
              exerciseCount: exercises.length,
              completedExerciseCount: exercises.filter(
                (item) => item.completedAt !== null,
              ).length,
            };
          }),
      };
    }),
    listCompleted: vi.fn(async ({ userId, from, before, page }) => {
      const matching = [...rows.values()]
        .filter((row) => row.userId === userId)
        .map((row) => ({
          ...row,
          at: new Date(row.session.completedAt ?? NaN).getTime(),
        }))
        .filter(({ session, at }) => {
          if (session.status !== 'completed') return false;
          return (
            at >= (from?.getTime() ?? -Infinity) &&
            at < (before?.getTime() ?? Infinity)
          );
        })
        .sort((a, b) => b.at - a.at || b.seq - a.seq);
      return {
        total: matching.length,
        sessions: matching
          .slice(page.offset, page.offset + page.limit)
          .map(({ session }) => copy(session)),
      };
    }),
  };
  return { store, rows };
}

/** The Sprint 2 routes, mounted as in src/app.ts, with in-memory stores. */
export function createSprint2TestApp() {
  const profiles = new Map<string, Profile>([
    [userA.id, profileFor(userA)],
    [userB.id, { ...profileFor(userB), displayName: 'Sam' }],
    [
      adminUser.id,
      {
        ...profileFor(adminUser),
        displayName: 'Ada',
        roles: ['member', 'admin'],
      },
    ],
  ]);
  // Like row-level security: a token only ever reads its own user's profile.
  const readProfile = vi.fn(
    async ({ accessToken, userId }: { accessToken: string; userId: string }) =>
      accessToken.includes(userId) ? (profiles.get(userId) ?? null) : null,
  );
  const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const expiresAt = NOW_S + 3600;
  const authorize = createAuthorize({
    verifyAccessToken: fakeVerifier({
      [tokens.member]: { ...userA, expiresAt },
      [tokens.other]: { ...userB, expiresAt },
      [tokens.admin]: { ...adminUser, expiresAt },
    }),
    readProfile,
    logger,
  });

  const goals = createMemoryGoalStore();
  const settings = createMemorySettingsStore();
  const coaches = createMemoryCoachStore(profiles);
  const routines = createMemoryRoutineStore();
  const favorites = createMemoryFavoriteStore(routines.rows);
  const workoutSessions = createMemoryWorkoutSessionStore(routines.rows);

  const app = new Hono();
  app.use('*', requestId());
  app.onError(errorHandler);
  app.notFound(notFoundHandler);
  app.route(
    '/v1/me/fitness-goals',
    createFitnessGoalRoutes({ authorize, goals: goals.store, logger }),
  );
  app.route(
    '/v1/me/coach-application',
    createCoachApplicationRoutes({
      authorize,
      applications: coaches.store,
      logger,
    }),
  );
  app.route(
    '/v1/coaches',
    createCoachDiscoveryRoutes({ authorize, applications: coaches.store }),
  );
  app.route(
    '/v1/routines',
    createRoutineLibraryRoutes({
      authorize,
      routines: routines.store,
      readFitnessGoals: goals.store.read,
    }),
  );
  app.route(
    '/v1',
    createFavoriteRoutes({ authorize, favorites: favorites.store, logger }),
  );
  app.route(
    '/v1',
    createWorkoutSessionRoutes({
      authorize,
      workoutSessions: workoutSessions.store,
      readSettings: settings.store.read,
      logger,
    }),
  );
  app.route(
    '/v1/admin',
    createAdminRoutes({
      authorize,
      modules: {
        '/coach-applications': createCoachApplicationAdminRoutes({
          applications: coaches.store,
          logger,
        }),
        '/routines': createRoutineAdminRoutes({
          routines: routines.store,
          logger,
        }),
      },
    }),
  );

  return {
    app,
    profiles,
    readProfile,
    logger,
    goals,
    settings,
    coaches,
    routines,
    favorites,
    workoutSessions,
    authorize,
  };
}
