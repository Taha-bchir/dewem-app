import { createSupabaseBrowserClient } from '@dewem/database/browser';
import { getApiUrl } from '@/lib/api-client';

export type Profile = {
  displayName: string;
  preferredName: string | null;
  email: string;
};

export type ProfileUpdate = Pick<Profile, 'displayName' | 'preferredName'>;

export class ProfileApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProfileApiError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseProfile(value: unknown): Profile {
  if (
    !isRecord(value) ||
    typeof value.displayName !== 'string' ||
    !(
      typeof value.preferredName === 'string' || value.preferredName === null
    ) ||
    typeof value.email !== 'string'
  ) {
    throw new ProfileApiError(
      'The profile service returned an invalid profile response.',
    );
  }

  return {
    displayName: value.displayName,
    preferredName: value.preferredName,
    email: value.email,
  };
}

function getErrorMessage(value: unknown, status: number) {
  if (isRecord(value) && typeof value.message === 'string') {
    return value.message;
  }

  return `The profile service returned an error (${status}).`;
}

async function requestProfile(
  method: 'GET' | 'PATCH',
  update?: ProfileUpdate,
): Promise<Profile> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new ProfileApiError('Your sign-in session could not be verified.');
  }

  const accessToken = data.session?.access_token;
  if (!accessToken) {
    throw new ProfileApiError('Sign in to view and update your profile.');
  }

  let response: Response;
  try {
    response = await fetch(getApiUrl('/api/v1/me/profile'), {
      method,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...(update ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(update ? { body: JSON.stringify(update) } : {}),
    });
  } catch {
    throw new ProfileApiError(
      'The profile service is unavailable. Try again in a moment.',
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (response.ok) {
      throw new ProfileApiError(
        'The profile service returned an invalid response.',
      );
    }
    payload = null;
  }

  if (!response.ok) {
    throw new ProfileApiError(getErrorMessage(payload, response.status));
  }

  return parseProfile(payload);
}

export function getProfile() {
  return requestProfile('GET');
}

export function updateProfile(update: ProfileUpdate) {
  return requestProfile('PATCH', update);
}
