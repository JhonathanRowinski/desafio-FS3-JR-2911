import { useContext } from 'react';

import { ErrorToastContext } from '../../core/providers/error-toast/error-toast.context';
import type { ErrorToastContextValue } from '../../core/providers/error-toast/error-toast.context';

/**
 * Lets consumers request error feedback while the provider manages its lifecycle.
 * @throws Error if the consuming component is outside ErrorToastProvider.
 */
export function useErrorToast(): ErrorToastContextValue {
  const context = useContext(ErrorToastContext);

  if (!context) {
    throw new Error('useErrorToast must be used within an ErrorToastProvider.');
  }

  return context;
}
