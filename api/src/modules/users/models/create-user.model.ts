/** Data required to persist a newly registered user. */
export class CreateUserModel {
  /** User's normalized display name. */
  readonly name: string;
  /** Normalized unique email address. */
  readonly email: string;
  /** Argon2id hash created before the repository call. */
  readonly passwordHash: string;

  /** Creates persistence data without accepting a plaintext password.
   * @param name Normalized display name.
   * @param email Normalized email address.
   * @param passwordHash Encoded Argon2id hash.
   */
  constructor(name: string, email: string, passwordHash: string) {
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
  }
}
