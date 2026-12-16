import { AppError } from '@dewem/utils';
import type { Tables } from '@dewem/database/types';
import type {
  ActiveCoach,
  ActiveCoachQuery,
  AdminCoachApplication,
  CoachApplication,
  CoachApplicationStatus,
  SubmitCoachApplicationInput,
} from '@dewem/validators';
import {
  createUserClientFactory,
  databaseError,
  PG_ERROR,
  type SupabaseConfig,
  type UserClient,
  type UserScope,
} from '../lib/supabase';

type Caller = { accessToken: string };
type Decision = Exclude<CoachApplicationStatus, 'pending'>;

export type CoachApplicationStore = {
  /** The caller's most recent application, or `null` if they never applied. */
  readOwn(scope: UserScope): Promise<CoachApplication | null>;
  /** Submits a new, pending application for the caller. */
  submit(
    scope: UserScope & { input: SubmitCoachApplicationInput },
  ): Promise<CoachApplication>;
  /** Admin: every application, newest first, optionally by status. */
  list(
    caller: Caller & { status?: CoachApplicationStatus },
  ): Promise<AdminCoachApplication[]>;
  /** Admin: one application, or `null` if there is none with this id. */
  get(caller: Caller & { id: string }): Promise<AdminCoachApplication | null>;
  /** Admin: approves or rejects a pending application. */
  review(
    caller: Caller & { id: string; decision: Decision; reason?: string },
  ): Promise<AdminCoachApplication>;
  /** Approved coaches whose account is active and who still hold the coach role. */
  listActiveCoaches(
    caller: Caller & { filters?: ActiveCoachQuery },
  ): Promise<ActiveCoach[]>;
};

export const COACH_APPLICATION_MESSAGES = {
  alreadyOpen:
    'You already have a coach application that is pending or approved.',
  alreadyReviewed: 'This application has already been reviewed.',
  ownApplication: 'You cannot review your own coach application.',
} as const;

type CoachApplicationRow = Tables<'coach_applications'>;

const toIso = (value: string) => new Date(value).toISOString();

export function toCoachApplication(row: CoachApplicationRow): CoachApplication {
  return {
    id: row.id,
    userId: row.user_id,
    status: row.status,
    headline: row.headline,
    bio: row.bio,
    qualifications: row.qualifications,
    experienceYears: row.experience_years,
    specialties: row.specialties,
    ageGroups: row.age_groups,
    decisionReason: row.decision_reason,
    submittedAt: toIso(row.created_at),
    reviewedAt: row.reviewed_at ? toIso(row.reviewed_at) : null,
  };
}

/**
 * Coach applications, queried as the signed-in user. Row-level security lets applicants
 * see only their own rows and admins see all; status changes go through the database's
 * `review_coach_application()`, which checks the admin role again and grants the coach
 * role on approval in the same transaction.
 */
export function createSupabaseCoachApplicationStore(
  config: SupabaseConfig,
): CoachApplicationStore {
  const asUser = createUserClientFactory(config);

  /** Adds each applicant's display name, read in one query. */
  async function withApplicantNames(
    supabase: UserClient,
    rows: CoachApplicationRow[],
  ): Promise<AdminCoachApplication[]> {
    const ids = [...new Set(rows.map((row) => row.user_id))];
    const names = new Map<string, string | null>();
    if (ids.length > 0) {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name')
        .in('id', ids);
      if (error) throw databaseError(error);
      for (const profile of data ?? []) {
        names.set(profile.id, profile.display_name);
      }
    }

    return rows.map((row) => ({
      ...toCoachApplication(row),
      applicantName: names.get(row.user_id) ?? null,
      reviewedBy: row.reviewed_by,
    }));
  }

  return {
    async readOwn({ accessToken, userId }) {
      const { data, error } = await asUser(accessToken)
        .from('coach_applications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw databaseError(error);
      return data ? toCoachApplication(data) : null;
    },

    async submit({ accessToken, userId, input }) {
      const { data, error } = await asUser(accessToken)
        .from('coach_applications')
        .insert({
          user_id: userId,
          headline: input.headline,
          bio: input.bio,
          qualifications: input.qualifications,
          experience_years: input.experienceYears,
          specialties: input.specialties,
          age_groups: input.ageGroups,
        })
        .select('*')
        .single();

      if (error) {
        if (error.code === PG_ERROR.uniqueViolation) {
          throw new AppError('CONFLICT', {
            message: COACH_APPLICATION_MESSAGES.alreadyOpen,
            cause: error,
          });
        }
        if (error.code === PG_ERROR.checkViolation) {
          throw new AppError('VALIDATION_FAILED', { cause: error });
        }
        throw databaseError(error);
      }
      return toCoachApplication(data);
    },

    async list({ accessToken, status }) {
      const supabase = asUser(accessToken);
      let query = supabase
        .from('coach_applications')
        .select('*')
        .order('created_at', { ascending: false });
      if (status) query = query.eq('status', status);

      const { data, error } = await query;
      if (error) throw databaseError(error);
      return withApplicantNames(supabase, data ?? []);
    },

    async get({ accessToken, id }) {
      const supabase = asUser(accessToken);
      const { data, error } = await supabase
        .from('coach_applications')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw databaseError(error);
      if (!data) return null;
      const [application] = await withApplicantNames(supabase, [data]);
      return application ?? null;
    },

    async review({ accessToken, id, decision, reason }) {
      const supabase = asUser(accessToken);
      const { data, error } = await supabase.rpc('review_coach_application', {
        application_id: id,
        decision,
        reason: reason ?? null,
      });

      if (error) {
        if (error.code === PG_ERROR.wrongState) {
          throw new AppError('CONFLICT', {
            message: COACH_APPLICATION_MESSAGES.alreadyReviewed,
            cause: error,
          });
        }
        if (
          error.code === PG_ERROR.insufficientPrivilege &&
          /own coach application/.test(error.message)
        ) {
          throw new AppError('FORBIDDEN', {
            message: COACH_APPLICATION_MESSAGES.ownApplication,
            cause: error,
          });
        }
        throw databaseError(error);
      }

      const [application] = await withApplicantNames(supabase, [data]);
      if (!application) {
        throw new AppError('INTERNAL_ERROR', {
          cause: new Error('review_coach_application returned no row.'),
        });
      }
      return application;
    },

    async listActiveCoaches({ accessToken, filters = {} }) {
      let query = asUser(accessToken).rpc('list_active_coaches');
      if (filters.specialty) {
        query = query.contains('specialties', [filters.specialty]);
      }
      if (filters.ageGroup) {
        query = query.contains('age_groups', [filters.ageGroup]);
      }

      const { data, error } = await query;
      if (error) throw databaseError(error);
      return (data ?? []).map((coach) => ({
        userId: coach.user_id,
        displayName: coach.display_name,
        headline: coach.headline,
        bio: coach.bio,
        qualifications: coach.qualifications,
        experienceYears: coach.experience_years,
        specialties: coach.specialties,
        ageGroups: coach.age_groups,
        approvedAt: toIso(coach.approved_at),
      }));
    },
  };
}
