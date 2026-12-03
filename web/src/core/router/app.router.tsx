import { lazy, Suspense } from 'react';
import { Navigate, useRoutes } from 'react-router';
import type { RouteObject } from 'react-router';

import { AuthLayout } from '../../layouts/auth/auth.layout';
import { authRoutes } from '../../modules/auth/auth.routes';
import { communicationsRoutes } from '../../modules/communications/communications.routes';
import { processesRoutes } from '../../modules/processes/processes.routes';
import { useAuth } from '../auth/use-auth';
import { ProtectedRoute } from './protected.route';
import { PublicRoute } from './public.route';

/** Resolves the application entry URL against the current authentication state. */
function RootRedirect() {
  const { isAuthenticated } = useAuth();

  return <Navigate to={isAuthenticated ? '/comunicacoes' : '/login'} replace />;
}

const MainLayout = lazy(() => import('../../layouts/main/main.layout'));

/** Composes feature-owned routes under the application-wide navigation guards. */
const appRoutes: RouteObject[] = [
  { path: '/', element: <RootRedirect /> },
  {
    element: <PublicRoute />,
    children: [{ element: <AuthLayout />, children: authRoutes }],
  },
  {
    element: <ProtectedRoute />,
    children: [
      { element: <MainLayout />, children: [...communicationsRoutes, ...processesRoutes] },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
];

/** Renders the matched routes and provides feedback while a page chunk loads. */
export function AppRouter() {
  const route = useRoutes(appRoutes);

  return (
    <Suspense fallback={<p role="status">Carregando…</p>}>
      {route}
    </Suspense>
  );
}
