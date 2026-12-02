/** Matches a CNJ number with the standard mask or with digits only. */
export const PROCESS_NUMBER_PATTERN =
  /^(?:\d{20}|\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})$/;

/**
 * Converts a validated CNJ number into the value used for database lookups.
 *
 * @param processNumber CNJ number with or without the standard mask.
 * @returns Process number stored as 20 digits.
 */
export function normalizeProcessNumber(processNumber: string): string {
  return processNumber.replace(/\D/g, '');
}

/**
 * Applies the standard CNJ mask to a stored process number.
 *
 * @param processNumber Process number stored as 20 digits.
 * @returns Formatted process number for display.
 */
export function formatProcessNumber(processNumber: string): string {
  return processNumber.replace(
    /^(\d{7})(\d{2})(\d{4})(\d)(\d{2})(\d{4})$/,
    '$1-$2.$3.$4.$5.$6',
  );
}
