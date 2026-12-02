import { UserModel } from '../models/user.model';

/** Defines the user persistence operations required by application services. */
export abstract class UserRepository {
  /** Finds a user by the unique formatted email address.
   * @param email Formatted email address.
   * @returns Application user or null when no record exists.
   */
  abstract findByEmail(email: string): Promise<UserModel | null>;

  /** Creates a user using a model that contains a password hash only.
   * @param user Safe persistence data for the new account.
   * @throws DuplicateEmailException when the unique email constraint is violated.
   */
  abstract create(user: UserModel): Promise<void>;
}
