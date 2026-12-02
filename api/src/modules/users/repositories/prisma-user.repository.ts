import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/database/prisma.service';
import { UserModel } from '../models/user.model';
import { UserRepository } from './user.repository';

/**
 * Implements user persistence and translates database failures
 * into appropriate application exceptions.
 */
@Injectable()
export class PrismaUserRepository extends UserRepository {
  /**
   * Initializes the repository with the shared Prisma client.
   *
   * @param prismaService Service responsible for database access.
   */
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  /**
   * Retrieves a user by email address.
   *
   * @param email Normalized email address.
   * @returns User model or null when no record exists.
   * @throws InternalServerErrorException If the database operation fails.
   */
  async findByEmail(email: string): Promise<UserModel | null> {
    try {
      const user = await this.prismaService.user.findUnique({
        where: { email },
        select: {
          name: true,
          email: true,
          passwordHash: true,
        },
      });

      if (!user) return null;

      return new UserModel(
        user.name,
        user.email,
        user.passwordHash,
      );
    } catch (error) {
      throw new InternalServerErrorException(
        {
          message: 'Não foi possível consultar o usuário.',
          detail: 'Tente novamente mais tarde.',
        },
        { cause: error },
      );
    }
  }

  /**
   * Persists a new user account with its hashed credentials.
   *
   * @param user User data containing a hashed password.
   * @throws ConflictException If a unique constraint is violated.
   * @throws InternalServerErrorException If the database operation fails.
   */
  async create(user: UserModel): Promise<void> {
    try {
      await this.prismaService.user.create({
        data: {
          name: user.name,
          email: user.email,
          passwordHash: user.passwordHash,
        },
        select: { id: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          message: 'Usuário já cadastrado.',
          detail: 'Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login.',
        });
      }

      throw new InternalServerErrorException(
        {
          message: 'Não foi possível cadastrar o usuário.',
          detail: 'Tente novamente mais tarde.',
        },
        { cause: error },
      );
    }
  }
}
