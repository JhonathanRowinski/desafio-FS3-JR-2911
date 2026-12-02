import { createElement, lazy } from 'react';
import type { RouteObject } from 'react-router';

/** Authentication entry points composed under the public route guard. */
export const authRoutes: RouteObject[] = [
  { path: '/login', element: createElement(lazy(() => import('./pages/login/login.page'))) },
  {
    path: '/cadastro',
    element: createElement(lazy(() => import('./pages/register/register.page'))),
  },
];
