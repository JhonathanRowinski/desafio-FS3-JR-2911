import { UserModel } from '../models/user.model';

/** Selected database fields needed by the authentication application. */
export interface UserRecord {
  /** Persisted user identifier. */
  id: number;
  /** User's display name. */
  name: string;
  /** Normalized email address. */
  email: string;
  /** Encoded Argon2id hash. */
  passwordHash: string;
}

/** Converts selected persistence records into application models. */
export class UserMapper {
  /** Maps a selected row without returning a Prisma entity.
   * @param record Selected user columns from persistence.
   * @returns Application user model.
   */
  static toModel(record: UserRecord): UserModel {
    return new UserModel(record.id, record.name, record.email, record.passwordHash);
  }
}
