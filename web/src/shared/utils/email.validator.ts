/**
 * Checks basic email syntax so forms can share the same format rule.
 * @param email Address to check, normalized by the caller when needed.
 * @returns Whether the address has the expected local part and dotted domain.
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
