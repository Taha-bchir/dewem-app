import { z } from 'zod';

/**
 * The API's configuration, read once from environment variables and validated.
 *
 * APP_ENV selects the environment:
 * - development: local work against the shared development Supabase project.
 * - test: automated tests and CI. No real credentials are needed.
 * - production: the deployed service. Every credential below is required.
 */
export const APP_ENVIRONMENTS = ['development', 'test', 'production'] as const;
export type AppEnvironment = (typeof APP_ENVIRONMENTS)[number];

// Lines like `DATABASE_URL=` in a .env file mean "not set".
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === '' ? undefined : value),
    schema.optional(),
  );

const REQUIRED_IN_PRODUCTION = [
  'DATABASE_URL',
  'SUPABASE_URL',
  'SUPABASE_SECRET_KEY',
  'SUPABASE_PUBLISHABLE_KEY',
  'WEB_APP_URL',
] as const;

/** Where the web app runs locally. Used when WEB_APP_URL is not set outside production. */
export const DEFAULT_WEB_APP_URL = 'http://localhost:3000';

const envSchema = z
  .object({
    APP_ENV: z.enum(APP_ENVIRONMENTS).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(8787),
    DATABASE_URL: optional(z.url()),
    SUPABASE_URL: optional(z.url()),
    SUPABASE_SECRET_KEY: optional(z.string()),
    // Used to call Supabase Auth (sign-up, sign-in, password recovery) on the user's behalf.
    SUPABASE_PUBLISHABLE_KEY: optional(z.string()),
    // The web app's address: the only origin allowed by CORS, and the base of email links.
    WEB_APP_URL: optional(z.url()),
  })
  .superRefine((env, ctx) => {
    if (env.APP_ENV !== 'production') return;

    for (const key of REQUIRED_IN_PRODUCTION) {
      if (!env[key]) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: 'is required in production',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Validates the environment. The error names the bad variables but never their values. */
export function loadEnv(
  source: Record<string, string | undefined> = process.env,
): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }

  return result.data;
}

export const env = loadEnv();
