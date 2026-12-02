import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { ErrorResponseDto } from '../../../common/dto/error-response.dto';
import { CourtResponseDto } from '../dto/court-response.dto';
import { CourtService } from '../services/court.service';

/** Handles requests for the court options available to authenticated users. */
@ApiTags('Courts')
@ApiBearerAuth('access-token')
@Controller('tribunais')
export class CourtController {
  /**
   * Initializes the court controller.
   *
   * @param courtService Service responsible for listing registered courts.
   */
  constructor(private readonly courtService: CourtService) {}

  /**
   * Lists registered courts for use in the communication filter.
   *
   * @returns Court options in ascending acronym order.
   */
  @Get()
  @ApiOkResponse({ type: CourtResponseDto, isArray: true })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  async getCourts(): Promise<CourtResponseDto[]> {
    const courts = await this.courtService.getCourts();

    return courts.map((court) => new CourtResponseDto(court));
  }
}
