import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { PrismaService } from '../../../infra/database/prisma.service';
import { CourtModel } from '../models/court.model';
import { CourtRepository } from './court.repository';

/** Queries registered courts through the shared Prisma client. */
@Injectable()
export class PrismaCourtRepository extends CourtRepository {
  /**
   * Initializes the repository with the shared Prisma client.
   *
   * @param prismaService Service responsible for database access.
   */
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  /**
   * Retrieves the filter options in ascending acronym order.
   *
   * @returns Court acronyms and names.
   * @throws InternalServerErrorException If the database operation fails.
   */
  async findAll(): Promise<CourtModel[]> {
    try {
      return await this.prismaService.court.findMany({
        select: { acronym: true, name: true },
        orderBy: { acronym: 'asc' },
      });
    } catch (error) {
      throw new InternalServerErrorException(
        {
          message: 'Não foi possível consultar os tribunais.',
          detail: 'Tente novamente mais tarde.',
        },
        { cause: error },
      );
    }
  }
}
