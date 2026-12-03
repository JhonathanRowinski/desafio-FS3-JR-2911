/**
 * Displays an API civil date in dd/MM/yyyy format without converting time zones.
 * @param value A civil date serialized as yyyy-MM-dd.
 * @returns The display date with the same calendar day as the input.
 */
export function formatCivilDateForDisplay(value: string): string {
  return value.split('-').reverse().join('/');
}
