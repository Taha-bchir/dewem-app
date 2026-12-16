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

type AuthBroadcastEvent =
  | { kind: 'session'; session: AuthSessionResponse; senderId: string }
  | { kind: 'clear'; senderId: string };

const AUTH_CHANNEL_NAME = 'dewem-auth-channel';
const AUTH_STORAGE_EVENT_KEY = 'dewem-auth-sync-event';
const REFRESH_LEAD_TIME_MS = 60_000;
const MIN_SILENT_SYNC_INTERVAL_MS = 15_000;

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

async function refreshAccountSession(): Promise<AuthSessionResponse | null> {
  let payload: unknown;
  try {
    ({ payload } = await requestApi('/v1/auth/refresh', {
      method: 'POST',
    }));
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 401) {
      return null;
    }
    throw error;
  }

  const parsedSession = authSessionResponseSchema.safeParse(payload);
  return parsedSession.success ? parsedSession.data : null;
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
  const lastSyncAt = useRef(0);
  const tabIdRef = useRef<string | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  const getTabId = useCallback(() => {
    if (tabIdRef.current) return tabIdRef.current;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tab-${Date.now()}-${Math.random()}`;
    tabIdRef.current = generated;
    return generated;
  }, []);

  const emitAuthEvent = useCallback(
    (payload: { kind: 'session'; session: AuthSessionResponse } | { kind: 'clear' }) => {
      if (typeof window === 'undefined') return;
      const senderId = getTabId();
      const event: AuthBroadcastEvent =
        payload.kind === 'session'
          ? { kind: 'session', session: payload.session, senderId }
          : { kind: 'clear', senderId };

      try {
        broadcastChannelRef.current?.postMessage(event);
      } catch {
        // Ignore BroadcastChannel errors on unsupported contexts.
      }

      try {
        window.localStorage.setItem(
          AUTH_STORAGE_EVENT_KEY,
          JSON.stringify({ ...event, timestamp: Date.now() }),
        );
      } catch {
        // Ignore storage quota or privacy-mode restrictions.
      }
    },
    [getTabId],
  );

  const syncSilently = useCallback(async () => {
    const now = Date.now();
    if (now - lastSyncAt.current < MIN_SILENT_SYNC_INTERVAL_MS) {
      return;
    }
    lastSyncAt.current = now;
    const currentRequestId = ++requestId.current;
    try {
      const session = await getAccountSession();
      if (currentRequestId === requestId.current) {
        setState(stateForSession(session));
      }
    } catch {
      // Preserve current state during transient background sync failures.
    }
  }, []);

  const refresh = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setState({ status: 'loading', session: null, error: null });

    try {
      const session = await getAccountSession();
      if (currentRequestId === requestId.current) {
        lastSyncAt.current = Date.now();
        setState(stateForSession(session));
      }
    } catch (error) {
      if (currentRequestId === requestId.current) {
        setState(stateForError(error));
      }
    }
  }, []);

  const setSession = useCallback(
    (session: AuthSessionResponse) => {
      requestId.current += 1;
      lastSyncAt.current = Date.now();
      setState(stateForSession(session));
      emitAuthEvent({ kind: 'session', session });
    },
    [emitAuthEvent],
  );

  const clear = useCallback(() => {
    requestId.current += 1;
    lastSyncAt.current = Date.now();
    setState({ status: 'anonymous', session: null, error: null });
    emitAuthEvent({ kind: 'clear' });
  }, [emitAuthEvent]);

  // Initial session hydration
  useEffect(() => {
    const currentRequestId = ++requestId.current;
    void getAccountSession()
      .then((session) => {
        if (currentRequestId === requestId.current) {
          lastSyncAt.current = Date.now();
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

  // Real-time cross-tab session synchronization (sign-in, email confirm, sign-out)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const selfTabId = getTabId();

    const applyBroadcast = (raw: unknown) => {
      if (!raw || typeof raw !== 'object') return;
      const msg = raw as Partial<AuthBroadcastEvent>;
      if (msg.senderId === selfTabId) return;

      if (msg.kind === 'clear') {
        requestId.current += 1;
        setState({ status: 'anonymous', session: null, error: null });
      } else if (msg.kind === 'session' && msg.session) {
        const parsed = authSessionResponseSchema.safeParse(msg.session);
        if (parsed.success) {
          requestId.current += 1;
          setState(stateForSession(parsed.data));
        }
      }
    };

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
      broadcastChannelRef.current = channel;
      channel.onmessage = (event: MessageEvent) => {
        applyBroadcast(event.data);
      };
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key !== AUTH_STORAGE_EVENT_KEY || !event.newValue) return;
      try {
        applyBroadcast(JSON.parse(event.newValue) as unknown);
      } catch {
        // Ignore malformed storage payload.
      }
    };

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void syncSilently();
      }
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      channel?.close();
      broadcastChannelRef.current = null;
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [getTabId, syncSilently]);

  // Proactive background token refresh before session expiry
  useEffect(() => {
    if (state.status !== 'authenticated') return;

    const expiresAtMs = Date.parse(state.session.session.expiresAt);
    if (Number.isNaN(expiresAtMs)) return;

    const delayMs = Math.max(
      5_000,
      expiresAtMs - Date.now() - REFRESH_LEAD_TIME_MS,
    );

    const timer = window.setTimeout(() => {
      const currentRequestId = ++requestId.current;
      void refreshAccountSession()
        .then((refreshed) => {
          if (currentRequestId !== requestId.current) return;
          if (refreshed) {
            lastSyncAt.current = Date.now();
            setState(stateForSession(refreshed));
            emitAuthEvent({ kind: 'session', session: refreshed });
          } else {
            setState({ status: 'anonymous', session: null, error: null });
            emitAuthEvent({ kind: 'clear' });
          }
        })
        .catch(() => {
          // Keep active session state; next API request or focus sync retries refresh.
        });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [emitAuthEvent, state]);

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
