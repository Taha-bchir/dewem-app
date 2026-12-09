import {
  profileSchema,
  updateProfileSchema,
  type Profile,
  type UpdateProfileInput,
} from '@dewem/validators';
import { ApiClientError, requestApi } from '@/lib/api-request';

export { ApiClientError as ProfileApiError };
export type { Profile, UpdateProfileInput };

function parseProfile(payload: unknown, status: number): Profile {
  const parsed = profileSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiClientError(
      'The profile service returned an invalid profile response.',
      { status },
    );
  }
  return parsed.data;
}

export async function getProfile(): Promise<Profile> {
  const { response, payload } = await requestApi('/v1/me/profile', {
    method: 'GET',
    retryOnExpiredSession: true,
  });
  return parseProfile(payload, response.status);
}

export async function updateProfile(
  update: UpdateProfileInput,
): Promise<Profile> {
  const validated = updateProfileSchema.parse(update);
  const { response, payload } = await requestApi('/v1/me/profile', {
    method: 'PATCH',
    body: validated,
    retryOnExpiredSession: true,
  });
  return parseProfile(payload, response.status);
}
