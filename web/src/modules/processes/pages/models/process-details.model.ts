import type {
  ProcessCommunicationDto,
  ProcessDetailsResponseDto,
} from '../../../../data/processes/dto/process-details-response.dto';

/** Process details used by the page, including server-reported pagination. */
export type ProcessDetailsModel = ProcessDetailsResponseDto;

/** A movement with its full text retained for display and phrase highlighting. */
export type ProcessCommunicationModel = ProcessCommunicationDto;
