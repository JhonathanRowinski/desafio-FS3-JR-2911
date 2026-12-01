/** Safe result returned after successful authentication. */
export class LoginResultModel {
  /** Signed access token for protected requests. */
  readonly accessToken: string;
  /** Display name used by the client for the user's avatar. */
  readonly name: string;

  /** Creates a result without identifiers or credentials.
   * @param accessToken Signed access token.
   * @param name Authenticated user's display name.
   */
  constructor(accessToken: string, name: string) {
    this.accessToken = accessToken;
    this.name = name;
  }
}
