/** Safe HTTP response returned after successful login. */
export class LoginResponseDto {
  /** Signed access token for subsequent protected requests. */
  readonly accessToken: string;
  /** Authenticated user's display name. */
  readonly name: string;

  /** Creates the public login response.
   * @param accessToken Signed access token.
   * @param name Authenticated user's display name.
   */
  constructor(accessToken: string, name: string) {
    this.accessToken = accessToken;
    this.name = name;
  }
}
