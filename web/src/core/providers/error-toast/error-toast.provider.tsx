import { useCallback, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { createPortal } from 'react-dom';

import { ErrorToast } from '../../../shared/components/error-toast/error-toast';
import styles from '../../../shared/components/error-toast/error-toast.module.scss';
import { ErrorToastContext } from './error-toast.context';

/** An active message waiting for its visual cycle to finish. */
interface ErrorToastEntry {
  /** Identifies the component and its independent dismissal timer. */
  id: number;

  /** Main error message prepared by the caller. */
  message: string;

  /** Optional context shown beneath the message. */
  detail?: string;
}

/** Limits how many messages can occupy the notification region at once. */
const MAX_VISIBLE_TOASTS = 3;

/**
 * Presents explicitly requested errors in a viewport-level region that
 * remains mounted across route changes.
 */
export function ErrorToastProvider({ children }: PropsWithChildren) {
  /** Keeps active messages in arrival order so the oldest can be replaced. */
  const [toasts, setToasts] = useState<ErrorToastEntry[]>([]);

  /** Assigns unique keys without depending on elapsed time or message text. */
  const nextToastId = useRef(0);

  /**
   * Registers an error for temporary presentation. Consumers can safely use
   * this stable callback as an effect dependency.
   *
   * @param message User-facing description of the failure.
   * @param detail Optional information that helps the user respond.
   */
  const showError = useCallback((message: string, detail?: string): void => {
    const id = nextToastId.current++;
    setToasts((previous) => [...previous, { id, message, detail }].slice(-MAX_VISIBLE_TOASTS));
  }, []);

  /**
   * Removes only the toast whose exit has completed.
   * @param id Identifier assigned when the message was registered.
   */
  const removeToast = useCallback((id: number): void => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  const contextValue = useMemo(() => ({ showError }), [showError]);

  return (
    <ErrorToastContext.Provider value={contextValue}>
      {children}
      {createPortal(
        <div className={styles.viewport}>
          {toasts.map((toast) => (
            <ErrorToast
              key={toast.id}
              id={toast.id}
              message={toast.message}
              detail={toast.detail}
              onDismiss={removeToast}
            />
          ))}
        </div>,
        document.body,
      )}
    </ErrorToastContext.Provider>
  );
}
