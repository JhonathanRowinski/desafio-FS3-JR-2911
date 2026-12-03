import { isCancel } from 'axios';

import { communicationsRepository } from '../../../../data/communications/communications.repository';

import type { DateRange } from '../../components/date-range-filter/date-range-filter';
import type { CommunicationModel } from '../models/communication.model';

/**
 * Represents the search criteria shared between initial
 * and incremental communications queries.
 */
export interface CommunicationsFilters {
  /** Valid CNJ number submitted by the user, or null when unrestricted. */
  processNumber: string | null;

  /** Selected court acronym, or null when all courts are considered. */
  court: string | null;

  /** Publication date interval, or null when dates are unrestricted. */
  dateRange: DateRange | null;
}

/**
 * Represents the communications and pagination metadata
 * required to manage the listing and incremental loading.
 */
export interface CommunicationsPageResult {
  /** Identifies the last page successfully retrieved from the backend. */
  currentPage: number;

  /** Defines the total number of pages available for the applied filters. */
  totalPages: number;

  /** Contains the retrieved communications in the order returned by the API. */
  communications: CommunicationModel[];
}

/**
 * Defines the number of communications requested per page.
 */
const PAGE_SIZE = 10;

/**
 * Retrieves communications using the applied filters, adapting the
 * search criteria to the HTTP contract and returning paginated results.
 *
 * Reports unexpected failures through the global error toast while
 * propagating exceptions for the caller to manage its query state.
 * Cancelled or obsolete requests do not produce notifications.
 *
 * @param filters Search criteria currently applied to the listing.
 * @param page One-based page number to retrieve.
 * @param signal Signal used to cancel obsolete requests.
 * @param showError Callback used to present unexpected query failures.
 * @returns Communications and pagination metadata returned by the API.
 * @throws The original request failure or cancellation.
 */
export async function findCommunications(
  filters: CommunicationsFilters,
  page: number,
  signal: AbortSignal,
  showError: (message: string, detail?: string) => void,
): Promise<CommunicationsPageResult> {
  const { processNumber, court, dateRange } = filters;

  try {
    const response = await communicationsRepository.getCommunications(
      {
        page,
        pageSize: PAGE_SIZE,
        ...(processNumber && { numeroProcesso: processNumber }),
        ...(court && { tribunal: court }),
        ...(dateRange && {
          dataInicio: dateRange.startDate,
          dataFim: dateRange.endDate,
        }),
      },
      signal,
    );

    return {
      currentPage: response.page,
      totalPages: response.totalPages,
      communications: response.items,
    };
  } catch (error) {
    if (!signal.aborted && !isCancel(error)) {
      const message = page === 1
        ? 'Não foi possível carregar as comunicações.'
        : 'Não foi possível carregar mais comunicações.';

      showError(message);
    }

    throw error;
  }
}
