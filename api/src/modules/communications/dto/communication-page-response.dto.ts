import { ApiProperty } from '@nestjs/swagger';

import { PaginationResponseDto } from '../../../common/dto/pagination-response.dto';
import { PageModel } from '../../../common/models/page.model';
import { formatProcessNumber } from '../../../common/utils/process-number';
import { CommunicationModel } from '../models/communication.model';
import { CommunicationMovementDto } from './communication-movement.dto';

/** Represents a communication returned by the cross-process search endpoint. */
export class CommunicationItemDto extends CommunicationMovementDto {
  /** CNJ number with the standard display mask. */
  @ApiProperty({ example: '0001234-56.2026.8.26.0001' })
  readonly processNumber: string;

  /** Acronym of the publishing court. */
  @ApiProperty({ example: 'TJSP' })
  readonly courtAcronym: string;

  /** Communication type, when available. */
  @ApiProperty({ type: String, nullable: true })
  readonly type: string | null;

  /** Communication class, when available. */
  @ApiProperty({ type: String, nullable: true })
  readonly className: string | null;

  /**
   * Creates the public search result from an application communication.
   *
   * @param model Communication returned by the application service.
   */
  constructor(model: CommunicationModel) {
    super(model);

    this.processNumber = formatProcessNumber(model.processNumber);
    this.courtAcronym = model.courtAcronym;
    this.type = model.type;
    this.className = model.className;
  }
}

/** Represents a page of communications returned by the search endpoint. */
export class CommunicationPageResponseDto extends PaginationResponseDto {
  /** Communications matching the filters on the requested page. */
  @ApiProperty({ type: [CommunicationItemDto] })
  readonly items: CommunicationItemDto[];

  /**
   * Creates the search response with its items and pagination metadata.
   *
   * @param model Search page returned by the application service.
   */
  constructor(model: PageModel<CommunicationModel>) {
    super(model);

    this.items = model.items.map(
      (communication) => new CommunicationItemDto(communication),
    );
  }
}
