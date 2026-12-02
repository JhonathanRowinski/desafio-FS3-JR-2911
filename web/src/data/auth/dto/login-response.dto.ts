/** Authentication response used by consumers to establish a local session. */
export interface LoginResponseDto {
  /** Signed access token used to authorize protected API requests. */
  accessToken: string;

  /** Display name of the authenticated user. */
  name: string;
}
