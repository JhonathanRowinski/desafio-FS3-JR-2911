/** Immutable session snapshot shared by React and the HTTP authentication policy. */
export interface AuthSessionModel {
  /** API-issued token attached to requests authorized by this session. */
  readonly accessToken: string;

  /** Display name supplied with the token and made available to authenticated views. */
  readonly name: string;

  /** JWT expiration in milliseconds used for automatic logout and request authorization. */
  readonly expiresAt: number;
}
