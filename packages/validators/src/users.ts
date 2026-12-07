import { z } from 'zod';

/**
 * User and role shapes in the API contract. The database stores the same values in
 * snake_case columns (see supabase/migrations); the API sends them in camelCase.
 */

/** Matches the `public.app_role` enum. */
export const APP_ROLES = ['member', 'coach', 'admin'] as const;
export const appRoleSchema = z.enum(APP_ROLES);
export type AppRole = z.infer<typeof appRoleSchema>;

/** Matches the `public.account_status` enum. */
export const ACCOUNT_STATUSES = ['active', 'suspended'] as const;
export const accountStatusSchema = z.enum(ACCOUNT_STATUSES);
export type AccountStatus = z.infer<typeof accountStatusSchema>;

/** Same rule as the `profiles_display_name_*` constraints: trimmed, 1 to 50 characters. */
export const DISPLAY_NAME_MAX_LENGTH = 50;
export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a display name.')
  .max(
    DISPLAY_NAME_MAX_LENGTH,
    `Use ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`,
  );

/** A user's profile as the API returns it. */
export const profileSchema = z.object({
  id: z.uuid(),
  displayName: z.string().nullable(),
  status: accountStatusSchema,
  roles: z.array(appRoleSchema),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type Profile = z.infer<typeof profileSchema>;

/**
 * What a signed-in user may change on their own profile. Status and roles are left out
 * on purpose: only trusted server-side code changes them. `null` clears the name.
 */
export const updateProfileSchema = z.strictObject({
  displayName: displayNameSchema.nullable(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
