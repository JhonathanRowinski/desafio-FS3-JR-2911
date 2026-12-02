import type { AuthSessionModel } from './auth-session.model';

/** React-facing view of the external authentication store. */
export interface AuthContextModel {
  /** Current session snapshot consumed by authenticated views. */
  session: AuthSessionModel | null;

  /** Session availability derived for navigation guards. */
  isAuthenticated: boolean;

  /** Establishes a session after successful authentication with the API. */
  setSession: (accessToken: string, name: string) => void;

  /** Signs out locally and removes the shared session so other tabs can sign out. */
  clearSession: () => void;
}
