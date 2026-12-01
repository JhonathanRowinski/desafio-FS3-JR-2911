/** Application representation of a persisted user used for authentication. */
export class UserModel {
  /** Persisted user identifier. */
  readonly id: number;
  /** User's display name. */
  readonly name: string;
  /** Normalized unique email address. */
  readonly email: string;
  /** Argon2id hash, never returned from HTTP endpoints. */
  readonly passwordHash: string;

  /** Creates an application user model.
   * @param id Persisted user identifier.
   * @param name User's display name.
   * @param email Normalized email address.
   * @param passwordHash Encoded Argon2id hash.
   */
  constructor(id: number, name: string, email: string, passwordHash: string) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
  }
}
