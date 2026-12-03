import { ChevronLeft, ChevronRight } from 'lucide-react';

import styles from './paginator.module.scss';

/** Describes controls for a result set whose selected page is owned by the caller. */
export interface PaginatorProps {
  /** Last page successfully loaded by the caller. */
  currentPage: number;

  /** Total page count available to the caller. */
  totalPages: number;

  /** Prevents navigation while the caller retrieves results. */
  disabled?: boolean;

  /** Receives the one-based page requested by the user. */
  onPageChange: (page: number) => void;
}

/** A page number or a visual gap labeled by the preceding visible page. */
type PageControl = number | { after: number };

/** Upper bound for numeric controls, excluding navigation and gap indicators. */
const MAX_VISIBLE_PAGES = 5;

/**
 * Keeps the first and last pages available and centers three inner controls
 * around the current page when possible. Gaps represent omitted ranges.
 *
 * @param currentPage Successfully loaded page.
 * @param totalPages Total number of pages available.
 * @returns Ordered numeric controls and non-interactive gap indicators.
 */
function getVisiblePages(currentPage: number, totalPages: number): PageControl[] {
  if (totalPages <= MAX_VISIBLE_PAGES) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const innerStart = Math.min(Math.max(2, currentPage - 1), totalPages - 3);
  const visiblePages = [1, innerStart, innerStart + 1, innerStart + 2, totalPages];
  const controls: PageControl[] = [];

  let previousPage = 0;
  for (const page of visiblePages) {
    if (page - previousPage > 1) {
      controls.push({ after: previousPage });
    }

    controls.push(page);
    previousPage = page;
  }

  return controls;
}

/**
 * Renders a controlled page selector, leaving data retrieval and scroll
 * behavior with the page that owns the results.
 */
export function Paginator({
  currentPage,
  totalPages,
  disabled = false,
  onPageChange,
}: PaginatorProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav className={styles.paginator} aria-label="Paginação">
      <button
        className={`button ${styles.control}`}
        type="button"
        aria-label="Página anterior"
        disabled={disabled || currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
      >
        <ChevronLeft size={16} aria-hidden="true" />
        <span className={styles.directionLabel}>Anterior</span>
      </button>

      {getVisiblePages(currentPage, totalPages).map((control) => {
        if (typeof control !== 'number') {
          return (
            <span key={`gap-${control.after}`} className={styles.gap} aria-hidden="true">…</span>
          );
        }

        const isCurrent = control === currentPage;

        return (
          <button
            key={control}
            className={`button ${styles.control}`}
            type="button"
            aria-label={isCurrent ? `Página ${control}` : `Ir para a página ${control}`}
            aria-current={isCurrent ? 'page' : undefined}
            disabled={disabled || isCurrent}
            onClick={() => onPageChange(control)}
          >
            {control}
          </button>
        );
      })}

      <button
        className={`button ${styles.control}`}
        type="button"
        aria-label="Próxima página"
        disabled={disabled || currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
      >
        <span className={styles.directionLabel}>Próximo</span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
