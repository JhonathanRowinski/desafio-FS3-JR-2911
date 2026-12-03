import { httpClient } from '../../core/http/http-client';
import type { ProcessDetailsRequestDto } from './dto/process-details-request.dto';
import type { ProcessDetailsResponseDto } from './dto/process-details-response.dto';

/** Reads process details through the application's authenticated Axios client. */
export const processesRepository = {
  /**
   * Retrieves the process header and a page of movements in one request.
   *
   * @param processNumber CNJ identifier placed in the endpoint path.
   * @param params Pagination sent with the request.
   * @param signal Cancels the operation when the route or request becomes obsolete.
   * @returns Process header and movement page returned by the API.
   */
  async getProcessDetails(
    processNumber: string,
    params: ProcessDetailsRequestDto,
    signal: AbortSignal,
  ): Promise<ProcessDetailsResponseDto> {
    const response = await httpClient.get<ProcessDetailsResponseDto>(
      `/processos/${encodeURIComponent(processNumber)}`,
      { params, signal },
    );

    return response.data;
  },
};
