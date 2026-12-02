import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, Matches } from 'class-validator';

import { PaginationRequestDto } from '../../../common/dto/pagination-request.dto';
import { PROCESS_NUMBER_PATTERN } from '../../../common/utils/process-number';

/** Matches the date-only format expected by the communication filters. */
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

/** Matches court acronyms accepted by the communication filters. */
const courtAcronymPattern = /^[A-Za-z0-9]{1,10}$/;

/** Represents the optional filters and pagination for communication search. */
export class CommunicationSearchRequestDto extends PaginationRequestDto {
  /** CNJ number with or without the standard mask. */
  @ApiPropertyOptional({ pattern: PROCESS_NUMBER_PATTERN.source })
  @IsOptional()
  @IsString()
  @Matches(PROCESS_NUMBER_PATTERN)
  numeroProcesso?: string;

  /** Acronym of the publishing court. */
  @ApiPropertyOptional({ example: 'TJSP', pattern: courtAcronymPattern.source })
  @IsOptional()
  @IsString()
  @Matches(courtAcronymPattern)
  tribunal?: string;

  /** First publication date to include in the results. */
  @ApiPropertyOptional({ format: 'date' })
  @IsOptional()
  @IsString()
  @Matches(datePattern)
  @IsDateString({ strict: true })
  dataInicio?: string;

  /** Last publication date to include in the results. */
  @ApiPropertyOptional({ format: 'date' })
  @IsOptional()
  @IsString()
  @Matches(datePattern)
  @IsDateString({ strict: true })
  dataFim?: string;
}
