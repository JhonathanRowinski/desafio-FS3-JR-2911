import { isCancel } from 'axios';
import { ChevronDown, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { useErrorToast } from '../../../../shared/hooks/use-error-toast';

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
 * successful results from initial and incremental request failures.
 */
type SearchResult =
  | {
      /** Indicates that the search successfully retrieved results. */
      status: 'success';

      /** Contains the communications and pagination metadata currently available. */
      data: CommunicationsPageResult;

      /** Stores an incremental failure without discarding previous results. */
      incrementalError?: unknown;
    }
  | {
      /** Indicates that the initial or filtered search failed. */
      status: 'error';

      /** Preserves the original cause of the unsuccessful search. */
      error: unknown;
    };

/**
 * Defines the number of card placeholders displayed
 * during initial and filtered queries.
 */
const SKELETON_COUNT = 3;

/**
 * Presents the communications listing and coordinates search filters,
 * loading states and incremental pagination, delegating data retrieval
 * and contextual error handling to the communications handler.
 */
export default function CommunicationsPage() {
  const navigate = useNavigate();

  /**
   * Provides the global error presentation callback used by
   * the handler to report unexpected query failures.
   */
  const { showError } = useErrorToast();

  /**
   * Stores the applied search criteria, preserving independent
   * filter selections until they are replaced or cleared.
   */
  const [filters, setFilters] = useState<CommunicationsFilters>({
    processNumber: null,
    court: null,
    dateRange: null,
  });

  /**
   * Stores the current search outcome, distinguishing successful
   * results and request failures from queries still in progress.
   */
  const [result, setResult] = useState<SearchResult | null>(null);

  /**
   * Controls incremental loading feedback while preserving
   * previously retrieved communications.
   */
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  /**
   * Holds the active request controller to cancel obsolete queries
   * and prevent concurrent requests before React re-renders.
   */
  const activeRequestRef = useRef<AbortController | null>(null);

  /**
   * Coordinates filter popup visibility, positioning and dismissal,
   * keeping court and date range selection mutually exclusive.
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
   * Retrieves successful search data for rendering the listing
   * and determining pagination availability.
   */
  const searchData = result?.status === 'success'
    ? result.data
    : null;

  /**
   * Determines whether the search is awaiting its first page,
   * controlling the presentation of loading placeholders.
   */
  const isLoading = result === null;

  /**
   * Indicates whether the successful search contains
   * communications available for presentation.
   */
  const hasResults = Boolean(searchData?.communications.length);

  /**
   * Determines whether additional communications can be retrieved
   * using the pagination metadata returned by the backend.
   */
  const hasMore =
    searchData !== null &&
    hasResults &&
    searchData.currentPage < searchData.totalPages;

  /**
   * Retrieves the first page when the component mounts or the
   * applied filters change, replacing the previous search results.
   *
   * Cancels active requests during cleanup to prevent obsolete
   * responses from interfering with subsequent searches or
   * unmounted components.
   */
  useEffect(() => {
    const controller = new AbortController();

    activeRequestRef.current = controller;

    /**
     * Executes the first-page query and stores its outcome only
     * while the request remains associated with the active search,
     * delegating contextual error feedback to the handler.
     */
    async function loadFirstPage(): Promise<void> {
      try {
        const data = await findCommunications(
          filters,
          1,
          controller.signal,
          showError,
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
  }, [filters, showError]);

  /**
   * Invalidates the previous query and applies updated search criteria,
   * preserving unchanged filters and restarting pagination from
   * the first page.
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
   * Applies or removes the process number filter while
   * preserving the remaining search criteria.
   *
   * @param processNumber Valid CNJ number, or null to remove the filter.
   */
  function handleProcessNumberChange(
    processNumber: string | null,
  ): void {
    applyFilters({ processNumber });
  }

  /**
   * Applies or removes the court filter while
   * preserving the remaining search criteria.
   *
   * @param court Selected court acronym, or null to remove the filter.
   */
  function handleCourtChange(court: string | null): void {
    applyFilters({ court });
  }

  /**
   * Applies or removes the publication date interval
   * while preserving the remaining search criteria.
   *
   * @param dateRange Complete date interval, or null to remove the filter.
   */
  function handleDateRangeChange(dateRange: DateRange | null): void {
    applyFilters({ dateRange });
  }

  /**
   * Retrieves the next page using the applied filters and appends
   * its communications to the existing list.
   *
   * Prevents concurrent requests and advances pagination only after
   * a successful response, preserving previous results when a request
   * fails and allowing the user to retry the same page.
   *
   * Delegates contextual error feedback to the handler while retaining
   * responsibility for the listing and loading states.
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
        showError,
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

  /**
   * Opens the details route for the process selected in the listing.
   * @param processNumber Formatted CNJ number provided by the selected card.
   */
  function handleCommunicationSelect(processNumber: string): void {
    navigate(`/processos/${encodeURIComponent(processNumber)}`);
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
                <CommunicationCard
                  communication={communication}
                  onSelect={handleCommunicationSelect}
                />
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
