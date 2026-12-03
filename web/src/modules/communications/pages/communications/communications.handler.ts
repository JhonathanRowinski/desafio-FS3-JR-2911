import { communicationsRepository } from '../../../../data/communications/communications.repository';

import type { DateRange } from '../../components/date-range-filter/date-range-filter';
import type { CommunicationModel } from '../models/communication.model';

/**
 * Represents the search criteria applied to the communications listing,
 * ensuring that initial and incremental queries use the same filters.
 */
export interface CommunicationsFilters {
  /** Valid CNJ number explicitly submitted by the user. */
  processNumber: string | null;

  /** Court acronym used to restrict the search to a specific court. */
  court: string | null;

  /** Complete publication date interval applied to the search. */
  dateRange: DateRange | null;
}

/**
 * Represents the communications and pagination metadata required
 * by the page to manage search results and incremental loading.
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
 * Defines the number of communications requested per page,
 * maintaining consistent pagination throughout the listing.
 */
const PAGE_SIZE = 10;

/**
 * Retrieves a page of communications using the currently applied filters.
 *
 * Adapts the application's search criteria to the HTTP contract and
 * returns the communications and pagination metadata required by the page,
 * preserving request failures and cancellations for the caller to handle.
 *
 * @param filters Search criteria currently applied to the listing.
 * @param page One-based page number to retrieve.
 * @param signal Signal used to cancel obsolete requests.
 * @returns Communications and pagination metadata returned by the API.
 */
export async function findCommunications(
  filters: CommunicationsFilters,
  page: number,
  signal: AbortSignal,
): Promise<CommunicationsPageResult> {
  const { processNumber, court, dateRange } = filters;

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
}
