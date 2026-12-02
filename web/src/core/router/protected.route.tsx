import { Navigate, Outlet } from 'react-router';

import { useAuth } from '../auth/use-auth';

/** Requires a local session before rendering private module routes. */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth();

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}
