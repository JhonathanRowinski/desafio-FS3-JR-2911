import { InternalServerErrorException } from '@nestjs/common';

import { PrismaService } from '../../../infra/database/prisma.service';
import { PrismaCourtRepository } from './prisma-court.repository';

/** Verifies court selection, ordering, and translation of database failures. */
describe('PrismaCourtRepository', () => {
  /** Court repository implementation under test. */
  let repository: PrismaCourtRepository;
  /** Mocked Prisma service used to isolate database operations. */
  let prismaService: PrismaService;
  /** Mocked Prisma operation used to list courts. */
  let findMany: jest.Mock;

  /** Initializes the repository with an isolated Prisma operation for each test. */
  beforeEach(() => {
    findMany = jest.fn();
    prismaService = { court: { findMany } } as unknown as PrismaService;
    repository = new PrismaCourtRepository(prismaService);
  });

  /** Verifies the projection and order of court options. */
  describe('findAll', () => {
    it('selects only the acronym and name in ascending acronym order', async () => {
      const courts = [
        { acronym: 'TJSP', name: 'Tribunal de Justiça de São Paulo' },
        { acronym: 'TRF3', name: null },
      ];
      findMany.mockResolvedValue(courts);

      await expect(repository.findAll()).resolves.toEqual(courts);

      expect(findMany).toHaveBeenCalledWith({
        select: { acronym: true, name: true },
        orderBy: { acronym: 'asc' },
      });
    });

    it('returns an empty list when there are no courts', async () => {
      findMany.mockResolvedValue([]);

      await expect(repository.findAll()).resolves.toEqual([]);
    });

    it('preserves the original cause of a database failure', async () => {
      const error = new Error('Database unavailable');
      findMany.mockRejectedValue(error);

      const result = repository.findAll();

      await expect(result).rejects.toBeInstanceOf(InternalServerErrorException);
      await expect(result).rejects.toMatchObject({
        response: {
          message: 'Não foi possível consultar os tribunais.',
          detail: 'Tente novamente mais tarde.',
        },
      });
      await expect(
        result.catch((failure: InternalServerErrorException) => failure.cause),
      ).resolves.toBe(error);
    });
  });
});
