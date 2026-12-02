import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/**
 * Converts decimal query parameters into numbers for integer validation.
 *
 * @param value Raw query parameter received from the HTTP request.
 * @returns Parsed number or the original value for validation to reject.
 */
function parseInteger(value: unknown): unknown {
  return typeof value === 'string' && /^\d+$/.test(value)
    ? Number(value)
    : value;
}

/** Represents the pagination parameters shared by communication queries. */
export class PaginationRequestDto {
  /** One-based page number. */
  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  @Transform(({ value }) => parseInteger(value))
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  page = 1;

  /** Maximum number of records to return on the page. */
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 50,
    default: 10,
  })
  @Transform(({ value }) => parseInteger(value))
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize = 10;
}
