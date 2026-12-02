import { getJwtExpiration } from './jwt.utils';
import type { AuthSessionModel } from './models/auth-session.model';

/** Storage key used to persist and synchronize authentication between tabs. */
const sessionStorageKey = 'juscash.auth.session';

/** Maximum browser timer delay supported when scheduling JWT expiration. */
const maximumTimerDelay = 2_147_483_647;

/** Consumers notified when the authentication state changes. */
const sessionListeners = new Set<() => void>();

/** Immutable session snapshot shared by React and HTTP interceptors. */
let currentSession: AuthSessionModel | null = null;

/** Last observed storage record used to detect changes from other tabs. */
let persistedSessionValue: string | null = null;

/** Timer responsible for automatically terminating expired sessions. */
let expirationTimer: ReturnType<typeof setTimeout> | undefined;

/** Reads persisted credentials, returning undefined when storage is unavailable. */
function readStoredValue(): string | null | undefined {
  try {
    return window.localStorage.getItem(sessionStorageKey);
  } catch {
    return undefined;
  }
}

/** Builds and validates session snapshots during login and storage recovery. */
function createSession(data: unknown): AuthSessionModel | null {
  if (
    typeof data !== 'object' ||
    data === null ||
    !('accessToken' in data) ||
    typeof data.accessToken !== 'string' ||
    !('name' in data) ||
    typeof data.name !== 'string' ||
    !data.name.trim()
  ) {
    return null;
  }

  const expiresAt = getJwtExpiration(data.accessToken);

  if (expiresAt === null || expiresAt <= Date.now()) {
    return null;
  }

  return Object.freeze({
    accessToken: data.accessToken,
    name: data.name,
    expiresAt,
  });
}

/** Returns the stable session snapshot consumed by the authentication provider. */
function getSession(): AuthSessionModel | null {
  return currentSession;
}

/** Revalidates session expiration before HTTP authorization and lifecycle checks. */
function getActiveSession(): AuthSessionModel | null {
  if (currentSession && currentSession.expiresAt <= Date.now()) {
    clearSession(currentSession);
  }

  return currentSession;
}

/** Updates the session, manages its expiration timer and notifies React consumers. */
function updateSession(nextSession: AuthSessionModel | null): void {
  if (currentSession === nextSession) {
    return;
  }

  clearTimeout(expirationTimer);
  expirationTimer = undefined;
  currentSession = nextSession;

  if (nextSession) {
    scheduleExpiration(nextSession);
  }

  sessionListeners.forEach((listener) => listener());
}

/** Schedules automatic logout even when no authenticated requests are performed. */
function scheduleExpiration(session: AuthSessionModel): void {
  const remainingTime = Math.max(0, session.expiresAt - Date.now());

  expirationTimer = setTimeout(() => {
    if (currentSession === session && getActiveSession() === session) {
      scheduleExpiration(session);
    }
  }, Math.min(remainingTime, maximumTimerDelay));
}

/** Restores persisted credentials while preserving equivalent session snapshots. */
function synchronizeSession(value: string | null): void {
  persistedSessionValue = value;

  let session: AuthSessionModel | null = null;

  try {
    session = value ? createSession(JSON.parse(value)) : null;
  } catch {
    // Invalid persisted credentials cannot establish a session.
  }

  if (
    currentSession?.accessToken === session?.accessToken &&
    currentSession?.name === session?.name
  ) {
    return;
  }

  updateSession(session);
}

/** Establishes and persists a distinct session after each successful login. */
function setSession(accessToken: string, name: string): void {
  const session = createSession({ accessToken, name });

  if (!session) {
    throw new Error('Invalid authentication session.');
  }

  const value = JSON.stringify({ accessToken, name });

  window.localStorage.setItem(sessionStorageKey, value);
  persistedSessionValue = value;

  updateSession(session);
}

/**
 * Terminates authentication and notifies route guards.
 * Automatic termination is restricted to the session that triggered it.
 */
function clearSession(expectedSession?: AuthSessionModel): void {
  if (expectedSession && currentSession !== expectedSession) {
    return;
  }

  const storedValue = expectedSession ? readStoredValue() : undefined;

  if (
    expectedSession &&
    storedValue !== undefined &&
    storedValue !== persistedSessionValue
  ) {
    synchronizeSession(storedValue);

    if (currentSession !== expectedSession) {
      return;
    }
  }

  try {
    if (!expectedSession || storedValue !== undefined) {
      window.localStorage.removeItem(sessionStorageKey);
      persistedSessionValue = null;
    }
  } catch (error) {
    if (!expectedSession) {
      throw error;
    }
  } finally {
    updateSession(null);
  }
}

/** Registers authentication state consumers through useSyncExternalStore. */
function subscribe(listener: () => void): () => void {
  sessionListeners.add(listener);

  return () => {
    sessionListeners.delete(listener);
  };
}

/** Restores authentication and registers browser events before React mounts. */
function initializeSession(): void {
  if (typeof window === 'undefined') {
    return;
  }

  const storedValue = readStoredValue();

  if (storedValue !== undefined) {
    synchronizeSession(storedValue);
  }

  if (storedValue != null && !currentSession && readStoredValue() === storedValue) {
    try {
      clearSession();
    } catch {
      // Invalid credentials remain unauthenticated if storage cleanup fails.
    }
  }

  /** Synchronizes authentication changes performed by another browser tab. */
  function handleStorage(event: StorageEvent): void {
    if (event.key !== null && event.key !== sessionStorageKey) {
      return;
    }

    try {
      if (event.storageArea !== window.localStorage) {
        return;
      }
    } catch {
      return;
    }

    const value = readStoredValue();

    if (value !== undefined) {
      synchronizeSession(value);
    }
  }

  /** Revalidates expiration when browser background restrictions are lifted. */
  function handleVisibilityChange(): void {
    if (document.visibilityState === 'visible') {
      getActiveSession();
    }
  }

  window.addEventListener('storage', handleStorage);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  import.meta.hot?.dispose(() => {
    window.removeEventListener('storage', handleStorage);
    document.removeEventListener('visibilitychange', handleVisibilityChange);

    clearTimeout(expirationTimer);
    sessionListeners.clear();
  });
}

initializeSession();

/** Central authentication state shared by providers, handlers and HTTP interceptors. */
export const authSession = {
  getSession,
  getActiveSession,
  setSession,
  clearSession,
  subscribe,
};
