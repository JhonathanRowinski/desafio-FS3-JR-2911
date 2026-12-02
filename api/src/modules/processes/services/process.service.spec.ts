import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import { PageModel } from '../../../common/models/page.model';
import { CommunicationRepository } from '../../communications/repositories/communication.repository';
import { ProcessService } from './process.service';

/** Verifies how process details are assembled from communication queries. */
describe('ProcessService', () => {
  /** Process service under test. */
  let service: ProcessService;

  /** Mocked repository responsible for process communication queries. */
  let communicationRepository: jest.Mocked<CommunicationRepository>;

  /** Normalized CNJ number used by the communication repository. */
  const processNumber = '00012345620268260001';

  /** Recreates the service and supplies an existing process by default. */
  beforeEach(() => {
    communicationRepository = {
      findPage: jest.fn(),
      count: jest.fn(),
      findLatest: jest.fn(),
      hasFinalJudgment: jest.fn(),
      findProcessPage: jest.fn(),
    };

    service = new ProcessService(communicationRepository);

    communicationRepository.findLatest.mockResolvedValue({
      processNumber,
      className: 'Procedimento Comum Cível',
      courtAcronym: 'TJSP',
      recipients: ['Maria'],
    });
    communicationRepository.count.mockResolvedValue(1);
    communicationRepository.hasFinalJudgment.mockResolvedValue(false);
    communicationRepository.findProcessPage.mockResolvedValue([]);
  });

  /** Verifies normalized lookups, header composition, and exception propagation. */
  describe('getProcessByNumber', () => {
    it.each(['0001234-56.2026.8.26.0001', processNumber])(
      'queries each repository operation once for %s',
      async (number) => {
        const pagination = { page: 2, pageSize: 5 };

        await service.getProcessByNumber(number, pagination);

        expect(communicationRepository.findLatest).toHaveBeenCalledWith(
          processNumber,
        );
        expect(communicationRepository.count).toHaveBeenCalledWith({
          processNumber,
        });
        expect(communicationRepository.hasFinalJudgment).toHaveBeenCalledWith(
          processNumber,
        );
        expect(communicationRepository.findProcessPage).toHaveBeenCalledWith(
          processNumber,
          pagination,
        );
        expect(communicationRepository.findLatest).toHaveBeenCalledTimes(1);
        expect(communicationRepository.count).toHaveBeenCalledTimes(1);
        expect(communicationRepository.hasFinalJudgment).toHaveBeenCalledTimes(
          1,
        );
        expect(communicationRepository.findProcessPage).toHaveBeenCalledTimes(
          1,
        );
      },
    );

    it('builds the header from the latest communication and reuses the total count', async () => {
      const pagination = { page: 3, pageSize: 4 };
      const items = [
        {
          availableAt: new Date('2026-11-25'),
          recipients: ['João'],
          content: null,
        },
      ];
      communicationRepository.count.mockResolvedValue(9);
      communicationRepository.hasFinalJudgment.mockResolvedValue(true);
      communicationRepository.findProcessPage.mockResolvedValue(items);

      const result = await service.getProcessByNumber(
        processNumber,
        pagination,
      );

      expect(result.communications).toBeInstanceOf(PageModel);
      expect(result).toEqual({
        header: {
          processNumber,
          className: 'Procedimento Comum Cível',
          courtAcronym: 'TJSP',
          recipients: ['Maria'],
          totalCommunications: 9,
          hasFinalJudgment: true,
        },
        communications: { items, ...pagination, totalItems: 9, totalPages: 3 },
      });
    });

    it('preserves nullable header fields and an empty page for an existing process', async () => {
      const pagination = { page: 2, pageSize: 10 };
      const latest = {
        processNumber,
        className: null,
        courtAcronym: 'TRF3',
        recipients: [],
      };
      communicationRepository.findLatest.mockResolvedValue(latest);

      await expect(
        service.getProcessByNumber(processNumber, pagination),
      ).resolves.toEqual({
        header: { ...latest, totalCommunications: 1, hasFinalJudgment: false },
        communications: {
          items: [],
          ...pagination,
          totalItems: 1,
          totalPages: 1,
        },
      });
    });

    it('rejects a process that has no communications', async () => {
      communicationRepository.findLatest.mockResolvedValue(null);
      communicationRepository.count.mockResolvedValue(0);

      const result = service.getProcessByNumber(processNumber, {
        page: 1,
        pageSize: 10,
      });

      await expect(result).rejects.toBeInstanceOf(NotFoundException);
      await expect(result).rejects.toHaveProperty('response', {
        message: 'Processo não encontrado.',
        detail: 'Não há comunicações cadastradas para o número informado.',
      });
    });

    it.each([
      'findLatest',
      'count',
      'hasFinalJudgment',
      'findProcessPage',
    ] as const)(
      'propagates a %s failure without modification',
      async (method) => {
        const error = new InternalServerErrorException('Process lookup failed');
        communicationRepository[method].mockRejectedValue(error);

        await expect(
          service.getProcessByNumber(processNumber, { page: 1, pageSize: 10 }),
        ).rejects.toBe(error);
      },
    );
  });
});
