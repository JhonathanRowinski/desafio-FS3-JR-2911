/** Pagination sent with the path of an individual process. */
export interface ProcessDetailsRequestDto {
  /** One-based page of movements requested by the user. */
  page: number;

  /** Maximum number of movements requested for the page. */
  pageSize: number;
}
