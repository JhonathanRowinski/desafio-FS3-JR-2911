/** Data required by the API to create a user account. */
export interface RegisterRequestDto {
  /** Display name associated with the new account. */
  name: string;

  /** Email address used to identify the account at login. */
  email: string;

  /** Account password submitted for hashing by the API. */
  password: string;
}
