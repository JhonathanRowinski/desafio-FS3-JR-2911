import { Navigate, Outlet } from 'react-router';

import { useAuth } from '../auth/use-auth';

/** Keeps login and registration available only while the user is signed out. */
export function PublicRoute() {
  const { isAuthenticated } = useAuth();

  return isAuthenticated ? <Navigate to="/comunicacoes" replace /> : <Outlet />;
}
