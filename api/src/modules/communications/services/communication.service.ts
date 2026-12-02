import { BadRequestException, Injectable } from '@nestjs/common';
import { PageModel } from '../../../common/models/page.model';
import { normalizeProcessNumber } from '../../../common/utils/process-number';
import { CommunicationModel } from '../models/communication.model';
import {
  CommunicationFilterModel,
  CommunicationSearchModel,
} from '../models/communication-search.model';
import { CommunicationRepository } from '../repositories/communication.repository';

/** Coordinates validation and pagination for court communication searches. */
@Injectable()
export class CommunicationService {
  /**
   * Initializes the communication service with its persistence dependency.
   *
   * @param communicationRepository Repository responsible for communication queries.
   */
  constructor(
    private readonly communicationRepository: CommunicationRepository,
  ) {}

  /**
   * Searches for communications and counts all results matching the filters.
   *
   * @param input Validated search filters and pagination parameters.
   * @returns Communications on the requested page with pagination metadata.
   * @throws BadRequestException If the date range is invalid or the number
   * of skipped records exceeds the allowed pagination offset.
   * @throws InternalServerErrorException If a repository operation fails.
   */
  async getCommunications(
    input: CommunicationSearchModel,
  ): Promise<PageModel<CommunicationModel>> {
    const { processNumber, courtAcronym, startDate, endDate } = input;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException({
        message: 'Dados inválidos.',
        detail: 'A data inicial deve ser anterior ou igual à data final.',
      });
    }

    const availableFrom = startDate
      ? new Date(`${startDate}T00:00:00.000Z`)
      : undefined;

    const availableBefore = endDate
      ? new Date(`${endDate}T00:00:00.000Z`)
      : undefined;

    if (availableBefore) {
      availableBefore.setUTCDate(availableBefore.getUTCDate() + 1);
    }

    const filters: CommunicationFilterModel = {
      processNumber: processNumber
        ? normalizeProcessNumber(processNumber)
        : undefined,
      courtAcronym: courtAcronym?.toUpperCase(),
      availableFrom,
      availableBefore,
    };

    const [items, totalItems] = await Promise.all([
      this.communicationRepository.findPage(filters, input),
      this.communicationRepository.count(filters),
    ]);

    return new PageModel(items, input, totalItems);
  }
}
