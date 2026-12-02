import { PageModel } from '../../../common/models/page.model';
import {
  CommunicationHeaderModel,
  CommunicationMovementModel,
} from '../../communications/models/communication.model';

/** Represents process header metadata derived from its communications. */
export interface ProcessHeaderModel extends CommunicationHeaderModel {
  /** Number of communications from all pages of the process. */
  readonly totalCommunications: number;

  /** Whether any communication mentions final judgment. */
  readonly hasFinalJudgment: boolean;
}

/** Combines the process header with the requested page of movements. */
export interface ProcessDetailsModel {
  /** Metadata that remains the same across the process pages. */
  readonly header: ProcessHeaderModel;

  /** Communications on the requested page and their totals. */
  readonly communications: PageModel<CommunicationMovementModel>;
}
