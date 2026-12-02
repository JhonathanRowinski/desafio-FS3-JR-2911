/** Represents the court data used to populate communication filters. */
export interface CourtModel {
  /** Unique acronym used to identify the court. */
  readonly acronym: string;

  /** Full court name, when available in the source data. */
  readonly name: string | null;
}
