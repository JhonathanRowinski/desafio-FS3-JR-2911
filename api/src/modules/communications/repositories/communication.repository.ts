import { PaginationModel } from '../../../common/models/page.model';
import {
  CommunicationHeaderModel,
  CommunicationModel,
  CommunicationMovementModel,
} from '../models/communication.model';
import { CommunicationFilterModel } from '../models/communication-search.model';

/** Defines the queries shared by communication search and process details. */
export abstract class CommunicationRepository {
  /**
   * Retrieves a page of the communication search results.
   *
   * @param filters Normalized communication filters.
   * @param pagination Requested page number and size, used to calculate the number of skipped records.
   * @returns Matching communications in reverse publication order.
   * @throws BadRequestException If the number of skipped records exceeds the allowed pagination offset.
   */
  abstract findPage(
    filters: CommunicationFilterModel,
    pagination: PaginationModel,
  ): Promise<CommunicationModel[]>;

  /**
   * Counts all records matching the same filters used to retrieve pages.
   *
   * @param filters Normalized communication filters.
   * @returns Number of matching communications.
   */
  abstract count(filters: CommunicationFilterModel): Promise<number>;

  /**
   * Retrieves the latest communication metadata used in the process header.
   *
   * @param processNumber Process number stored as 20 digits.
   * @returns Header fields or null when the process has no communications.
   */
  abstract findLatest(
    processNumber: string,
  ): Promise<CommunicationHeaderModel | null>;

  /**
   * Checks whether any communication for the process mentions final judgment.
   *
   * @param processNumber Process number stored as 20 digits.
   * @returns Whether the required phrase appears in a communication.
   */
  abstract hasFinalJudgment(processNumber: string): Promise<boolean>;

  /**
   * Retrieves a page of the communications displayed as process movements.
   *
   * @param processNumber Process number stored as 20 digits.
   * @param pagination Requested page number and size, used to calculate the number of skipped records.
   * @returns Process movements in reverse publication order.
   * @throws BadRequestException If the number of skipped records exceeds the allowed pagination offset.
   */
  abstract findProcessPage(
    processNumber: string,
    pagination: PaginationModel,
  ): Promise<CommunicationMovementModel[]>;
}