/** Credentials submitted to the API to authenticate a registered account. */
export interface LoginRequestDto {
  /** Email address associated with the account. */
  email: string;

  /** Account password submitted for verification by the API. */
  password: string;
}
