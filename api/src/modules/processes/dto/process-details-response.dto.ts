import { ApiProperty } from '@nestjs/swagger';

import { PaginationResponseDto } from '../../../common/dto/pagination-response.dto';
import { PageModel } from '../../../common/models/page.model';
import { formatProcessNumber } from '../../../common/utils/process-number';
import { CommunicationMovementDto } from '../../communications/dto/communication-movement.dto';
import { CommunicationMovementModel } from '../../communications/models/communication.model';
import {
  ProcessDetailsModel,
  ProcessHeaderModel,
} from '../models/process-details.model';

/** Represents the metadata displayed above the process movements. */
export class ProcessHeaderDto {
  /** CNJ number with the standard display mask. */
  @ApiProperty({ example: '0001234-56.2026.8.26.0001' })
  readonly processNumber: string;

  /** Process class from the latest communication, when available. */
  @ApiProperty({ type: String, nullable: true })
  readonly className: string | null;

  /** Acronym of the court that published the latest communication. */
  @ApiProperty({ example: 'TJSP' })
  readonly courtAcronym: string;

  /** Names of the recipients of the latest communication. */
  @ApiProperty({ type: [String] })
  readonly recipients: string[];

  /** Number of communications across all pages of the process. */
  @ApiProperty({ type: 'integer', minimum: 1 })
  readonly totalCommunications: number;

  /** Whether a communication contains the final judgment phrase. */
  @ApiProperty()
  readonly hasFinalJudgment: boolean;

  /**
   * Creates the public process header independently of the requested page.
   *
   * @param model Header derived from the process communications.
   */
  constructor(model: ProcessHeaderModel) {
    this.processNumber = formatProcessNumber(model.processNumber);
    this.className = model.className;
    this.courtAcronym = model.courtAcronym;
    this.recipients = model.recipients;
    this.totalCommunications = model.totalCommunications;
    this.hasFinalJudgment = model.hasFinalJudgment;
  }
}

/** Represents the requested page of process movements. */
export class ProcessCommunicationsDto extends PaginationResponseDto {
  /** Movements on the requested page in reverse publication order. */
  @ApiProperty({ type: [CommunicationMovementDto] })
  readonly items: CommunicationMovementDto[];

  /**
   * Creates a page of process movements and its pagination metadata.
   *
   * @param model Movement page returned by the application service.
   */
  constructor(model: PageModel<CommunicationMovementModel>) {
    super(model);

    this.items = model.items.map(
      (communication) => new CommunicationMovementDto(communication),
    );
  }
}

/** Represents the process header and its paginated communications. */
export class ProcessDetailsResponseDto {
  /** Header derived from the latest communication and process totals. */
  @ApiProperty({ type: ProcessHeaderDto })
  readonly header: ProcessHeaderDto;

  /** Communications on the requested page and their totals. */
  @ApiProperty({ type: ProcessCommunicationsDto })
  readonly communications: ProcessCommunicationsDto;

  /**
   * Creates the public process details response.
   *
   * @param model Process details returned by the application service.
   */
  constructor(model: ProcessDetailsModel) {
    this.header = new ProcessHeaderDto(model.header);
    this.communications = new ProcessCommunicationsDto(model.communications);
  }
}
