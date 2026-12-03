import { useState } from 'react';

import { CourtFilter } from '../../components/court-filter/court-filter';
import { DateRangeFilter } from '../../components/date-range-filter/date-range-filter';
import type { DateRange } from '../../components/date-range-filter/date-range-filter';
import { ProcessNumberFilter } from '../../components/process-number-filter/process-number-filter';
import { useFilterPopup } from './hooks/use-filter-popup';
import styles from './communications.page.module.scss';

/**
 * Represents the search criteria currently applied by the user,
 * keeping temporary filter interactions outside the page state.
 */
interface CommunicationsFilters {
  /** Valid CNJ number explicitly submitted for the communications search. */
  processNumber: string | null;

  /** Selected court acronym, or null when all courts are considered. */
  court: string | null;

  /** Complete publication date interval, or null when dates are unrestricted. */
  dateRange: DateRange | null;
}

/**
 * Presents the communications heading and search filters, coordinating
 * the applied criteria used by the communications search flow.
 *
 * Delegates temporary filter interactions to their respective components
 * and popup behavior to the dedicated filter popup hook.
 */
export default function CommunicationsPage() {
  /**
   * Stores the criteria effectively applied to the communications search,
   * preserving independent filter selections until they are replaced
   * or explicitly cleared by the user.
   */
  const [filters, setFilters] = useState<CommunicationsFilters>({
    processNumber: null,
    court: null,
    dateRange: null,
  });

  /**
   * Coordinates filter popup visibility, positioning and dismissal,
   * ensuring that court and date range selection remain mutually exclusive.
   */
  const {
    activeFilter,
    pageRef,
    courtAnchorRef,
    dateRangeAnchorRef,
    courtTriggerRef,
    dateRangeTriggerRef,
    handleOpenChange,
  } = useFilterPopup();

  /**
   * Applies or removes the process number filter while preserving
   * the remaining communications search criteria.
   *
   * @param processNumber Valid CNJ number, or null to remove the filter.
   */
  function handleProcessNumberChange(processNumber: string | null): void {
    setFilters((previous) => ({ ...previous, processNumber }));
  }

  /**
   * Applies or removes the court filter while preserving
   * the remaining communications search criteria.
   *
   * @param court Selected court acronym, or null to remove the filter.
   */
  function handleCourtChange(court: string | null): void {
    setFilters((previous) => ({ ...previous, court }));
  }

  /**
   * Applies or removes the publication date interval while preserving
   * the remaining communications search criteria.
   *
   * @param dateRange Complete date interval, or null to remove the filter.
   */
  function handleDateRangeChange(dateRange: DateRange | null): void {
    setFilters((previous) => ({ ...previous, dateRange }));
  }

  return (
    <main className={styles.page} ref={pageRef}>
      <header className={styles.heading}>
        <h1>Comunicações</h1>
        <p>
          Acompanhe as comunicações processuais obtidas do Diário de Justiça Eletrônico
          Nacional, organizadas e salvas automaticamente para sua consulta.
        </p>
      </header>

      <section className={styles.filters} aria-label="Filtros de comunicações">
        <ProcessNumberFilter
          value={filters.processNumber}
          onChange={handleProcessNumberChange}
        />

        <div className={styles.filterAnchor} ref={courtAnchorRef}>
          <CourtFilter
            value={filters.court}
            onChange={handleCourtChange}
            isOpen={activeFilter === 'court'}
            onOpenChange={(isOpen) => handleOpenChange('court', isOpen)}
            triggerRef={courtTriggerRef}
          />
        </div>

        <div className={styles.filterAnchor} ref={dateRangeAnchorRef}>
          <DateRangeFilter
            value={filters.dateRange}
            onChange={handleDateRangeChange}
            isOpen={activeFilter === 'dateRange'}
            onOpenChange={(isOpen) => handleOpenChange('dateRange', isOpen)}
            triggerRef={dateRangeTriggerRef}
          />
        </div>
      </section>
    </main>
  );
}
