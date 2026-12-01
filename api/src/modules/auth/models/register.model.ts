/** Normalized application input for account registration. */
export class RegisterModel {
  /** Display name with surrounding whitespace removed. */
  readonly name: string;
  /** Lowercase email address with surrounding whitespace removed. */
  readonly email: string;
  /** Original password, preserved exactly until hashing. */
  readonly password: string;

  /** Creates a registration model.
   * @param name Normalized display name.
   * @param email Normalized email address.
   * @param password Original unmodified password.
   */
  constructor(name: string, email: string, password: string) {
    this.name = name;
    this.email = email;
    this.password = password;
  }
}
