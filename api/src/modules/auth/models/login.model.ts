/** Normalized application input for login. */
export class LoginModel {
  /** Lowercase email address with surrounding whitespace removed. */
  readonly email: string;
  /** Original password, preserved exactly. */
  readonly password: string;

  /** Creates a login model.
   * @param email Normalized email address.
   * @param password Original unmodified password.
   */
  constructor(email: string, password: string) {
    this.email = email;
    this.password = password;
  }
}
