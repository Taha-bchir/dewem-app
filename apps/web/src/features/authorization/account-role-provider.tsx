'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  authSessionResponseSchema,
  type AppRole,
  type AuthSessionResponse,
} from '@dewem/validators';
import { getApiUrl } from '@/lib/api-client';

type AccountRoleState =
  | { status: 'loading'; session: null; error: null }
  | { status: 'anonymous'; session: null; error: null }
  | {
      status: 'authenticated';
      session: AuthSessionResponse;
      error: null;
    }
  | { status: 'error'; session: null; error: string };

type AccountRoleContextValue = AccountRoleState & {
  roles: readonly AppRole[];
  hasAnyRole: (allowedRoles: readonly AppRole[]) => boolean;
  refresh: () => Promise<void>;
  clear: () => void;
};

const AccountRoleContext = createContext<AccountRoleContextValue | null>(null);

class AccountSessionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AccountSessionError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getErrorDetails(payload: unknown) {
  if (!isRecord(payload) || !isRecord(payload.error)) {
    return { code: null, message: null };
  }

  return {
    code: typeof payload.error.code === 'string' ? payload.error.code : null,
    message:
      typeof payload.error.message === 'string' ? payload.error.message : null,
  };
}

async function readResponseBody(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new AccountSessionError(
      'The account service returned an invalid response.',
    );
  }
}

async function requestSession(): Promise<Response> {
  try {
    return await fetch(getApiUrl('/v1/auth/session'), {
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new AccountSessionError(
      'The account service is unavailable. Try again in a moment.',
    );
  }
}

async function refreshSession(): Promise<Response> {
  try {
    return await fetch(getApiUrl('/v1/auth/refresh'), {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new AccountSessionError(
      'The account service is unavailable. Try again in a moment.',
    );
  }
}

async function getAccountSession(): Promise<AuthSessionResponse | null> {
  let response = await requestSession();
  let payload = await readResponseBody(response);

  if (response.status === 401) {
    if (getErrorDetails(payload).code !== 'SESSION_EXPIRED') {
      return null;
    }

    const refreshResponse = await refreshSession();
    const refreshPayload = await readResponseBody(refreshResponse);
    if (refreshResponse.status === 401) {
      return null;
    }
    if (!refreshResponse.ok) {
      throw new AccountSessionError(
        getErrorDetails(refreshPayload).message ??
          `The account service returned an error (${refreshResponse.status}).`,
      );
    }

    response = await requestSession();
    payload = await readResponseBody(response);
  }

  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new AccountSessionError(
      getErrorDetails(payload).message ??
        `The account service returned an error (${response.status}).`,
    );
  }

  const parsedSession = authSessionResponseSchema.safeParse(payload);
  if (!parsedSession.success) {
    throw new AccountSessionError(
      'The account service returned an invalid session.',
    );
  }

  return parsedSession.data;
}

export function hasAnyRole(
  accountRoles: readonly AppRole[],
  allowedRoles: readonly AppRole[],
) {
  return allowedRoles.some((role) => accountRoles.includes(role));
}

function stateForSession(
  session: AuthSessionResponse | null,
): AccountRoleState {
  return session
    ? { status: 'authenticated', session, error: null }
    : { status: 'anonymous', session: null, error: null };
}

function stateForError(error: unknown): AccountRoleState {
  return {
    status: 'error',
    session: null,
    error:
      error instanceof AccountSessionError
        ? error.message
        : 'Your account role could not be verified.',
  };
}

export function AccountRoleProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [state, setState] = useState<AccountRoleState>({
    status: 'loading',
    session: null,
    error: null,
  });
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setState({ status: 'loading', session: null, error: null });

    try {
      const session = await getAccountSession();
      if (currentRequestId === requestId.current) {
        setState(stateForSession(session));
      }
    } catch (error) {
      if (currentRequestId === requestId.current) {
        setState(stateForError(error));
      }
    }
  }, []);

  const clear = useCallback(() => {
    requestId.current += 1;
    setState({ status: 'anonymous', session: null, error: null });
  }, []);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    void getAccountSession()
      .then((session) => {
        if (currentRequestId === requestId.current) {
          setState(stateForSession(session));
        }
      })
      .catch((error: unknown) => {
        if (currentRequestId === requestId.current) {
          setState(stateForError(error));
        }
      });

    return () => {
      requestId.current += 1;
    };
  }, []);

  const roles = useMemo(() => state.session?.profile?.roles ?? [], [state]);
  const value = useMemo<AccountRoleContextValue>(
    () => ({
      ...state,
      roles,
      hasAnyRole: (allowedRoles) => hasAnyRole(roles, allowedRoles),
      refresh,
      clear,
    }),
    [clear, refresh, roles, state],
  );

  return (
    <AccountRoleContext.Provider value={value}>
      {children}
    </AccountRoleContext.Provider>
  );
}

export function useAccountRole() {
  const context = useContext(AccountRoleContext);
  if (!context) {
    throw new Error(
      'useAccountRole must be used within an AccountRoleProvider.',
    );
  }

  return context;
}

export function getRoleLabel(role: AppRole) {
  switch (role) {
    case 'member':
      return 'Regular user';
    case 'coach':
      return 'Coach';
    case 'admin':
      return 'Admin';
  }
}
