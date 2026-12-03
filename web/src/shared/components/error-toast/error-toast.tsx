import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnimationEvent } from 'react';

import styles from './error-toast.module.scss';

/** Time the fully presented message remains available without interaction. */
const DISPLAY_DURATION = 5000;

/** Duration shared by the entrance and dismissal animations. */
const ANIMATION_DURATION = 250;

/** Gives the animation event priority before its fallback completes the phase. */
const ANIMATION_FALLBACK_DELAY = ANIMATION_DURATION + 50;

/** Distinguishes animation phases from the period counted toward dismissal. */
type ToastPhase = 'entering' | 'visible' | 'exiting';

/** Message data and removal callback supplied by the global provider. */
interface ErrorToastProps {
  /** Identifies the message when the provider removes it. */
  id: number;

  /** Error message announced and shown to the user. */
  message: string;

  /** Optional context included in the same announcement as the message. */
  detail?: string;

  /** Removes the message after its exit animation completes. */
  onDismiss: (id: number) => void;
}

/**
 * Presents an error and owns its entrance, interactive timeout, and exit.
 * Pause and resume preserve the remaining time independently of other toasts.
 */
export function ErrorToast({ id, message, detail, onDismiss }: ErrorToastProps) {
  /** Keeps the message in the tree until its exit has completed. */
  const [phase, setPhase] = useState<ToastPhase>('entering');

  /** Tracks mouse interaction without pausing for incidental touch input. */
  const [isHovered, setIsHovered] = useState(false);

  /** Keeps the message available while its dismissal button has keyboard focus. */
  const [isCloseFocused, setIsCloseFocused] = useState(false);

  /** Retains the display budget across pauses and StrictMode effect cleanup. */
  const remainingTime = useRef(DISPLAY_DURATION);

  /** Guards removal when the animation event and fallback complete close together. */
  const hasDismissed = useRef(false);

  const isPaused = isHovered || isCloseFocused;

  /** Starts the same exit phase for manual and automatic dismissal. */
  const startDismissal = useCallback((): void => {
    setPhase('exiting');
  }, []);

  /** Completes the current animation phase once per toast. */
  const completeAnimation = useCallback((): void => {
    if (phase === 'entering') {
      setPhase((current) => current === 'entering' ? 'visible' : current);
    } else if (phase === 'exiting' && !hasDismissed.current) {
      hasDismissed.current = true;
      onDismiss(id);
    }
  }, [id, onDismiss, phase]);

  /** Completes the visual cycle even if CSS animations are disabled or interrupted. */
  useEffect(() => {
    if (phase === 'visible') {
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timeout = window.setTimeout(
      completeAnimation,
      prefersReducedMotion ? 0 : ANIMATION_FALLBACK_DELAY,
    );

    return () => window.clearTimeout(timeout);
  }, [completeAnimation, phase]);

  /** Counts only unpaused time after entrance, then cancels or saves it on cleanup. */
  useEffect(() => {
    if (phase !== 'visible' || isPaused) {
      return;
    }

    const startedAt = performance.now();
    const timeout = window.setTimeout(startDismissal, remainingTime.current);

    return () => {
      window.clearTimeout(timeout);
      remainingTime.current = Math.max(0, remainingTime.current - (performance.now() - startedAt));
    };
  }, [isPaused, phase, startDismissal]);

  /**
   * Finishes the toast's own animation while ignoring animation events from children.
   * @param event Animation completion reported by the toast container.
   */
  function handleAnimationEnd(event: AnimationEvent<HTMLDivElement>): void {
    if (event.target === event.currentTarget) {
      completeAnimation();
    }
  }

  return (
    <div
      className={styles.toast}
      data-phase={phase}
      style={{ animationDuration: `${ANIMATION_DURATION}ms` }}
      onAnimationEnd={handleAnimationEnd}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={styles.content} role="alert">
        <p className={styles.message}>{message}</p>
        {detail && <p className={styles.detail}>{detail}</p>}
      </div>

      <div className={styles.actions}>
        <button
          className={styles.closeButton}
          type="button"
          aria-label="Fechar mensagem de erro"
          disabled={phase === 'exiting'}
          onFocus={() => setIsCloseFocused(true)}
          onBlur={() => setIsCloseFocused(false)}
          onClick={startDismissal}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
