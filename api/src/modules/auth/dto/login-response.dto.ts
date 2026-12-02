/**
 * Represents the response returned after successful authentication.
 */
export class LoginResponseDto {
  /** Signed JWT used to access protected endpoints. */
  readonly accessToken: string;

  /**
   * Display name of the authenticated user.
   *
   * @example "Maria da Silva"
   */
  readonly name: string;

  /**
   * Creates the public authentication response.
   *
   * @param accessToken Signed access token.
   * @param name Authenticated user's display name.
   */
  constructor(accessToken: string, name: string) {
    this.accessToken = accessToken;
    this.name = name;
  }
}