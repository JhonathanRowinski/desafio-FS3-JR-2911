/** Specifies which page a service or repository should retrieve. */
export interface PaginationModel {
  /** One-based page number. */
  readonly page: number;

  /** Maximum number of records per page. */
  readonly pageSize: number;
}

/** Represents a slice of a query result and its pagination totals. */
export class PageModel<T> implements PaginationModel {
  /** Records returned for the requested page. */
  readonly items: T[];

  /** One-based page number. */
  readonly page: number;

  /** Maximum number of records per page. */
  readonly pageSize: number;

  /** Number of records matching the query across all pages. */
  readonly totalItems: number;

  /** Number of pages required to return all matching records. */
  readonly totalPages: number;

  /**
   * Combines the requested page with the total count for the same query.
   *
   * @param items Records returned for the requested page.
   * @param pagination Requested page number and size.
   * @param totalItems Number of records matching the query.
   */
  constructor(items: T[], pagination: PaginationModel, totalItems: number) {
    this.items = items;
    this.page = pagination.page;
    this.pageSize = pagination.pageSize;
    this.totalItems = totalItems;
    this.totalPages = Math.ceil(totalItems / pagination.pageSize);
  }
}
