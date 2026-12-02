import { createElement, lazy } from 'react';
import type { RouteObject } from 'react-router';

/** Protected process routes keyed by the process number used in application URLs. */
export const processesRoutes: RouteObject[] = [
  {
    path: '/processos/:numero',
    element: createElement(lazy(() => import('./pages/process-details/process-details.page'))),
  },
];
