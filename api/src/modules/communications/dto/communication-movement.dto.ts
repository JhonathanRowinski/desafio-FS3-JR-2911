import { ApiProperty } from '@nestjs/swagger';

import { CommunicationMovementModel } from '../models/communication.model';

/** Represents the publication date, recipients, and full text of a movement. */
export class CommunicationMovementDto {
  /** Date when the communication became available. */
  @ApiProperty({ format: 'date', example: '2026-11-25' })
  readonly availableAt: string;

  /** Names of the communication recipients. */
  @ApiProperty({ type: [String] })
  readonly recipients: string[];

  /** Full published text, when available. */
  @ApiProperty({ type: String, nullable: true })
  readonly content: string | null;

  /**
   * Serializes the fields shared by communication and process lists.
   *
   * @param model Communication movement returned by the application service.
   */
  constructor(model: CommunicationMovementModel) {
    this.availableAt = model.availableAt.toISOString().split('T')[0];
    this.recipients = model.recipients;
    this.content = model.content;
  }
}
