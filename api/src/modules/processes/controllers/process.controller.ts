import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { ErrorResponseDto } from '../../../common/dto/error-response.dto';
import { PaginationRequestDto } from '../../../common/dto/pagination-request.dto';
import { ProcessDetailsResponseDto } from '../dto/process-details-response.dto';
import { ProcessParamsDto } from '../dto/process-params.dto';
import { ProcessService } from '../services/process.service';

/** Handles authenticated requests for process details and movements. */
@ApiTags('Processes')
@ApiBearerAuth('access-token')
@Controller('processos')
export class ProcessController {
  /**
   * Initializes the process controller.
   *
   * @param processService Service responsible for assembling process details.
   */
  constructor(private readonly processService: ProcessService) {}

  /**
   * Retrieves the process header and communications on the requested page.
   *
   * @param params CNJ number identifying the process.
   * @param query Requested page number and size.
   * @returns Process details with paginated movements.
   * @throws BadRequestException If the process number or pagination is invalid.
   * @throws NotFoundException If the process has no communications.
   */
  @Get(':numero')
  @ApiOkResponse({ type: ProcessDetailsResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async getProcessByNumber(
    @Param() params: ProcessParamsDto,
    @Query() query: PaginationRequestDto,
  ): Promise<ProcessDetailsResponseDto> {
    const model = { page: query.page, pageSize: query.pageSize };
    const result = await this.processService.getProcessByNumber(params.numero, model);

    return new ProcessDetailsResponseDto(result);
  }
}
