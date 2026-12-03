import { isCancel } from 'axios';
import { ChevronDown, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { CommunicationCard } from '../../components/communication-card/communication-card';
import { CommunicationsEmptyState } from '../../components/communications-empty-state/communications-empty-state';
import { CourtFilter } from '../../components/court-filter/court-filter';
import { DateRangeFilter } from '../../components/date-range-filter/date-range-filter';
import type { DateRange } from '../../components/date-range-filter/date-range-filter';
import { ProcessNumberFilter } from '../../components/process-number-filter/process-number-filter';

import { findCommunications } from './communications.handler';
import type { CommunicationsFilters, CommunicationsPageResult } from './communications.handler';
import { useFilterPopup } from './hooks/use-filter-popup';

import styles from './communications.page.module.scss';

/**
 * Represents the outcome of a communications search, distinguishing
 * successfully retrieved results from request failures.
 */
type SearchResult =
  | {
      status: 'success';
      data: CommunicationsPageResult;
      incrementalError?: unknown;
    }
  | {
      status: 'error';
      error: unknown;
    };

/**
 * Defines the number of communication card placeholders displayed
 * while the initial or filtered search is being processed.
 */
const SKELETON_COUNT = 3;

/**
 * Coordinates the communications search, applied filters and incremental
 * loading, presenting the appropriate visual state for each query outcome.
 *
 * Keeps retrieved results associated with the currently applied criteria,
 * preventing obsolete requests from interfering with the active search.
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
   * Stores the outcome of the current communications search,
   * distinguishing successful results and request failures from
   * an initial or filtered query that is still in progress.
   */
  const [result, setResult] = useState<SearchResult | null>(null);

  /**
   * Controls the loading feedback for incremental queries,
   * preserving previously retrieved communications while
   * additional results are requested.
   */
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  /**
   * Holds the controller associated with the active request,
   * allowing obsolete queries to be cancelled immediately and
   * preventing concurrent incremental requests before React re-renders.
   */
  const activeRequestRef = useRef<AbortController | null>(null);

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
   * Retrieves the successful search data used to render the communications
   * and determine whether additional pages are available.
   */
  const searchData = result?.status === 'success'
    ? result.data
    : null;

  /**
   * Determines whether the current search is awaiting its first page,
   * allowing loading placeholders to replace the previous results.
   */
  const isLoading = result === null;

  /**
   * Indicates whether the successful search contains communications
   * available for presentation.
   */
  const hasResults = Boolean(searchData?.communications.length);

  /**
   * Determines whether additional communications can be requested
   * using the pagination metadata returned by the backend.
   */
  const hasMore =
    searchData !== null &&
    hasResults &&
    searchData.currentPage < searchData.totalPages;

  /**
   * Retrieves the first page when the component mounts or the applied
   * filters change, replacing the results associated with the previous search.
   *
   * Cancels active requests during effect cleanup to prevent obsolete
   * responses from interfering with subsequent searches or unmounted components.
   */
  useEffect(() => {
    const controller = new AbortController();

    activeRequestRef.current = controller;

    /**
     * Executes the first-page query and stores its outcome only while
     * the request remains associated with the active search.
     */
    async function loadFirstPage(): Promise<void> {
      try {
        const data = await findCommunications(
          filters,
          1,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setResult({
            status: 'success',
            data,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted && !isCancel(error)) {
          setResult({
            status: 'error',
            error,
          });
        }
      } finally {
        if (activeRequestRef.current === controller) {
          activeRequestRef.current = null;
        }
      }
    }

    void loadFirstPage();

    return () => {
      activeRequestRef.current?.abort();
      activeRequestRef.current = null;
    };
  }, [filters]);

  /**
   * Applies updated search criteria and invalidates the previous query,
   * preparing the listing to retrieve the first page of the new search.
   *
   * Preserves filters that were not modified and allows an explicit
   * submission of the same process number to trigger a new query.
   *
   * @param changes Filter values replacing their previously applied criteria.
   */
  function applyFilters(
    changes: Partial<CommunicationsFilters>,
  ): void {
    activeRequestRef.current?.abort();

    setResult(null);
    setIsLoadingMore(false);

    setFilters((previous) => ({
      ...previous,
      ...changes,
    }));
  }

  /**
   * Applies or removes the process number filter while preserving
   * the remaining criteria associated with the communications search.
   *
   * @param processNumber Valid CNJ number, or null to remove the filter.
   */
  function handleProcessNumberChange(
    processNumber: string | null,
  ): void {
    applyFilters({ processNumber });
  }

  /**
   * Applies or removes the court filter while preserving
   * the remaining criteria associated with the communications search.
   *
   * @param court Selected court acronym, or null to remove the filter.
   */
  function handleCourtChange(court: string | null): void {
    applyFilters({ court });
  }

  /**
   * Applies or removes the publication date interval while preserving
   * the remaining criteria associated with the communications search.
   *
   * @param dateRange Complete date interval, or null to remove the filter.
   */
  function handleDateRangeChange(dateRange: DateRange | null): void {
    applyFilters({ dateRange });
  }

  /**
   * Retrieves the next page using the currently applied filters
   * and appends its communications to the existing list.
   *
   * Advances pagination only after a successful response, preserving
   * previously retrieved results and allowing another attempt when
   * an incremental request fails.
   */
  async function handleLoadMore(): Promise<void> {
    if (!searchData || !hasMore || activeRequestRef.current) {
      return;
    }

    const controller = new AbortController();

    activeRequestRef.current = controller;

    setIsLoadingMore(true);

    try {
      const nextPage = await findCommunications(
        filters,
        searchData.currentPage + 1,
        controller.signal,
      );

      if (!controller.signal.aborted) {
        setResult({
          status: 'success',
          data: {
            ...nextPage,
            communications: [
              ...searchData.communications,
              ...nextPage.communications,
            ],
          },
        });
      }
    } catch (error) {
      if (!controller.signal.aborted && !isCancel(error)) {
        setResult({
          status: 'success',
          data: searchData,
          incrementalError: error,
        });
      }
    } finally {
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;

        setIsLoadingMore(false);
      }
    }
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

      <section
        className={styles.filters}
        aria-label="Filtros de comunicações"
      >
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

      {isLoading && (
        <span className={styles.loadingStatus} role="status">
          Carregando comunicações...
        </span>
      )}

      <section
        className={styles.results}
        aria-label="Resultados da consulta"
        aria-busy={isLoading}
      >
        {isLoading && (
          <ul className={styles.list} aria-hidden="true">
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <li key={index}>
                <CommunicationCard isLoading />
              </li>
            ))}
          </ul>
        )}

        {searchData && hasResults && (
          <ul className={styles.list} role="list">
            {searchData.communications.map((communication, index) => (
              <li key={index}>
                <CommunicationCard communication={communication} />
              </li>
            ))}
          </ul>
        )}

        {searchData && !hasResults && (
          <CommunicationsEmptyState />
        )}

        {hasMore && (
          <button
            className={`button button-secondary ${styles.loadMore}`}
            type="button"
            disabled={isLoadingMore}
            aria-busy={isLoadingMore}
            aria-label={isLoadingMore ? 'Carregando mais comunicações' : undefined}
            onClick={() => {
              void handleLoadMore();
            }}
          >
            <span
              className={styles.loadMoreLabel}
              aria-hidden={isLoadingMore || undefined}
            >
              Ler mais

              <ChevronDown
                size={16}
                aria-hidden="true"
              />
            </span>

            {isLoadingMore && (
              <LoaderCircle
                className="button-spinner"
                size={16}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            )}
          </button>
        )}
      </section>
    </main>
  );
}
