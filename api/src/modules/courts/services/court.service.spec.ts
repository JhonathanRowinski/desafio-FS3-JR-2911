import { InternalServerErrorException } from '@nestjs/common';

import { CourtRepository } from '../repositories/court.repository';
import { CourtService } from './court.service';

/** Verifies that the court service exposes the available filter options. */
describe('CourtService', () => {
  /** Court service under test. */
  let service: CourtService;

  /** Mocked repository responsible for court lookups. */
  let courtRepository: jest.Mocked<CourtRepository>;

  /** Recreates the service with independent repository mocks for each test. */
  beforeEach(() => {
    courtRepository = { findAll: jest.fn() };
    service = new CourtService(courtRepository);
  });

  /** Verifies delegation and preservation of the repository result. */
  describe('getCourts', () => {
    it('returns the courts supplied by the repository, including null names', async () => {
      const courts = [
        { acronym: 'TJSP', name: 'Tribunal de Justiça de São Paulo' },
        { acronym: 'TRF3', name: null },
      ];

      courtRepository.findAll.mockResolvedValue(courts);

      await expect(service.getCourts()).resolves.toBe(courts);

      expect(courtRepository.findAll).toHaveBeenCalledWith();
      expect(courtRepository.findAll).toHaveBeenCalledTimes(1);
    });

    it('returns an empty list when the repository has no courts', async () => {
      courtRepository.findAll.mockResolvedValue([]);

      await expect(service.getCourts()).resolves.toEqual([]);
    });

    it('propagates the repository exception without modification', async () => {
      const error = new InternalServerErrorException('Court lookup failed');

      courtRepository.findAll.mockRejectedValue(error);

      await expect(service.getCourts()).rejects.toBe(error);
    });
  });
});
