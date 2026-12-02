import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

import { PROCESS_NUMBER_PATTERN } from '../../../common/utils/process-number';

/** Represents the path parameter used to identify a court process. */
export class ProcessParamsDto {
  /** CNJ number with or without the standard mask. */
  @ApiProperty({
    example: '0001234-56.2026.8.26.0001',
    pattern: PROCESS_NUMBER_PATTERN.source,
  })
  @IsString()
  @Matches(PROCESS_NUMBER_PATTERN)
  numero!: string;
}
