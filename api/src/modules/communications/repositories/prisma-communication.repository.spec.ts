import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../infra/database/prisma.service';
import { CommunicationFilterModel } from '../models/communication-search.model';
import { PrismaCommunicationRepository } from './prisma-communication.repository';

/** Verifies communication queries, pagination limits, row mapping, and database errors. */
describe('PrismaCommunicationRepository', () => {
  /** Communication repository implementation under test. */
  let repository: PrismaCommunicationRepository;
  /** Mocked Prisma service used to isolate database operations. */
  let prismaService: PrismaService;
  /** Mocked Prisma operation used for communication pages. */
  let findMany: jest.Mock;
  /** Mocked Prisma operation used for header and final judgment lookups. */
  let findFirst: jest.Mock;
  /** Mocked Prisma operation used for counting communications. */
  let count: jest.Mock;

  /** Stored CNJ used to verify process-specific predicates. */
  const processNumber = '00012345620268260001';
  /** Inclusive lower bound used to verify date filtering. */
  const availableFrom = new Date('2026-11-25T00:00:00.000Z');
  /** Exclusive upper bound used to verify date filtering. */
  const availableBefore = new Date('2026-11-28T00:00:00.000Z');
  /** Publication date used to verify Prisma row mapping. */
  const availableAt = new Date('2026-11-27T00:00:00.000Z');
  /** Fields required by the process movement response. */
  const movementSelect = { availableAt: true, recipients: true, content: true };
  /** Fields required by the communication search response. */
  const communicationSelect = {
    ...movementSelect,
    processNumber: true,
    courtAcronym: true,
    type: true,
    className: true,
  };
  /** Stable ordering expected across all communication pages. */
  const orderBy = [{ availableAt: 'desc' }, { id: 'desc' }];
  /** Valid and invalid JSON entries used to verify recipient mapping. */
  const recipients = [
    { name: 'Maria', pole: 'A' },
    null,
    'Isolated string',
    42,
    false,
    [{ name: 'Nested' }],
    { pole: 'P' },
    { name: 42 },
    { name: '' },
    { name: 'Maria' },
    { name: 'João' },
  ];
  /** Names expected in source order, including blanks and duplicates. */
  const recipientNames = ['Maria', '', 'Maria', 'João'];
  /** Cases used to compare independent and combined page and count predicates. */
  const filterCases: [
    string,
    CommunicationFilterModel,
    Prisma.CommunicationWhereInput,
  ][] = [
    ['no filters', {}, { processNumber: undefined, courtAcronym: undefined }],
    [
      'the process',
      { processNumber },
      { processNumber, courtAcronym: undefined },
    ],
    [
      'the court',
      { courtAcronym: 'TJSP' },
      { processNumber: undefined, courtAcronym: 'TJSP' },
    ],
    [
      'the lower bound',
      { availableFrom },
      {
        processNumber: undefined,
        courtAcronym: undefined,
        availableAt: { gte: availableFrom, lt: undefined },
      },
    ],
    [
      'the upper bound',
      { availableBefore },
      {
        processNumber: undefined,
        courtAcronym: undefined,
        availableAt: { gte: undefined, lt: availableBefore },
      },
    ],
    [
      'all filters',
      { processNumber, courtAcronym: 'TJSP', availableFrom, availableBefore },
      {
        processNumber,
        courtAcronym: 'TJSP',
        availableAt: { gte: availableFrom, lt: availableBefore },
      },
    ],
  ];

  /** Initializes the repository with fresh Prisma operations for each test. */
  beforeEach(() => {
    findMany = jest.fn();
    findFirst = jest.fn();
    count = jest.fn();

    prismaService = {
      communication: { findMany, findFirst, count },
    } as unknown as PrismaService;

    repository = new PrismaCommunicationRepository(prismaService);
  });

  /**
   * Verifies the repository error response and preservation of the database error.
   *
   * @param result Rejected repository operation.
   * @param error Original database error.
   * @returns Promise resolved after checking the translated exception.
   */
  async function expectDatabaseError(
    result: Promise<unknown>,
    error: Error,
  ): Promise<void> {
    await expect(result).rejects.toBeInstanceOf(InternalServerErrorException);
    await expect(result).rejects.toHaveProperty('response', {
      message: 'Não foi possível consultar as comunicações.',
      detail: 'Tente novamente mais tarde.',
    });
    await expect(
      result.catch((failure: InternalServerErrorException) => failure.cause),
    ).resolves.toBe(error);
  }

  /**
   * Verifies that an offset exceeding the maximum of 1000 skipped records
   * is rejected before the paginated Prisma query is executed.
   *
   * @param result Rejected repository page lookup.
   * @returns Promise resolved after checking the validation error and mock.
   */
  async function expectExcessiveOffset(result: Promise<unknown>): Promise<void> {
    await expect(result).rejects.toBeInstanceOf(BadRequestException);
    await expect(result).rejects.toHaveProperty('response', {
      message: 'Dados inválidos.',
      detail: 'O limite de paginação foi excedido.',
    });
    expect(findMany).not.toHaveBeenCalled();
  }

  /** Verifies filters, projections, offset calculations, and pagination limits. */
  describe('findPage', () => {
    it.each(filterCases)(
      'uses the exact query for %s',
      async (_label, filters, where) => {
        findMany.mockResolvedValue([]);

        await expect(
          repository.findPage(filters, { page: 3, pageSize: 4 }),
        ).resolves.toEqual([]);

        expect(findMany).toHaveBeenCalledWith({
          where,
          select: communicationSelect,
          orderBy,
          skip: 8,
          take: 4,
        });
        expect(findMany.mock.calls[0][0]).toStrictEqual({
          where,
          select: communicationSelect,
          orderBy,
          skip: 8,
          take: 4,
        });
      },
    );

    it('maps valid recipient names and preserves nullable communication fields', async () => {
      const row = {
        availableAt,
        content: null,
        processNumber,
        courtAcronym: 'TJSP',
        type: null,
      };
      findMany.mockResolvedValue([
        { ...row, recipients },
        { ...row, recipients: { name: 'Not an array' } },
        { ...row, recipients: null },
        { ...row, recipients: [] },
      ]);

      await expect(
        repository.findPage({}, { page: 1, pageSize: 10 }),
      ).resolves.toEqual([
        { ...row, recipients: recipientNames },
        { ...row, recipients: [] },
        { ...row, recipients: [] },
        { ...row, recipients: [] },
      ]);
    });

    it.each([999, 1000])('queries a page at offset %i', async (skip) => {
      findMany.mockResolvedValue([]);

      await expect(
        repository.findPage({}, { page: skip + 1, pageSize: 1 }),
      ).resolves.toEqual([]);

      expect(findMany).toHaveBeenCalledWith({
        where: { processNumber: undefined, courtAcronym: undefined },
        select: communicationSelect,
        orderBy,
        skip,
        take: 1,
      });
    });

    it('rejects an offset of 1001 before querying Prisma', async () => {
      findMany.mockResolvedValue([]);

      await expectExcessiveOffset(
        repository.findPage({}, { page: 1002, pageSize: 1 }),
      );
    });

    it('preserves the cause of a database failure', async () => {
      const error = new Error('Communication page unavailable');
      findMany.mockRejectedValue(error);

      await expectDatabaseError(
        repository.findPage({}, { page: 1, pageSize: 10 }),
        error,
      );
    });
  });

  /** Verifies that count queries share the page predicate without pagination. */
  describe('count', () => {
    it.each(filterCases)(
      'counts with the same predicate as findPage for %s',
      async (_label, filters, where) => {
        count.mockResolvedValue(7);
        findMany.mockResolvedValue([]);

        await expect(repository.count(filters)).resolves.toBe(7);
        await repository.findPage(filters, { page: 1, pageSize: 10 });

        expect(count).toHaveBeenCalledWith({ where });
        expect(count.mock.calls[0][0]).toStrictEqual({ where });
        expect(count.mock.calls[0][0].where).toStrictEqual(
          findMany.mock.calls[0][0].where,
        );
      },
    );

    it('returns zero when no communications match', async () => {
      count.mockResolvedValue(0);

      await expect(repository.count({ processNumber })).resolves.toBe(0);
    });

    it('preserves the cause of a database failure', async () => {
      const error = new Error('Communication count unavailable');
      count.mockRejectedValue(error);

      await expectDatabaseError(repository.count({ processNumber }), error);
    });
  });

  /** Verifies projection and selection of the newest communication. */
  describe('findLatest', () => {
    it('selects only header fields using the latest date and greatest ID', async () => {
      const row = { processNumber, className: null, courtAcronym: 'TJSP' };
      findFirst.mockResolvedValue({ ...row, recipients });

      await expect(repository.findLatest(processNumber)).resolves.toEqual({
        ...row,
        recipients: recipientNames,
      });

      expect(findFirst).toHaveBeenCalledWith({
        where: { processNumber },
        select: {
          processNumber: true,
          className: true,
          courtAcronym: true,
          recipients: true,
        },
        orderBy,
      });
    });

    it('maps a non-array recipient value to an empty list', async () => {
      const row = {
        processNumber,
        className: 'Procedimento Comum',
        courtAcronym: 'TJSP',
      };
      findFirst.mockResolvedValue({ ...row, recipients: 'Maria' });

      await expect(repository.findLatest(processNumber)).resolves.toEqual({
        ...row,
        recipients: [],
      });
    });

    it('returns null when there are no communications for the process', async () => {
      findFirst.mockResolvedValue(null);

      await expect(repository.findLatest(processNumber)).resolves.toBeNull();
    });

    it('preserves the cause of a database failure', async () => {
      const error = new Error('Latest communication unavailable');
      findFirst.mockRejectedValue(error);

      await expectDatabaseError(repository.findLatest(processNumber), error);
    });
  });

  /** Verifies the existence query for the final judgment phrase. */
  describe('hasFinalJudgment', () => {
    it.each<[null | { id: number }, boolean]>([
      [{ id: 7 }, true],
      [null, false],
    ])('returns %j as a final judgment match of %s', async (row, expected) => {
      findFirst.mockResolvedValue(row);

      await expect(repository.hasFinalJudgment(processNumber)).resolves.toBe(
        expected,
      );

      expect(findFirst).toHaveBeenCalledWith({
        where: {
          processNumber,
          content: { contains: 'transitou em julgado', mode: 'insensitive' },
        },
        select: { id: true },
      });
    });

    it('preserves the cause of a database failure', async () => {
      const error = new Error('Final judgment lookup unavailable');
      findFirst.mockRejectedValue(error);

      await expectDatabaseError(
        repository.hasFinalJudgment(processNumber),
        error,
      );
    });
  });

  /** Verifies movement projection, offset calculations, and pagination limits. */
  describe('findProcessPage', () => {
    it('selects and maps only movement fields for the requested process', async () => {
      findMany.mockResolvedValue([
        { availableAt, recipients, content: null },
        { availableAt, recipients: false, content: 'Publicação' },
      ]);

      await expect(
        repository.findProcessPage(processNumber, { page: 2, pageSize: 5 }),
      ).resolves.toEqual([
        { availableAt, recipients: recipientNames, content: null },
        { availableAt, recipients: [], content: 'Publicação' },
      ]);

      expect(findMany).toHaveBeenCalledWith({
        where: { processNumber },
        select: movementSelect,
        orderBy,
        skip: 5,
        take: 5,
      });
    });

    it.each([999, 1000])(
      'queries an empty process page at offset %i',
      async (skip) => {
        findMany.mockResolvedValue([]);

        await expect(
          repository.findProcessPage(processNumber, {
            page: skip + 1,
            pageSize: 1,
          }),
        ).resolves.toEqual([]);

        expect(findMany).toHaveBeenCalledWith({
          where: { processNumber },
          select: movementSelect,
          orderBy,
          skip,
          take: 1,
        });
      },
    );

    it('rejects an offset of 1001 before querying Prisma', async () => {
      findMany.mockResolvedValue([]);

      await expectExcessiveOffset(
        repository.findProcessPage(processNumber, { page: 1002, pageSize: 1 }),
      );
    });

    it('preserves the cause of a database failure', async () => {
      const error = new Error('Process movements unavailable');
      findMany.mockRejectedValue(error);

      await expectDatabaseError(
        repository.findProcessPage(processNumber, { page: 1, pageSize: 10 }),
        error,
      );
    });
  });
});
