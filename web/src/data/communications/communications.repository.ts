import { httpClient } from '../../core/http/http-client';
import type { CommunicationsRequestDto } from './dto/communications-request.dto';
import type { CommunicationsResponseDto } from './dto/communications-response.dto';

/** Provides authenticated access to the communications search endpoint. */
export const communicationsRepository = {
  /**
   * Retrieves a page of communications with pagination metadata.
   *
   * @param params Applied filters and requested pagination.
   * @param signal Cancels the request when the page no longer needs its results.
   */
  async getCommunications(
    params: CommunicationsRequestDto,
    signal?: AbortSignal,
  ): Promise<CommunicationsResponseDto> {
    const response = await httpClient.get<CommunicationsResponseDto>('/comunicacoes', {
      params,
      signal,
    });

    return response.data;
  },
};
