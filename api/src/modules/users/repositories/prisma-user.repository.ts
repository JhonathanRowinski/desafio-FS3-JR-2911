import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DuplicateEmailException } from '../../../common/exceptions/duplicate-email.exception';
import { PrismaService } from '../../../infra/database/prisma.service';
import { UserMapper } from '../mappers/user.mapper';
import { CreateUserModel } from '../models/create-user.model';
import { UserModel } from '../models/user.model';
import { UserRepository } from './user.repository';

/** Persists users through the generated Prisma client. */
@Injectable()
export class PrismaUserRepository extends UserRepository {
  /** Creates the Prisma user repository.
   * @param prismaService Shared Prisma client managed by Nest.
   */
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  /** Finds a user by email and maps only selected columns.
   * @param email Normalized email address.
   * @returns Application user or null when no record exists.
   */
  async findByEmail(email: string): Promise<UserModel | null> {
    const user = await this.prismaService.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, passwordHash: true },
    });
    return user === null ? null : UserMapper.toModel(user);
  }

  /** Creates a user and translates only email uniqueness errors.
   * @param user Safe persistence model containing a password hash.
   * @returns Application model of the created user.
   * @throws DuplicateEmailException when the email constraint is violated.
   */
  async create(user: CreateUserModel): Promise<UserModel> {
    try {
      const created = await this.prismaService.user.create({
        data: { name: user.name, email: user.email, passwordHash: user.passwordHash },
        select: { id: true },
      });
      return UserMapper.toModel({ id: created.id, ...user });
    } catch (error) {
      if (isEmailUniqueViolation(error)) {
        throw new DuplicateEmailException();
      }
      throw error;
    }
  }
}

/** Checks whether a Prisma P2002 failure targets the email column.
 * @param error Error raised by the Prisma client.
 * @returns Whether this is specifically the email uniqueness violation.
 */
function isEmailUniqueViolation(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }
  const target = error.meta?.target;
  if (Array.isArray(target)) {
    return target.includes('email');
  }
  return typeof target === 'string' && target.toLowerCase().includes('email');
}

