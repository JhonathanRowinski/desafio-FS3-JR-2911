import {
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/database/prisma.service';
import { UserModel } from '../models/user.model';
import { PrismaUserRepository } from './prisma-user.repository';

/**
 * Verifies user lookup, persistence, field selection, model mapping,
 * and exception handling independently of the database connection.
 */
describe('PrismaUserRepository', () => {
  /** User repository implementation under test. */
  let repository: PrismaUserRepository;
  /** Mocked Prisma service used to isolate database operations. */
  let prismaService: PrismaService;
  /** Mocked Prisma operation used to retrieve users. */
  let findUnique: jest.Mock;
  /** Mocked Prisma operation used to persist users. */
  let create: jest.Mock;

  /**
   * Initializes the repository with isolated Prisma operations
   * before each test to ensure independent execution.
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

  /** Verifies user lookup, field selection, and model mapping. */
  describe('findByEmail', () => {
    it('finds a user by email and selects only authentication fields', async () => {
      findUnique.mockResolvedValue({
        name: 'Maria',
        email: 'maria@example.com',
        passwordHash: 'hash',
      });
      const result = await repository.findByEmail('maria@example.com');
      expect(result).toBeInstanceOf(UserModel);
      expect(result).toEqual(
        new UserModel('Maria', 'maria@example.com', 'hash'),
      );
      expect(result).not.toHaveProperty('id');
      expect(findUnique).toHaveBeenCalledWith({
        where: {
          email: 'maria@example.com',
        },
        select: {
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

    it('translates lookup errors into an internal server exception', async () => {
      const error = new Error('Database unavailable');
      findUnique.mockRejectedValue(error);
      const result = repository.findByEmail('maria@example.com');
      await expect(result).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
      await expect(result).rejects.toMatchObject({
        response: {
          message: 'Não foi possível consultar o usuário.',
          detail: 'Tente novamente mais tarde.',
        },
        cause: error,
      });
    });
  });

  /** Verifies user persistence and database exception handling. */
  describe('create', () => {
    it('persists a user with the supplied password hash without returning a model', async () => {
      create.mockResolvedValue({ id: 8 });
      const model = new UserModel('Maria', 'maria@example.com', 'argon-hash');
      await expect(repository.create(model)).resolves.toBeUndefined();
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

    it('translates a unique constraint violation into a conflict exception', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint violation',
        {
          code: 'P2002',
          clientVersion: '6.19.3',
          meta: {
            target: ['email'],
          },
        },
      );
      create.mockRejectedValue(error);
      const model = new UserModel('Maria', 'maria@example.com', 'hash');
      const result = repository.create(model);
      await expect(result).rejects.toBeInstanceOf(ConflictException);
      await expect(result).rejects.toMatchObject({
        response: {
          message: 'Usuário já cadastrado.',
          detail: 'Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login.',
        },
      });
    });

    it('translates other Prisma errors into an internal server exception', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Foreign key constraint violation',
        {
          code: 'P2003',
          clientVersion: '6.19.3',
        },
      );
      create.mockRejectedValue(error);
      const model = new UserModel('Maria', 'maria@example.com', 'hash');
      const result = repository.create(model);
      await expect(result).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
      await expect(result).rejects.toMatchObject({
        response: {
          message: 'Não foi possível cadastrar o usuário.',
          detail: 'Tente novamente mais tarde.',
        },
        cause: error,
      });
    });

    it('translates unexpected persistence errors into an internal server exception', async () => {
      const error = new Error('Database unavailable');
      create.mockRejectedValue(error);
      const model = new UserModel('Maria', 'maria@example.com', 'hash');
      const result = repository.create(model);
      await expect(result).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
      await expect(result).rejects.toMatchObject({
        response: {
          message: 'Não foi possível cadastrar o usuário.',
          detail: 'Tente novamente mais tarde.',
        },
        cause: error,
      });
    });
  });
});
