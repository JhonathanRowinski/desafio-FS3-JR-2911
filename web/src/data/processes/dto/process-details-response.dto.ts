/** Process information returned independently of the selected page of movements. */
export interface ProcessHeaderDto {
  /** CNJ number with the standard mask. */
  processNumber: string;

  /** Procedural class reported by the latest communication, when available. */
  className: string | null;

  /** Court of the latest communication. */
  courtAcronym: string;

  /** Recipients of the latest communication. */
  recipients: string[];

  /** Total number of communications across all pages of the process. */
  totalCommunications: number;

  /** Final judgment status reported by the backend for the whole process. */
  hasFinalJudgment: boolean;
}

/** An individual movement in the process history. */
export interface ProcessCommunicationDto {
  /** Publication date serialized as a civil date in yyyy-MM-dd format. */
  availableAt: string;

  /** Recipient names in the order supplied by the API. */
  recipients: string[];

  /** Full published text, when available. */
  content: string | null;
}

/** Movements and navigation metadata for the requested page. */
export interface ProcessCommunicationsDto {
  /** Page returned by the API. */
  page: number;

  /** Maximum number of movements per page. */
  pageSize: number;

  /** Total movements available for pagination. */
  totalItems: number;

  /** Total pages available for navigation. */
  totalPages: number;

  /** Movements in the order provided by the backend. */
  items: ProcessCommunicationDto[];
}

/** Process metadata and a page of its communication history. */
export interface ProcessDetailsResponseDto {
  /** General information displayed above the movement history. */
  header: ProcessHeaderDto;

  /** Movements and navigation metadata accompanying the header. */
  communications: ProcessCommunicationsDto;
}
