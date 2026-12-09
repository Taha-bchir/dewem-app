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
import { ApiClientError, requestApi } from '@/lib/api-request';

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
  setSession: (session: AuthSessionResponse) => void;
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

async function getAccountSession(): Promise<AuthSessionResponse | null> {
  let payload: unknown;
  try {
    ({ payload } = await requestApi('/v1/auth/session', {
      retryOnExpiredSession: true,
    }));
  } catch (error) {
    if (error instanceof ApiClientError) {
      if (error.status === 401) {
        return null;
      }
      throw new AccountSessionError(error.message);
    }
    throw new AccountSessionError(
      'The account service is unavailable. Try again in a moment.',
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

  const setSession = useCallback((session: AuthSessionResponse) => {
    requestId.current += 1;
    setState(stateForSession(session));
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
      setSession,
      refresh,
      clear,
    }),
    [clear, refresh, roles, setSession, state],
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
