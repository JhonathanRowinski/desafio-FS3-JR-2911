import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Represents the standardized error response returned by the API.
 */
export class ErrorResponseDto {
  /** HTTP status code associated with the error. */
  statusCode!: number;

  /** Public message describing the error. */
  message!: string;

  /** Additional information about the error, when available. */
  @ApiPropertyOptional({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  detail?: string | string[];
}
