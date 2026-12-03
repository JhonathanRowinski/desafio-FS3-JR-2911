import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PaginationModel } from '../../../common/models/page.model';
import { PrismaService } from '../../../infra/database/prisma.service';
import {
  CommunicationHeaderModel,
  CommunicationModel,
  CommunicationMovementModel,
} from '../models/communication.model';
import { CommunicationFilterModel } from '../models/communication-search.model';
import { CommunicationRepository } from './communication.repository';

/** Stable order used by communication pages and the process header lookup. */
const communicationOrder: Prisma.CommunicationOrderByWithRelationInput[] = [
  { availableAt: 'desc' },
  { id: 'desc' },
];

/** Fields displayed in each movement in the process details. */
const movementSelect = {
  availableAt: true,
  recipients: true,
  content: true,
} as const;

/**
 * Maximum number of records that a paginated query may skip.
 * The offset is calculated as (page - 1) * pageSize.
 * This limit applies to skipped records rather than page numbers
 * and prevents expensive database queries with large offsets.
 */
const MAX_SKIP = 1_000;

/**
 * Implements communication and process lookups through the shared Prisma
 * client and translates database failures into application exceptions.
 */
@Injectable()
export class PrismaCommunicationRepository extends CommunicationRepository {
  /**
   * Initializes the repository with the shared Prisma client.
   *
   * @param prismaService Service responsible for database access.
   */
  constructor(private readonly prismaService: PrismaService) {
    super();
  }

  /**
   * Retrieves a page of communications matching the supplied filters.
   *
   * @param filters Normalized communication filters.
   * @param pagination Requested page number and size.
   * @returns Search results ordered by publication date and then by ID.
   * @throws BadRequestException If the calculated offset exceeds MAX_SKIP.
   * @throws InternalServerErrorException If the database operation fails.
   */
  async findPage(
    filters: CommunicationFilterModel,
    pagination: PaginationModel,
  ): Promise<CommunicationModel[]> {
    const skip = (pagination.page - 1) * pagination.pageSize;

    if (skip > MAX_SKIP) {
      throw new BadRequestException({
        message: 'Dados inválidos.',
        detail: 'O limite de paginação foi excedido.',
      });
    }

    const rows = await this.query(() =>
      this.prismaService.communication.findMany({
        where: this.createWhere(filters),
        select: {
          ...movementSelect,
          processNumber: true,
          courtAcronym: true,
          type: true,
          className: true,
        },
        orderBy: communicationOrder,
        skip,
        take: pagination.pageSize,
      }),
    );

    return rows.map((row) => ({
      ...row,
      recipients: this.getRecipientNames(row.recipients),
    }));
  }

  /**
   * Counts communications using the same criteria as the list query.
   *
   * @param filters Normalized communication filters.
   * @returns Total number of matching communications.
   * @throws InternalServerErrorException If the database operation fails.
   */
  async count(filters: CommunicationFilterModel): Promise<number> {
    return this.query(() =>
      this.prismaService.communication.count({
        where: this.createWhere(filters),
      }),
    );
  }

  /**
   * Reads header metadata from the most recent communication of a process.
   *
   * @param processNumber Process number stored as 20 digits.
   * @returns Latest communication metadata or null when none exists.
   * @throws InternalServerErrorException If the database operation fails.
   */
  async findLatest(
    processNumber: string,
  ): Promise<CommunicationHeaderModel | null> {
    const row = await this.query(() =>
      this.prismaService.communication.findFirst({
        where: { processNumber },
        select: {
          processNumber: true,
          className: true,
          courtAcronym: true,
          recipients: true,
        },
        orderBy: communicationOrder,
      }),
    );

    if (!row) return null;

    return {
      ...row,
      recipients: this.getRecipientNames(row.recipients),
    };
  }

  /**
   * Looks for the final judgment phrase across the process communications.
   *
   * @param processNumber Process number stored as 20 digits.
   * @returns Whether any communication contains the phrase.
   * @throws InternalServerErrorException If the database operation fails.
   */
  async hasFinalJudgment(processNumber: string): Promise<boolean> {
    const row = await this.query(() =>
      this.prismaService.communication.findFirst({
        where: {
          processNumber,
          content: { contains: 'transitou em julgado', mode: 'insensitive' },
        },
        select: { id: true },
      }),
    );

    return row !== null;
  }

  /**
   * Retrieves the requested page of process movements.
   *
   * @param processNumber Process number stored as 20 digits.
   * @param pagination Requested page number and size.
   * @returns Movements ordered by publication date and then by ID.
   * @throws BadRequestException If the calculated offset exceeds MAX_SKIP.
   * @throws InternalServerErrorException If the database operation fails.
   */
  async findProcessPage(
    processNumber: string,
    pagination: PaginationModel,
  ): Promise<CommunicationMovementModel[]> {
    const skip = (pagination.page - 1) * pagination.pageSize;

    if (skip > MAX_SKIP) {
      throw new BadRequestException({
        message: 'Dados inválidos.',
        detail: 'O limite de paginação foi excedido.',
      });
    }

    const rows = await this.query(() =>
      this.prismaService.communication.findMany({
        where: { processNumber },
        select: movementSelect,
        orderBy: communicationOrder,
        skip,
        take: pagination.pageSize,
      }),
    );

    return rows.map((row) => ({
      ...row,
      recipients: this.getRecipientNames(row.recipients),
    }));
  }

  /**
   * Builds the shared predicate for communication page and count queries.
   *
   * @param filters Normalized communication filters.
   * @returns Prisma predicate with only the supplied search criteria.
   */
  private createWhere(
    filters: CommunicationFilterModel,
  ): Prisma.CommunicationWhereInput {
    const where: Prisma.CommunicationWhereInput = {
      processNumber: filters.processNumber,
      courtAcronym: filters.courtAcronym,
    };

    if (filters.availableFrom || filters.availableBefore) {
      where.availableAt = {
        gte: filters.availableFrom,
        lt: filters.availableBefore,
      };
    }

    return where;
  }

  /**
   * Reads recipient names from the JSON records used by the communication seed.
   *
   * @param recipients JSON value stored for the communication recipients.
   * @returns Names available in the stored recipient entries.
   */
  private getRecipientNames(recipients: Prisma.JsonValue): string[] {
    if (!Array.isArray(recipients)) return [];

    return recipients.flatMap((recipient) =>
      recipient &&
      typeof recipient === 'object' &&
      !Array.isArray(recipient) &&
      typeof recipient.name === 'string'
        ? [recipient.name]
        : [],
    );
  }

  /**
   * Executes a database read with the error contract used by this repository.
   *
   * @param operation Query issued through the shared Prisma client.
   * @returns Result of the database read.
   * @throws InternalServerErrorException If the database operation fails.
   */
  private async query<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      throw new InternalServerErrorException(
        {
          message: 'Não foi possível consultar as comunicações.',
          detail: 'Tente novamente mais tarde.',
        },
        { cause: error },
      );
    }
  }
}
