/** Represents a collision with the unique user email constraint. */
export class DuplicateEmailException extends Error {
  /** Creates the application-level duplicate email error. */
  constructor() {
    super('E-mail already exists.');
    this.name = DuplicateEmailException.name;
  }
}
