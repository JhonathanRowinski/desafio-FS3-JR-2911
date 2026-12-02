import { useMemo, useSyncExternalStore } from 'react';
import type { PropsWithChildren } from 'react';

import { AuthContext } from '../auth/auth.context';
import { authSession } from '../auth/auth.session';
import type { AuthContextModel } from '../auth/models/auth-context.model';

/** Connects the React tree to the authentication store without duplicating session state. */
export function AuthProvider({ children }: PropsWithChildren) {
  const session = useSyncExternalStore(authSession.subscribe, authSession.getSession);
  const value = useMemo<AuthContextModel>(
    () => ({
      session,
      isAuthenticated: session !== null,
      setSession: authSession.setSession,
      clearSession: authSession.clearSession,
    }),
    [session],
  );

  return (
    <AuthContext value={value}>
      {children}
    </AuthContext>
  );
}
