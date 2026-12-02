import { Injectable, NotFoundException } from '@nestjs/common';

import { PageModel, PaginationModel } from '../../../common/models/page.model';
import { normalizeProcessNumber } from '../../../common/utils/process-number';
import { CommunicationRepository } from '../../communications/repositories/communication.repository';
import { ProcessDetailsModel } from '../models/process-details.model';

/** Assembles process details from the communications associated with its CNJ number. */
@Injectable()
export class ProcessService {
  /**
   * Initializes the process service with its persistence dependency.
   *
   * @param communicationRepository Repository responsible for communication queries.
   */
  constructor(
    private readonly communicationRepository: CommunicationRepository,
  ) {}

  /**
   * Retrieves the process header and a page of its communications.
   *
   * @param number Validated CNJ number with or without the standard mask.
   * @param pagination Requested page number and size.
   * @returns Process header and paginated movements.
   * @throws BadRequestException If the allowed pagination limit is exceeded.
   * @throws NotFoundException If the process has no communications.
   * @throws InternalServerErrorException If an unexpected error occurs while retrieving the process details.
   */
  async getProcessByNumber(
    number: string,
    pagination: PaginationModel,
  ): Promise<ProcessDetailsModel> {
    const processNumber = normalizeProcessNumber(number);

    const [latest, totalCommunications, hasFinalJudgment, items] =
      await Promise.all([
        this.communicationRepository.findLatest(processNumber),
        this.communicationRepository.count({ processNumber }),
        this.communicationRepository.hasFinalJudgment(processNumber),
        this.communicationRepository.findProcessPage(processNumber, pagination),
      ]);

    if (!latest) {
      throw new NotFoundException({
        message: 'Processo não encontrado.',
        detail: 'Não há comunicações cadastradas para o número informado.',
      });
    }

    return {
      header: { ...latest, totalCommunications, hasFinalJudgment },
      communications: new PageModel(items, pagination, totalCommunications),
    };
  }
}
