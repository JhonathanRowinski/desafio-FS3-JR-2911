import { ApiProperty } from '@nestjs/swagger';

import { PageModel } from '../models/page.model';

/** Exposes pagination metadata shared by communication list responses. */
export class PaginationResponseDto {
  /** One-based page number. */
  @ApiProperty({ type: 'integer', minimum: 1 })
  readonly page: number;

  /** Maximum number of records per page. */
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 50 })
  readonly pageSize: number;

  /** Number of records matching the query across all pages. */
  @ApiProperty({ type: 'integer', minimum: 0 })
  readonly totalItems: number;

  /** Number of pages required to return all matching records. */
  @ApiProperty({ type: 'integer', minimum: 0 })
  readonly totalPages: number;

  /**
   * Copies pagination metadata into the public response.
   *
   * @param model Page returned by the application service.
   */
  constructor(model: PageModel<unknown>) {
    this.page = model.page;
    this.pageSize = model.pageSize;
    this.totalItems = model.totalItems;
    this.totalPages = model.totalPages;
  }
}
