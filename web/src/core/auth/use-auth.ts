import { useContext } from 'react';
import { AuthContext } from './auth.context';
import type { AuthContextModel } from './models/auth-context.model';

/**
 * Provides access to the session and its actions inside the React tree.
 * @throws Error if the consuming component is outside AuthProvider.
 */
export function useAuth(): AuthContextModel {
  const auth = useContext(AuthContext);

  if (!auth) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }

  return auth;
}
