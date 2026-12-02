/** Validates authentication settings before the application starts.
 * @param values Environment values loaded by Nest ConfigModule.
 * @returns Validated environment values.
 * @throws Error when the signing key or token lifetime is invalid.
 */
export function validateEnvironment(values: Record<string, unknown>): Record<string, unknown> {
  const secret = values.JWT_SECRET;

  const expiresInSeconds = Number(values.JWT_EXPIRES_IN_SECONDS);

  if (typeof secret !== 'string' || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes.');
  }

  if (!Number.isSafeInteger(expiresInSeconds) || expiresInSeconds <= 0) {
    throw new Error('JWT_EXPIRES_IN_SECONDS must be a positive integer.');
  }
  
  return { ...values, JWT_EXPIRES_IN_SECONDS: expiresInSeconds };
}
