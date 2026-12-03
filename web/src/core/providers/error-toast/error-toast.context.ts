import { createContext } from 'react';

/** Public operation for presenting errors already interpreted by the caller. */
export interface ErrorToastContextValue {
  /**
   * Schedules a message without exposing its dismissal or animation state.
   * @param message User-facing description of the failure.
   * @param detail Optional information that helps the user respond.
   */
  showError: (message: string, detail?: string) => void;
}

/** Provides access to the application's shared error feedback. */
export const ErrorToastContext = createContext<ErrorToastContextValue | null>(null);
