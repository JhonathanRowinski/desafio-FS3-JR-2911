/** Application representation of user data used for registration and authentication. */
export class UserModel {
  /** User's display name. */
  readonly name: string;

  /** Normalized unique email address. */
  readonly email: string;

  /** Argon2id hash, never returned from HTTP endpoints. */
  readonly passwordHash: string;

  /**
   * Creates an application user model.
   *
   * @param name User's display name.
   * @param email Normalized email address.
   * @param passwordHash Encoded Argon2id hash.
   */
  constructor(name: string, email: string, passwordHash: string) {
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
  }
}