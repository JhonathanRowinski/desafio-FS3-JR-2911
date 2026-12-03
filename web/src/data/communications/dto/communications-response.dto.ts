/** A judicial communication returned by the search endpoint. */
export interface CommunicationDto {
  /** Publication date serialized as a civil date in yyyy-MM-dd format. */
  availableAt: string;

  /** Recipient names in the order supplied by the API. */
  recipients: string[];

  /** Published text, when available. */
  content: string | null;

  /** Formatted CNJ number identifying the related process. */
  processNumber: string;

  /** Procedural class, when available. */
  className: string | null;

  /** Acronym identifying the publishing court. */
  courtAcronym: string;

  /** Communication type, when available. */
  type: string | null;
}

/** Search results and pagination metadata returned by the API. */
export interface CommunicationsResponseDto {
  /** One-based page returned by the API. */
  page: number;

  /** Maximum number of communications per page. */
  pageSize: number;

  /** Total communications matching the applied filters. */
  totalItems: number;

  /** Total pages available for the applied filters. */
  totalPages: number;

  /** Communications on the requested page, in API order. */
  items: CommunicationDto[];
}
