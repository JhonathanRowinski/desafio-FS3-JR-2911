/** Represents the fields displayed in a process movement. */
export interface CommunicationMovementModel {
  /** Calendar date when the communication became available. */
  readonly availableAt: Date;

  /** Names of the communication recipients. */
  readonly recipients: string[];

  /** Full published text, when supplied by the source. */
  readonly content: string | null;
}

/** Represents a communication in the cross-process search results. */
export interface CommunicationModel extends CommunicationMovementModel {
  /** Process number stored as 20 digits. */
  readonly processNumber: string;

  /** Acronym of the publishing court. */
  readonly courtAcronym: string;

  /** Communication type, when supplied by the source. */
  readonly type: string | null;

  /** Communication class, when supplied by the source. */
  readonly className: string | null;
}

/** Represents the metadata read from the most recent communication. */
export interface CommunicationHeaderModel {
  /** Process number stored as 20 digits. */
  readonly processNumber: string;

  /** Process class, when supplied by the source. */
  readonly className: string | null;

  /** Acronym of the publishing court. */
  readonly courtAcronym: string;

  /** Names of the recipients of the most recent communication. */
  readonly recipients: string[];
}
