/** Defines the access-token operation required by authentication services. */
export abstract class TokenGenerator {
  /** Signs an access token for an application user.
   * @param email Formatted email address of the authenticated user.
   * @returns Signed JWT access token.
   */
  abstract generateAccessToken(email: string): Promise<string>;
}
