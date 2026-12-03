/** Query parameters for the authenticated communications endpoint. */
export interface CommunicationsRequestDto {
  /** One-based page requested by the listing. */
  page: number;

  /** Maximum number of records to retrieve per page. */
  pageSize: number;

  /** Applied CNJ number, with or without the standard mask. */
  numeroProcesso?: string;

  /** Acronym of the court selected by the user. */
  tribunal?: string;

  /** Inclusive first publication date in yyyy-MM-dd format. */
  dataInicio?: string;

  /** Inclusive last publication date in yyyy-MM-dd format. */
  dataFim?: string;
}
