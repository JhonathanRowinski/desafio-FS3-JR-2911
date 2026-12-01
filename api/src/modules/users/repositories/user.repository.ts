import { CreateUserModel } from '../models/create-user.model';
import { UserModel } from '../models/user.model';

/** Defines the user persistence operations required by application services. */
export abstract class UserRepository {
  /** Finds a user by the unique normalized email address.
   * @param email Normalized email address.
   * @returns Application user or null when no record exists.
   */
  abstract findByEmail(email: string): Promise<UserModel | null>;

  /** Creates a user using a model that contains a password hash only.
   * @param user Safe persistence data for the new account.
   * @returns Application model of the created user.
   * @throws DuplicateEmailException when the unique email constraint is violated.
   */
  abstract create(user: CreateUserModel): Promise<UserModel>;
}
