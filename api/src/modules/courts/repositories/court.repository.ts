import { CourtModel } from '../models/court.model';

/** Defines the court lookup operations required by application services. */
export abstract class CourtRepository {
  /**
   * Retrieves the available courts in acronym order.
   *
   * @returns Courts available for filtering communications.
   */
  abstract findAll(): Promise<CourtModel[]>;
}
