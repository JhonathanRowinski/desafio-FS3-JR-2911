import { isCancel } from 'axios';

import { processesRepository } from '../../../../data/processes/processes.repository';

import type { ProcessDetailsModel } from '../models/process-details.model';

/**
 * Defines the number of communications requested per page.
 */
const PAGE_SIZE = 10;

/**
 * Retrieves process details and paginated communications using
 * the fixed page size established for the details page.
 *
 * Reports unexpected failures through the global error toast while
 * propagating exceptions for the caller to manage its query state.
 * Cancelled or obsolete requests do not produce notifications.
 *
 * @param processNumber Formatted CNJ number identifying the process.
 * @param page One-based page number to retrieve.
 * @param signal Signal used to cancel obsolete requests.
 * @param showError Callback used to present unexpected query failures.
 * @returns Process details and paginated communications returned by the API.
 * @throws The original request failure or cancellation.
 */
export async function findProcessDetails(
  processNumber: string,
  page: number,
  signal: AbortSignal,
  showError: (message: string, detail?: string) => void,
): Promise<ProcessDetailsModel> {
  try {
    return await processesRepository.getProcessDetails(
      processNumber,
      {
        page,
        pageSize: PAGE_SIZE,
      },
      signal,
    );
  } catch (error) {
    if (!signal.aborted && !isCancel(error)) {
      const message = page === 1
        ? 'Não foi possível carregar os detalhes do processo.'
        : 'Não foi possível carregar as movimentações do processo.';

      showError(message);
    }

    throw error;
  }
}
