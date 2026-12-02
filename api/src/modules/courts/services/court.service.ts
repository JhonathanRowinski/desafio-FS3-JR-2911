import { Injectable } from '@nestjs/common';

import { CourtModel } from '../models/court.model';
import { CourtRepository } from '../repositories/court.repository';

/** Provides the court options used to filter court communications. */
@Injectable()
export class CourtService {
  /**
   * Initializes the court service with its persistence dependency.
   *
   * @param courtRepository Repository responsible for court lookups.
   */
  constructor(private readonly courtRepository: CourtRepository) {}

  /**
   * Lists the registered courts in acronym order.
   *
   * @returns Available court options.
   */
  async getCourts(): Promise<CourtModel[]> {
    return this.courtRepository.findAll();
  }
}
