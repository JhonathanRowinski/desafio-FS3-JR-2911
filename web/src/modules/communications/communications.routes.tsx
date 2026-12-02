import { createElement, lazy } from 'react';
import type { RouteObject } from 'react-router';

/** Protected entry point owned by the communications module. */
export const communicationsRoutes: RouteObject[] = [
  {
    path: '/comunicacoes',
    element: createElement(lazy(() => import('./pages/communications/communications.page'))),
  },
];
