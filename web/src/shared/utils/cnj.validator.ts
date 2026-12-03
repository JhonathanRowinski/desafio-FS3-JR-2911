/** Matches the complete CNJ mask or its equivalent 20-digit representation. */
const processNumberPattern = /^(?:\d{20}|\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})$/;

/**
 * Accepts the two representations supported by the process details endpoint.
 * @param value Process identifier from the route or a search field.
 * @returns Whether the identifier matches the masked or compact CNJ format.
 */
export function hasCnjFormat(value: string): boolean {
  return processNumberPattern.test(value);
}

/**
 * Checks the CNJ format and the official Modulo 97 Base 10 verification digits
 * before a process number is applied to an application search.
 * @param value Complete process number, with or without the standard mask.
 * @returns Whether the identifier satisfies the format and checksum requirements.
 */
export function isValidCnj(value: string): boolean {
  if (!hasCnjFormat(value)) {
    return false;
  }

  const digits = value.replace(/[.-]/g, '');
  const checksumInput = digits.slice(0, 7) + digits.slice(9) + '00';
  const expectedDigits = 98n - (BigInt(checksumInput) % 97n);

  return BigInt(digits.slice(7, 9)) === expectedDigits;
}
