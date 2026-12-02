import { PaginationModel } from '../../../common/models/page.model';

/** Represents the search criteria accepted by the communication service. */
export interface CommunicationSearchModel extends PaginationModel {
  /** CNJ number with or without the standard mask. */
  readonly processNumber?: string;

  /** Acronym of the publishing court. */
  readonly courtAcronym?: string;

  /** Inclusive start date in YYYY-MM-DD format. */
  readonly startDate?: string;

  /** Inclusive end date in YYYY-MM-DD format. */
  readonly endDate?: string;
}

/** Represents normalized search criteria used by the communication repository. */
export interface CommunicationFilterModel {
  /** Process number stored as 20 digits. */
  readonly processNumber?: string;

  /** Acronym of the publishing court. */
  readonly courtAcronym?: string;

  /** Inclusive start of the first day in UTC. */
  readonly availableFrom?: Date;

  /** Exclusive start of the day after the last day in UTC. */
  readonly availableBefore?: Date;
}
