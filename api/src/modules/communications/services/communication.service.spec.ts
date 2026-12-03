import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';

import { PageModel } from '../../../common/models/page.model';
import {
  CommunicationFilterModel,
  CommunicationSearchModel,
} from '../models/communication-search.model';
import { CommunicationRepository } from '../repositories/communication.repository';
import { CommunicationService } from './communication.service';

/** Verifies search normalization, date validation, pagination, and repository error propagation. */
describe('CommunicationService', () => {
  /** Communication service under test. */
  let service: CommunicationService;

  /** Mocked repository responsible for retrieving and counting communications. */
  let communicationRepository: jest.Mocked<CommunicationRepository>;

  /** Recreates the service and configures an empty search by default. */
  beforeEach(() => {
    communicationRepository = {
      findPage: jest.fn(),
      count: jest.fn(),
      findLatest: jest.fn(),
      hasFinalJudgment: jest.fn(),
      findProcessPage: jest.fn(),
    };

    service = new CommunicationService(communicationRepository);

    communicationRepository.findPage.mockResolvedValue([]);
    communicationRepository.count.mockResolvedValue(0);
  });

  /** Verifies normalized criteria, result metadata, and search failures. */
  describe('getCommunications', () => {
    it.each<
      [string, Partial<CommunicationSearchModel>, CommunicationFilterModel]
    >([
      ['no filters', {}, {}],
      [
        'a masked CNJ',
        { processNumber: '0001234-56.2026.8.26.0001' },
        { processNumber: '00012345620268260001' },
      ],
      [
        'an unmasked CNJ',
        { processNumber: '00012345620268260001' },
        { processNumber: '00012345620268260001' },
      ],
      ['a lowercase court', { courtAcronym: 'trf3' }, { courtAcronym: 'TRF3' }],
      [
        'only a start date',
        { startDate: '2026-11-25' },
        { availableFrom: new Date('2026-11-25T00:00:00.000Z') },
      ],
      [
        'only an end date at the end of a month',
        { endDate: '2026-11-30' },
        { availableBefore: new Date('2026-12-01T00:00:00.000Z') },
      ],
      [
        'equal dates at the end of a year',
        { startDate: '2026-12-31', endDate: '2026-12-31' },
        {
          availableFrom: new Date('2026-12-31T00:00:00.000Z'),
          availableBefore: new Date('2027-01-01T00:00:00.000Z'),
        },
      ],
      [
        'all filters',
        {
          processNumber: '0001234-56.2026.8.26.0001',
          courtAcronym: 'tjsp',
          startDate: '2026-11-25',
          endDate: '2026-11-27',
        },
        {
          processNumber: '00012345620268260001',
          courtAcronym: 'TJSP',
          availableFrom: new Date('2026-11-25T00:00:00.000Z'),
          availableBefore: new Date('2026-11-28T00:00:00.000Z'),
        },
      ],
    ])(
      'uses the same normalized criteria for %s',
      async (_label, filters, expected) => {
        const input = { page: 2, pageSize: 5, ...filters };

        await service.getCommunications(input);

        expect(communicationRepository.findPage).toHaveBeenCalledWith(
          expected,
          input,
        );
        expect(communicationRepository.count).toHaveBeenCalledWith(expected);
        expect(communicationRepository.findPage).toHaveBeenCalledTimes(1);
        expect(communicationRepository.count).toHaveBeenCalledTimes(1);
      },
    );

    it('rejects reversed dates before querying the repository', async () => {
      const result = service.getCommunications({
        page: 1,
        pageSize: 10,
        startDate: '2026-11-26',
        endDate: '2026-11-25',
      });

      await expect(result).rejects.toBeInstanceOf(BadRequestException);
      await expect(result).rejects.toHaveProperty('response', {
        message: 'Dados inválidos.',
        detail: 'A data inicial deve ser anterior ou igual à data final.',
      });
      expect(communicationRepository.findPage).not.toHaveBeenCalled();
      expect(communicationRepository.count).not.toHaveBeenCalled();
    });

    it.each([
      [5, 1],
      [6, 2],
    ])(
      'returns the records and rounds %i results into %i pages',
      async (totalItems, totalPages) => {
        const pagination = { page: 1, pageSize: 5 };
        const items = Array.from({ length: pagination.pageSize }, (_, index) => ({
          availableAt: new Date('2026-11-25T00:00:00.000Z'),
          recipients: [],
          content: `Communication ${index + 1}`,
          processNumber: '00012345620268260001',
          courtAcronym: 'TJSP',
          type: null,
          className: null,
        }));

        communicationRepository.findPage.mockResolvedValue(items);
        communicationRepository.count.mockResolvedValue(totalItems);

        const result = await service.getCommunications(pagination);

        expect(result).toBeInstanceOf(PageModel);
        expect(result).toEqual({
          items,
          ...pagination,
          totalItems,
          totalPages,
        });
      },
    );

    it.each([
      [1, 0, 0],
      [9, 11, 2],
    ])(
      'preserves pagination metadata for an empty page %i',
      async (page, totalItems, totalPages) => {
        const pagination = { page, pageSize: 10 };
        communicationRepository.count.mockResolvedValue(totalItems);

        await expect(service.getCommunications(pagination)).resolves.toEqual({
          items: [],
          ...pagination,
          totalItems,
          totalPages,
        });
      },
    );

    it.each(['findPage', 'count'] as const)(
      'propagates a %s failure without modification',
      async (method) => {
        const error = new InternalServerErrorException(
          'Communication lookup failed',
        );
        communicationRepository[method].mockRejectedValue(error);

        await expect(
          service.getCommunications({ page: 1, pageSize: 10 }),
        ).rejects.toBe(error);
      },
    );
  });
});
