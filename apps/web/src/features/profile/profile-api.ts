import {
  profileSchema,
  updateProfileSchema,
  type Profile,
  type UpdateProfileInput,
} from '@dewem/validators';
import { parseApiResponse, requestApi } from '@/lib/api-request';

export type { Profile, UpdateProfileInput };

const INVALID_PROFILE_MESSAGE =
  'The profile service returned an invalid profile response.';

export async function getProfile(): Promise<Profile> {
  const { response, payload } = await requestApi('/v1/me/profile', {
    method: 'GET',
    retryOnExpiredSession: true,
  });
  return parseApiResponse(
    profileSchema,
    payload,
    response.status,
    INVALID_PROFILE_MESSAGE,
  );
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
  return parseApiResponse(
    profileSchema,
    payload,
    response.status,
    INVALID_PROFILE_MESSAGE,
  );
}
