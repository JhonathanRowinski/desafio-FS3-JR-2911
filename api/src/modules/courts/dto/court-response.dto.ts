import { ApiProperty } from '@nestjs/swagger';

import { CourtModel } from '../models/court.model';

/** Represents a court option returned for communication filters. */
export class CourtResponseDto {
  /** Unique acronym used to filter communications. */
  @ApiProperty({ example: 'TJSP' })
  readonly acronym: string;

  /** Full court name, when available. */
  @ApiProperty({ type: String, nullable: true })
  readonly name: string | null;

  /**
   * Creates the public representation of a court.
   *
   * @param model Court option returned by the application service.
   */
  constructor(model: CourtModel) {
    this.acronym = model.acronym;
    this.name = model.name;
  }
}
