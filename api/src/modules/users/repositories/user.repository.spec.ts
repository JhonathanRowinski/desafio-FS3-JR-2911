import { Prisma } from '@prisma/client';
import { DuplicateEmailException } from '../../../common/exceptions/duplicate-email.exception';
import { PrismaService } from '../../../infra/database/prisma.service';
import { CreateUserModel } from '../models/create-user.model';
import { PrismaUserRepository } from './prisma-user.repository';

/**
 * Verifies the Prisma-backed user repository independently of
 * the database connection and Prisma query execution.
 *
 * Covers user lookup, persistence, field selection, result mapping,
 * duplicate email handling, and propagation of persistence errors.
 */
describe('PrismaUserRepository', () => {
  /** User repository implementation under test. */
  let repository: PrismaUserRepository;

  /** Mocked Prisma service used to isolate database operations. */
  let prismaService: PrismaService;

  /** Mocked Prisma operation used to retrieve users by unique fields. */
  let findUnique: jest.Mock;

  /** Mocked Prisma operation used to persist new users. */
  let create: jest.Mock;

  /**
   * Initializes the repository with isolated Prisma operations
   * before each test, preventing shared mock state between scenarios.
   */
  beforeEach(() => {
    findUnique = jest.fn();
    create = jest.fn();

    prismaService = {
      user: {
        findUnique,
        create,
      },
    } as unknown as PrismaService;

    repository = new PrismaUserRepository(prismaService);
  });

  /** Verifies user lookup, field selection, and result mapping. */
  describe('findByEmail', () => {
    it('finds a user by email and selects only authentication fields', async () => {
      findUnique.mockResolvedValue({
        id: 3,
        name: 'Maria',
        email: 'maria@example.com',
        passwordHash: 'hash',
      });

      await expect(
        repository.findByEmail('maria@example.com'),
      ).resolves.toEqual({
        id: 3,
        name: 'Maria',
        email: 'maria@example.com',
        passwordHash: 'hash',
      });

      expect(findUnique).toHaveBeenCalledWith({
        where: {
          email: 'maria@example.com',
        },
        select: {
          id: true,
          name: true,
          email: true,
          passwordHash: true,
        },
      });
    });

    it('returns null when the email does not exist', async () => {
      findUnique.mockResolvedValue(null);

      await expect(
        repository.findByEmail('missing@example.com'),
      ).resolves.toBeNull();
    });

    it('propagates unexpected user lookup errors', async () => {
      const error = new Error('Database unavailable');

      findUnique.mockRejectedValue(error);

      await expect(
        repository.findByEmail('maria@example.com'),
      ).rejects.toBe(error);
    });
  });

  /** Verifies user persistence and database error translation. */
  describe('create', () => {
    it('creates a user with only the supplied hash and selects the generated identifier', async () => {
      create.mockResolvedValue({ id: 8 });

      const model = new CreateUserModel(
        'Maria',
        'maria@example.com',
        'argon-hash',
      );

      await expect(repository.create(model)).resolves.toEqual({
        id: 8,
        name: 'Maria',
        email: 'maria@example.com',
        passwordHash: 'argon-hash',
      });

      expect(create).toHaveBeenCalledWith({
        data: {
          name: 'Maria',
          email: 'maria@example.com',
          passwordHash: 'argon-hash',
        },
        select: {
          id: true,
        },
      });
    });

    it('translates an email P2002 into DuplicateEmailException', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Unique conflict',
        {
          code: 'P2002',
          clientVersion: '6.19.3',
          meta: {
            target: ['email'],
          },
        },
      );

      create.mockRejectedValue(error);

      const model = new CreateUserModel(
        'Maria',
        'maria@example.com',
        'hash',
      );

      await expect(repository.create(model)).rejects.toBeInstanceOf(
        DuplicateEmailException,
      );
    });

    it('propagates unique constraint violations unrelated to email', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Other unique conflict',
        {
          code: 'P2002',
          clientVersion: '6.19.3',
          meta: {
            target: ['name'],
          },
        },
      );

      create.mockRejectedValue(error);

      const model = new CreateUserModel(
        'Maria',
        'maria@example.com',
        'hash',
      );

      await expect(repository.create(model)).rejects.toBe(error);
    });

    it('propagates Prisma errors unrelated to unique constraint violations', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Foreign key constraint violation',
        {
          code: 'P2003',
          clientVersion: '6.19.3',
        },
      );

      create.mockRejectedValue(error);

      const model = new CreateUserModel(
        'Maria',
        'maria@example.com',
        'hash',
      );

      await expect(repository.create(model)).rejects.toBe(error);
    });

    it('propagates unexpected persistence errors', async () => {
      const error = new Error('Database unavailable');

      create.mockRejectedValue(error);

      const model = new CreateUserModel(
        'Maria',
        'maria@example.com',
        'hash',
      );

      await expect(repository.create(model)).rejects.toBe(error);
    });
  });
});