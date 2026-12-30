import { z } from 'zod';

/** Used until the user sets a time zone. */
export const DEFAULT_TIME_ZONE = 'UTC';

function isTimeZone(name: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

/**
 * An IANA time zone name such as `Europe/Paris`. In a browser, it is
 * `Intl.DateTimeFormat().resolvedOptions().timeZone`. A fixed offset such as `+02:00` is
 * refused, because it is wrong for half of the year in many places.
 */
export const timeZoneSchema = z
  .string({ error: 'Enter a time zone.' })
  .max(64, 'Enter a time zone name, such as Europe/Paris.')
  .refine(
    (name) => /^[A-Za-z][A-Za-z0-9_+/-]*$/.test(name) && isTimeZone(name),
    {
      error: 'Enter a time zone name, such as Europe/Paris.',
    },
  );

/** The signed-in user's settings. */
export const userSettingsSchema = z.object({ timeZone: timeZoneSchema });
export type UserSettings = z.infer<typeof userSettingsSchema>;

export const updateUserSettingsSchema = z.strictObject({
  timeZone: timeZoneSchema,
});
export type UpdateUserSettingsInput = z.infer<typeof updateUserSettingsSchema>;
