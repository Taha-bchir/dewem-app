import { z } from 'zod';
import { displayNameSchema, profileSchema } from './users';

/**
 * Request and response shapes for `/v1/auth`: registration, email verification, sign-in,
 * sessions and password recovery. Shared by the API and the web app.
 */

/** Younger people need an account managed by a parent or guardian. */
export const MINIMUM_ACCOUNT_AGE = 13;
const MAXIMUM_ACCOUNT_AGE = 120;

export const PASSWORD_MIN_LENGTH = 8;
/** Supabase Auth hashes passwords with bcrypt, which ignores anything after 72 bytes. */
export const PASSWORD_MAX_LENGTH = 72;

/** Trimmed and lowercased, so the same address always matches the same account. */
export const accountEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(
    z
      .email('Enter a valid email address.')
      .max(254, 'Use 254 characters or fewer.'),
  );

/** Length rules only, as NIST SP 800-63B recommends; Supabase can add stricter checks. */
export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`);

/** Whole years between a `YYYY-MM-DD` date of birth and `today`, using UTC dates. */
export function ageOn(dateOfBirth: string, today: Date = new Date()): number {
  const [year, month, day] = dateOfBirth.split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const todayMonth = today.getUTCMonth() + 1;
  const todayDay = today.getUTCDate();
  const hadBirthday =
    todayMonth > month || (todayMonth === month && todayDay >= day);

  return today.getUTCFullYear() - year - (hadBirthday ? 0 : 1);
}

export const dateOfBirthSchema = z.iso
  .date('Enter your date of birth as YYYY-MM-DD.')
  .superRefine((value, ctx) => {
    const age = ageOn(value);

    if (age < 0 || age > MAXIMUM_ACCOUNT_AGE) {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid date of birth.' });
    } else if (age < MINIMUM_ACCOUNT_AGE) {
      ctx.addIssue({
        code: 'custom',
        message: `You must be ${MINIMUM_ACCOUNT_AGE} or older to create an account. A parent or guardian can set up an account for a child.`,
      });
    }
  });

/** A one-time token from an email link (`token_hash` in the link's query string). */
const tokenHashSchema = z
  .string()
  .trim()
  .min(1, 'This link is incomplete. Open the link from the email again.')
  .max(512, 'This link is invalid.');

/** Body of `POST /v1/auth/register`. */
export const registerSchema = z.strictObject({
  email: accountEmailSchema,
  password: newPasswordSchema,
  displayName: displayNameSchema.optional(),
  dateOfBirth: dateOfBirthSchema,
});
export type RegisterInput = z.infer<typeof registerSchema>;

/** Body of `POST /v1/auth/sign-in`. Length rules are not applied, so older passwords still work. */
export const signInSchema = z.strictObject({
  email: accountEmailSchema,
  password: z
    .string()
    .min(1, 'Enter your password.')
    .max(1024, 'This password is too long.'),
});
export type SignInInput = z.infer<typeof signInSchema>;

/** Body of `POST /v1/auth/verify-email/resend` and `POST /v1/auth/password/forgot`. */
export const emailRequestSchema = z.strictObject({
  email: accountEmailSchema,
});
export type EmailRequestInput = z.infer<typeof emailRequestSchema>;

/** Body of `POST /v1/auth/verify-email`. */
export const verifyEmailSchema = z.strictObject({
  tokenHash: tokenHashSchema,
});
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

/** Body of `POST /v1/auth/password/reset`. */
export const resetPasswordSchema = z.strictObject({
  tokenHash: tokenHashSchema,
  password: newPasswordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/** Query of `POST /v1/auth/sign-out`. `everywhere=true` ends the user's sessions on every device. */
export const signOutQuerySchema = z.object({
  everywhere: z.enum(['true', 'false']).optional(),
});

/** The signed-in user, as the auth endpoints return it. */
export const authUserSchema = z.object({
  id: z.uuid(),
  email: z.string().nullable(),
});
export type AuthUser = z.infer<typeof authUserSchema>;

/**
 * Returned when a session starts or is refreshed, and by `GET /v1/auth/session`. The tokens
 * themselves are only ever sent as HttpOnly cookies, never in the body.
 */
export const authSessionResponseSchema = z.object({
  user: authUserSchema,
  profile: profileSchema.nullable(),
  session: z.object({
    /** When the access token expires; call `POST /v1/auth/refresh` before then. */
    expiresAt: z.iso.datetime({ offset: true }),
  }),
});
export type AuthSessionResponse = z.infer<typeof authSessionResponseSchema>;

/** Returned with `202 Accepted` when an email may have been sent. */
export const authMessageResponseSchema = z.object({
  message: z.string(),
});
export type AuthMessageResponse = z.infer<typeof authMessageResponseSchema>;
