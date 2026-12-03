import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

import App from './App';
import { AuthProvider } from './core/providers/auth.provider';
import { ErrorToastProvider } from './core/providers/error-toast/error-toast.provider';
import './styles/global.scss';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('The application root element was not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <AuthProvider>
      <ErrorToastProvider>
        <SkeletonTheme baseColor="var(--skeleton-base)" highlightColor="var(--skeleton-highlight)">
          <App />
        </SkeletonTheme>
      </ErrorToastProvider>
    </AuthProvider>
  </StrictMode>,
);
