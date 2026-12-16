import { z } from 'zod';
import { fitnessGoalSchema, sortFitnessGoals } from './fitness-goals';

/** Matches the `public.coach_application_status` enum. */
export const COACH_APPLICATION_STATUSES = [
  'pending',
  'approved',
  'rejected',
] as const;
export const coachApplicationStatusSchema = z.enum(COACH_APPLICATION_STATUSES);
export type CoachApplicationStatus = z.infer<
  typeof coachApplicationStatusSchema
>;

/** Matches the `public.age_group` enum, in its order. */
export const AGE_GROUPS = ['children', 'teens', 'adults', 'seniors'] as const;
export const ageGroupSchema = z.enum(AGE_GROUPS, {
  error: 'Choose a supported age group.',
});
export type AgeGroup = z.infer<typeof ageGroupSchema>;

const trimmedText = (max: number, required: string) =>
  z
    .string()
    .trim()
    .min(1, required)
    .max(max, `Use ${max} characters or fewer.`);

/** Same limits as the `coach_applications_*` constraints. */
export const submitCoachApplicationSchema = z.strictObject({
  headline: trimmedText(80, 'Enter a headline.'),
  bio: trimmedText(2000, 'Tell us about yourself.'),
  qualifications: trimmedText(2000, 'List your qualifications.'),
  experienceYears: z
    .number()
    .int('Enter whole years.')
    .min(0, 'Enter 0 or more years.')
    .max(60, 'Enter 60 years or fewer.'),
  specialties: z
    .array(fitnessGoalSchema)
    .min(1, 'Choose at least one specialty.')
    .max(6, 'Choose up to 6 specialties.')
    .transform(sortFitnessGoals),
  ageGroups: z
    .array(ageGroupSchema)
    .min(1, 'Choose at least one age group.')
    .max(AGE_GROUPS.length, `Choose up to ${AGE_GROUPS.length} age groups.`)
    .transform((groups) => AGE_GROUPS.filter((g) => groups.includes(g))),
});
export type SubmitCoachApplicationInput = z.infer<
  typeof submitCoachApplicationSchema
>;

/** A coach application as its applicant sees it. */
export const coachApplicationSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  status: coachApplicationStatusSchema,
  headline: z.string(),
  bio: z.string(),
  qualifications: z.string(),
  experienceYears: z.number().int(),
  specialties: z.array(fitnessGoalSchema),
  ageGroups: z.array(ageGroupSchema),
  /** Set when the application was rejected with a reason. */
  decisionReason: z.string().nullable(),
  submittedAt: z.iso.datetime({ offset: true }),
  reviewedAt: z.iso.datetime({ offset: true }).nullable(),
});
export type CoachApplication = z.infer<typeof coachApplicationSchema>;

/** A coach application as admins see it: with the applicant's name and the reviewer. */
export const adminCoachApplicationSchema = coachApplicationSchema.extend({
  applicantName: z.string().nullable(),
  reviewedBy: z.uuid().nullable(),
});
export type AdminCoachApplication = z.infer<typeof adminCoachApplicationSchema>;

export const coachApplicationListQuerySchema = z.strictObject({
  status: coachApplicationStatusSchema.optional(),
});

/** Rejection may carry a reason, which the applicant sees. */
export const rejectCoachApplicationSchema = z.strictObject({
  reason: z
    .string()
    .trim()
    .max(500, 'Use 500 characters or fewer.')
    .optional()
    .transform((reason) => reason || undefined),
});
export type RejectCoachApplicationInput = z.infer<
  typeof rejectCoachApplicationSchema
>;

/** An approved, active coach as discovery lists them. */
export const activeCoachSchema = z.object({
  userId: z.uuid(),
  displayName: z.string().nullable(),
  headline: z.string(),
  bio: z.string(),
  qualifications: z.string(),
  experienceYears: z.number().int(),
  specialties: z.array(fitnessGoalSchema),
  ageGroups: z.array(ageGroupSchema),
  approvedAt: z.iso.datetime({ offset: true }),
});
export type ActiveCoach = z.infer<typeof activeCoachSchema>;

export const activeCoachQuerySchema = z.strictObject({
  specialty: fitnessGoalSchema.optional(),
  ageGroup: ageGroupSchema.optional(),
});
export type ActiveCoachQuery = z.infer<typeof activeCoachQuerySchema>;
