import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { ErrorResponseDto } from '../../../common/dto/error-response.dto';
import { CommunicationPageResponseDto } from '../dto/communication-page-response.dto';
import { CommunicationSearchRequestDto } from '../dto/communication-search-request.dto';
import { CommunicationSearchModel } from '../models/communication-search.model';
import { CommunicationService } from '../services/communication.service';

/** Handles authenticated requests for paginated communication search. */
@ApiTags('Communications')
@ApiBearerAuth('access-token')
@Controller('comunicacoes')
export class CommunicationController {
  /**
   * Initializes the communication controller.
   *
   * @param communicationService Service responsible for communication searches.
   */
  constructor(private readonly communicationService: CommunicationService) {}

  /**
   * Lists communications matching the supplied filters.
   *
   * @param dto Optional court, process, and date filters with pagination.
   * @returns Matching communications and pagination metadata.
   * @throws BadRequestException If the filters or pagination parameters are invalid, or the allowed pagination limit is exceeded.
   * @throws InternalServerErrorException If an unexpected error occurs while processing the request.
   */
  @Get()
  @ApiOkResponse({ type: CommunicationPageResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  async findAll(
    @Query() dto: CommunicationSearchRequestDto,
  ): Promise<CommunicationPageResponseDto> {
    const model: CommunicationSearchModel = {
      processNumber: dto.numeroProcesso,
      courtAcronym: dto.tribunal,
      startDate: dto.dataInicio,
      endDate: dto.dataFim,
      page: dto.page,
      pageSize: dto.pageSize,
    };

    const result = await this.communicationService.getCommunications(model);

    return new CommunicationPageResponseDto(result);
  }
}
