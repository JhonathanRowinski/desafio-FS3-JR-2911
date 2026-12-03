import { ChevronRight, History, Info, Scale, Users } from 'lucide-react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import Skeleton from 'react-loading-skeleton';
import { Link, useParams } from 'react-router';

import { Paginator } from '../../../../shared/components/paginator/paginator';
import { useErrorToast } from '../../../../shared/hooks/use-error-toast';
import { hasCnjFormat } from '../../../../shared/utils/cnj.validator';

import { ProcessCommunicationCard } from '../../components/process-communication-card/process-communication-card';
import type { ProcessDetailsModel } from '../models/process-details.model';

import { findProcessDetails } from './process-details.handler';

import styles from './process-details.page.module.scss';

/**
 * Represents the query outcome associated with a specific process,
 * preserving retrieved details during subsequent page requests.
 */
interface ProcessQueryResult {
  /** Identifies the process associated with the current query result. */
  processNumber: string;

  /** Contains the last successful response, or null after an initial failure. */
  details: ProcessDetailsModel | null;

  /** Indicates whether another page is being retrieved. */
  isLoadingPage: boolean;
}

/**
 * Defines the number of communication card placeholders
 * displayed while a movement page is being retrieved.
 */
const SKELETON_COUNT = 3;

/**
 * Presents process details and coordinates initial loading and pagination,
 * delegating data retrieval and contextual request error handling to
 * the process details handler.
 */
export default function ProcessDetailsPage() {
  /**
   * Retrieves the process number from the current route,
   * allowing details to be accessed directly through the URL.
   */
  const { numero: processNumber } = useParams();

  /**
   * Provides the global error presentation callback used for invalid
   * route parameters and unexpected query failures.
   */
  const { showError } = useErrorToast();

  /**
   * Stores the query outcome associated with the current process,
   * preserving previously retrieved details during pagination.
   */
  const [result, setResult] = useState<ProcessQueryResult | null>(null);

  /**
   * Holds the active request controller to cancel obsolete queries
   * and prevent concurrent requests before React re-renders.
   */
  const activeRequestRef = useRef<AbortController | null>(null);

  /**
   * Locates the layout's scrollable region for route entry and pagination.
   */
  const pageRef = useRef<HTMLElement>(null);

  /**
   * Identifies a route parameter compatible with the expected CNJ format,
   * preventing invalid process numbers from reaching the backend.
   */
  const validProcessNumber = processNumber && hasCnjFormat(processNumber)
    ? processNumber
    : null;

  /**
   * Discards results associated with a previous route before rendering,
   * preventing outdated details from being reused when navigation occurs.
   */
  if (result && result.processNumber !== validProcessNumber) {
    setResult(null);
  }

  /**
   * Retrieves the query outcome only when it belongs
   * to the process identified by the current route.
   */
  const currentResult = result?.processNumber === validProcessNumber
    ? result
    : null;

  /**
   * Retrieves the last successful process details for presentation.
   */
  const details = currentResult?.details;

  /**
   * Indicates whether the current process is awaiting its first response,
   * controlling the presentation of the header and card placeholders.
   */
  const isLoadingInitial =
    validProcessNumber !== null &&
    currentResult === null;

  /**
   * Indicates whether another page of movements is being retrieved
   * while the previously loaded process details remain available.
   */
  const isLoadingPage = currentResult?.isLoadingPage ?? false;

  /**
   * Determines whether movement placeholders should be displayed
   * during initial loading or subsequent pagination.
   */
  const isLoadingMovements = isLoadingInitial || isLoadingPage;

  /**
   * Retrieves the general process information displayed in the header.
   */
  const header = details?.header;

  /**
   * Retrieves the communications and pagination metadata
   * associated with the last successful query.
   */
  const movements = details?.communications;

  /**
   * Indicates whether the current page contains movements
   * available for presentation.
   */
  const hasMovements = Boolean(movements?.items.length);

  /**
   * Determines whether pagination controls are required
   * using the total number of pages returned by the backend.
   */
  const hasMultiplePages = Boolean(
    movements && movements.totalPages > 1,
  );

  /**
   * Formats the total number of process updates independently
   * of the number of communications displayed on the current page.
   */
  const updatesLabel = header
    ? `${header.totalCommunications} ${
        header.totalCommunications === 1
          ? 'atualização'
          : 'atualizações'
      }`
    : '';

  /**
   * Retrieves the requested page while preventing concurrent queries
   * and preserving the previous response during pagination.
   *
   * Updates the result only while the request remains active and
   * restores previous details when pagination fails. Request error
   * notifications are delegated to the process details handler.
   *
   * @param processNumber Formatted CNJ number identifying the process.
   * @param page One-based page number to retrieve.
   * @param previous Details retained during a subsequent page request.
   */
  const loadDetails = useCallback(
    async (
      processNumber: string,
      page: number,
      previous: ProcessDetailsModel | null = null,
    ): Promise<void> => {
      if (activeRequestRef.current) {
        return;
      }

      const controller = new AbortController();

      activeRequestRef.current = controller;

      if (previous) {
        setResult({
          processNumber,
          details: previous,
          isLoadingPage: true,
        });
      }

      try {
        const response = await findProcessDetails(
          processNumber,
          page,
          controller.signal,
          showError,
        );

        if (controller.signal.aborted) {
          return;
        }

        setResult({
          processNumber,
          details: response,
          isLoadingPage: false,
        });

        if (previous) {
          pageRef.current?.parentElement?.scrollTo({
            top: 0,
            behavior: 'instant',
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({
            processNumber,
            details: previous,
            isLoadingPage: false,
          });
        }
      } finally {
        if (activeRequestRef.current === controller) {
          activeRequestRef.current = null;
        }
      }
    },
    [showError],
  );

  /**
   * MainLayout keeps its scrollable container mounted across routes, retaining
   * the previous page's position. Reset it before paint when opening details
   * or switching process numbers within the same page instance.
   */
  useLayoutEffect(() => {
    pageRef.current?.parentElement?.scrollTo({
      top: 0,
      behavior: 'instant',
    });
  }, [processNumber]);

  /**
   * Retrieves the first page whenever the process route changes,
   * cancelling active requests during effect cleanup.
   *
   * Defers the initial operation so React StrictMode can discard
   * replayed effect setups before issuing requests or notifications.
   */
  useLayoutEffect(() => {
    let isCurrentRoute = true;

    queueMicrotask(() => {
      if (!isCurrentRoute) {
        return;
      }

      if (!validProcessNumber) {
        showError('Número de processo inválido.');

        return;
      }

      void loadDetails(validProcessNumber, 1);
    });

    return () => {
      isCurrentRoute = false;

      activeRequestRef.current?.abort();
      activeRequestRef.current = null;
    };
  }, [processNumber, validProcessNumber, loadDetails, showError]);

  /**
   * Requests a valid movement page while preserving the current
   * details and selected page until a successful response.
   *
   * @param page One-based page number selected in the paginator.
   */
  function handlePageChange(page: number): void {
    if (!validProcessNumber || !details || !movements) {
      return;
    }

    if (
      page < 1 ||
      page > movements.totalPages ||
      page === movements.page
    ) {
      return;
    }

    void loadDetails(
      validProcessNumber,
      page,
      details,
    );
  }

  return (
    <main className={styles.page} ref={pageRef}>
      <nav
        className={styles.breadcrumb}
        aria-label="Caminho de navegação"
      >
        <ol>
          <li>
            <Link to="/comunicacoes">
              Diário Oficial
            </Link>
          </li>

          <li>
            <ChevronRight size={16} aria-hidden="true" />

            <span aria-current="page">
              Detalhes do processo
            </span>
          </li>
        </ol>
      </nav>

      {isLoadingMovements && (
        <p className={styles.loadingStatus} role="status">
          {isLoadingInitial
            ? 'Carregando detalhes do processo...'
            : 'Carregando movimentações...'}
        </p>
      )}

      {(header || isLoadingInitial) && (
        <header
          className={styles.header}
          aria-busy={isLoadingInitial}
        >
          <div className={styles.titleRow}>
            {header ? (
              <h1>
                {header.processNumber}
                {header.className && ` - ${header.className}`}
              </h1>
            ) : (
              <span
                className={styles.titlePlaceholder}
                aria-hidden="true"
              >
                <Skeleton width="100%" height={24} />
              </span>
            )}

            {header?.hasFinalJudgment && (
              <span className="final-judgment-badge">
                <Info size={14} aria-hidden="true" />

                Transitou em julgado
              </span>
            )}

            {isLoadingInitial && (
              <span aria-hidden="true">
                <Skeleton width={126} height={24} />
              </span>
            )}
          </div>

          <ul
            className={styles.metadata}
            role="list"
            aria-hidden={isLoadingInitial || undefined}
          >
            <li>
              <Scale size={16} aria-hidden="true" />

              <span>
                {header
                  ? header.courtAcronym
                  : <Skeleton width={58} />}
              </span>
            </li>

            <li>
              <Users size={16} aria-hidden="true" />

              <span>
                {header
                  ? header.recipients.join(', ') || '—'
                  : <Skeleton width={160} />}
              </span>
            </li>

            <li>
              <History size={16} aria-hidden="true" />

              <span>
                {header
                  ? updatesLabel
                  : <Skeleton width={100} />}
              </span>
            </li>
          </ul>
        </header>
      )}

      <section
        className={styles.movements}
        aria-label="Movimentações do processo"
        aria-busy={isLoadingMovements}
      >
        {isLoadingMovements && (
          <ul className={styles.list} aria-hidden="true">
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <li key={index}>
                <ProcessCommunicationCard isLoading />
              </li>
            ))}
          </ul>
        )}

        {movements && !isLoadingMovements && hasMovements && (
          <ul className={styles.list} role="list">
            {movements.items.map((communication, index) => (
              <li key={index}>
                <ProcessCommunicationCard
                  communication={communication}
                />
              </li>
            ))}
          </ul>
        )}

        {movements && !isLoadingMovements && !hasMovements && (
          <p className={styles.empty}>
            Nenhuma movimentação encontrada.
          </p>
        )}
      </section>

      {movements && hasMultiplePages && (
        <Paginator
          currentPage={movements.page}
          totalPages={movements.totalPages}
          disabled={isLoadingPage}
          onPageChange={handlePageChange}
        />
      )}
    </main>
  );
}
