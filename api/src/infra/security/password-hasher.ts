/** Defines the password hashing operations required by authentication. */
export abstract class PasswordHasher {
  /** Produces a salted password hash suitable for storage.
   * @param password Original password supplied by the user.
   * @returns Encoded password hash.
   */
  abstract hash(password: string): Promise<string>;

  /** Checks whether a plaintext password matches a stored hash.
   * @param password Original password supplied during login.
   * @param passwordHash Previously stored encoded hash.
   * @returns Whether the password matches the hash.
   */
  abstract verify(password: string, passwordHash: string): Promise<boolean>;
}
